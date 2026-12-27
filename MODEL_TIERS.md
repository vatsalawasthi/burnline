# Model Quality Tiers

Burnline maps every model to a numeric quality rank per task type:
- **Tier 3 — Frontier (`must_stay_frontier`):** Long-horizon reasoning, complex code, or high-stakes multi-step workflows.
- **Tier 2 — Capable (`good_enough`):** Strong everyday production quality with occasional edge-case trade-offs.
- **Tier 1 — Economy (`cheapest_that_works`):** Narrow, structured, or easily verified tasks where latency and cost dominate.

## Primary benchmark & documentation sources

- **LiveBench 2.0 (contamination-free objective suite):** https://livebench.ai/
  - Overall leaders observed 2026-12-21: Gemini 4 Neon (**85.7**), Claude Fable 5.2 (**85.1**), GPT-6.3 Astra (**85.0**), Claude Opus 5.5 (**82.3**), Gemini 4 Carbon (**82.2**).
  - Coding suite: GPT-6.3 Astra (**88.6**), Claude Fable 5.2 (**79.2**), Gemini 4 Neon (**79.0**).
  - Reasoning suite: GPT-6.3 Astra (**90.1**), Gemini 4 Neon (**89.6**), Claude Fable 5.2 (**88.8**).
  - Mid/value tier reference points: DeepSeek V4.1 Flash (**~70.2** overall), Mistral 5 Flash / Large preview range (**~70.0** overall).
- **Artificial Analysis (intelligence vs price/latency):** https://artificialanalysis.ai/leaderboards/models
- **SWE-bench (real-world repo coding):** https://www.swebench.com/
- **Provider tiering docs:** https://openai.com/api/pricing · https://claude.com/pricing · https://ai.google.dev/gemini-api/docs/pricing · https://docs.mistral.ai/platform/pricing/ · https://api-docs.deepseek.com/quick_start/pricing

## Task-type tier matrix

| Model | Chat | Classification | Summarisation | Code gen | RAG / Q&A | Agentic |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-6.3 Astra | 3 | 3 | 3 | 3 | 3 | 3 |
| GPT-6.2 Sol | 3 | 3 | 3 | 2 | 2 | 2 |
| GPT-6 Luna | 1 | 2 | 1 | 1 | 1 | 1 |
| Claude Fable 5.2 | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Opus 5.6 | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Opus 5.5 | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Sonnet 5.6 | 3 | 3 | 3 | 2 | 2 | 2 |
| Claude Sonnet 5.5 | 3 | 3 | 3 | 2 | 2 | 2 |
| Claude Haiku 5.5 | 1 | 2 | 1 | 1 | 1 | 1 |
| Gemini 4 Neon | 3 | 3 | 3 | 3 | 3 | 3 |
| Gemini 4 Carbon | 3 | 3 | 3 | 3 | 3 | 3 |
| Gemini 4 Hydrogen | 3 | 3 | 2 | 2 | 2 | 2 |
| Gemini 3.5 Flash-Lite | 1 | 2 | 1 | 1 | 1 | 1 |
| Mistral Large 4 | 2 | 3 | 2 | 2 | 2 | 2 |
| Mistral 5 Flash | 2 | 2 | 2 | 1 | 2 | 1 |
| Mistral 5 Nano | 1 | 1 | 1 | 1 | 1 | 1 |
| DeepSeek V4 Pro | 2 | 3 | 2 | 2 | 2 | 2 |
| DeepSeek V4.1 Flash | 2 | 2 | 2 | 1 | 2 | 1 |
| Llama 3.1 405B (Together) | 2 | 2 | 2 | 2 | 2 | 1 |
| Llama 3.3 70B (Together) | 2 | 2 | 2 | 1 | 2 | 1 |
| Llama 3.1 8B Turbo (Together) | 1 | 1 | 1 | 1 | 1 | 1 |
| Llama 3.3 70B SpecDec (Groq) | 2 | 2 | 2 | 1 | 2 | 1 |

## Where judgment was required

1. **Classification vs open-ended chat:** Public leaderboards like LiveBench 2.0 focus heavily on long-horizon coding/research, not simple JSON tagging. Small models (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`) are placed at **Tier 2** for classification/extraction because constrained label sets behave much better on small models than open-ended chat.
2. **DeepSeek V4.1 Flash & Mistral Large 4 (~70 overall):** Strong enough for everyday chat, RAG, and summarisation (**Tier 2**), but kept **below Tier 3** for complex coding and autonomous agentic tasks where top flagships lead by ~15 points on LiveBench 2.0.
3. **Open-weight Llama 3.1/3.3 family:** Reliable for structured workloads and self-hosting compliance needs (**Tier 2** on 70B/405B), though dated versus late-2026 frontier closed models — so they are intentionally not placed in Tier 3.
4. **Routing easy-request shares (`ROUTING_EASY_SHARE` in `src/lib/types.ts`):** Splits (classification 60%, chat 35%, RAG 30%, summarisation 25%, code 15%, agentic 10%) are conservative engineering assumptions rather than leaderboard numbers. Users can toggle the routing lever off completely if they do not want to operate a router.
