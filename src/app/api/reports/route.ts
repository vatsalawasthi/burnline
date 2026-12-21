import { NextResponse } from "next/server";
import { checkRateLimit, extractClientIp, hashIp } from "@/lib/abuse";
import { calculateAudit } from "@/lib/cost-engine";
import { savePublicReport } from "@/lib/db";
import { createReportRequestSchema } from "@/lib/schemas";
import { generateReportSlug } from "@/lib/slug";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid workload payload.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const rate = await checkRateLimit("reports", ipHash);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, message: "Too many share links created this hour. Please try again later." },
      { status: 429 },
    );
  }

  // Always recompute cost deterministically on the server so shared reports
  // cannot be forged by tampering with client totals.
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
  } catch (err) {
    console.error("[burnline:reports:db_error]", err);
    return NextResponse.json(
      { ok: false, message: "Could not save public report. Check server logs / Supabase config." },
      { status: 500 },
    );
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  const shareUrl = `${baseUrl.replace(/\/$/, "")}/r/${slug}`;

  return NextResponse.json({ ok: true, slug, shareUrl });
}
