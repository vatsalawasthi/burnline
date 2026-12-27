"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, RotateCcw, Sparkles } from "lucide-react";
import { calculateAudit, DEFAULT_LEVER_TOGGLES } from "@/lib/cost-engine";
import { formatUsd } from "@/lib/format";
import {
  DEFAULT_WORKLOAD_LINES,
  PRESETS,
  SAMPLE_PLAIN_ENGLISH,
} from "@/lib/presets";
import type { LeverToggles, WorkloadLine } from "@/lib/types";
import { ResultsView } from "./results-view";
import { WorkloadEditor } from "./workload-editor";

const STORAGE_KEY = "burnline:workload:v1";
const MAX_INTAKE_CHARS = 1500;

interface StoredState {
  lines: WorkloadLine[];
  description: string;
  levers: LeverToggles;
}

const PRICING_SOURCES_URL =
  "https://github.com/vatsalawasthi/burnline/blob/main/PRICING_SOURCES.md";
const MODEL_TIERS_URL =
  "https://github.com/vatsalawasthi/burnline/blob/main/MODEL_TIERS.md";

const FAQS: { q: string; a: string; link?: { label: string; href: string } }[] = [
  {
    q: "Is my data stored?",
    a: "Form inputs stay in your browser's localStorage until you click Save report or Create public share link. Public share links never include your email or company name. If you use the optional plain-English box, only that text is sent to our server-side Google Gemini parser.",
  },
  {
    q: "How accurate is this?",
    a: "Pricing comes straight from each provider's published per-token page (verified Dec 2026). Real bills can differ slightly with retries, tool overhead, or reasoning tokens — treat this as a defensible order-of-magnitude audit.",
    link: { label: "Inspect PRICING_SOURCES.md →", href: PRICING_SOURCES_URL },
  },
  {
    q: "Do you use AI to calculate the costs?",
    a: "No. An LLM is used only once if you choose the plain-English intake box to pre-fill token guesses, and you review every inferred field first. All cost math and model rankings are 100% deterministic TypeScript.",
  },
  {
    q: "What if I'm already on the cheapest model?",
    a: "We say so honestly. When total savings fall below $50/month, Burnline skips aggressive sales pitches and offers a price-drop alert instead.",
  },
  {
    q: "Why does Meterline offer this for free?",
    a: "Meterline (fictional company for this assignment) sells committed-use API capacity and a routing gateway. Teams who find large savings here are the exact teams that benefit most from going further.",
  },
];

export function AuditApp() {
  const [hydrated, setHydrated] = useState(false);
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);
  const [enabledLevers, setEnabledLevers] = useState<LeverToggles>(DEFAULT_LEVER_TOGGLES);
  const [reviewMode, setReviewMode] = useState(false);
  const [hasCalculated, setHasCalculated] = useState(false);

  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeNotice, setIntakeNotice] = useState<{
    tone: "error" | "info";
    text: string;
  } | null>(null);

  const editorRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Restore saved form state across page reloads.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredState>;
        if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
          setLines(parsed.lines);
        }
        if (typeof parsed.description === "string") {
          setDescription(parsed.description);
        }
        if (parsed.levers) {
          setEnabledLevers({
            downgrade: Boolean(parsed.levers.downgrade),
            routing: Boolean(parsed.levers.routing),
            caching: Boolean(parsed.levers.caching),
            batch: Boolean(parsed.levers.batch),
          });
        }
      }
    } catch {
      // Ignore corrupt localStorage entries cleanly.
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist form state on every change once hydrated.
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredState = { lines, description, levers: enabledLevers };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in private browsing.
    }
  }, [hydrated, lines, description, enabledLevers]);

  const auditResult = useMemo(
    () => calculateAudit(lines, enabledLevers),
    [lines, enabledLevers],
  );

  async function handleParsePlainEnglish() {
    if (description.trim().length < 12) {
      setIntakeNotice({
        tone: "error",
        text: "Write at least a short sentence describing your models and monthly volume.",
      });
      return;
    }

    setIntakeLoading(true);
    setIntakeNotice(null);
    // Keep review gate open BEFORE showing any updated cost numbers.
    setHasCalculated(false);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        lines?: WorkloadLine[];
        message?: string;
      };

      if (!res.ok || !data.ok || !Array.isArray(data.lines) || data.lines.length === 0) {
        setIntakeNotice({
          tone: "error",
          text:
            data.message ??
            "AI intake is unavailable right now. Please edit the manual workload form below.",
        });
        editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      setLines(data.lines);
      setReviewMode(true);
      setIntakeNotice({
        tone: "info",
        text: `Extracted ${data.lines.length} workload line${data.lines.length === 1 ? "" : "s"}. Review the highlighted inferred fields below before calculating savings.`,
      });
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setIntakeNotice({
        tone: "error",
        text: "Could not reach the AI parser. Falling back to the manual form below.",
      });
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setIntakeLoading(false);
    }
  }

  function handleCalculate() {
    setHasCalculated(true);
    setReviewMode(false);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function handleToggleLever(lever: keyof LeverToggles) {
    setEnabledLevers((prev) => ({ ...prev, [lever]: !prev[lever] }));
  }

  function handleReset() {
    setLines(DEFAULT_WORKLOAD_LINES);
    setDescription("");
    setEnabledLevers(DEFAULT_LEVER_TOGGLES);
    setReviewMode(false);
    setHasCalculated(false);
    setIntakeNotice(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#E4E1DA] bg-[#FAF9F6]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-3.5 w-3.5 rounded-[3px] bg-[#0F6B4E]"
              aria-hidden="true"
            />
            <span className="font-mono text-sm font-semibold tracking-wider text-[#18181B]">
              BURNLINE
            </span>
            <span className="hidden text-xs text-[#5F5D57] sm:inline">
              by Meterline (fictional)
            </span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-4 text-xs font-medium text-[#5F5D57]">
            <a href="#builder" className="hover:text-[#18181B]">
              Calculator
            </a>
            <a href="#faq" className="hover:text-[#18181B]">
              FAQ
            </a>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[#5F5D57] hover:text-[#18181B]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20 pt-12 sm:pt-16">
        {/* Hero */}
        <section className="mb-12 max-w-3xl">
          <p className="mb-3 inline-block rounded border border-[#E4E1DA] bg-white px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#5F5D57]">
            7 providers · verified pricing · no login
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[#18181B] sm:text-5xl">
            Stop overpaying for LLM tokens.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#5F5D57] sm:text-lg">
            Describe your LLM workload or enter token counts to see cheaper models, prompt caching,
            batch, and routing savings. Math is 100% deterministic.
          </p>
        </section>

        {/* Plain-English intake box */}
        <section
          aria-label="Plain-English workload intake"
          className="mb-10 rounded-xl border border-[#18181B] bg-white p-5 sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="plain-english-input"
              className="flex items-center gap-2 text-sm font-semibold text-[#18181B]"
            >
              <Sparkles className="h-4 w-4 text-[#0F6B4E]" aria-hidden="true" />
              Describe your stack in plain English (optional)
            </label>
            <button
              type="button"
              onClick={() => {
                setDescription(SAMPLE_PLAIN_ENGLISH);
                setIntakeNotice(null);
              }}
              className="text-xs font-medium text-[#0F6B4E] underline-offset-2 hover:underline"
            >
              Use example prompt
            </button>
          </div>

          <textarea
            id="plain-english-input"
            rows={3}
            maxLength={MAX_INTAKE_CHARS}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={SAMPLE_PLAIN_ENGLISH}
            className="w-full resize-y rounded-lg border border-[#D4D0C7] bg-[#FAF9F6] px-3.5 py-2.5 text-sm leading-relaxed text-[#18181B] placeholder:text-[#6B6760] focus:border-[#0F6B4E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#5F5D57] tabular-nums">
              {description.length}/{MAX_INTAKE_CHARS} chars · Sent server-side to{" "}
              <strong>Google Gemini</strong> (only step calling an LLM; $5/day cap, not stored)
            </span>
            <button
              type="button"
              onClick={handleParsePlainEnglish}
              disabled={intakeLoading}
              className="rounded-md bg-[#18181B] px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {intakeLoading ? "Parsing..." : "Pre-fill workload"}
            </button>
          </div>

          {intakeNotice && (
            <p
              role={intakeNotice.tone === "error" ? "alert" : "status"}
              className={`mt-3 rounded-md border px-3.5 py-2.5 text-sm ${
                intakeNotice.tone === "error"
                  ? "border-[#F59E0B]/40 bg-[#FFFBEB] text-[#92400E]"
                  : "border-[#0F6B4E]/30 bg-[#ECF5F1] text-[#0B543D]"
              }`}
            >
              {intakeNotice.text}
            </p>
          )}
        </section>

        {/* Manual Workload Builder */}
        <section id="builder" ref={editorRef} aria-label="Workload builder" className="scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#18181B]">
                Your LLM workloads
              </h2>
              <p className="mt-0.5 text-sm text-[#5F5D57]">
                Pre-loaded with sample values — edit any field or paste your own above. Saves
                automatically in your browser.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setLines(preset.lines);
                    setReviewMode(false);
                    setIntakeNotice(null);
                  }}
                  title={preset.description}
                  className="rounded-md border border-[#D4D0C7] bg-white px-2.5 py-1 text-xs font-medium text-[#3F3F46] transition hover:border-[#18181B] hover:text-[#18181B]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <WorkloadEditor lines={lines} onChange={setLines} reviewMode={reviewMode} />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4E1DA] bg-white px-5 py-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#5F5D57]">
                Live baseline estimate
              </p>
              <p className="font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                {formatUsd(auditResult.currentMonthlySpend)}/mo across {lines.length} line
                {lines.length === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex items-center gap-2 rounded-md bg-[#0F6B4E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B543D]"
            >
              Calculate my savings
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Results section */}
        {hasCalculated && (
          <section ref={resultsRef} className="mt-14 scroll-mt-20">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-[#18181B]">
                Your cost audit
              </h2>
              <span className="font-mono text-xs text-[#5F5D57]">
                Verified Dec 2026 ·{" "}
                <a
                  href={PRICING_SOURCES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#D4D0C7] underline-offset-2 hover:text-[#0F6B4E]"
                >
                  Pricing sources
                </a>{" "}
                ·{" "}
                <a
                  href={MODEL_TIERS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#D4D0C7] underline-offset-2 hover:text-[#0F6B4E]"
                >
                  Quality tiers
                </a>
              </span>
            </div>
            <ResultsView
              result={auditResult}
              workloadLines={lines}
              enabledLevers={enabledLevers}
              onToggleLever={handleToggleLever}
            />
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="mt-20 border-t border-[#E4E1DA] pt-12">
          <h2 className="text-xl font-semibold tracking-tight text-[#18181B]">
            Questions engineers ask
          </h2>
          <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-lg border border-[#E4E1DA] bg-white p-5">
                <dt className="text-sm font-semibold text-[#18181B]">{item.q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-[#5F5D57]">
                  {item.a}
                  {item.link && (
                    <>
                      {" "}
                      <a
                        href={item.link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#0F6B4E] underline-offset-2 hover:underline"
                      >
                        {item.link.label}
                      </a>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E1DA] pt-6 text-xs text-[#5F5D57]">
          <span>
            <strong className="font-mono text-[#18181B]">BURNLINE</strong> · Free LLM cost audit
            built for Meterline (fictional company).
          </span>
          <span>Zero login required · Email asked only after you see results.</span>
        </footer>
      </main>
    </div>
  );
}
