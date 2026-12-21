import { beforeEach, describe, expect, it } from "vitest";
import { isUnderDailySpendCap, trackLlmSpend } from "./abuse";
import { calculateAudit } from "./cost-engine";
import { resetMemoryStoreForTests, sanitizePublicReport } from "./db";
import { DEFAULT_WORKLOAD_LINES } from "./presets";

describe("privacy & spend-cap safeguards", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("strips email, companyName, role, and ipHash from public report projections", () => {
    const result = calculateAudit(DEFAULT_WORKLOAD_LINES);
    const projected = sanitizePublicReport({
      slug: "abc23456",
      createdAt: "2026-12-21T00:00:00.000Z",
      workloadLines: DEFAULT_WORKLOAD_LINES,
      result,
      enabledLevers: result.enabledLevers,
      email: "founder@secret-startup.com",
      companyName: "Secret Startup Inc.",
      role: "CTO",
      ipHash: "deadbeef",
    });

    const serialized = JSON.stringify(projected);
    expect(serialized).not.toContain("founder@secret-startup.com");
    expect(serialized).not.toContain("Secret Startup Inc.");
    expect(serialized).not.toContain("deadbeef");
    expect(projected.slug).toBe("abc23456");
  });

  it("blocks additional LLM calls once the hard daily spend cap is reached", async () => {
    const dateKey = "2026-12-21";
    const before = await isUnderDailySpendCap(0.05, dateKey);
    expect(before.allowed).toBe(true);
    expect(before.capUsd).toBeLessThanOrEqual(5);

    await trackLlmSpend(4.99, dateKey);
    const after = await isUnderDailySpendCap(0.02, dateKey);
    expect(after.allowed).toBe(false);
    expect(after.spentUsd).toBeCloseTo(4.99, 2);
  });
});
