import { INTAKE_SYSTEM_PROMPT, buildIntakeUserPrompt } from "./intake-prompt";
import { MODEL_BY_ID } from "./models";
import { intakeResponseSchema, type ValidatedIntakeResponse } from "./schemas";

export type IntakeErrorCode =
  | "DISABLED"
  | "NO_API_KEY"
  | "TIMEOUT"
  | "UPSTREAM_ERROR"
  | "INVALID_OUTPUT";

export interface IntakeCallSuccess {
  ok: true;
  data: ValidatedIntakeResponse;
  provider: string;
  model: string;
  estimatedCostUsd: number;
}

export interface IntakeCallFailure {
  ok: false;
  code: IntakeErrorCode;
  message: string;
  estimatedCostUsd: number;
}

export type IntakeCallResult = IntakeCallSuccess | IntakeCallFailure;

const DEFAULT_TIMEOUT_MS = 8_000;

/**
 * Rough upper-bound cost estimate reserved before calling the LLM so a surge
 * cannot overshoot the $5/day hard spend cap.
 */
export function estimateMaxIntakeCostUsd(inputChars: number, modelId: string): number {
  const model = MODEL_BY_ID[modelId];
  const estInputTokens = Math.ceil((inputChars + INTAKE_SYSTEM_PROMPT.length) / 3.5);
  const estOutputTokens = 1_000;
  const inRate = model ? model.inputPer1M : 0.5;
  const outRate = model ? model.outputPer1M : 2.5;
  return (estInputTokens / 1_000_000) * inRate + (estOutputTokens / 1_000_000) * outRate;
}

/**
 * Extracts and validates JSON strictly against Zod. Exposed as a pure helper
 * so unit tests can verify malformed / hallucinated LLM outputs directly.
 */
export function parseAndValidateIntakeJson(rawText: string):
  | { ok: true; data: ValidatedIntakeResponse }
  | { ok: false; reason: string } {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, reason: "Model response was not valid JSON." };
  }

  const result = intakeResponseSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      ok: false,
      reason: firstIssue
        ? `Invalid field "${firstIssue.path.join(".")}": ${firstIssue.message}`
        : "Model response did not match expected schema.",
    };
  }

  return { ok: true, data: result.data };
}

function getEnvConfig() {
  const disabled = process.env.INTAKE_LLM_DISABLED === "true";
  const provider = (process.env.INTAKE_LLM_PROVIDER ?? "openai").toLowerCase();
  const timeoutMs = Number(process.env.LLM_REQUEST_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);

  if (provider === "anthropic") {
    return {
      disabled,
      provider: "anthropic",
      model: process.env.INTAKE_LLM_MODEL ?? "claude-haiku-5-5",
      apiKey: process.env.ANTHROPIC_API_KEY ?? "",
      timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS,
    };
  }

  if (provider === "gemini") {
    return {
      disabled,
      provider: "gemini",
      model: process.env.INTAKE_LLM_MODEL ?? "gemini-3.5-flash-lite",
      apiKey: process.env.GEMINI_API_KEY ?? "",
      timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS,
    };
  }

  return {
    disabled,
    provider: "openai",
    model: process.env.INTAKE_LLM_MODEL ?? "gpt-6-luna",
    apiKey: process.env.OPENAI_API_KEY ?? "",
    timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS,
  };
}

export async function runPlainEnglishIntake(description: string): Promise<IntakeCallResult> {
  const cfg = getEnvConfig();
  if (cfg.disabled) {
    return {
      ok: false,
      code: "DISABLED",
      message: "Plain-English AI intake is currently turned off. Please fill in the manual form below.",
      estimatedCostUsd: 0,
    };
  }

  if (!cfg.apiKey) {
    return {
      ok: false,
      code: "NO_API_KEY",
      message: "AI intake is not configured on this server. Use the manual workload form below — all cost math works identically.",
      estimatedCostUsd: 0,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  const maxReservedCost = estimateMaxIntakeCostUsd(description.length, cfg.model);

  try {
    let rawText = "";
    let actualCost = maxReservedCost;

    if (cfg.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          temperature: 0,
          max_tokens: 1000,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: INTAKE_SYSTEM_PROMPT },
            { role: "user", content: buildIntakeUserPrompt(description) },
          ],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[burnline:intake:upstream]", cfg.provider, cfg.model, res.status, errText.slice(0, 300));
        return {
          ok: false,
          code: "UPSTREAM_ERROR",
          message: "The AI parser couldn't process that right now. Please enter your workload manually below.",
          estimatedCostUsd: 0,
        };
      }

      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      rawText = json.choices?.[0]?.message?.content ?? "";
      const spec = MODEL_BY_ID[cfg.model];
      if (json.usage && spec) {
        actualCost =
          ((json.usage.prompt_tokens ?? 0) / 1_000_000) * spec.inputPer1M +
          ((json.usage.completion_tokens ?? 0) / 1_000_000) * spec.outputPer1M;
      }
    } else if (cfg.provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": cfg.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: cfg.model,
          max_tokens: 1000,
          temperature: 0,
          system: INTAKE_SYSTEM_PROMPT,
          messages: [{ role: "user", content: buildIntakeUserPrompt(description) }],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[burnline:intake:upstream]", cfg.provider, cfg.model, res.status, errText.slice(0, 300));
        return {
          ok: false,
          code: "UPSTREAM_ERROR",
          message: "The AI parser couldn't process that right now. Please enter your workload manually below.",
          estimatedCostUsd: 0,
        };
      }

      const json = (await res.json()) as {
        content?: { type: string; text?: string }[];
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      rawText = json.content?.find((b) => b.type === "text")?.text ?? "";
      const spec = MODEL_BY_ID[cfg.model];
      if (json.usage && spec) {
        actualCost =
          ((json.usage.input_tokens ?? 0) / 1_000_000) * spec.inputPer1M +
          ((json.usage.output_tokens ?? 0) / 1_000_000) * spec.outputPer1M;
      }
    } else {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
      const payload = JSON.stringify({
        systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
        contents: [{ parts: [{ text: buildIntakeUserPrompt(description) }] }],
        generationConfig: {
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
        },
      });
      const headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": cfg.apiKey,
      };
      let res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: payload,
        signal: controller.signal,
      });
      // Retry once on transient overload (503) before falling back to manual form.
      if (res.status === 503) {
        await new Promise((r) => setTimeout(r, 400));
        res = await fetch(endpoint, {
          method: "POST",
          headers,
          body: payload,
          signal: controller.signal,
        });
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[burnline:intake:upstream]", cfg.provider, cfg.model, res.status, errText.slice(0, 300));
        return {
          ok: false,
          code: "UPSTREAM_ERROR",
          message: "The AI parser couldn't process that right now. Please enter your workload manually below.",
          estimatedCostUsd: 0,
        };
      }

      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const spec = MODEL_BY_ID[cfg.model];
      if (json.usageMetadata && spec) {
        actualCost =
          ((json.usageMetadata.promptTokenCount ?? 0) / 1_000_000) * spec.inputPer1M +
          ((json.usageMetadata.candidatesTokenCount ?? 0) / 1_000_000) * spec.outputPer1M;
      }
    }

    const validated = parseAndValidateIntakeJson(rawText);
    if (!validated.ok) {
      return {
        ok: false,
        code: "INVALID_OUTPUT",
        message: "The AI returned an incomplete breakdown, so we switched to the manual form. Fill in your numbers below.",
        estimatedCostUsd: actualCost,
      };
    }

    return {
      ok: true,
      data: validated.data,
      provider: cfg.provider,
      model: cfg.model,
      estimatedCostUsd: actualCost,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      code: isAbort ? "TIMEOUT" : "UPSTREAM_ERROR",
      message: isAbort
        ? "The AI parser timed out after 8 seconds. Please use the manual form below."
        : "Unable to reach the AI parser right now. Please use the manual form below.",
      estimatedCostUsd: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}
