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
**Hours worked:** 1
**Shipped today:** Audited `burnline-rouge.vercel.app` at mobile viewport (`390×844`): confirmed zero horizontal overflow, zero console errors, 12/12 subresources `200`, and contained table scrolling. Fixed 4 real polish/accessibility gaps caught in the audit: (1) added custom SVG favicon (`src/app/icon.svg`) to resolve the `/favicon.ico` `404`, (2) upgraded muted text (`#78756E` → `#5F5D57`, raising contrast on `#FAF9F6` from `4.37:1` to `6.25:1`) and placeholders (`#9C988F` → `#6B6760`) to pass WCAG AA, (3) bumped mobile `Duplicate`/`Remove` icon buttons from `28×28px` to `44×44px` tap targets (`sm:h-8 sm:w-8` on desktop), and (4) added `robots.ts`, `sitemap.ts`, and `viewport.themeColor`. *(Also confirmed live Resend transactional email delivery from late Day 3: `/r/qcz7jr5r` landed directly in primary Gmail inbox.)*
**Learned:** Subtle warm-gray text (`#78756E`) passes AA on pure white (`4.60:1`) but quietly dips below `4.5:1` on off-white paper (`#FAF9F6`, `4.37:1`)—checking actual rendered hex pairs caught it immediately.
**Stuck on:** Waiting on replies from the 9 Show HN founder outreach emails sent on Day 3 for `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Process real interview replies into `CUSTOMER_CONVERSATIONS.md` (or send 5 follow-ups if needed), personalize `RETRO.md`, and hit commit Day 5/5.

## Day 5 — 2026-12-25
**Hours worked:** 1
**Shipped today:** Added a branded Swiss-ledger 404 page (`src/app/r/[slug]/not-found.tsx`) for invalid/mistyped shared report links instead of Next.js's default 404 screen. Verified Day 4 fixes live (`icon.svg` favicon, `robots.txt`, `sitemap.xml`, WCAG AA contrast, and `44×44px` mobile tap targets). Drafted concrete, honest answers for `RETRO.md` grounded in the real bugs and prompt catches from Days 1–4. Hit **5/5 distinct calendar commit days** (`Dec 21–25`).
**Learned:** Small finish details—branded 404s, working favicons, exact WCAG contrast pairs on off-white backgrounds, and real `service_role` SQL grants—separate a demo project from a product you'd actually launch on HN.
**Stuck on:** Still waiting on replies from real paying LLM API users for `CUSTOMER_CONVERSATIONS.md` (need to follow up on LinkedIn / India dev communities / Discord on Dec 26).
**Tomorrow:** Final pricing URL spot-check, finalize `CUSTOMER_CONVERSATIONS.md` + personal 1–10 ratings in `RETRO.md`, record 90-second demo video, verify green CI, and submit before 11:59 PM IST.

## Day 6 — 2026-12-26
**Hours worked:** 0
**Shipped today:** Took a rest day while waiting for replies from outreach emails sent earlier in the week.
**Learned:** Cold outreach over holiday week takes extra buffer time; starting interviews on Day 1 gives more breathing room than Day 3.
**Stuck on:** Waiting for real user interview responses and finalizing the short demo video.
**Tomorrow:** Audit all required docs/word counts, finalize `RETRO.md` and `CUSTOMER_CONVERSATIONS.md`, verify green CI, and submit before 11:59 PM IST.

## Day 7 — 2026-12-27
**Hours worked:** 2.5
**Shipped today:** Audited word counts and formats across all required root Markdown files (`GTM`, `UNIT_ECONOMICS`, `METRICS`, `LANDING_COPY`, `RETRO`). Finalized `RETRO.md` ratings (`8/8/8/8/7`) and expanded Q5 to clear the 150-word floor. Recorded the Loom demo video and linked it in `README.md`. Logged **all 3 real customer conversations** (Varini, Swapnil at Simpplr, Sania) in `CUSTOMER_CONVERSATIONS.md` and shipped **12 concrete product fixes** directly from their feedback: `Claude Opus 5.6` & `Sonnet 5.6`, `"seven providers"` meta/OG/footer fixes, clickable `PRICING_SOURCES.md` & `MODEL_TIERS.md` links, explicit Gemini intake disclosure, `Quality bar` inline hint, `"Pre-loaded with sample values"` label, `95% hit / 5% miss` cache assumption note, enriched Markdown export, `~$2.9k/mo` preset correction, required-tier table subtitle, and >70% savings eval warning.
**Learned:** Real reviewer eyes caught subtle trust bugs (`six` vs `seven`, `~$3.5k+` vs `$2,858`, stale PRICING_SOURCES reminder, and newly released Claude 5.6 models) that automated tests never catch.
**Stuck on:** Nothing — all MVP features, docs, CI, demo video, and 3 real conversations are complete.
**Tomorrow:** Submission complete — ready for Round 1 review.
