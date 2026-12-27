import { formatPct, formatUsd } from "./format";
import { TASK_LABELS, type AuditResult } from "./types";

/**
 * Generates a compact, Slack/Notion/GitHub-ready Markdown summary of the audit.
 * Contains zero email, company, or personal contact data.
 */
export function formatAuditAsMarkdown(
  result: AuditResult,
  shareUrl?: string,
): string {
  const header =
    result.savingsBand === "minimal"
      ? `**Burnline LLM Cost Audit** — Already lean (${formatUsd(result.currentMonthlySpend)}/mo)`
      : `**Burnline LLM Cost Audit** — ${formatUsd(result.currentMonthlySpend)}/mo → ${formatUsd(result.optimisedMonthlySpend)}/mo (**${formatUsd(result.annualSavings)}/yr saved**, ${formatPct(result.savingsPct)} cut)`;

  const leverLine =
    result.savingsBand === "minimal"
      ? "Estimated self-serve savings are under $50/mo — no unnecessary migration recommended."
      : [
          `Downgrade: −${formatUsd(result.levers.downgrade)}`,
          `Routing: −${formatUsd(result.levers.routing)}`,
          `Caching: −${formatUsd(result.levers.caching)}`,
          `Batch/off-peak: −${formatUsd(result.levers.batch)}`,
        ].join(" · ");

  const lineItems = result.lines.map((line) => {
    const route = line.easyRouteModel
      ? ` + ${line.routingEasySharePct}% routed to ${line.easyRouteModel.name}`
      : "";
    return `- **${line.lineName}** (${TASK_LABELS[line.taskType]}): ${line.currentModel.name} (${formatUsd(line.baselineMonthlyCost)}/mo) → ${line.primaryTargetModel.name}${route} (${formatUsd(line.optimisedMonthlyCost)}/mo)\n  - *Trade-off:* ${line.primaryTargetModel.tradeoffNote}`;
  });

  const parts = [
    header,
    leverLine,
    "",
    ...lineItems,
    "",
    "*Assumptions: sequential non-double-counting order (downgrade → routing → caching at 95% hit/5% miss → batch/off-peak). Pricing verified Dec 2026 — https://github.com/vatsalawasthi/burnline/blob/main/PRICING_SOURCES.md*",
  ];
  if (shareUrl) {
    parts.push(`Public report (no email/company shown): ${shareUrl}`);
  }
  return parts.join("\n");
}
