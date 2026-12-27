import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicReportBySlug } from "@/lib/db";
import { formatCompactUsd, formatPct, formatUsd } from "@/lib/format";
import { ResultsView } from "@/components/results-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);
  if (!report) {
    return {
      title: "Report not found · Burnline",
    };
  }

  const savings = formatCompactUsd(report.result.annualSavings);
  const pct = formatPct(report.result.savingsPct);
  const title =
    report.result.savingsBand === "minimal"
      ? `Already lean LLM stack (${formatUsd(report.result.currentMonthlySpend)}/mo) · Burnline`
      : `${savings}/yr potential LLM savings (${pct} cut) · Burnline`;
  const description = `Anonymized cost audit across ${report.workloadLines.length} LLM workload(s): ${formatUsd(report.result.currentMonthlySpend)}/mo today → ${formatUsd(report.result.optimisedMonthlySpend)}/mo optimised. No email or company name shown.`;

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const pageUrl = `${baseUrl}/r/${slug}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "article",
      siteName: "Burnline",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    notFound();
  }

  const createdLabel = new Date(report.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B]">
      <header className="border-b border-[#E4E1DA] bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5 font-mono text-sm font-semibold tracking-wider text-[#18181B]">
            <span className="inline-block h-3.5 w-3.5 rounded-[3px] bg-[#0F6B4E]" aria-hidden="true" />
            BURNLINE
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-[#E4E1DA] bg-[#FAF9F6] px-3 py-1 font-mono text-xs text-[#5F5D57] sm:inline-block">
              Shared report · {createdLabel}
            </span>
            <Link
              href="/"
              className="rounded-md bg-[#0F6B4E] px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-[#0B543D]"
            >
              Run your own audit
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="mb-8 rounded-lg border border-[#E4E1DA] bg-white px-5 py-4">
          <p className="text-sm text-[#5F5D57]">
            <span className="font-medium text-[#18181B]">Privacy note:</span> Email and company
            name are stripped from public report links. Only models, volumes, task types, and
            computed savings appear below.{" "}
            <a
              href="https://github.com/vatsalawasthi/burnline/blob/main/PRICING_SOURCES.md"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#0F6B4E] underline-offset-2 hover:underline"
            >
              Pricing sources (verified Dec 2026)
            </a>{" "}
            ·{" "}
            <a
              href="https://github.com/vatsalawasthi/burnline/blob/main/MODEL_TIERS.md"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#0F6B4E] underline-offset-2 hover:underline"
            >
              Quality tiers &amp; trade-offs
            </a>
          </p>
        </div>

        <ResultsView
          result={report.result}
          workloadLines={report.workloadLines}
          enabledLevers={report.enabledLevers}
          isPublicView
          existingShareSlug={report.slug}
        />

        <section className="mt-12 rounded-xl border border-[#18181B] bg-[#18181B] px-6 py-8 text-white sm:px-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#86EFAC]">
                Free · No login required
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                How much is your own LLM bill burning?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-zinc-300">
                Paste a two-sentence description or plug in token counts across seven providers.
                Deterministic cost math, verified pricing, shareable link in 60 seconds.
              </p>
            </div>
            <Link
              href="/"
              className="shrink-0 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:bg-zinc-100"
            >
              Audit your stack →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
