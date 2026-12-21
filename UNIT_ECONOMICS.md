# Unit Economics

All figures below are explicit planning assumptions for Meterline (a fictional committed-capacity and routing-gateway business).

## What a converted customer is worth (LTV)

Assume an average converted customer (Seed–Series B SaaS) spends **$15,000/month** on LLM APIs today:

- After self-serve optimisation (average ~40% drop), remaining API spend is **$9,000/month**.
- With Meterline's flat **20% committed-use discount**, the customer pays Meterline **$7,200/month** (`$86,400/year` gross billings).
- **Gross margin assumption:** Committed capacity reselling + routing gateway yields **18% net gross margin** (bulk wholesale discount ~30–32% off list, resold at 20% off list, minus ~2% gateway/infra/support cost).
- **Gross profit per customer:** `$86,400 × 18%` = **`$15,552/year`** (`$1,296/month`).
- **Retention assumption:** 24-month average customer lifetime (reflecting annual committed contracts + sticky routing rules).
- **Customer LTV (gross profit):** `$15,552 × 2` = **`$31,104`** (or **`$172,800` gross revenue LTV**).

*(Note: Because Meterline is a usage-based reseller, counting **gross profit** rather than pass-through token revenue keeps the payback math honest.)*

## Customer acquisition cost (CAC) by GTM channel

| Channel | Est. founder/eng time & cost per customer | Notes |
| :--- | :--- | :--- |
| Warm founder outbound (30 contacts) | ~$250 time cost | High reply rate; 2 hrs outreach per closed deal |
| `Show HN` / teardown content | ~$150 amortized | One 6-hr post drives bursts of organic audits |
| Community replies (Discord/Reddit) | ~$400 time cost | Labor-intensive, highest technical credibility |
| Public `/r/[slug]` viral share loop | **~$20–$40** marginal | Dynamic OG cards bring peers at near-zero cost |
| Tool hosting + intake LLM cap | **<$5/day** (~$150/mo fixed) | Hard-capped at `$5/day` in code |

**Blended early CAC (excluding paid ads):** **~$400–$800** in founder/eng time per paying customer—giving a **>35x gross-profit LTV:CAC** at small scale (dropping toward 6x–10x once paid channels and AE salaries enter).

## Conversion funnel needed for profitability

Assume 1,000 completed Burnline audits/month at steady state:

- **1,000 completed audits**
- **12% leave email** → `120 leads`
- **20% of leads qualify as >$1,000/mo savings** → `24 high-savings leads`
- **25% of high-savings leads book a call** → `6 calls booked`
- **25% of calls convert to paying customer** → **`1.5 paying customers/month`**

Check economics at **$150/mo tool cost + ~20 hrs sales/content time ($1,500 loaded)**:
- Monthly cost: **$1,650**
- Monthly gross profit added (1.5 × $15,552/yr): **$23,328 annualized** (**$1,944/mo recurring gross profit** added *every single month*).
- **Payback:** **< 1 month** even at 1.5 deals/month. Break-even requires only **~0.13 customers/month** (1 deal every 8 months) on direct infra cost, or **~1.3 customers/month** to cover loaded founder time.

## What must be true to drive $1M ARR in 18 months

First define ARR carefully:
- At **$86,400 gross ARR per customer** → need **~12 paying customers** (`12 × $86,400 = $1.04M` gross billings ARR).
- At **$15,552 net gross-profit ARR per customer** (stricter SaaS-equivalent bar) → need **~65 paying customers** (`65 × $15,552 = $1.01M` net ARR).

To hit the stricter **65 net customers in 18 months** (~3.6 deals/month):

1. **Funnel volume:** ~2,400 completed audits/month (2.4× the baseline above) via SEO pages for model comparisons, recurring pricing-change teardowns, and the `/r/[slug]` share loop.
2. **Conversion lift:** Improve `audit → call` from **0.6%** to **1.5%** by shipping Usage CSV import and live prompt spot-checks so high-spend teams trust the savings enough to book immediately.
3. **Wholesale margin holds ≥18%:** Model providers continue granting volume commitments wide enough to resell at 20% off list without eroding margin.
4. **Churn stays under 15%/yr:** Routing quality checks keep latency and accuracy regressions near zero so teams renew year two.
