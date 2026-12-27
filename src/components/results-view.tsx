"use client";

import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Info,
  Share2,
} from "lucide-react";
import { formatCompactNumber, formatPct, formatUsd } from "@/lib/format";
import { formatAuditAsMarkdown } from "@/lib/markdown-export";
import {
  QUALITY_LABELS,
  TASK_LABELS,
  type AuditResult,
  type LeverToggles,
  type WorkloadLine,
} from "@/lib/types";
import { LeverChart } from "./lever-chart";
import { LeadCaptureCard } from "./lead-capture-card";

interface ResultsViewProps {
  result: AuditResult;
  workloadLines: WorkloadLine[];
  enabledLevers: LeverToggles;
  onToggleLever?: (lever: keyof LeverToggles) => void;
  isPublicView?: boolean;
  existingShareSlug?: string;
}

export function ResultsView({
  result,
  workloadLines,
  enabledLevers,
  onToggleLever,
  isPublicView = false,
  existingShareSlug,
}: ResultsViewProps) {
  const [showOrder, setShowOrder] = useState(false);
  const [shareSlug, setShareSlug] = useState(existingShareSlug ?? "");
  const [shareUrl, setShareUrl] = useState(
    existingShareSlug && typeof window !== "undefined"
      ? `${window.location.origin}/r/${existingShareSlug}`
      : "",
  );
  const [creatingShare, setCreatingShare] = useState(false);
  const [shareError, setShareError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  async function handleCreateShareLink() {
    setCreatingShare(true);
    setShareError("");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workloadLines, enabledLevers }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        slug?: string;
        shareUrl?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.shareUrl || !data.slug) {
        setShareError(data.message ?? "Could not create share link.");
        return;
      }
      setShareSlug(data.slug);
      setShareUrl(data.shareUrl);
    } catch {
      setShareError("Network error while creating share link.");
    } finally {
      setCreatingShare(false);
    }
  }

  async function handleCopyShare() {
    const target =
      shareUrl || (shareSlug ? `${window.location.origin}/r/${shareSlug}` : "");
    if (!target) return;
    await navigator.clipboard.writeText(target);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCopyMarkdown() {
    const targetUrl =
      shareUrl || (shareSlug ? `${window.location.origin}/r/${shareSlug}` : undefined);
    const md = formatAuditAsMarkdown(result, targetUrl);
    await navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Headline metrics strip — designed to look crisp in screenshots */}
      <section
        aria-label="Cost audit summary"
        className="overflow-hidden rounded-xl border border-[#18181B] bg-white"
      >
        <div className="grid grid-cols-1 divide-y divide-[#E4E1DA] md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="p-6">
            <p className="font-mono text-xs uppercase tracking-wider text-[#5F5D57]">
              Current monthly spend
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#18181B] tabular-nums sm:text-4xl">
              {formatUsd(result.currentMonthlySpend)}
            </p>
            <p className="mt-1.5 text-xs text-[#5F5D57]">
              Standard list rates across {result.lines.length} workload
              {result.lines.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="p-6">
            <p className="font-mono text-xs uppercase tracking-wider text-[#5F5D57]">
              Optimised monthly spend
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#18181B] tabular-nums sm:text-4xl">
              {formatUsd(result.optimisedMonthlySpend)}
            </p>
            <p className="mt-1.5 text-xs text-[#5F5D57]">
              Self-serve changes only ·{" "}
              <span className="font-mono text-[#18181B]">
                {formatUsd(result.meterlineMonthlySpend)}/mo
              </span>{" "}
              with Meterline (-20%*)
            </p>
          </div>

          <div
            className={`p-6 ${
              result.savingsBand === "minimal" ? "bg-[#F7F5F0]" : "bg-[#ECF5F1]"
            }`}
          >
            <p
              className={`font-mono text-xs uppercase tracking-wider ${
                result.savingsBand === "minimal" ? "text-[#5F5D57]" : "text-[#0F6B4E]"
              }`}
            >
              {result.savingsBand === "minimal"
                ? "Already lean stack"
                : "Potential annual savings"}
            </p>
            <p
              className={`mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl ${
                result.savingsBand === "minimal" ? "text-[#18181B]" : "text-[#0F6B4E]"
              }`}
            >
              {result.savingsBand === "minimal"
                ? `${formatUsd(result.annualSavings)}`
                : formatUsd(result.annualSavings)}
            </p>
            <p
              className={`mt-1.5 text-xs font-medium ${
                result.savingsBand === "minimal" ? "text-[#5F5D57]" : "text-[#0B543D]"
              }`}
            >
              {result.savingsBand === "minimal"
                ? `Only ${formatUsd(result.monthlySavings)}/mo below list — no fake savings added`
                : `${formatUsd(result.monthlySavings)}/mo · ${formatPct(result.savingsPct)} lower bill`}
            </p>
          </div>
        </div>

        {result.savingsPct >= 70 && result.savingsBand !== "minimal" && (
          <div className="border-t border-[#E4E1DA] bg-[#FFFBEB] px-6 py-2.5 text-xs text-[#92400E]">
            <strong>Heads-up on big cuts ({formatPct(result.savingsPct)}):</strong> Benchmark the
            recommended model on 50–100 real production examples (accuracy, latency, edge cases)
            before switching traffic.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E1DA] bg-[#FAF9F6] px-6 py-3">
          <p className="text-xs text-[#5F5D57]">
            * Meterline discount assumes a flat 20% committed-use rate off remaining spend.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D0C7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#18181B]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedMd ? "Copied summary" : "Copy Markdown"}
            </button>
            {!isPublicView && (
              <>
                {shareSlug ? (
                  <>
                    <a
                      href={`/r/${shareSlug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4D0C7] bg-white px-3 py-1.5 font-mono text-xs font-medium text-[#18181B] hover:border-[#18181B]"
                    >
                      /r/{shareSlug}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyShare}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      {copied ? "Copied" : "Copy link"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleCreateShareLink}
                    disabled={creatingShare}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#18181B] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:bg-[#18181B] hover:text-white disabled:opacity-60"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {creatingShare ? "Creating link..." : "Create public share link"}
                  </button>
                )}
                {shareError && (
                  <span className="text-xs font-medium text-[#B45309]">{shareError}</span>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Honest conditional banner for high (>=$1,000/mo) or minimal (<$50/mo) */}
      {result.savingsBand === "high" && !isPublicView && (
        <div className="rounded-xl border border-[#0F6B4E] bg-[#0F6B4E] px-6 py-5 text-white">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#BBF7D0]">
                High-savings workload ({formatUsd(result.monthlySavings)}/mo+)
              </p>
              <h3 className="mt-1 text-lg font-semibold">
                Meterline can capture an extra{" "}
                <span className="font-mono tabular-nums">
                  {formatUsd(result.meterlineAdditionalMonthlySavings)}/mo
                </span>{" "}
                on top of self-serve changes.
              </h3>
              <p className="mt-1 text-sm text-emerald-100">
                Total with Meterline&apos;s assumed flat 20% committed-use discount:{" "}
                <span className="font-mono font-semibold text-white">
                  {formatUsd(result.totalAnnualSavingsWithMeterline)}/yr saved
                </span>
                .
              </p>
            </div>
            <a
              href="#save-report"
              className="shrink-0 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-[#0F6B4E] transition hover:bg-emerald-50"
            >
              Book a Meterline call ↓
            </a>
          </div>
        </div>
      )}

      {result.savingsBand === "minimal" && (
        <div className="rounded-xl border border-[#D4D0C7] bg-[#F7F5F0] px-6 py-4">
          <p className="text-sm font-semibold text-[#18181B]">
            Honest check: your stack is already lean.
          </p>
          <p className="mt-1 text-sm text-[#5F5D57]">
            Estimated savings are under $50/month, so we didn&apos;t manufacture inflated numbers or
            push an unnecessary migration. Keep an eye on provider price drops below.
          </p>
        </div>
      )}

      {/* Interactive lever toggles */}
      {!isPublicView && onToggleLever && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E1DA] bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium uppercase tracking-wider text-[#5F5D57]">
              Levers:
            </span>
            {(
              [
                { key: "downgrade", label: "Model downgrade" },
                { key: "routing", label: "Easy-request routing" },
                { key: "caching", label: "Prompt caching" },
                { key: "batch", label: "Batch / off-peak" },
              ] as const
            ).map((item) => {
              const active = enabledLevers[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleLever(item.key)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-[#0F6B4E] bg-[#ECF5F1] text-[#0B543D]"
                      : "border-[#E4E1DA] bg-[#FAF9F6] text-[#5F5D57] hover:text-[#18181B]"
                  }`}
                >
                  {active ? "✓ " : ""}
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowOrder((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5F5D57] hover:text-[#18181B]"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            How order prevents double-counting
            {showOrder ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}

      {(showOrder || isPublicView) && (
        <div className="rounded-lg border border-[#E4E1DA] bg-[#FAF9F6] px-5 py-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5F5D57]">
            Deterministic calculation order (no double-counting)
          </p>
          <ol className="space-y-1 text-xs text-[#3F3F46]">
            {result.leverOrderExplanation.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Savings contribution chart */}
      <LeverChart result={result} />

      {/* Per-line breakdown */}
      <section aria-label="Per-workload breakdown" className="space-y-5">
        <h3 className="text-lg font-semibold tracking-tight text-[#18181B]">
          Line-by-line breakdown
        </h3>

        {result.lines.map((line) => {
          const sourceLine = workloadLines.find((w) => w.id === line.lineId);
          return (
            <article
              key={line.lineId}
              className="overflow-hidden rounded-xl border border-[#E4E1DA] bg-white"
            >
              <div className="border-b border-[#ECE9E2] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-semibold text-[#18181B]">{line.lineName}</h4>
                      <span className="rounded border border-[#E4E1DA] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#5F5D57]">
                        {TASK_LABELS[line.taskType]}
                      </span>
                      <span className="rounded border border-[#E4E1DA] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#5F5D57]">
                        {QUALITY_LABELS[line.qualityRequirement]}
                      </span>
                    </div>
                    {sourceLine && (
                      <p className="mt-1.5 font-mono text-xs text-[#5F5D57] tabular-nums">
                        {formatCompactNumber(sourceLine.requestsPerMonth)} req/mo ·{" "}
                        {formatCompactNumber(sourceLine.avgInputTokens)} in /{" "}
                        {formatCompactNumber(sourceLine.avgOutputTokens)} out tok ·{" "}
                        {sourceLine.repeatedPrefixPct}% repeated prefix ·{" "}
                        {sourceLine.batchEligiblePct}% batchable
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-mono text-xs text-[#5F5D57]">Monthly savings</p>
                    <p className="font-mono text-xl font-semibold text-[#0F6B4E] tabular-nums">
                      {line.levers.totalSelfServe > 0.01
                        ? `−${formatUsd(line.levers.totalSelfServe)}`
                        : "$0.00"}
                    </p>
                  </div>
                </div>

                {/* Current → Recommended flow */}
                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-[#ECE9E2] bg-[#FAF9F6] px-4 py-3 text-sm">
                  <span className="font-medium text-[#18181B]">{line.currentModel.name}</span>
                  <span className="font-mono text-xs text-[#5F5D57] tabular-nums">
                    ({formatUsd(line.baselineMonthlyCost)}/mo)
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#5F5D57]" aria-hidden="true" />
                  <span className="font-semibold text-[#0F6B4E]">
                    {line.primaryTargetModel.name}
                    {line.easyRouteModel
                      ? ` + ${line.routingEasySharePct}% routed to ${line.easyRouteModel.name}`
                      : ""}
                  </span>
                  <span className="font-mono text-xs font-medium text-[#0B543D] tabular-nums">
                    ({formatUsd(line.optimisedMonthlyCost)}/mo)
                  </span>
                </div>

                <p className="mt-3 text-sm text-[#3F3F46]">{line.oneSentenceReason}</p>

                {/* Transparency notes for caching/routing/batch */}
                <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-[#5F5D57] sm:grid-cols-3">
                  <div className="rounded border border-[#ECE9E2] bg-white px-3 py-2">
                    <span className="block font-medium text-[#18181B]">
                      Routing ({line.levers.routing > 0 ? `−${formatUsd(line.levers.routing)}` : "$0"})
                    </span>
                    <span className="mt-0.5 block">{line.routingNote}</span>
                  </div>
                  <div className="rounded border border-[#ECE9E2] bg-white px-3 py-2">
                    <span className="block font-medium text-[#18181B]">
                      Caching ({line.levers.caching > 0 ? `−${formatUsd(line.levers.caching)}` : "$0"})
                    </span>
                    <span className="mt-0.5 block">{line.cachingNote}</span>
                  </div>
                  <div className="rounded border border-[#ECE9E2] bg-white px-3 py-2">
                    <span className="block font-medium text-[#18181B]">
                      Batch / off-peak ({line.levers.batch > 0 ? `−${formatUsd(line.levers.batch)}` : "$0"})
                    </span>
                    <span className="mt-0.5 block">{line.batchNote}</span>
                  </div>
                </div>
              </div>

              {/* Top 3 model options comparison table */}
              <div className="overflow-x-auto bg-[#FAF9F6]/60 px-5 py-4 sm:px-6">
                <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5F5D57]">
                    Top 3 qualifying models for this line
                  </p>
                  <p className="text-[11px] text-[#5F5D57]">
                    Filtered to{" "}
                    {line.qualityRequirement === "must_stay_frontier"
                      ? "Frontier (Tier 3)"
                      : line.qualityRequirement === "good_enough"
                        ? "Capable+ (Tier 2–3)"
                        : "all tiers (Tier 1–3)"}{" "}
                    for {TASK_LABELS[line.taskType]}
                  </p>
                </div>
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E1DA] text-xs text-[#5F5D57]">
                      <th className="pb-2 pr-3 font-medium">Model</th>
                      <th className="pb-2 pr-3 font-medium">Quality tier</th>
                      <th className="pb-2 pr-3 text-right font-medium">List / mo</th>
                      <th className="pb-2 pr-3 text-right font-medium">With cache &amp; batch</th>
                      <th className="pb-2 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE9E2]">
                    {line.topOptions.map((opt) => (
                      <tr key={opt.model.id} className="align-top">
                        <td className="py-2.5 pr-3">
                          <span className="font-medium text-[#18181B]">{opt.model.name}</span>
                          <span className="ml-1.5 text-xs text-[#5F5D57]">
                            {opt.model.providerLabel}
                          </span>
                          {opt.isRecommended && (
                            <span className="ml-2 inline-block rounded bg-[#ECF5F1] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0F6B4E]">
                              Best fit
                            </span>
                          )}
                          {opt.isCurrent && (
                            <span className="ml-2 inline-block rounded bg-[#ECE9E2] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#3F3F46]">
                              Current
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-[#3F3F46]">{opt.qualityLabel}</td>
                        <td className="py-2.5 pr-3 text-right font-mono text-xs text-[#5F5D57] tabular-nums">
                          {formatUsd(opt.monthlyCostAtList)}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono text-xs font-semibold text-[#18181B] tabular-nums">
                          {formatUsd(opt.monthlyCostWithLevers)}
                        </td>
                        <td className="py-2.5 text-xs text-[#5F5D57]">{opt.tradeoff}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </section>

      {/* Post-results lead capture (never shown before results!) */}
      {!isPublicView && (
        <section id="save-report" aria-label="Save report or request call">
          <LeadCaptureCard
            result={result}
            workloadLines={workloadLines}
            enabledLevers={enabledLevers}
            onReportCreated={(slug, url) => {
              setShareSlug(slug);
              setShareUrl(url);
            }}
          />
        </section>
      )}
    </div>
  );
}
