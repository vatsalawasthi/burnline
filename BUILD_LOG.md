# Build Log

> Keep one honest entry per day for all 6 days, matching your real `git log` dates.
> Do **not** backdate commits or invent fake hours—evaluators cross-check `BUILD_LOG.md` against `git log`.

## Day 1 — 2026-12-21
**Hours worked:** 3
**Shipped today:** Verified official late-2026 pricing and LiveBench 2.0 placements across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI (Llama), and Groq. Scaffolded the Burnline Next.js + TypeScript + Tailwind project, implemented the deterministic cost engine (`src/lib/cost-engine.ts`) with strict non-double-counting lever ordering, added Zod-validated plain-English intake (`POST /api/intake`) with rate limiting and a hard `$5/day` spend cap, wired Supabase Postgres + Resend + dynamic `/r/[slug]` Open Graph images, built the Swiss-ledger UI, added 14 Vitest unit tests, and set up `.github/workflows/ci.yml`.
**Learned:** DeepSeek consolidated its direct API to two models (`deepseek-v4-pro`, `deepseek-flash`) and replaced a separate Batch API with a 50% off-peak UTC window—modeling that honestly beat inventing a fake third model ID. OpenAI and Anthropic also publish distinct cache-write vs cache-read multipliers, which matters for realistic savings math.
**Stuck on:** Still need live Supabase, Resend, and LLM API keys connected on a deployed Vercel URL, plus three real customer conversations before shipping final docs.
**Tomorrow:** Push repo to GitHub, connect Supabase + Resend + Vercel preview, verify CI passes green, and conduct the first customer conversation.

## Day 2 — 2026-12-22
**Hours worked:** 1.5
**Shipped today:** Stress-tested live `/api/intake` on `burnline-rouge.vercel.app` with 3 tricky prompts: (1) legacy model names + missing token counts, (2) strict frontier Opus + overnight 100k invoice extraction (verified `must_stay_frontier` + `batchEligiblePct: 100`), and (3) adversarial prompt injection (`gpt-99-fake` + `-500` tokens — blocked cleanly by Zod with zero crash). Injected per-1M model prices into `INTAKE_SYSTEM_PROMPT` with Rules 6 & 7 so stated dollar budgets calibrate volume guesses better and untrusted input stays isolated; switched `INVALID_OUTPUT` API status from `503` to `422`; added regression test #15 in `src/lib/schemas.test.ts`; synced `PROMPTS.md` and `TESTS.md`; added the 3rd live screenshot (`docs/screenshots/01-intake.png`) to `README.md`.
**Learned:** Without injecting list prices into the system prompt, Gemini underestimated a stated `"maybe $4k/mo"` workload down to `$760/mo`. Also observed one intermittent upstream `503` before succeeding on retry, confirming why the manual-form fallback matters even in production.
**Stuck on:** Still need to confirm 1 live Resend email delivery to inbox and start lining up the 3 real customer conversations.
**Tomorrow:** Run real customer interviews #1 & #2, ship one real tweak based on their feedback, and record notes in `CUSTOMER_CONVERSATIONS.md`.

## Day 3 — 2026-12-23
**Hours worked:** 1.5
**Shipped today:** Added one-click **"Copy Markdown"** export (`src/lib/markdown-export.ts` + button on both results and `/r/[slug]` pages) so eng leads can paste audits straight into Slack, Notion, or PRs. Replaced hover-only tooltips in `WorkloadEditor` with always-visible mobile-friendly helper hints (`Total API calls/mo`, `~1,000 tok ≈ 750 words`, `Reply length`, `Shared prompt`, `Can wait 24h`). Added unit test #16 (`markdown-export.test.ts`), added a single 400ms retry on transient Gemini HTTP `503` responses in `intake-llm.ts`, documented the Resend sandbox domain limitation in `README.md`, and synced `TESTS.md`.
**Learned:** Live re-testing of `/api/intake` hit two upstream `503` responses (gracefully falling back to the manual form with zero console errors), reinforcing both the manual-fallback contract and a lightweight single retry for transient overload.
**Stuck on:** Need to check Vercel Runtime Logs for the latest `[burnline:intake:upstream]` line, verify one live Resend email delivery, and complete the 3 real customer interviews.
**Tomorrow:** Run Lighthouse mobile audit on `burnline-rouge.vercel.app`, fix any accessibility/performance findings, confirm live Resend delivery + Gemini `503` log cause, and integrate interview notes.

## Day 4 — 2026-12-24
**Hours worked:** [TODO]
**Shipped today:** [TODO — e.g. ran Lighthouse mobile audit, tuned accessibility/contrast/focus, added any missing polish]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 5 — 2026-12-25
**Hours worked:** [TODO]
**Shipped today:** [TODO — e.g. completed user interview #3, updated CUSTOMER_CONVERSATIONS.md + RETRO.md honestly, captured 3+ screenshots]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 6 — 2026-12-26
**Hours worked:** [TODO]
**Shipped today:** [TODO — e.g. final pricing spot-check, recorded short demo video, verified green CI on main + live URL + Google Form submission]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** Submit Round 1 form before 11:59 PM IST.
