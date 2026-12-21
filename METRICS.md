# Metrics

Burnline is a diagnostic lead-generation tool that most teams run **2–4 times a year** (when an invoice spikes or a new model ships). Daily Active Users (DAU) is the wrong metric—optimising for DAU would encourage gimmicks instead of fast, decisive answers.

## North Star metric

**High-Savings Public Reports Shared or Saved per Week** *(defined as completed audits with ≥$1,000/month in verified self-serve savings where the user either submitted their email or copied/created a `/r/[slug]` link).*

Why this metric: it captures both sides of the business in one number. For the user, it proves the audit found genuinely material savings worth saving or sharing with a teammate. For Meterline, it directly tracks qualified pipeline—teams with enough waste to justify a committed-capacity and routing conversation.

## 3 input metrics that drive it

1. **Audit completion rate** (`completed_audit` ÷ `landing_visit`): Measures whether cold traffic from HN/X understands the value prop and gets through either plain-English intake or the manual form without bouncing. Target: **≥35%**.
2. **Intake trust / edit-through rate** (`calculate_after_intake` ÷ `intake_parsed`): Measures whether users actually trust the LLM-extracted workload lines enough to review and calculate (instead of abandoning after seeing bad guesses). Target: **≥70%**.
3. **Share & lead conversion rate (on ≥$1,000/mo audits)** (`(email_submitted + share_link_created)` ÷ `high_savings_audit`): Measures whether the results page feels credible and screenshot-worthy enough to pass internally or book a call. Target: **≥18%**.

## What I'd instrument first

Five lightweight, privacy-safe server/client events (no cookies, no PII in payloads):

- `audit_started` (method: `intake` | `manual` | `preset`)
- `intake_completed` (status: `ok` | `invalid` | `timeout` | `cap_hit` | `disabled`)
- `audit_calculated` (savings band: `minimal` | `moderate` | `high`, line count)
- `share_link_created` (slug, savings band)
- `lead_submitted` (intent: `save_report` | `book_call` | `price_alert`, savings band)

## What number would make me change direction

If after **300 completed audits** the **high-savings share/save conversion stays below 5%** (fewer than 15 emails/links on qualified workloads), OR **zero qualified leads book a call** after seeing the Meterline >$1,000/mo callout, the calculator isn't overcoming skepticism. I would pivot from generic token estimates to **Usage CSV import** (OpenAI/Anthropic billing exports) + a **live side-by-side prompt spot-check**, because engineers trust their own real invoice and real prompt outputs far more than estimated averages.
