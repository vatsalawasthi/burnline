import { z } from "zod";
import { MODEL_BY_ID } from "./models";
import type { ProviderId, QualityRequirement, TaskType } from "./types";

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
  "groq",
] as const satisfies readonly ProviderId[];

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const satisfies readonly TaskType[];

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const satisfies readonly QualityRequirement[];

export const workloadLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    name: z.string().trim().min(1).max(80),
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().min(1).max(80),
    requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
    avgInputTokens: z.number().finite().min(1).max(1_000_000),
    avgOutputTokens: z.number().finite().min(1).max(200_000),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixPct: z.number().finite().min(0).max(100),
    batchEligiblePct: z.number().finite().min(0).max(100),
    inferredFields: z.array(z.string()).optional(),
    inferenceNote: z.string().max(240).optional(),
  })
  .refine((line) => Boolean(MODEL_BY_ID[line.modelId]), {
    message: "Unknown model ID",
    path: ["modelId"],
  });

export const leverTogglesSchema = z.object({
  downgrade: z.boolean(),
  routing: z.boolean(),
  caching: z.boolean(),
  batch: z.boolean(),
});

/**
 * Strict schema validated against the plain-English intake LLM JSON response.
 * Any malformed field, negative token count, unknown model ID, or extra junk
 * causes validation to fail cleanly and triggers the manual-form fallback.
 */
export const INTAKE_TRACKABLE_FIELDS = [
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchEligiblePct",
] as const;

export const intakeLineSchema = z.object({
  name: z.string().trim().min(1).max(80),
  provider: z.enum(PROVIDER_IDS),
  modelId: z.string().min(1).max(80).refine((id) => Boolean(MODEL_BY_ID[id]), {
    message: "Model ID must exist in Burnline's verified catalog",
  }),
  requestsPerMonth: z.number().finite().int().min(10).max(500_000_000),
  avgInputTokens: z.number().finite().int().min(10).max(500_000),
  avgOutputTokens: z.number().finite().int().min(5).max(100_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z.number().finite().min(0).max(95),
  batchEligiblePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.enum(INTAKE_TRACKABLE_FIELDS)).max(9),
  inferenceNote: z.string().trim().max(240),
});

export const intakeResponseSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(6),
});

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(12, "Describe your workload in at least a short sentence.")
    .max(1500, "Keep the description under 1,500 characters."),
});

export const leadRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(200),
  companyName: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  monthlySpendBand: z
    .enum(["under_500", "500_2k", "2k_10k", "10k_50k", "over_50k", ""])
    .optional(),
  intent: z.enum(["save_report", "book_call", "price_alert"]),
  workloadLines: z.array(workloadLineSchema).min(1).max(10),
  enabledLevers: leverTogglesSchema,
});

export const createReportRequestSchema = z.object({
  workloadLines: z.array(workloadLineSchema).min(1).max(10),
  enabledLevers: leverTogglesSchema,
});

export type ValidatedIntakeResponse = z.infer<typeof intakeResponseSchema>;
