# Architecture

## System diagram

```mermaid
flowchart LR
  User["Visitor (browser)"]
  UI["Next.js App Router UI<br/>(localStorage persistence)"]
  IntakeAPI["POST /api/intake"]
  Guard["Rate Limit + $5/day Cap<br/>(SHA-256 IP hash)"]
  LLM["External LLM<br/>(OpenAI / Anthropic / Gemini)"]
  Zod["Zod Schema Validation<br/>+ Catalog Check"]
  Engine["Deterministic Cost Engine<br/>(src/lib/cost-engine.ts)"]
  ReportsAPI["POST /api/reports<br/>GET /api/reports/:slug"]
  LeadsAPI["POST /api/leads"]
  DB[("Supabase Postgres<br/>reports · leads · usage · rate_limits")]
  Email["Resend Email API"]
  OG["/r/:slug/opengraph-image<br/>(next/og ImageResponse)"]

  User --> UI
  UI -->|"Plain-English text"| IntakeAPI
  IntakeAPI --> Guard
  Guard -->|"Allowed"| LLM
  LLM -->|"Raw JSON"| Zod
  Zod -->|"Valid lines + inferredFields"| UI
  Zod -->|"Invalid / timeout / cap"| UI
  UI -->|"User reviews & edits"| Engine
  Engine -->|"Instant client preview"| UI
  UI -->|"Create share link"| ReportsAPI
  UI -->|"Save report / book call"| LeadsAPI
  ReportsAPI --> Engine
  ReportsAPI --> DB
  LeadsAPI --> Engine
  LeadsAPI --> DB
  LeadsAPI --> Email
  User -->|"Opens public /r/:slug"| DB
  User -->|"Twitter/X/HN unfurl"| OG
  OG --> DB
```

## Data flow: plain-English input to final report

1. **Optional plain-English intake.** The user types a rough description (max 1,500 chars) and clicks *Pre-fill workload*. The browser sends `POST /api/intake`.
2. **Abuse & cost guard.** The server hashes the client IP with `IP_HASH_SALT`, enforces 10 requests/hour/IP in `rate_limit_events`, estimates the worst-case token cost for the request, and checks `daily_llm_usage` against the hard `$5.00/day` ceiling.
3. **Structured extraction.** Only if every guard passes does the server call the configured LLM (`temperature: 0`, `max_tokens: 1000`, 8s `AbortController` timeout). Returned text is parsed and strictly validated with Zod against `MODEL_BY_ID`.
4. **Human review gate.** Valid extracted lines populate the manual form with `inferred` amber badges on every field the model estimated. No savings numbers are shown until the user clicks *Calculate my savings*. Any failure (disabled key, timeout, invalid JSON, rate limit, daily cap) returns a specific message and smoothly falls back to manual editing.
5. **Deterministic audit.** `calculateAudit()` runs pure TypeScript math in strict lever order: Baseline → Model downgrade → Easy-request routing → Prompt caching → Batch / off-peak → optional Meterline flat 20% add-on.
6. **Lead capture & public share.** When a user submits their email or requests a share link, the server **recomputes** the audit, persists an anonymized snapshot to `reports` (no email, no company name), stores private lead fields in `leads`, emails the link via Resend, and serves `/r/[slug]` with a dynamic 1200×630 OG image.

## Why this stack

- **Next.js (App Router) + TypeScript:** Gives frontend UI, serverless API routes (keeping all API keys off the client bundle), SSR public report pages for crawlers, and built-in `next/og` dynamic Open Graph image generation in one deployable unit.
- **Tailwind CSS v4 + zero heavy UI kits:** Keeps bundle size small and visual styling crisp without fighting a prebuilt dashboard theme.
- **Supabase Postgres:** Real relational backend with RLS enabled on all tables (service-role-only access from server routes). Free tier comfortably covers MVP traffic and SQL schema migrations live in `supabase/schema.sql`.
- **Resend:** Minimal API, reliable deliverability, easy free tier for transactional report links.
- **Vitest:** Fast TypeScript unit tests with zero boilerplate for testing the cost engine, schema validation, privacy projection, and spend cap logic.

## Bounding LLM cost and latency

- **Single LLM call site:** `/api/intake` is the only endpoint that invokes an LLM. All math and comparisons run locally in deterministic TypeScript.
- **Cheap model default:** Defaults to the smallest tier (`gpt-6-luna` / `claude-haiku-5-5` / `gemini-3.5-flash-lite`) at pennies per 1,000 requests.
- **Input/output bounds:** 1,500-char request cap + `max_tokens: 1000` response cap.
- **8-second timeout:** `AbortController` prevents hung serverless invocations from burning wall-clock compute.
- **Layered abuse limits:** 10 intake calls/hr/IP, 5 lead submissions/hr/IP, 20 share links/hr/IP.
- **Hard `$5.00/day` UTC cap:** Checked against `daily_llm_usage` before calling the LLM; capped in code even if someone sets a higher env var. When hit, HTTP `429` triggers the manual-form fallback cleanly.

## Scaling to 10,000 reports/day

At ~10,000 reports/day (~0.12 req/s average, ~2–5 req/s bursts during an HN front-page spike):

1. **Atomic spend cap & distributed rate limiting:** Move `rate_limit_events` and `daily_llm_usage` from read-modify-write Postgres queries to Upstash Redis (`INCRBY` + TTL) or a Postgres RPC function using `INSERT ... ON CONFLICT DO UPDATE` so concurrent bursts cannot race past the daily cap.
2. **Static/CDN caching for `/r/[slug]` and OG images:** Saved reports are immutable once created. Set `Cache-Control: public, s-maxage=31536000, immutable` on `/r/[slug]/opengraph-image` so social crawlers and viral reposts never re-render PNGs.
3. **Async email queue:** Enqueue Resend sends through a lightweight background worker (e.g. QStash / Vercel Cron / Inngest) so `/api/leads` responds in <150 ms even if Resend throttles.
4. **Database cleanup & partitioning:** Add a daily cron deleting `rate_limit_events` older than 24 hours so the table stays tiny and indexed in memory.
5. **Automated pricing checks:** Store pricing in a versioned Postgres table updated via a scheduled scraper + human PR review so saved reports can power real price-change alert emails.
