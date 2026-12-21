import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/db";
import { formatCompactUsd, formatPct } from "@/lib/format";

export const runtime = "nodejs";
export const alt = "Burnline LLM Cost Audit";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  const currentSpend = report ? formatCompactUsd(report.result.currentMonthlySpend) : "$0";
  const optimisedSpend = report ? formatCompactUsd(report.result.optimisedMonthlySpend) : "$0";
  const annualSavings = report ? formatCompactUsd(report.result.annualSavings) : "$0";
  const monthlySavings = report ? formatCompactUsd(report.result.monthlySavings) : "$0";
  const savingsPct = report ? formatPct(report.result.savingsPct) : "0%";
  const isMinimal = report?.result.savingsBand === "minimal";
  const lineCount = report?.workloadLines.length ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          background: "#FAF9F6",
          color: "#18181B",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          border: "14px solid #18181B",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "20px",
                height: "20px",
                background: "#0F6B4E",
                borderRadius: "4px",
              }}
            />
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              BURNLINE
            </span>
          </div>
          <span
            style={{
              fontSize: "20px",
              color: "#5F5D57",
              border: "2px solid #E4E1DA",
              padding: "8px 18px",
              borderRadius: "999px",
              background: "#FFFFFF",
            }}
          >
            Public LLM Cost Audit · {lineCount} workload{lineCount === 1 ? "" : "s"}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: "22px",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: isMinimal ? "#5F5D57" : "#0F6B4E",
              fontWeight: 600,
            }}
          >
            {isMinimal ? "Already lean setup" : "Potential annual savings"}
          </span>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "24px",
            }}
          >
            <span
              style={{
                fontSize: "104px",
                fontWeight: 700,
                letterSpacing: "-0.04em",
                color: isMinimal ? "#18181B" : "#0F6B4E",
                lineHeight: 1,
              }}
            >
              {isMinimal ? "Lean" : `${annualSavings}/yr`}
            </span>
            {!isMinimal && (
              <span
                style={{
                  fontSize: "34px",
                  color: "#5F5D57",
                  fontWeight: 500,
                }}
              >
                ({savingsPct} cut · {monthlySavings}/mo)
              </span>
            )}
          </div>
          <span style={{ fontSize: "26px", color: "#5F5D57" }}>
            {isMinimal
              ? `Current spend ${currentSpend}/mo — no fake savings added.`
              : `${currentSpend}/mo today → ${optimisedSpend}/mo with model, cache, routing & batch levers.`}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E4E1DA",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#5F5D57",
          }}
        >
          <span>Deterministic math · Verified official pricing</span>
          <span style={{ color: "#18181B", fontWeight: 600 }}>
            Audit your own stack free →
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
