"use client";

import { formatUsd } from "@/lib/format";
import type { AuditResult } from "@/lib/types";

interface LeverChartProps {
  result: AuditResult;
}

interface BarSegment {
  label: string;
  amount: number;
  color: string;
  textColor: string;
  description: string;
}

export function LeverChart({ result }: LeverChartProps) {
  const baseline = Math.max(result.currentMonthlySpend, 0.01);

  const segments: BarSegment[] = [
    {
      label: "Model downgrade",
      amount: result.levers.downgrade,
      color: "#0F6B4E",
      textColor: "text-[#0F6B4E]",
      description: "Switching primary model to the cheapest option meeting your quality bar",
    },
    {
      label: "Smart routing",
      amount: result.levers.routing,
      color: "#228B68",
      textColor: "text-[#17684D]",
      description: "Sending only the easy share of requests to an economy model",
    },
    {
      label: "Prompt caching",
      amount: result.levers.caching,
      color: "#4C9A7F",
      textColor: "text-[#2E6E58]",
      description: "Reusing repeated system prompts on target models (assumes 95% hit / 5% cold-miss write rate)",
    },
    {
      label: "Batch / off-peak",
      amount: result.levers.batch,
      color: "#7BB5A0",
      textColor: "text-[#3D6E5C]",
      description: "Async 24h Batch API or DeepSeek off-peak discount after caching",
    },
    {
      label: "Remaining spend",
      amount: result.optimisedMonthlySpend,
      color: "#18181B",
      textColor: "text-[#18181B]",
      description: "What you would still pay monthly after applying enabled levers",
    },
  ];

  // Build waterfall offset so users can visually see savings carve down the baseline bill.
  const rows: (BarSegment & { startPct: number; widthPct: number; isRemaining?: boolean })[] = [];
  let running = baseline;
  for (const seg of segments) {
    if (seg.label === "Remaining spend") {
      rows.push({
        ...seg,
        startPct: 0,
        widthPct: Math.min(100, (seg.amount / baseline) * 100),
        isRemaining: true,
      });
    } else {
      const next = Math.max(0, running - seg.amount);
      const startPct = (next / baseline) * 100;
      const widthPct = (seg.amount / baseline) * 100;
      rows.push({ ...seg, startPct, widthPct });
      running = next;
    }
  }

  return (
    <div
      className="rounded-xl border border-[#E4E1DA] bg-white p-5 sm:p-6"
      role="region"
      aria-label="Savings contribution by optimization lever"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[#18181B]">
            Where the savings come from
          </h3>
          <p className="mt-0.5 text-sm text-[#5F5D57]">
            Applied sequentially so no dollar is counted twice.
          </p>
        </div>
        <span className="font-mono text-xs text-[#5F5D57] tabular-nums">
          Baseline: {formatUsd(result.currentMonthlySpend)}/mo
        </span>
      </div>

      {/* Stacked overview bar */}
      <div className="mb-6 flex h-7 w-full overflow-hidden rounded-md border border-[#E4E1DA] bg-[#F3F1EC]">
        <div
          style={{
            width: `${(result.optimisedMonthlySpend / baseline) * 100}%`,
            backgroundColor: "#18181B",
          }}
          title={`Remaining spend: ${formatUsd(result.optimisedMonthlySpend)}/mo`}
        />
        {segments
          .filter((s) => s.label !== "Remaining spend" && s.amount > 0)
          .reverse()
          .map((seg) => (
            <div
              key={seg.label}
              style={{
                width: `${(seg.amount / baseline) * 100}%`,
                backgroundColor: seg.color,
              }}
              title={`${seg.label}: ${formatUsd(seg.amount)}/mo`}
            />
          ))}
      </div>

      {/* Individual waterfall rows */}
      <div className="space-y-3.5">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-1 gap-1.5 sm:grid-cols-[155px_1fr_105px] sm:items-center sm:gap-4">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: row.color }}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-[#18181B]">{row.label}</span>
            </div>

            <div className="relative h-5 w-full overflow-hidden rounded bg-[#F4F2ED]">
              {row.amount > 0.005 ? (
                <div
                  className="absolute top-0 bottom-0 rounded transition-all duration-300"
                  style={{
                    left: `${row.startPct}%`,
                    width: `${Math.max(row.widthPct, 1.2)}%`,
                    backgroundColor: row.color,
                  }}
                />
              ) : (
                <span className="sr-only">No savings from this lever</span>
              )}
            </div>

            <div className={`font-mono text-sm font-medium tabular-nums sm:text-right ${row.textColor}`}>
              {row.isRemaining
                ? formatUsd(row.amount)
                : row.amount > 0.005
                  ? `−${formatUsd(row.amount)}`
                  : "$0.00"}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 border-t border-[#ECE9E2] pt-3.5 text-xs text-[#5F5D57]">
        Caching assumes a{" "}
        <span className="font-mono font-medium text-[#18181B]">95% hit / 5% miss</span> rate on
        repeated prefix tokens above each provider&apos;s minimum length. Optional add-on (not in
        bar above): Meterline&apos;s flat{" "}
        <span className="font-mono font-medium text-[#18181B]">
          {result.meterlineDiscountPct}%
        </span>{" "}
        committed-capacity discount assumption would take an extra{" "}
        <span className="font-mono font-medium text-[#0F6B4E]">
          {formatUsd(result.meterlineAdditionalMonthlySavings)}/mo
        </span>{" "}
        off the remaining {formatUsd(result.optimisedMonthlySpend)}/mo.
      </p>
    </div>
  );
}
