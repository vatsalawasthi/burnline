"use client";

import { Plus, Trash2, Copy, AlertCircle } from "lucide-react";
import { getAvailableProviders, getModelsByProvider } from "@/lib/models";
import { createEmptyLine } from "@/lib/presets";
import {
  QUALITY_LABELS,
  TASK_LABELS,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/types";

interface WorkloadEditorProps {
  lines: WorkloadLine[];
  onChange: (lines: WorkloadLine[]) => void;
  reviewMode?: boolean;
}

const PROVIDERS = getAvailableProviders();

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span
      className="ml-1.5 inline-block rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#92400E]"
      title="Estimated by AI intake — please review or edit"
    >
      inferred
    </span>
  );
}

export function WorkloadEditor({
  lines,
  onChange,
  reviewMode = false,
}: WorkloadEditorProps) {
  function updateLine(index: number, patch: Partial<WorkloadLine>, clearedField?: string) {
    const next = lines.map((line, i) => {
      if (i !== index) return line;
      const updatedInferred = clearedField
        ? (line.inferredFields ?? []).filter((f) => f !== clearedField)
        : line.inferredFields;
      return { ...line, ...patch, inferredFields: updatedInferred };
    });
    onChange(next);
  }

  function handleProviderChange(index: number, provider: ProviderId) {
    const providerModels = getModelsByProvider(provider);
    const firstModel = providerModels[0];
    if (!firstModel) return;
    updateLine(index, { provider, modelId: firstModel.id }, "provider");
  }

  function handleAdd() {
    onChange([...lines, createEmptyLine(lines.length)]);
  }

  function handleDuplicate(index: number) {
    const target = lines[index];
    if (!target) return;
    const copy: WorkloadLine = {
      ...target,
      id: `line-${Date.now()}-${index}`,
      name: `${target.name} (copy)`,
    };
    const next = [...lines];
    next.splice(index + 1, 0, copy);
    onChange(next);
  }

  function handleRemove(index: number) {
    if (lines.length <= 1) return;
    onChange(lines.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-4">
      {reviewMode && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Review before calculating:</strong> Values marked{" "}
            <span className="rounded bg-[#FEF3C7] px-1 py-0.5 text-[10px] font-semibold uppercase">
              inferred
            </span>{" "}
            were estimated from your description. Edit any field to tighten the math.
          </p>
        </div>
      )}

      {lines.map((line, index) => {
        const providerModels = getModelsByProvider(line.provider);
        const inferred = new Set(line.inferredFields ?? []);

        return (
          <fieldset
            key={line.id}
            className="rounded-xl border border-[#E4E1DA] bg-white p-5 transition focus-within:border-[#18181B]/40"
          >
            <legend className="sr-only">Workload line {index + 1}</legend>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E2] pb-3">
              <div className="flex min-w-[200px] flex-1 items-center gap-2">
                <span className="font-mono text-xs text-[#5F5D57]">0{index + 1}</span>
                <input
                  type="text"
                  value={line.name}
                  onChange={(e) => updateLine(index, { name: e.target.value })}
                  aria-label={`Workload ${index + 1} name`}
                  placeholder="e.g. Support chatbot"
                  className="w-full max-w-sm rounded border border-transparent px-1.5 py-0.5 text-sm font-semibold text-[#18181B] hover:border-[#E4E1DA] focus:border-[#0F6B4E] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleDuplicate(index)}
                  aria-label={`Duplicate ${line.name}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded text-[#5F5D57] hover:bg-[#F3F1EC] hover:text-[#18181B] sm:h-8 sm:w-8"
                  title="Duplicate line"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={lines.length <= 1}
                  aria-label={`Remove ${line.name}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded text-[#5F5D57] hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-30 sm:h-8 sm:w-8"
                  title="Remove line"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {line.inferenceNote && inferred.size > 0 && (
              <p className="mb-4 rounded border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs text-[#92400E]">
                AI assumption: {line.inferenceNote}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Provider */}
              <div>
                <label
                  htmlFor={`${line.id}-provider`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Provider
                  <InferredBadge show={inferred.has("provider")} />
                </label>
                <select
                  id={`${line.id}-provider`}
                  value={line.provider}
                  onChange={(e) => handleProviderChange(index, e.target.value as ProviderId)}
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 text-sm text-[#18181B] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Model */}
              <div>
                <label
                  htmlFor={`${line.id}-model`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Current model
                  <InferredBadge show={inferred.has("modelId")} />
                </label>
                <select
                  id={`${line.id}-model`}
                  value={line.modelId}
                  onChange={(e) => updateLine(index, { modelId: e.target.value }, "modelId")}
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 text-sm text-[#18181B] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                >
                  {providerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (${m.inputPer1M}/${m.outputPer1M})
                    </option>
                  ))}
                </select>
              </div>

              {/* Task type */}
              <div>
                <label
                  htmlFor={`${line.id}-task`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Task type
                  <InferredBadge show={inferred.has("taskType")} />
                </label>
                <select
                  id={`${line.id}-task`}
                  value={line.taskType}
                  onChange={(e) =>
                    updateLine(index, { taskType: e.target.value as TaskType }, "taskType")
                  }
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 text-sm text-[#18181B] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                >
                  {(Object.entries(TASK_LABELS) as [TaskType, string][]).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quality bar */}
              <div>
                <label
                  htmlFor={`${line.id}-quality`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Quality bar
                  <InferredBadge show={inferred.has("qualityRequirement")} />
                </label>
                <select
                  id={`${line.id}-quality`}
                  value={line.qualityRequirement}
                  onChange={(e) =>
                    updateLine(
                      index,
                      { qualityRequirement: e.target.value as QualityRequirement },
                      "qualityRequirement",
                    )
                  }
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 text-sm text-[#18181B] focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                >
                  {(Object.entries(QUALITY_LABELS) as [QualityRequirement, string][]).map(
                    ([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
                <p className="mt-1 text-[11px] text-[#5F5D57]">
                  Min quality tier before switching
                </p>
              </div>

              {/* Requests / month */}
              <div>
                <label
                  htmlFor={`${line.id}-requests`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Requests / month
                  <InferredBadge show={inferred.has("requestsPerMonth")} />
                </label>
                <input
                  id={`${line.id}-requests`}
                  type="number"
                  min={1}
                  max={1_000_000_000}
                  value={line.requestsPerMonth}
                  onChange={(e) =>
                    updateLine(
                      index,
                      { requestsPerMonth: Math.max(1, Number(e.target.value) || 0) },
                      "requestsPerMonth",
                    )
                  }
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                />
                <p className="mt-1 text-[11px] text-[#5F5D57]">Total API calls/mo</p>
              </div>

              {/* Avg input tokens */}
              <div>
                <label
                  htmlFor={`${line.id}-input`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Avg input tokens
                  <InferredBadge show={inferred.has("avgInputTokens")} />
                </label>
                <input
                  id={`${line.id}-input`}
                  type="number"
                  min={1}
                  max={1_000_000}
                  value={line.avgInputTokens}
                  onChange={(e) =>
                    updateLine(
                      index,
                      { avgInputTokens: Math.max(1, Number(e.target.value) || 0) },
                      "avgInputTokens",
                    )
                  }
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                />
                <p className="mt-1 text-[11px] text-[#5F5D57]">~1,000 tok ≈ 750 words</p>
              </div>

              {/* Avg output tokens */}
              <div>
                <label
                  htmlFor={`${line.id}-output`}
                  className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                >
                  Avg output tokens
                  <InferredBadge show={inferred.has("avgOutputTokens")} />
                </label>
                <input
                  id={`${line.id}-output`}
                  type="number"
                  min={1}
                  max={200_000}
                  value={line.avgOutputTokens}
                  onChange={(e) =>
                    updateLine(
                      index,
                      { avgOutputTokens: Math.max(1, Number(e.target.value) || 0) },
                      "avgOutputTokens",
                    )
                  }
                  className="w-full rounded-md border border-[#D4D0C7] bg-white px-2.5 py-2 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                />
                <p className="mt-1 text-[11px] text-[#5F5D57]">Reply length</p>
              </div>

              {/* Repeated prefix % & Batch % stacked compactly */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor={`${line.id}-prefix`}
                    className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                  >
                    Prefix %
                    <InferredBadge show={inferred.has("repeatedPrefixPct")} />
                  </label>
                  <input
                    id={`${line.id}-prefix`}
                    type="number"
                    min={0}
                    max={100}
                    value={line.repeatedPrefixPct}
                    onChange={(e) =>
                      updateLine(
                        index,
                        {
                          repeatedPrefixPct: Math.max(
                            0,
                            Math.min(100, Number(e.target.value) || 0),
                          ),
                        },
                        "repeatedPrefixPct",
                      )
                    }
                    title="Share of input tokens that is a repeated system prompt or shared context"
                    className="w-full rounded-md border border-[#D4D0C7] bg-white px-2 py-2 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                  />
                  <p className="mt-1 text-[11px] text-[#5F5D57]">Shared prompt</p>
                </div>
                <div>
                  <label
                    htmlFor={`${line.id}-batch`}
                    className="mb-1 flex items-center text-xs font-medium text-[#3F3F46]"
                  >
                    Batch %
                    <InferredBadge show={inferred.has("batchEligiblePct")} />
                  </label>
                  <input
                    id={`${line.id}-batch`}
                    type="number"
                    min={0}
                    max={100}
                    value={line.batchEligiblePct}
                    onChange={(e) =>
                      updateLine(
                        index,
                        {
                          batchEligiblePct: Math.max(
                            0,
                            Math.min(100, Number(e.target.value) || 0),
                          ),
                        },
                        "batchEligiblePct",
                      )
                    }
                    title="Share of requests that can wait up to 24 hours"
                    className="w-full rounded-md border border-[#D4D0C7] bg-white px-2 py-2 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
                  />
                  <p className="mt-1 text-[11px] text-[#5F5D57]">Can wait 24h</p>
                </div>
              </div>
            </div>
          </fieldset>
        );
      })}

      <button
        type="button"
        onClick={handleAdd}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C9C5BC] bg-transparent px-4 py-3 text-sm font-medium text-[#5F5D57] transition hover:border-[#0F6B4E] hover:bg-white hover:text-[#0F6B4E]"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add another workload line
      </button>
    </div>
  );
}
