import crypto from "crypto";
import { addDailyLlmSpendUsd, getDailyLlmSpendUsd, recordRateLimitEvent } from "./db";

export function hashIp(rawIp: string): string {
  const salt = process.env.IP_HASH_SALT ?? "burnline-local-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${rawIp.trim() || "unknown"}`)
    .digest("hex")
    .slice(0, 24);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return headers.get("x-real-ip")?.trim() ?? "unknown";
}

export function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailySpendCapUsd(): number {
  const parsed = Number(process.env.LLM_DAILY_SPEND_CAP_USD ?? "5");
  if (!Number.isFinite(parsed) || parsed <= 0) return 5;
  return Math.min(parsed, 5); // Hard ceiling of $5/day per assignment constraint.
}

export async function isUnderDailySpendCap(
  estimatedNextCallUsd: number,
  dateKey: string = getTodayUtcKey(),
): Promise<{ allowed: boolean; spentUsd: number; capUsd: number }> {
  const capUsd = getDailySpendCapUsd();
  const spentUsd = await getDailyLlmSpendUsd(dateKey);
  return {
    allowed: spentUsd + estimatedNextCallUsd <= capUsd,
    spentUsd,
    capUsd,
  };
}

export async function trackLlmSpend(
  amountUsd: number,
  dateKey: string = getTodayUtcKey(),
): Promise<void> {
  await addDailyLlmSpendUsd(dateKey, amountUsd);
}

export async function checkRateLimit(
  bucket: "intake" | "leads" | "reports",
  ipHash: string,
): Promise<{ allowed: boolean; remaining: number }> {
  switch (bucket) {
    case "intake":
      return recordRateLimitEvent("intake", ipHash, 60 * 60 * 1000, 10);
    case "leads":
      return recordRateLimitEvent("leads", ipHash, 60 * 60 * 1000, 5);
    case "reports":
      return recordRateLimitEvent("reports", ipHash, 60 * 60 * 1000, 20);
  }
}
