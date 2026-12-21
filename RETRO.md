# Retrospective

> **Important:** Personalize all five answers below (150–400 words each) in your own voice based on the real bugs, decisions, and customer calls you encounter during Days 2–6. Evaluators read this file specifically to hear *your* honest thinking.

## 1. The hardest bug you hit, and how you found it

`[PERSONALIZE — 150–400 words]`

*Seed topic you can expand once you debug your live deployment / real test runs:*
One subtle bug we caught early during design/review was **lever double-counting in batch & caching math** when routing is active. Because a routed workload splits requests across two different models (the primary target model and the cheaper easy-route model), applying the primary model's `batchDiscount` or `cacheReadPer1M` across 100% of requests overstates savings whenever the two models have different caching thresholds (e.g., 1,024 tokens on OpenAI vs no caching on Together Llama) or different batch support (e.g., Groq's 0% batch discount). Describe how you reproduced/verified it (`src/lib/cost-engine.test.ts`), any other real bug you hit while hooking up Supabase/Resend/Vercel, what you suspected first, what you tried, and what actually fixed it.

## 2. A decision you reversed during the week, and what changed your mind

`[PERSONALIZE — 150–400 words]`

*Seed topic you can expand (or replace with a reversal from your customer interviews!):*
Earlier in planning, it's tempting to either (a) use a charting library like Recharts for the savings breakdown, or (b) force a fake "third" DeepSeek model ID so every provider table looks symmetrical, or (c) compute parallel percentages for caching and batch so the headline savings look bigger. Pick the decision you genuinely changed during the week—especially if one of your three real customer interviews challenged an assumption—and explain clearly *what* changed your mind and what the code looks like now.

## 3. How your intake prompt evolved

`[PERSONALIZE — 150–400 words]`

*Test real awkward inputs against your live `/api/intake` endpoint and document one real failure you caught and fixed!*
Show one concrete input that broke an early version of the prompt (for example: `"We spend about $4k/mo on GPT-4o and Claude 3.5 for customer support and nightly tagging"` returning legacy model strings like `"gpt-4o"` that failed Zod validation, or returning `batchEligiblePct: 0` for a `"nightly job"`, or leaving `inferredFields: []`), paste the exact failure reason, explain the prompt change you made in `src/lib/intake-prompt.ts` / `PROMPTS.md`, and verify the fixed output.

## 4. How you used AI coding tools

`[PERSONALIZE HONESTLY — 150–400 words]`

Disclose honestly how you used AI tools (e.g., Antigravity / Claude / Copilot / Cursor):
- **Which tools** you used and **for what** (scaffolding the Next.js app, drafting boilerplate API routes, cross-checking official provider pricing pages, writing initial test cases).
- **What you didn't trust them with** (you MUST verify every price directly on official pricing URLs, check non-double-counting math invariants by hand, verify real customer interviews—zero AI-invented interviews!—and review security/rate-limiting code before deploying).
- **One specific time the AI was wrong and you caught it** — e.g., when a web-search markdown table shifted OpenAI's cache-write column under the label `"Batch (Standard)"` (making `$10/1M` look like batch pricing instead of a 30-min cache write!), which we caught by cross-checking OpenAI's official 50% Batch API documentation before writing `src/lib/models.ts`! Add any other real mistake you caught while working on Days 2–6.

## 5. Self-rating (1 to 10)

`[PERSONALIZE — pick honest numbers + 1 sentence each]`

- **Discipline:** `[X]/10` — `[One honest sentence reflecting when you started and how consistently you committed across the 6 days.]`
- **Code quality:** `[X]/10` — `[One honest sentence on TypeScript strictness, cost-engine separation, and test coverage.]`
- **Design sense:** `[X]/10` — `[One honest sentence on layout hierarchy, restraint, readability, and Lighthouse results.]`
- **Problem-solving:** `[X]/10` — `[One honest sentence on edge cases like lever ordering, fallback handling, and abuse caps.]`
- **Product thinking:** `[X]/10` — `[One honest sentence on honest minimal-savings UX, share loops, and what customer calls taught you.]`
