import { describe, expect, it } from "vitest";
import {
  calculateAudit,
  calculateLineAudit,
  computeCachingSavingsForModel,
  computeRawMonthlyCost,
  DEFAULT_LEVER_TOGGLES,
} from "./cost-engine";
import { MODEL_BY_ID } from "./models";
import type { WorkloadLine } from "./types";

const supportLine: WorkloadLine = {
  id: "test-support",
  name: "Support bot",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 60,
  batchEligiblePct: 50,
};

describe("cost-engine", () => {
  it("computes baseline monthly cost accurately from published per-1M rates", () => {
    const astra = MODEL_BY_ID["gpt-6.3-astra"]!;
    // 40k * 3k = 120M input @ $8 = $960; 40k * 500 = 20M output @ $40 = $800; total = $1,760
    const cost = computeRawMonthlyCost(astra, 40_000, 3_000, 500);
    expect(cost).toBeCloseTo(1760, 4);
  });

  it("proves levers never double-count and reconcile exactly to optimised spend", () => {
    const result = calculateAudit([supportLine], DEFAULT_LEVER_TOGGLES);
    const line = result.lines[0]!;

    const sumOfLevers =
      line.levers.downgrade +
      line.levers.routing +
      line.levers.caching +
      line.levers.batch;

    expect(sumOfLevers).toBeCloseTo(line.levers.totalSelfServe, 4);
    expect(line.baselineMonthlyCost - sumOfLevers).toBeCloseTo(
      line.optimisedMonthlyCost,
      4,
    );
    expect(line.optimisedMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(line.optimisedMonthlyCost).toBeLessThan(line.baselineMonthlyCost);

    // Crucial invariant: batch + caching savings on a downgraded model must be
    // strictly smaller than if we had falsely computed them on the baseline model.
    const baselineCacheOnly = computeCachingSavingsForModel(
      MODEL_BY_ID["gpt-6.3-astra"]!,
      supportLine.requestsPerMonth,
      supportLine.avgInputTokens,
      supportLine.repeatedPrefixPct,
    ).savings;
    expect(line.levers.caching).toBeLessThan(baselineCacheOnly);
  });

  it("respects must_stay_frontier quality requirement when picking primary target model", () => {
    const frontierLine: WorkloadLine = {
      ...supportLine,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      batchEligiblePct: 0,
    };
    const res = calculateLineAudit(frontierLine, DEFAULT_LEVER_TOGGLES);
    expect(res.primaryTargetModel.taskRanks.code_generation).toBe(3);
    // Routing can still shift the conservative 15% easy share to an economy model
    expect(res.routingEasySharePct).toBe(15);
    expect(res.levers.routing).toBeGreaterThan(0);
  });

  it("skips prompt caching below the provider minimum prefix length and on unsupported models", () => {
    const shortPrefix = computeCachingSavingsForModel(
      MODEL_BY_ID["gpt-6.2-sol"]!,
      50_000,
      1_000,
      50, // 500 tokens < 1,024 minimum
    );
    expect(shortPrefix.savings).toBe(0);
    expect(shortPrefix.note).toMatch(/below/i);

    const noCacheHost = computeCachingSavingsForModel(
      MODEL_BY_ID["llama-3.3-70b-instruct"]!,
      50_000,
      4_000,
      70,
    );
    expect(noCacheHost.savings).toBe(0);
    expect(noCacheHost.note).toMatch(/does not offer prompt caching/i);
  });

  it("skips routing when the primary target model is already the cheapest eligible", () => {
    const leanLine: WorkloadLine = {
      id: "lean-1",
      name: "Simple tagger",
      provider: "mistral",
      modelId: "mistral-5-nano",
      requestsPerMonth: 20_000,
      avgInputTokens: 500,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    };
    const res = calculateLineAudit(leanLine, DEFAULT_LEVER_TOGGLES);
    expect(res.levers.downgrade).toBe(0);
    expect(res.levers.routing).toBe(0);
    expect(res.easyRouteModel).toBeNull();
  });

  it("labels DeepSeek async savings as an off-peak window and avoids fake Groq batch discounts", () => {
    const deepseekLine: WorkloadLine = {
      id: "ds-1",
      name: "DeepSeek bulk extraction",
      provider: "deepseek",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 200,
      taskType: "summarisation",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 0,
      batchEligiblePct: 100,
    };
    const dsRes = calculateLineAudit(deepseekLine, {
      downgrade: false,
      routing: false,
      caching: false,
      batch: true,
    });
    expect(dsRes.levers.batch).toBeCloseTo(dsRes.baselineMonthlyCost * 0.5, 4);
    expect(dsRes.batchNote).toMatch(/off-peak/i);

    const groqLine: WorkloadLine = {
      id: "groq-1",
      name: "Groq realtime chat",
      provider: "groq",
      modelId: "llama-3.3-70b-specdec",
      requestsPerMonth: 10_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 0,
      batchEligiblePct: 100,
    };
    const groqRes = calculateLineAudit(groqLine, {
      downgrade: false,
      routing: false,
      caching: false,
      batch: true,
    });
    expect(groqRes.levers.batch).toBe(0);
  });

  it("reports minimal savings honestly (<$50/mo) and never invents fake downgrade savings", () => {
    const tinyLine: WorkloadLine = {
      id: "tiny-1",
      name: "Indie bot",
      provider: "openai",
      modelId: "gpt-6-luna",
      requestsPerMonth: 15_000,
      avgInputTokens: 400,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 10,
      batchEligiblePct: 0,
    };
    const audit = calculateAudit([tinyLine]);
    expect(audit.monthlySavings).toBeLessThan(50);
    expect(audit.savingsBand).toBe("minimal");
    expect(audit.lines[0]!.oneSentenceReason).toMatch(/no fake savings/i);
  });

  it("applies Meterline's flat 20% committed capacity discount strictly on remaining spend", () => {
    const audit = calculateAudit([supportLine]);
    expect(audit.meterlineDiscountPct).toBe(20);
    expect(audit.meterlineAdditionalMonthlySavings).toBeCloseTo(
      audit.optimisedMonthlySpend * 0.2,
      4,
    );
    expect(audit.meterlineMonthlySpend).toBeCloseTo(
      audit.optimisedMonthlySpend * 0.8,
      4,
    );
    expect(audit.savingsBand).toBe("high");
  });
});
