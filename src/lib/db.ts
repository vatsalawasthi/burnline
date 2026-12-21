import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuditResult, LeverToggles, PublicReport, WorkloadLine } from "./types";

let cachedClient: SupabaseClient | null | undefined;

function getSupabase(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key || !/^https?:\/\//i.test(url)) {
    cachedClient = null;
    return null;
  }
  try {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch {
    cachedClient = null;
  }
  return cachedClient;
}

export function isUsingRemoteDb(): boolean {
  return getSupabase() !== null;
}

// Local in-memory store used strictly when SUPABASE_URL is unset (dev/tests).
const memReports = new Map<string, PublicReport>();
const memLeads: LeadRecord[] = [];
const memDailyUsage = new Map<string, { spentUsd: number; requestCount: number }>();
const memRateEvents: { bucket: string; ipHash: string; ts: number }[] = [];

export interface LeadRecord {
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
  intent: "save_report" | "book_call" | "price_alert";
  reportSlug: string;
  projectedMonthlySavings: number;
  currentMonthlySpend: number;
  ipHash: string;
}

/**
 * Strips any private lead fields (email, companyName, role, ipHash) so public
 * report pages and API responses can never leak personal contact details.
 */
export function sanitizePublicReport(raw: {
  slug: string;
  createdAt: string;
  workloadLines: WorkloadLine[];
  result: AuditResult;
  enabledLevers: LeverToggles;
  [extraKey: string]: unknown;
}): PublicReport {
  return {
    slug: raw.slug,
    createdAt: raw.createdAt,
    workloadLines: raw.workloadLines,
    result: raw.result,
    enabledLevers: raw.enabledLevers,
  };
}

export async function savePublicReport(report: PublicReport): Promise<void> {
  const clean = sanitizePublicReport(report as PublicReport & Record<string, unknown>);
  const sb = getSupabase();
  if (!sb) {
    memReports.set(clean.slug, clean);
    return;
  }
  const { error } = await sb.from("reports").insert({
    slug: clean.slug,
    created_at: clean.createdAt,
    workload_lines: clean.workloadLines,
    result_summary: clean.result,
    meterline_discount_pct: clean.result.meterlineDiscountPct,
    enabled_levers: clean.enabledLevers,
  });
  if (error) {
    throw new Error(`Failed to persist report: ${error.message}`);
  }
}

export async function getPublicReportBySlug(slug: string): Promise<PublicReport | null> {
  const sb = getSupabase();
  if (!sb) {
    const found = memReports.get(slug);
    return found ? sanitizePublicReport(found as PublicReport & Record<string, unknown>) : null;
  }
  const { data, error } = await sb
    .from("reports")
    .select("slug, created_at, workload_lines, result_summary, enabled_levers")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) return null;
  return sanitizePublicReport({
    slug: data.slug as string,
    createdAt: data.created_at as string,
    workloadLines: data.workload_lines as WorkloadLine[],
    result: data.result_summary as AuditResult,
    enabledLevers: data.enabled_levers as LeverToggles,
  });
}

export async function saveLead(lead: LeadRecord): Promise<void> {
  const sb = getSupabase();
  if (!sb) {
    memLeads.push(lead);
    return;
  }
  const { error } = await sb.from("leads").insert({
    email: lead.email,
    company_name: lead.companyName || null,
    role: lead.role || null,
    monthly_spend_band: lead.monthlySpendBand || null,
    intent: lead.intent,
    report_slug: lead.reportSlug,
    projected_monthly_savings: lead.projectedMonthlySavings,
    current_monthly_spend: lead.currentMonthlySpend,
    ip_hash: lead.ipHash,
  });
  if (error) {
    throw new Error(`Failed to persist lead: ${error.message}`);
  }
}

export async function recordRateLimitEvent(
  bucket: string,
  ipHash: string,
  windowMs: number,
  maxRequests: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const sinceIso = new Date(now - windowMs).toISOString();
  const sb = getSupabase();

  if (!sb) {
    const active = memRateEvents.filter(
      (e) => e.bucket === bucket && e.ipHash === ipHash && e.ts >= now - windowMs,
    );
    if (active.length >= maxRequests) {
      return { allowed: false, remaining: 0 };
    }
    memRateEvents.push({ bucket, ipHash, ts: now });
    return { allowed: true, remaining: Math.max(0, maxRequests - active.length - 1) };
  }

  const { count, error: countErr } = await sb
    .from("rate_limit_events")
    .select("*", { count: "exact", head: true })
    .eq("bucket", bucket)
    .eq("ip_hash", ipHash)
    .gte("created_at", sinceIso);

  if (countErr) {
    // Fail open on transient DB count hiccup rather than blocking real users;
    // the daily LLM spend cap still bounds total spend.
    return { allowed: true, remaining: 1 };
  }

  if ((count ?? 0) >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  await sb.from("rate_limit_events").insert({ bucket, ip_hash: ipHash });
  return { allowed: true, remaining: Math.max(0, maxRequests - (count ?? 0) - 1) };
}

export async function getDailyLlmSpendUsd(dateKey: string): Promise<number> {
  const sb = getSupabase();
  if (!sb) {
    return memDailyUsage.get(dateKey)?.spentUsd ?? 0;
  }
  const { data } = await sb
    .from("daily_llm_usage")
    .select("spent_usd")
    .eq("usage_date", dateKey)
    .maybeSingle();

  return Number(data?.spent_usd ?? 0);
}

export async function addDailyLlmSpendUsd(dateKey: string, deltaUsd: number): Promise<void> {
  if (deltaUsd <= 0) return;
  const sb = getSupabase();
  if (!sb) {
    const prev = memDailyUsage.get(dateKey) ?? { spentUsd: 0, requestCount: 0 };
    memDailyUsage.set(dateKey, {
      spentUsd: prev.spentUsd + deltaUsd,
      requestCount: prev.requestCount + 1,
    });
    return;
  }

  const { data } = await sb
    .from("daily_llm_usage")
    .select("spent_usd, request_count")
    .eq("usage_date", dateKey)
    .maybeSingle();

  const nextSpent = Number(data?.spent_usd ?? 0) + deltaUsd;
  const nextCount = Number(data?.request_count ?? 0) + 1;

  await sb.from("daily_llm_usage").upsert({
    usage_date: dateKey,
    spent_usd: nextSpent,
    request_count: nextCount,
    updated_at: new Date().toISOString(),
  });
}

export function resetMemoryStoreForTests(): void {
  memReports.clear();
  memLeads.length = 0;
  memDailyUsage.clear();
  memRateEvents.length = 0;
}
