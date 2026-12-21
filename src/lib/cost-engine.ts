import { MODEL_BY_ID, MODELS } from "./models";
import {
  RANK_LABELS,
  ROUTING_EASY_SHARE,
  type AuditResult,
  type LeverToggles,
  type LineAuditResult,
  type ModelOption,
  type ModelSpec,
  type QualityRank,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "./types";

export const METERLINE_DISCOUNT_PCT = 20;
export const DEFAULT_LEVER_TOGGLES: LeverToggles = {
  downgrade: true,
  routing: true,
  caching: true,
  batch: true,
};

/**
 * Conservative fraction of repeated prefix tokens assumed to pay a cache-write
 * penalty (TTL misses / cold starts) rather than a cache-read hit.
 */
const CACHE_WRITE_MISS_SHARE = 0.05;

export const LEVER_ORDER_EXPLANATION = [
  "1. Baseline: Standard uncached list prices on your current model × monthly requests.",
  "2. Model downgrade: Moves 100% of eligible lines to the cheapest model meeting your task quality bar.",
  "3. Routing: Shifts only the easy share of traffic from the post-downgrade model to the cheapest eligible model (skips if already smallest).",
  "4. Prompt caching: Applies the target model's real cache read/write rates only to post-downgrade, post-routing tokens above its minimum prefix threshold.",
  "5. Batch / off-peak: Applies each target model's async discount (or DeepSeek off-peak rate) to the already-cached cost on batch-eligible requests.",
  "6. Meterline (optional add-on): Flat 20% committed-use assumption applied strictly on top of the remaining spend.",
];

export function requiredRankFor(requirement: QualityRequirement): QualityRank {
  switch (requirement) {
    case "must_stay_frontier":
      return 3;
    case "good_enough":
      return 2;
    case "cheapest_that_works":
      return 1;
  }
}

export function computeRawMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

/**
 * Computes effective monthly input cost delta from prompt caching on a given
 * volume of requests. Returns 0 if the target model has no prompt caching or
 * if the repeated prefix is shorter than the provider's minimum cache length.
 */
export function computeCachingSavingsForModel(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixPct: number,
): { savings: number; note: string } {
  if (requestsPerMonth <= 0 || repeatedPrefixPct <= 0) {
    return { savings: 0, note: "No repeated prefix configured." };
  }
  if (model.cacheReadPer1M === null) {
    return {
      savings: 0,
      note: `${model.name} does not offer prompt caching on ${model.providerLabel}.`,
    };
  }
  const prefixTokens = avgInputTokens * (repeatedPrefixPct / 100);
  if (prefixTokens < model.minCacheTokens) {
    return {
      savings: 0,
      note: `Repeated prefix (~${Math.round(prefixTokens)} tok) is below ${model.name}'s ${model.minCacheTokens}-token cache threshold.`,
    };
  }

  const cachedTokensM = (requestsPerMonth * prefixTokens) / 1_000_000;
  const basePrefixCost = cachedTokensM * model.inputPer1M;

  // Amortize a conservative 5% cold-start / TTL expiration write penalty when
  // the provider charges an explicit cache write rate.
  const writeRate = model.cacheWritePer1M ?? model.inputPer1M;
  const effectivePrefixCost =
    cachedTokensM *
    ((1 - CACHE_WRITE_MISS_SHARE) * model.cacheReadPer1M +
      CACHE_WRITE_MISS_SHARE * writeRate);

  const rawSavings = Math.max(0, basePrefixCost - effectivePrefixCost);
  const note =
    model.cacheWritePer1M !== null
      ? `Caches ${Math.round(prefixTokens)} prefix tok/req at $${model.cacheReadPer1M}/1M read (assumes 5% write misses at $${model.cacheWritePer1M}/1M).`
      : `Implicit/auto prefix cache at $${model.cacheReadPer1M}/1M read (assumes 5% cold misses at list rate).`;

  return { savings: rawSavings, note };
}

function selectCheapestModelForRank(
  taskType: TaskType,
  minRank: QualityRank,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): ModelSpec {
  const eligible = MODELS.filter((m) => m.taskRanks[taskType] >= minRank);
  const pool = eligible.length > 0 ? eligible : MODELS;
  return [...pool].sort(
    (a, b) =>
      computeRawMonthlyCost(a, requestsPerMonth, avgInputTokens, avgOutputTokens) -
      computeRawMonthlyCost(b, requestsPerMonth, avgInputTokens, avgOutputTokens),
  )[0]!;
}

/**
 * Computes optimised monthly cost for a single candidate model given a line's
 * caching & batch parameters (used consistently for Top 3 option comparison).
 */
function computeCandidateWithLevers(
  model: ModelSpec,
  line: WorkloadLine,
  enabledLevers: LeverToggles,
): number {
  const raw = computeRawMonthlyCost(
    model,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const cacheSavings = enabledLevers.caching
    ? computeCachingSavingsForModel(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.repeatedPrefixPct,
      ).savings
    : 0;
  const afterCache = Math.max(0, raw - cacheSavings);
  const batchSavings =
    enabledLevers.batch && model.batchDiscount > 0 && line.batchEligiblePct > 0
      ? afterCache * (line.batchEligiblePct / 100) * model.batchDiscount
      : 0;
  return Math.max(0, afterCache - batchSavings);
}

export function calculateLineAudit(
  line: WorkloadLine,
  enabledLevers: LeverToggles = DEFAULT_LEVER_TOGGLES,
): LineAuditResult {
  const currentModel = MODEL_BY_ID[line.modelId];
  if (!currentModel) {
    throw new Error(`Unknown model ID in workload line: ${line.modelId}`);
  }

  const baselineMonthlyCost = computeRawMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  // ---- Step 2: Model Downgrade ----
  // Never recommend a downgrade that is *more expensive* than the user's current
  // model. If current is already cheaper than or equal to the best qualifying
  // alternative, keep the current model and claim $0 downgrade savings.
  const minRank = requiredRankFor(line.qualityRequirement);
  const cheapestForQuality = selectCheapestModelForRank(
    line.taskType,
    minRank,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const cheapestForQualityCost = computeRawMonthlyCost(
    cheapestForQuality,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  const shouldDowngrade =
    enabledLevers.downgrade &&
    cheapestForQuality.id !== currentModel.id &&
    cheapestForQualityCost < baselineMonthlyCost - 0.01;

  const primaryTargetModel = shouldDowngrade ? cheapestForQuality : currentModel;
  const costAfterDowngrade = shouldDowngrade
    ? cheapestForQualityCost
    : baselineMonthlyCost;
  const downgradeSavings = Math.max(0, baselineMonthlyCost - costAfterDowngrade);

  // ---- Step 3: Routing (only on remaining traffic, never double-counted) ----
  const routingConfig = ROUTING_EASY_SHARE[line.taskType];
  const cheapestOverall = selectCheapestModelForRank(
    line.taskType,
    1,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const cheapestOverallCost = computeRawMonthlyCost(
    cheapestOverall,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  const canRoute =
    enabledLevers.routing &&
    primaryTargetModel.id !== cheapestOverall.id &&
    cheapestOverallCost < costAfterDowngrade - 0.01;

  const easyShare = canRoute ? routingConfig.share : 0;
  const hardShare = 1 - easyShare;
  const easyRouteModel = canRoute ? cheapestOverall : null;

  const costAfterRouting = canRoute
    ? costAfterDowngrade * hardShare + cheapestOverallCost * easyShare
    : costAfterDowngrade;
  const routingSavings = Math.max(0, costAfterDowngrade - costAfterRouting);
  const routingNote = canRoute
    ? `Routes ${Math.round(easyShare * 100)}% of easy requests to ${cheapestOverall.name}; ${Math.round(hardShare * 100)}% stay on ${primaryTargetModel.name}. ${routingConfig.reason}`
    : !enabledLevers.routing
      ? "Routing lever toggled off."
      : `${primaryTargetModel.name} is already at or below the cheapest alternative for this task, so routing adds $0.`;

  // ---- Step 4: Prompt Caching (on post-downgrade, post-routing models ONLY) ----
  let cachingSavings = 0;
  let cachingNote = "Prompt caching lever toggled off.";
  if (enabledLevers.caching) {
    const hardCache = computeCachingSavingsForModel(
      primaryTargetModel,
      line.requestsPerMonth * hardShare,
      line.avgInputTokens,
      line.repeatedPrefixPct,
    );
    const easyCache =
      canRoute && easyRouteModel
        ? computeCachingSavingsForModel(
            easyRouteModel,
            line.requestsPerMonth * easyShare,
            line.avgInputTokens,
            line.repeatedPrefixPct,
          )
        : { savings: 0, note: "" };

    cachingSavings = Math.min(costAfterRouting, hardCache.savings + easyCache.savings);
    cachingNote =
      canRoute && easyRouteModel && easyCache.savings > 0
        ? `Primary (${primaryTargetModel.name}): ${hardCache.note} Easy route (${easyRouteModel.name}): ${easyCache.note}`
        : hardCache.note;
  }

  const costAfterCaching = Math.max(0, costAfterRouting - cachingSavings);

  // ---- Step 5: Batch / Off-peak (multiplied on post-cache cost) ----
  let batchSavings = 0;
  let batchNote = "Batch / off-peak lever toggled off.";
  if (enabledLevers.batch && line.batchEligiblePct > 0) {
    const batchFraction = line.batchEligiblePct / 100;
    const hardAfterCache = Math.max(
      0,
      costAfterDowngrade * hardShare -
        (enabledLevers.caching
          ? computeCachingSavingsForModel(
              primaryTargetModel,
              line.requestsPerMonth * hardShare,
              line.avgInputTokens,
              line.repeatedPrefixPct,
            ).savings
          : 0),
    );
    const easyAfterCache =
      canRoute && easyRouteModel
        ? Math.max(
            0,
            cheapestOverallCost * easyShare -
              (enabledLevers.caching
                ? computeCachingSavingsForModel(
                    easyRouteModel,
                    line.requestsPerMonth * easyShare,
                    line.avgInputTokens,
                    line.repeatedPrefixPct,
                  ).savings
                : 0),
          )
        : 0;

    batchSavings =
      hardAfterCache * batchFraction * primaryTargetModel.batchDiscount +
      easyAfterCache * batchFraction * (easyRouteModel?.batchDiscount ?? 0);
    batchSavings = Math.min(costAfterCaching, batchSavings);

    if (batchSavings > 0) {
      batchNote =
        primaryTargetModel.batchLabel === "Off-peak window"
          ? `Applies ${primaryTargetModel.name}'s 50% off-peak UTC discount to ${line.batchEligiblePct}% of requests (after caching).`
          : `Applies ${Math.round(primaryTargetModel.batchDiscount * 100)}% ${primaryTargetModel.batchLabel} discount to ${line.batchEligiblePct}% of requests (after caching).`;
    } else if (primaryTargetModel.batchDiscount === 0) {
      batchNote = `${primaryTargetModel.name} does not offer a Batch API or off-peak discount.`;
    }
  } else if (enabledLevers.batch && line.batchEligiblePct === 0) {
    batchNote = "0% of requests marked as able to wait up to 24 hours.";
  }

  const optimisedMonthlyCost = Math.max(0, costAfterCaching - batchSavings);
  const totalSelfServe = Math.max(0, baselineMonthlyCost - optimisedMonthlyCost);

  // ---- Step 6: Meterline flat 20% committed capacity on remaining spend ----
  const meterlineAdditional =
    optimisedMonthlyCost * (METERLINE_DISCOUNT_PCT / 100);
  const meterlineMonthlyCost = Math.max(
    0,
    optimisedMonthlyCost - meterlineAdditional,
  );

  // ---- Top 3 model options comparison ----
  const rankedCandidates = MODELS.filter(
    (m) => m.taskRanks[line.taskType] >= minRank || m.id === currentModel.id,
  )
    .map<ModelOption>((model) => {
      const listCost = computeRawMonthlyCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      );
      const leveragedCost = computeCandidateWithLevers(model, line, enabledLevers);
      return {
        model,
        monthlyCostAtList: listCost,
        monthlyCostWithLevers: leveragedCost,
        savingsVsCurrent: Math.max(0, baselineMonthlyCost - leveragedCost),
        qualityRank: model.taskRanks[line.taskType],
        qualityLabel: RANK_LABELS[model.taskRanks[line.taskType]],
        tradeoff: model.tradeoffNote,
        isCurrent: model.id === currentModel.id,
        isRecommended: model.id === primaryTargetModel.id,
      };
    })
    .sort((a, b) => a.monthlyCostWithLevers - b.monthlyCostWithLevers);

  const topOptions: ModelOption[] = rankedCandidates.slice(0, 3);
  if (!topOptions.some((o) => o.isCurrent)) {
    const currentOpt = rankedCandidates.find((o) => o.isCurrent);
    if (currentOpt && topOptions.length >= 3) {
      topOptions[2] = currentOpt;
    } else if (currentOpt) {
      topOptions.push(currentOpt);
    }
  }

  const oneSentenceReason = buildOneSentenceReason({
    currentModel,
    primaryTargetModel,
    easyRouteModel,
    easyShare,
    downgradeSavings,
    routingSavings,
    cachingSavings,
    batchSavings,
    totalSelfServe,
  });

  return {
    lineId: line.id,
    lineName: line.name,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    currentModel,
    primaryTargetModel,
    easyRouteModel,
    routingEasySharePct: Math.round(easyShare * 100),
    baselineMonthlyCost,
    optimisedMonthlyCost,
    meterlineMonthlyCost,
    levers: {
      downgrade: downgradeSavings,
      routing: routingSavings,
      caching: cachingSavings,
      batch: batchSavings,
      totalSelfServe,
      meterlineAdditional,
    },
    oneSentenceReason,
    topOptions,
    cachingNote,
    batchNote,
    routingNote,
  };
}

function buildOneSentenceReason(args: {
  currentModel: ModelSpec;
  primaryTargetModel: ModelSpec;
  easyRouteModel: ModelSpec | null;
  easyShare: number;
  downgradeSavings: number;
  routingSavings: number;
  cachingSavings: number;
  batchSavings: number;
  totalSelfServe: number;
}): string {
  const {
    currentModel,
    primaryTargetModel,
    easyRouteModel,
    easyShare,
    downgradeSavings,
    routingSavings,
    cachingSavings,
    batchSavings,
    totalSelfServe,
  } = args;

  if (totalSelfServe < 1) {
    return `${currentModel.name} is already the leanest fit for this quality bar and traffic shape — no fake savings added.`;
  }

  const parts: string[] = [];
  if (downgradeSavings > 0.5 && primaryTargetModel.id !== currentModel.id) {
    parts.push(`switching to ${primaryTargetModel.name}`);
  }
  if (routingSavings > 0.5 && easyRouteModel) {
    parts.push(`routing ${Math.round(easyShare * 100)}% of easy traffic to ${easyRouteModel.name}`);
  }
  if (cachingSavings > 0.5) {
    parts.push("caching the repeated prefix");
  }
  if (batchSavings > 0.5) {
    parts.push(
      primaryTargetModel.batchLabel === "Off-peak window"
        ? "scheduling eligible runs off-peak"
        : "batching 24h-tolerant traffic",
    );
  }

  if (parts.length === 0) {
    return `Small efficiency gains available on ${primaryTargetModel.name} without lowering your quality tier.`;
  }

  const actionText =
    parts.length === 1
      ? parts[0]!
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

  return `Most savings come from ${actionText}, while keeping your stated quality bar intact.`;
}

export function calculateAudit(
  workloadLines: WorkloadLine[],
  enabledLevers: LeverToggles = DEFAULT_LEVER_TOGGLES,
): AuditResult {
  const lines = workloadLines.map((line) => calculateLineAudit(line, enabledLevers));

  const currentMonthlySpend = lines.reduce((sum, l) => sum + l.baselineMonthlyCost, 0);
  const optimisedMonthlySpend = lines.reduce(
    (sum, l) => sum + l.optimisedMonthlyCost,
    0,
  );
  const downgrade = lines.reduce((sum, l) => sum + l.levers.downgrade, 0);
  const routing = lines.reduce((sum, l) => sum + l.levers.routing, 0);
  const caching = lines.reduce((sum, l) => sum + l.levers.caching, 0);
  const batch = lines.reduce((sum, l) => sum + l.levers.batch, 0);
  const meterlineAdditionalMonthlySavings = lines.reduce(
    (sum, l) => sum + l.levers.meterlineAdditional,
    0,
  );

  const monthlySavings = Math.max(0, currentMonthlySpend - optimisedMonthlySpend);
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    currentMonthlySpend > 0 ? (monthlySavings / currentMonthlySpend) * 100 : 0;
  const meterlineMonthlySpend = Math.max(
    0,
    optimisedMonthlySpend - meterlineAdditionalMonthlySavings,
  );
  const totalAnnualSavingsWithMeterline =
    (monthlySavings + meterlineAdditionalMonthlySavings) * 12;

  const savingsBand: AuditResult["savingsBand"] =
    monthlySavings >= 1000
      ? "high"
      : monthlySavings < 50
        ? "minimal"
        : "moderate";

  return {
    currentMonthlySpend,
    optimisedMonthlySpend,
    monthlySavings,
    annualSavings,
    savingsPct,
    meterlineDiscountPct: METERLINE_DISCOUNT_PCT,
    meterlineAdditionalMonthlySavings,
    meterlineMonthlySpend,
    totalAnnualSavingsWithMeterline,
    levers: {
      downgrade,
      routing,
      caching,
      batch,
      totalSelfServe: monthlySavings,
      meterlineAdditional: meterlineAdditionalMonthlySavings,
    },
    enabledLevers,
    lines,
    savingsBand,
    leverOrderExplanation: LEVER_ORDER_EXPLANATION,
  };
}
