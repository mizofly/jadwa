# The engine

The model is deliberately small and explainable — five formulas, fifteen rules, one score.

## Formulas

Let `price` = selling price per unit, `var` = variable cost per unit, `fees` = selling fees as a % of price, `fixed` = fixed costs per month, `units` = expected month-1 volume, `g` = monthly demand change, `inv` = initial investment, `cap` = monthly capacity (or ∞).

1. **Unit contribution** — `uc = price − var − price × fees%`
2. **Monthly profit** — `profit₁ = units × uc − fixed`
3. **Breakeven units** — `fixed ÷ uc` (defined when `uc > 0`; with `fixed = 0` the breakeven is 0)
4. **Payback month** — the first month whose cumulative profit covers `inv` (volume compounds at `g`, capped at `cap`)
5. **Feasibility score** — `100 − Σ penalties` (see below)

Derived indicators: contribution ratio `uc/price`, breakeven ratio `breakeven ÷ units`, safety margin `1 − breakeven ratio`, horizon ROI `cumulative profit ÷ investment`.

## Worked example (used across the tests and the landing demo)

`price 10, var 4, fees 2%, fixed 2900, units 560, inv 8700, g 0, months 24, cap 1200`

- `uc = 10 − 4 − 0.20 = 5.80` → ratio `0.58`
- `profit₁ = 560 × 5.80 − 2900 = 348`
- `breakeven = 2900 ÷ 5.80 = 500` units → ratio `0.893`, safety margin `0.107`
- Payback: `8700 ÷ 348 = 25` months → beyond the 24-month horizon
- Findings: breakeven tight (medium), payback slow (medium), margin healthy (good) → score `80`, grade `B`

The healthy variant (`units 800`): `profit₁ 1740`, breakeven ratio `0.625`, payback month 5, ROI `4.8×` → score `100` with three healthy checks.

## The fifteen rules

Each rule produces one finding with severity, evidence (the numbers that triggered it) and a recommendation. Texts are generated in both Arabic and English and stored with the snapshot.

| # | check_key | Severity | Fires when |
|---|-----------|----------|------------|
| 1 | `unit.negative_contribution` | critical | `uc ≤ 0` — every sale deepens the loss |
| 2 | `breakeven.unreachable` | high | breakeven units > physical capacity |
| 3 | `profit.monthly_loss` | high | first-month profit < 0 |
| 4 | `breakeven.tight` | medium | breakeven ratio > 0.85 |
| 5 | `margin.thin` | medium | contribution ratio < 0.20 |
| 6 | `payback.slow` | medium | investment not recovered within the horizon |
| 7 | `margin.very_high` | low | contribution ratio > 0.85 (missing costs?) |
| 8 | `growth.aggressive` | low | assumed growth > 15% per month |
| 9 | `growth.declining` | low | assumed decline < −5% per month |
| 10 | `fees.high` | low | selling fees > 10% of price |
| 11 | `capacity.tight` | low | expected volume ≥ 90% of capacity |
| 12 | `scale.tiny` | info | month-1 revenue < 500 |
| 13 | `margin.healthy` | good | ratio ≥ 0.40 and profit > 0 |
| 14 | `breakeven.comfortable` | good | safety margin ≥ 0.35 and profit > 0 |
| 15 | `payback.fast` | good | payback within 12 months |

## Scoring

Start at 100, subtract per warning finding: **critical 35, high 20, medium 10, low 4, info 0** (healthy checks subtract nothing). Floor at 0.

| Grade | Score | Meaning |
|-------|-------|---------|
| A | 90+ | Low failure risk |
| B | 80+ | Stable with cautions |
| C | 65+ | Limited safety margin |
| D | 50+ | High failure risk |
| F | < 50 | Not viable as entered |

## Sensitivity grid

First-month profit recomputed for price ∈ {−20, −10, 0, +10, +20}% crossed with demand ∈ {−20, −10, 0, +10, +20}% — 25 scenarios, rendered as a heat table on the results page and in the PDF.

## Limitations (also printed in every report)

- Taxes, payroll nuance, inventory timing and seasonal curves are out of scope.
- Demand is the user's assumption; the engine shows its consequences.
- Results are snapshots: re-run the analysis whenever a number changes.
- A high score means the entered plan is coherent — not that the market will buy it.
