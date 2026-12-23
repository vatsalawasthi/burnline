import { describe, expect, it } from "vitest";
import { calculateAudit } from "./cost-engine";
import { formatAuditAsMarkdown } from "./markdown-export";
import { DEFAULT_WORKLOAD_LINES } from "./presets";

describe("markdown-export", () => {
  it("formats a clean Slack/Notion summary with totals, levers, line items, and optional URL", () => {
    const audit = calculateAudit(DEFAULT_WORKLOAD_LINES);
    const md = formatAuditAsMarkdown(audit, "https://burnline-rouge.vercel.app/r/gsqm8h7z");

    expect(md).toContain("Burnline LLM Cost Audit");
    expect(md).toContain("Downgrade:");
    expect(md).toContain("Customer support bot");
    expect(md).toContain("Nightly ticket classifier");
    expect(md).toContain("https://burnline-rouge.vercel.app/r/gsqm8h7z");
  });
});
