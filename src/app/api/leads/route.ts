import { NextResponse } from "next/server";
import { checkRateLimit, extractClientIp, hashIp } from "@/lib/abuse";
import { calculateAudit } from "@/lib/cost-engine";
import { saveLead, savePublicReport } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { leadRequestSchema } from "@/lib/schemas";
import { generateReportSlug } from "@/lib/slug";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = leadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Please check your details and try again.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const rate = await checkRateLimit("leads", ipHash);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "Too many submissions from this IP. Please try again in an hour.",
      },
      { status: 429 },
    );
  }

  // Recompute server-side so stored lead figures match the verified cost engine.
  const result = calculateAudit(parsed.data.workloadLines, parsed.data.enabledLevers);
  const slug = generateReportSlug(8);
  const createdAt = new Date().toISOString();

  try {
    await savePublicReport({
      slug,
      createdAt,
      workloadLines: parsed.data.workloadLines,
      result,
      enabledLevers: parsed.data.enabledLevers,
    });

    await saveLead({
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      role: parsed.data.role,
      monthlySpendBand: parsed.data.monthlySpendBand || undefined,
      intent: parsed.data.intent,
      reportSlug: slug,
      projectedMonthlySavings: result.monthlySavings,
      currentMonthlySpend: result.currentMonthlySpend,
      ipHash,
    });
  } catch (err) {
    console.error("[burnline:leads:db_error]", err);
    return NextResponse.json(
      { ok: false, message: "Could not save your report right now. Please try again." },
      { status: 500 },
    );
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  const shareUrl = `${baseUrl.replace(/\/$/, "")}/r/${slug}`;
  const emailOutcome = await sendReportEmail({
    to: parsed.data.email,
    intent: parsed.data.intent,
    reportUrl: shareUrl,
    result,
  });

  return NextResponse.json({
    ok: true,
    slug,
    shareUrl,
    emailSent: emailOutcome.sent,
    emailMode: emailOutcome.mode,
  });
}
