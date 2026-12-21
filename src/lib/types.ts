export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together"
  | "groq";

export type ModelTier = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

/**
 * Capability rank used per task type:
 * 3 = frontier (handles ambiguous, high-stakes, or long-horizon tasks)
 * 2 = capable (strong everyday production quality)
 * 1 = economy (best for structured, narrow, or easy tasks)
 */
export type QualityRank = 1 | 2 | 3;

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  name: string;
  tier: ModelTier;
  contextWindow: number;
  inputPer1M: number;
  outputPer1M: number;
  /** Read cost for cached repeated prefix tokens (null if unsupported). */
  cacheReadPer1M: number | null;
  /** Write cost for caching prefix tokens (null if auto/implicit or unsupported). */
  cacheWritePer1M: number | null;
  /** Minimum prefix length in tokens before provider applies cache pricing. */
  minCacheTokens: number;
  /** Fractional discount on eligible async traffic (0 if unsupported). */
  batchDiscount: number;
  /** Distinguishes true 24h Batch API from DeepSeek off-peak scheduling. */
  batchLabel: "Batch API" | "Off-peak window" | "None";
  /** Human-readable operational trade-off shown in comparisons. */
  tradeoffNote: string;
  /** Short benchmark/placement citation label. */
  sourceRef: string;
  pricingUrl: string;
  /** Task-specific quality tier used for deterministic downgrade filtering. */
  taskRanks: Record<TaskType, QualityRank>;
}

export interface WorkloadLine {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Share of input tokens that is a repeated prefix (0 to 100). */
  repeatedPrefixPct: number;
  /** Share of requests that can wait up to 24 hours (0 to 100). */
  batchEligiblePct: number;
  /** Optional list of field names inferred by the plain-English intake LLM. */
  inferredFields?: string[];
  /** Optional short rationale returned by intake for inferred numbers. */
  inferenceNote?: string;
}

export interface LeverToggles {
  downgrade: boolean;
  routing: boolean;
  caching: boolean;
  batch: boolean;
}

export interface ModelOption {
  model: ModelSpec;
  monthlyCostAtList: number;
  monthlyCostWithLevers: number;
  savingsVsCurrent: number;
  qualityRank: QualityRank;
  qualityLabel: string;
  tradeoff: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  totalSelfServe: number;
  meterlineAdditional: number;
}

export interface LineAuditResult {
  lineId: string;
  lineName: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  currentModel: ModelSpec;
  primaryTargetModel: ModelSpec;
  easyRouteModel: ModelSpec | null;
  routingEasySharePct: number;
  baselineMonthlyCost: number;
  optimisedMonthlyCost: number;
  meterlineMonthlyCost: number;
  levers: LeverBreakdown;
  oneSentenceReason: string;
  topOptions: ModelOption[];
  cachingNote: string;
  batchNote: string;
  routingNote: string;
}

export interface AuditResult {
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  meterlineDiscountPct: number;
  meterlineAdditionalMonthlySavings: number;
  meterlineMonthlySpend: number;
  totalAnnualSavingsWithMeterline: number;
  levers: LeverBreakdown;
  enabledLevers: LeverToggles;
  lines: LineAuditResult[];
  /** UI messaging mode derived honestly from the savings number. */
  savingsBand: "high" | "moderate" | "minimal";
  leverOrderExplanation: string[];
}

export interface PublicReport {
  slug: string;
  createdAt: string;
  workloadLines: WorkloadLine[];
  result: AuditResult;
  enabledLevers: LeverToggles;
}

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / support",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

export const RANK_LABELS: Record<QualityRank, string> = {
  3: "Frontier",
  2: "Capable",
  1: "Economy",
};

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI (Llama)",
  groq: "Groq (Llama)",
};

/**
 * Conservative share of requests assumed "easy" enough to route to the
 * cheapest eligible model for each task type when primary model > cheapest.
 */
export const ROUTING_EASY_SHARE: Record<TaskType, { share: number; reason: string }> = {
  classification: {
    share: 0.6,
    reason: "Most tagging and extraction inputs match clear label patterns; ambiguous edge cases stay on the primary model.",
  },
  chat: {
    share: 0.35,
    reason: "FAQ, greetings, and simple status queries take ~35% of typical support traffic; nuanced issues stay on the stronger model.",
  },
  rag_qa: {
    share: 0.3,
    reason: "Single-chunk factual lookups resolve cleanly on a small model; multi-doc synthesis stays on the primary model.",
  },
  summarisation: {
    share: 0.25,
    reason: "Short, structured digests rarely need frontier reasoning; dense multi-party threads stay on the primary model.",
  },
  code_generation: {
    share: 0.15,
    reason: "Boilerplate edits, docstrings, and regex tasks are a small share; cross-file logic stays on the stronger model.",
  },
  agentic: {
    share: 0.1,
    reason: "Tool-routing and retry checks are simple, but multi-step planning is error-prone on small models, so only 10% shifts.",
  },
};
