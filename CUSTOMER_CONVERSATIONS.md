# Customer Conversations

Notes from **three real conversations** conducted during the build week (all product changes shipped directly from this feedback are traceable in `git log`).

*Note on transparency: Conversation 1 (Varini) is a family member working professionally as a data engineer. Exact monthly spend was unavailable or confidential for these participants and is noted honestly below rather than estimated.*

---

## Conversation 1

- **Name or initials:** Varini *(full disclosure: family member working professionally in tech)*
- **Role:** Data Engineer
- **Company stage:** Established tech company (team uses Google Gemini API)
- **Approximate monthly LLM spend:** Unknown *(team-managed Gemini usage; she does not see the monthly invoice directly)*
- **Direct quotes:**
  1. `"From a data engineering point of view, I'd expect the main blockers to be the effort of testing that a cheaper model doesn't lower quality, and the rework needed for caching."`
  2. `"The page says 7 providers, but the description used for link previews says six."`
  3. `"The Claude list is missing Opus 5.6 and Sonnet 5.6, despite the 'verified pricing' label."`
  4. `"I'd share it with a teammate if it showed the assumptions, price sources and date, and the quality risk of each suggested switch, so they could check it themselves."`
- **Most surprising thing she said:** She caught immediately that our **Open Graph meta description still said "six"** while the UI said **"7"**, *and* that Anthropic had released **Claude Opus 5.6 and Sonnet 5.6** on December 21 (the exact day we initially verified pricing)—hurting the credibility of our "verified pricing" badge. She also pointed out that the FAQ mentioned `PRICING_SOURCES.md` without linking to it, and didn't explicitly state that the plain-English intake sends text to Google Gemini.
- **What it changed in Burnline:** Every single gap she flagged shipped immediately: (1) added `claude-opus-5-6` and `claude-sonnet-5-6` to `src/lib/models.ts`, `PRICING_SOURCES.md`, and `MODEL_TIERS.md`; (2) fixed `"six"` → `"seven"` providers in `src/app/layout.tsx` meta/OG/Twitter tags; (3) linked `PRICING_SOURCES.md` and `MODEL_TIERS.md` directly inside the FAQ, results header, and shared `/r/[slug]` reports; (4) added explicit `"Sent server-side to Google Gemini"` disclosure under the intake box; and (5) added an inline helper note under `Quality bar`.

---

## Conversation 2

- **Name or initials:** Swapnil
- **Role:** Software Engineer (building Agents, Skills, guardrails, and Superagent on Magnus by Simpplr)
- **Company stage:** Growth-stage enterprise SaaS (Simpplr)
- **Approximate monthly LLM spend:** Not disclosed publicly *(uses production LLM workflows at Simpplr plus personal OpenRouter / Claude Code / Hugging Face experimentation)*
- **Direct quotes:**
  1. `"The biggest challenge isn't finding a cheaper model. It's ensuring that switching doesn't introduce subtle regressions in instruction following, tool-calling accuracy, structured outputs, or overall reliability."`
  2. `"The initial $2,858/month estimate appears before configuring a workload. If these are demo values, explicitly labelling them would help establish trust."`
  3. `"A savings percentage alone isn't enough to justify changing a production workflow. The report should make it easy for another engineer to independently understand and validate the recommendation."`
  4. `"Can we reduce the cost of an AI workflow without compromising the experience we're building?"`
- **Most surprising thing he said:** Even on a strong tool, showing a realistic pre-loaded dollar number (`$2,858/mo`) *without explicitly saying "sample values"* made him hesitate to trust it. He also highlighted that single-request token averages miss agentic multi-call retries, tool execution overhead, and reasoning chains—making trace-based modeling the real next step beyond MVP.
- **What it changed in Burnline:** (1) Explicitly labeled the pre-loaded starter workload as `"Pre-loaded with sample values"` in `src/components/audit-app.tsx`; (2) surfaced the assumed **`95% hit / 5% miss`** caching rate directly inside `src/components/lever-chart.tsx`; and (3) upgraded `Copy Markdown` (`src/lib/markdown-export.ts`) to include per-line trade-off notes, lever assumptions, and the verified `PRICING_SOURCES.md` link so engineers can validate recommendations before sharing.

---

## Conversation 3

- **Name or initials:** Sania
- **Role:** Software Engineer (early career)
- **Company stage:** Established tech company *(does not directly manage LLM billing)*
- **Approximate monthly LLM spend:** Unknown *(team-managed API billing; tested Burnline using the sample preset)*
- **Direct quotes:**
  1. `"The sample preset mentions a baseline of around $3.5k+/month, but the same pre-loaded values showed $2,858/month, so that mismatch was confusing."`
  2. `"The sample result claimed a 99% lower bill, which immediately made me question the quality trade-off."`
  3. `"The 'Top 3 qualifying models' section didn't clearly explain why those particular models qualified or why others were excluded."`
  4. `"I would probably share the Markdown summary with a teammate because it is easier to review and discuss internally."`
- **Most surprising thing she said:** Small consistency slips—an outdated preset tooltip (`~$3.5k+` vs `$2,858`), a leftover `"six providers"` line in the shared report footer, and a draft `"re-verify before final submission"` note inside `PRICING_SOURCES.md`—eroded trust faster than any math issue. She also noted that a headline `99%` cut feels suspicious without an explicit eval reminder.
- **What it changed in Burnline:** (1) Corrected the preset description (`~$3.5k+` → `~$2.9k/mo`) in `src/lib/presets.ts`; (2) fixed the last leftover `"six providers"` copy in `src/app/r/[slug]/page.tsx`; (3) cleaned the draft reminder out of `PRICING_SOURCES.md` with the `2026-12-27` re-check date; and (4) added a required-tier filter explanation above the Top 3 models table plus a calm eval warning whenever projected savings exceed `70%`.
