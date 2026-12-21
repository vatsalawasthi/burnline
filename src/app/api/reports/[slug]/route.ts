import { NextResponse } from "next/server";
import { getPublicReportBySlug } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!/^[a-z0-9]{6,16}$/.test(slug)) {
    return NextResponse.json({ ok: false, message: "Invalid report ID." }, { status: 400 });
  }

  const report = await getPublicReportBySlug(slug);
  if (!report) {
    return NextResponse.json({ ok: false, message: "Report not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, report });
}
