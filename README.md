# Burnline — LLM Cost Optimizer

**Burnline** is a free, no-login web app that helps engineering leads and startup founders audit their monthly LLM API spend in under 60 seconds. Paste a plain-English workload description or enter token counts across six providers to get a deterministic savings breakdown (model downgrades, easy-request routing, prompt caching, and batch/off-peak pricing) plus a shareable, privacy-safe report link.

- **Live URL:** https://burnline-rouge.vercel.app/
- **Example public report:** https://burnline-rouge.vercel.app/r/gsqm8h7z
- **Demo video:** https://www.loom.com/share/6b36f9fd038b49c3b7aa610d3f3f78bd

## Screenshots

- ![Plain-English AI intake extraction with amber inferred review badges](./docs/screenshots/01-intake.png)
- ![Dynamic Open Graph share card generated for /r/gsqm8h7z](./docs/screenshots/02-og-share-card.png)
- ![Already-lean indie app mode (honest <$50/mo audit + price-drop alert)](./docs/screenshots/03-lean-mode.png)

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The app works **even with zero API keys configured**: the plain-English intake falls back cleanly to the manual workload editor, reports use an in-memory store for local dev, and transactional emails log to stdout.

### Run checks locally

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### Environment variables

See [`.env.example`](./.env.example) for the complete list:

| Variable | Required in prod | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical URL for Open Graph cards and report emails |
| `INTAKE_LLM_PROVIDER` | No (default `openai`) | `openai`, `anthropic`, or `gemini` |
| `INTAKE_LLM_MODEL` | No | Small fast model ID from catalog (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`) |
| `INTAKE_LLM_DISABLED` | No | Set `true` to verify the manual fallback path |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` | One matching provider | Server-only key for `/api/intake` |
| `LLM_DAILY_SPEND_CAP_USD` | No (hard-capped at `5.00`) | Daily USD safety ceiling enforced server-side |
| `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` | Yes | Postgres storage for reports, leads, rate limits, spend cap |
| `RESEND_API_KEY` & `RESEND_FROM_EMAIL` | Yes | Transactional email with saved report link (`onboarding@resend.dev` sandbox only delivers to the Resend account email until a domain is verified) |
| `IP_HASH_SALT` | Yes | Salt for SHA-256 IP hashing before rate-limit storage |

### Deploy (Vercel + Supabase + Resend)

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Push this repository to GitHub and import it in Vercel.
3. Add the production environment variables above in Vercel Project Settings.
4. Set `NEXT_PUBLIC_APP_URL` to your deployed domain and redeploy.

## Decisions (5 trade-offs and why)

1. **Sequential deterministic levers over parallel independent discounts.** Computing caching or batch savings against the *original* frontier model inflates savings by 2x–4x once you also recommend a downgrade. Applying downgrade → routing → caching → batch in strict sequence makes headline numbers smaller, but an engineer who actually manages an LLM budget will trust them.
2. **One minimal `fetch` adapter instead of three provider SDKs.** Using native `fetch` with `AbortController` timeouts for OpenAI, Anthropic, and Gemini keeps the server bundle lean, avoids vendor SDK churn, and makes switching the cheapest intake model a single env-var change.
3. **Custom SVG/CSS waterfall chart instead of Recharts/Chart.js.** A 5-row horizontal waterfall doesn't justify ~150 KB of client JS. Hand-rolled HTML/CSS bars load instantly, stay sharp at every DPR, help hit Lighthouse mobile Performance ≥ 85, and expose clean screen-reader text.
4. **Honest two-model DeepSeek lineup + explicit off-peak window.** DeepSeek consolidated its direct API to `deepseek-v4-pro` and `deepseek-flash` and replaced a separate Batch API with 50% off-peak UTC hours. Modelling that accurately (instead of inventing a fake third model ID) keeps `PRICING_SOURCES.md` defensible under spot-checking.
5. **Recomputing report math on the server in `/api/reports` and `/api/leads`.** Never trust client-submitted savings totals on a public share URL or CRM record. Re-running `calculateAudit` server-side prevents forged "$500k/yr saved" screenshots and guarantees email summaries match the live page.
