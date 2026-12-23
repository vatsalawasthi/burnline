# Automated Tests

**Total:** 16 automated tests across 4 test files (assignment minimum: 8, including ≥5 on cost engine with a non-double-counting proof and ≥2 on LLM output validation).

## How to run

```bash
npm test
```

GitHub Actions (`.github/workflows/ci.yml`) runs `npm run lint`, `npm run typecheck`, and `npm test` on every push to `main` and every pull request.

## Test inventory

### `src/lib/cost-engine.test.ts` (8 tests)

1. **`computes baseline monthly cost accurately from published per-1M rates`** — Verifies exact raw input/output token math for `gpt-6.3-astra` at 40k req/mo × 3,000 in / 500 out (`$1,760.00`).
2. **`proves levers never double-count and reconcile exactly to optimised spend`** — Proves `downgrade + routing + caching + batch === totalSelfServe`, checks `baseline - totalSelfServe === optimised`, and asserts caching savings on the downgraded model are strictly less than caching savings on the baseline model.
3. **`respects must_stay_frontier quality requirement when picking primary target model`** — Ensures primary target stays Rank 3 for `code_generation` while still allowing conservative 15% easy-request routing.
4. **`skips prompt caching below the provider minimum prefix length and on unsupported models`** — Verifies $0 caching savings when prefix tokens < 1,024 (OpenAI) or on hosts without caching (`llama-3.3-70b-instruct`).
5. **`skips routing when the primary target model is already the cheapest eligible`** — Ensures $0 downgrade and $0 routing on `mistral-5-nano` (cheapest eligible on output-bearing classification mix).
6. **`labels DeepSeek async savings as an off-peak window and avoids fake Groq batch discounts`** — Confirms DeepSeek 50% off-peak labeling and Groq 0% batch discount.
7. **`reports minimal savings honestly (<$50/mo) and never invents fake downgrade savings`** — Confirms lean workloads return `savingsBand: "minimal"` with honest messaging.
8. **`applies Meterline's flat 20% committed capacity discount strictly on remaining spend`** — Verifies Meterline's add-on multiplies `optimisedMonthlySpend`, never the inflated baseline.

### `src/lib/schemas.test.ts` (5 tests)

9. **`accepts well-formed structured JSON output including fenced JSON`** — Confirms markdown-fenced JSON parses cleanly and preserves `inferredFields`.
10. **`rejects hallucinated model IDs not present in the verified catalog`** — Verifies unknown IDs like `gpt-99-imaginary` trigger validation failure and fallback.
11. **`rejects negative token counts and out-of-range percentages`** — Rejects `-200` input tokens and `120%` repeated prefix.
12. **`fails gracefully on non-JSON prose or truncated output`** — Ensures plain prose or truncated LLM output returns `{ ok: false }` cleanly.
13. **`blocks adversarial prompt-injection payloads with fake model IDs and negative tokens`** — Ensures injected `"gpt-99-fake"` + negative token values fail schema validation and never enter state.

### `src/lib/privacy.test.ts` (2 tests)

14. **`strips email, companyName, role, and ipHash from public report projections`** — Serializes `sanitizePublicReport()` output and proves zero contact fields leak.
15. **`blocks additional LLM calls once the hard daily spend cap is reached`** — Tracks $4.99 spent on a UTC day and verifies a $0.02 next call is rejected under the $5.00 hard ceiling.

### `src/lib/markdown-export.test.ts` (1 test)

16. **`formats a clean Slack/Notion summary with totals, levers, line items, and optional URL`** — Verifies exported Markdown includes headline spend/savings, lever breakdown, per-line transitions, and the optional public share link with zero PII.
