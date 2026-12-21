# Go-To-Market Plan

## Exact target user

**VP of Engineering, CTO, or Head of AI Platform at a Seed to Series B B2B SaaS company (12–80 employees)** spending **$3,000–$40,000/month** on OpenAI, Anthropic, or Google APIs. They still run early launch defaults (one frontier model for every endpoint), do not have a dedicated FinOps hire yet, and own both product velocity and gross margin.

## The moment they need Burnline

Three days after the end-of-month invoice drops—or right after a board/investor deck review flags shrinking gross margin—the founder pings Slack: *"Why did our Anthropic bill double when signups only grew 25%?"* The engineering lead searches:

- `"reduce OpenAI API bill without hurting quality"`
- `"Claude Opus vs Sonnet vs Haiku cost calculator"`
- `"prompt caching batch API savings calculator"`
- `"LLM routing savings estimate"`

They want a concrete dollar answer in two minutes without booking a sales demo first.

## Where they spend time online

- **Communities:** Hacker News (`Show HN` + Ask HN billing threads), `r/LocalLLaMA`, `r/SaaS`, `r/MachineLearning`, Latent Space Discord, EleutherAI/LangChain/LlamaIndex Discords, FinOps Foundation AI working group.
- **Newsletters:** *TLDR AI*, *Ben's Bites*, *The Sequence*, *ByteByteGo*, *Pragmatic Engineer* (high trust with eng leads), *Latent Space*.
- **X / LinkedIn lists:** AI infra builders, indie founders posting Stripe/API-bill screenshots, OpenAI/Anthropic developer advocates, YC batch Slack/WhatsApp groups.

## First 100 users in 30 days ($0 paid budget)

1. **Days 1–5 — Warm outbound to 30 builders (target: 20 audits).** Message former colleagues, YC/cohort alumni, and maintainers of popular OSS AI repos with a direct ask: *"Built a 60-second LLM bill sanity check—no login, deterministic math. Want to test it on one endpoint and tell me where the assumptions break?"*
2. **Days 6–12 — `Show HN` + founder teardown posts (target: 45 audits).** Publish a transparent teardown using three anonymized real workloads (*"How a 45k-chat SaaS support bot can cut its LLM bill 71% without double-counting caching"*), linking straight to a live `/r/[slug]` report people can fork and share.
3. **Days 13–20 — Niche community replies (target: 20 audits).** Monitor Reddit, HN, and Discord threads mentioning high token bills; reply with the actual breakdown math first and link to the saved public report URL only as supporting proof.
4. **Days 21–30 — Newsletter & OSS PR links (target: 15 audits).** Pitch *TLDR AI* / *Ben's Bites* / *Console.dev* (curated dev-tools digest) with the zero-login angle, and share a link in awesome-llm / prompt-caching repo discussions.

## One distribution channel only Meterline could use

**Automated post-onboarding "Shadow Bill Audit" on Meterline's routing gateway.** Meterline can offer a zero-commitment, 15-minute read-only billing export importer inside its gateway onboarding (and partner cloud-credit programs). Existing prospects already hand Meterline invoice CSVs during discovery; piping those directly into Burnline generates a branded `/r/[slug]` board-ready savings memo that champions forward internally to their CFO—turning every sales touch into a shareable artifact.

## Good week-1 numbers

- **150+ unique visitors** landing cold
- **60+ completed audits** (`Calculate my savings` clicked)
- **15+ public share links created** (`/r/[slug]`)
- **8–12 emails captured**, with **2–3 high-savings leads** (>$1,000/mo potential savings) booking a Meterline call
- **Zero** complaints about fabricated savings or broken mobile layout
