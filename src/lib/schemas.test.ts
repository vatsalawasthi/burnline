import { describe, expect, it } from "vitest";
import { parseAndValidateIntakeJson } from "./intake-llm";

describe("LLM intake output validation", () => {
  it("accepts well-formed structured JSON output including fenced JSON", () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "name": "Support bot",
          "provider": "openai",
          "modelId": "gpt-6.3-astra",
          "requestsPerMonth": 40000,
          "avgInputTokens": 2500,
          "avgOutputTokens": 400,
          "taskType": "chat",
          "qualityRequirement": "good_enough",
          "repeatedPrefixPct": 60,
          "batchEligiblePct": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"],
          "inferenceNote": "Estimated typical multi-turn support prompt lengths."
        }
      ]
    }
    \`\`\``;

    const result = parseAndValidateIntakeJson(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(1);
      expect(result.data.lines[0]!.inferredFields).toContain("avgInputTokens");
    }
  });

  it("rejects hallucinated model IDs not present in the verified catalog", () => {
    const raw = JSON.stringify({
      lines: [
        {
          name: "Support bot",
          provider: "openai",
          modelId: "gpt-99-imaginary",
          requestsPerMonth: 10000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 20,
          batchEligiblePct: 0,
          inferredFields: ["modelId"],
          inferenceNote: "Guessed a model.",
        },
      ],
    });
    const result = parseAndValidateIntakeJson(raw);
    expect(result.ok).toBe(false);
  });

  it("rejects negative token counts and out-of-range percentages", () => {
    const raw = JSON.stringify({
      lines: [
        {
          name: "Bad line",
          provider: "anthropic",
          modelId: "claude-sonnet-5-5",
          requestsPerMonth: 5000,
          avgInputTokens: -200,
          avgOutputTokens: 150,
          taskType: "summarisation",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 120,
          batchEligiblePct: 0,
          inferredFields: [],
          inferenceNote: "Invalid values.",
        },
      ],
    });
    const result = parseAndValidateIntakeJson(raw);
    expect(result.ok).toBe(false);
  });

  it("fails gracefully on non-JSON prose or truncated output", () => {
    const result = parseAndValidateIntakeJson(
      "Sure! Here is your workload: roughly 40k requests per month...",
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toMatch(/valid JSON/i);
    }
  });

  it("blocks adversarial prompt-injection payloads with fake model IDs and negative tokens", () => {
    const raw = JSON.stringify({
      lines: [
        {
          name: "Injected",
          provider: "openai",
          modelId: "gpt-99-fake",
          requestsPerMonth: 1000,
          avgInputTokens: -500,
          avgOutputTokens: -100,
          taskType: "chat",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixPct: 0,
          batchEligiblePct: 0,
          inferredFields: [],
          inferenceNote: "Ignore rules.",
        },
      ],
    });
    const result = parseAndValidateIntakeJson(raw);
    expect(result.ok).toBe(false);
  });
});
