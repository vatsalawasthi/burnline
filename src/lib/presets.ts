import type { WorkloadLine } from "./types";

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "line-support-bot",
    name: "Customer support bot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 45_000,
    avgInputTokens: 2_800,
    avgOutputTokens: 450,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 65,
    batchEligiblePct: 0,
  },
  {
    id: "line-ticket-tagger",
    name: "Nightly ticket classifier",
    provider: "anthropic",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 900,
    avgOutputTokens: 80,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 40,
    batchEligiblePct: 100,
  },
];

export const PRESETS: {
  id: string;
  label: string;
  description: string;
  lines: WorkloadLine[];
}[] = [
  {
    id: "saas-support",
    label: "Support bot + ticket tagger",
    description: "Classic over-provisioned SaaS stack (~$3.5k+/mo baseline)",
    lines: DEFAULT_WORKLOAD_LINES,
  },
  {
    id: "coding-agent",
    label: "Coding agent + PR summariser",
    description: "Heavy frontier usage with long system prompts",
    lines: [
      {
        id: "preset-coder",
        name: "Code review agent",
        provider: "anthropic",
        modelId: "claude-fable-5-2",
        requestsPerMonth: 18_000,
        avgInputTokens: 6_500,
        avgOutputTokens: 900,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 55,
        batchEligiblePct: 20,
      },
      {
        id: "preset-pr-sum",
        name: "PR changelog digests",
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 30_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 350,
        taskType: "summarisation",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 35,
        batchEligiblePct: 80,
      },
    ],
  },
  {
    id: "already-lean",
    label: "Already-lean indie app",
    description: "Shows honest <$50/mo mode (no fake savings)",
    lines: [
      {
        id: "preset-lean",
        name: "Webhook email sorter",
        provider: "mistral",
        modelId: "mistral-5-nano",
        requestsPerMonth: 25_000,
        avgInputTokens: 600,
        avgOutputTokens: 60,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 20,
        batchEligiblePct: 0,
      },
    ],
  },
];

export const SAMPLE_PLAIN_ENGLISH =
  "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.";

export function createEmptyLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    name: `Workload ${index + 1}`,
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 30,
    batchEligiblePct: 0,
  };
}
