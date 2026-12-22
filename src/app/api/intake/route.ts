import { NextResponse } from "next/server";
import {
  checkRateLimit,
  extractClientIp,
  hashIp,
  isUnderDailySpendCap,
  trackLlmSpend,
} from "@/lib/abuse";
import { estimateMaxIntakeCostUsd, runPlainEnglishIntake } from "@/lib/intake-llm";
import { intakeRequestSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_REQUEST", message: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = intakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_REQUEST",
        message: parsed.error.issues[0]?.message ?? "Please check your description length.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const rate = await checkRateLimit("intake", ipHash);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message:
          "You've hit the hourly limit for AI parsing (10/hr per IP). Enter your workload in the manual form below — all math still works identically.",
      },
      { status: 429 },
    );
  }

  const activeModel = process.env.INTAKE_LLM_MODEL ?? "gpt-6-luna";
  const estCost = estimateMaxIntakeCostUsd(parsed.data.description.length, activeModel);
  const cap = await isUnderDailySpendCap(estCost);
  if (!cap.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "DAILY_CAP_REACHED",
        message: `Today's $${cap.capUsd.toFixed(2)} AI intake safety budget has been reached. Please use the manual form below — zero impact on your cost calculation.`,
      },
      { status: 429 },
    );
  }

  const outcome = await runPlainEnglishIntake(parsed.data.description);
  if (outcome.estimatedCostUsd > 0) {
    await trackLlmSpend(outcome.estimatedCostUsd);
  }

  if (!outcome.ok) {
    const status =
      outcome.code === "TIMEOUT"
        ? 504
        : outcome.code === "INVALID_OUTPUT"
          ? 422
          : 503;
    return NextResponse.json(
      {
        ok: false,
        code: outcome.code,
        message: outcome.message,
      },
      { status },
    );
  }

  const lines = outcome.data.lines.map((line, index) => ({
    ...line,
    id: `intake-${Date.now()}-${index}`,
  }));

  return NextResponse.json({
    ok: true,
    lines,
    meta: {
      provider: outcome.provider,
      model: outcome.model,
      remainingHourly: rate.remaining,
    },
  });
}
