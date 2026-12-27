# Pricing Sources

Every price in `src/lib/models.ts` traces directly to an official pricing page below. Checked on **2026-12-21**.
*(Re-verify prices right before final submission in case a provider announces a rate change.)*

## OpenAI
- `gpt-6.3-astra`: input $8.00 / output $40.00 per 1M tokens (short context ≤272K) — https://openai.com/api/pricing — checked 2026-12-21
- Prompt caching (`gpt-6.3-astra`): write $10.00 (30m) / read $0.40 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-21
- `gpt-6.2-sol`: input $2.00 / output $10.00 per 1M tokens (short context ≤272K) — https://openai.com/api/pricing — checked 2026-12-21
- Prompt caching (`gpt-6.2-sol`): write $2.50 (30m) / read $0.10 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-21
- `gpt-6-luna`: input $0.10 / output $0.50 per 1M tokens (short context ≤272K) — https://openai.com/api/pricing — checked 2026-12-21
- Prompt caching (`gpt-6-luna`): write $0.125 (30m) / read $0.01 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-21
- Batch API: 50% discount off standard input/output rates (24h window) — https://platform.openai.com/docs/guides/batch — checked 2026-12-21

## Anthropic
- `claude-fable-5-2`: input $8.00 / output $40.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- Prompt caching (`claude-fable-5-2`): write $10.00 (5m) / $16.00 (1h) / read $0.20 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- `claude-opus-5-6`: input $4.00 / output $20.00 per 1M tokens (released 2026-12-21; same list rate as Opus 5.5) — https://claude.com/pricing — checked 2026-12-27
- Prompt caching (`claude-opus-5-6`): write $5.00 (5m) / $8.00 (1h) / read $0.20 per 1M tokens — https://claude.com/pricing — checked 2026-12-27
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- Prompt caching (`claude-opus-5-5`): write $5.00 (5m) / read $0.20 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- `claude-sonnet-5-6`: input $2.00 / output $10.00 per 1M tokens (released 2026-12-21; same list rate as Sonnet 5.5) — https://claude.com/pricing — checked 2026-12-27
- Prompt caching (`claude-sonnet-5-6`): write $2.50 (5m) / $4.00 (1h) / read $0.10 per 1M tokens — https://claude.com/pricing — checked 2026-12-27
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- Prompt caching (`claude-sonnet-5-5`): write $2.50 (5m) / read $0.10 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- `claude-haiku-5-5`: input $0.10 / output $0.50 per 1M tokens (≤100K tokens; $0.50/$2.50 above 100K) — https://claude.com/pricing — checked 2026-12-21
- Prompt caching (`claude-haiku-5-5`): write $0.125 (5m) / read $0.01 per 1M tokens — https://claude.com/pricing — checked 2026-12-21
- Message Batches API: 50% discount across input, output, cache writes, and cache reads — https://docs.anthropic.com/en/docs/build-with-claude/batch-processing — checked 2026-12-21

## Google (Gemini)
- `gemini-4-neon`: input $3.00 / output $15.00 per 1M tokens (incl. thinking) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Prompt caching (`gemini-4-neon`): read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- `gemini-4-carbon`: input $4.00 / output $20.00 per 1M tokens (incl. thinking) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Prompt caching (`gemini-4-carbon`): read $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- `gemini-4-hydrogen`: input $1.50 / output $7.50 per 1M tokens (incl. thinking) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Prompt caching (`gemini-4-hydrogen`): read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- `gemini-3.5-flash-lite`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Prompt caching (`gemini-3.5-flash-lite`): read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Batch API: 50% discount on paid-tier models — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21

## Mistral
- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21
- Prompt caching (`mistral-large-4`): read $0.07 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21
- `mistral-5-flash`: input $0.21 / output $0.60 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21
- Prompt caching (`mistral-5-flash`): read $0.025 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21
- `mistral-5-nano`: input $0.105 / output $0.30 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21
- Prompt caching (`mistral-5-nano`): read $0.0125 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21
- Batch API: 50% discount on standard rates — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-21

## DeepSeek
- `deepseek-v4-pro`: peak input $1.32 / output $3.96 per 1M tokens (off-peak $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Prompt caching (`deepseek-v4-pro`): peak hit $0.044 / off-peak hit $0.022 per 1M tokens (automatic) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- `deepseek-flash` (DeepSeek-V4.1-Flash): peak input $0.30 / output $1.20 per 1M tokens (off-peak $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Prompt caching (`deepseek-flash`): peak hit $0.006 / off-peak hit $0.003 per 1M tokens (automatic) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Off-peak window (replaces Batch API): 50% off outside 01:00–04:00 and 06:00–10:00 UTC Mon–Fri (excl. Chinese public holidays) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- *Note:* DeepSeek retired legacy `deepseek-chat` / `deepseek-reasoner` model IDs and currently exposes two direct API models.

## Together AI (Open-Weight Llama)
- `llama-3.1-405b-instruct`: input $3.50 / output $3.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- `llama-3.3-70b-instruct`: input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- `llama-3.1-8b-instruct-turbo`: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- Prompt caching: not billed/available on serverless Llama endpoints — https://www.together.ai/pricing — checked 2026-12-21
- Batch API: up to 50% discount on eligible serverless models (24h window) — https://www.together.ai/pricing — checked 2026-12-21

## Groq (Open-Weight LPU option)
- `llama-3.3-70b-specdec`: input $0.59 / output $0.99 per 1M tokens — https://groq.com/pricing — checked 2026-12-21
- Prompt caching: not supported; Batch API: not applied in engine (`0%` discount) — https://groq.com/pricing — checked 2026-12-21
