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
**Hours worked:** [TODO]
**Shipped today:** [TODO — e.g. deployed preview URL, connected Supabase schema + Resend email, ran real /api/intake tests with live API key]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 3 — 2026-12-23
**Hours worked:** [TODO]
**Shipped today:** [TODO — e.g. interviewed user #1/#2, refined UI/copy or intake prompt based on real feedback, tested failure/timeout fallback]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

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
