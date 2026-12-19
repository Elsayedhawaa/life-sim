# Balance probes and money sinks (weak-area slice D, 2026-12-19)

Base `b5d04856`, worktree `life-sim-weak-d`, branch
`weak-d-balance-money-sink`. No gate list change, no push.

## Probes

`node scripts/bug-hunt.mjs --balance --actions-only --out DIR` runs
123 balance probes (`runBalanceProbes` in `scripts/bug-hunt-lib.mjs`):
eight countries (egy, usa, gbr, sau, deu, ind, bra, jpn) × three eras
(1965, 1995, 2025) × five measures, plus three money-sink ledger
reconciliations. Each probe prints its measured number and the band
it is judged against. Balance failures are reported in the ledger
files and console; they do not change the hunt exit code.

Result on this tree: **114/123 pass**. All wealth-snowball,
rent-floor, insurance-floor, tuition and money-sink-ledger probes
pass. The nine failures are all business ROI (below).

### Wealth snowball — idle rich, 20 years of living basket in
cash+savings, no job, 12 settled months, liquid change %/yr

Before sinks, Egypt 2025 **grew +2.7%/yr doing nothing** (savings
interest outran the basket); Egypt 1995 −0.8%, 1965 −1.8%, and
India/Brazil were partly offset the same way. After sinks:

| era | egy | usa | gbr | sau | deu | ind | bra | jpn |
|---|---|---|---|---|---|---|---|---|
| 1965 | −4.5 | −9.7 | −8.4 | −7.9 | −9.2 | −6.1 | −7.4 | −8.7 |
| 1995 | −3.7 | −9.5 | −9.1 | −8.0 | −9.5 | −6.3 | −5.1 | −9.5 |
| 2025 | −0.3 | −9.5 | −9.1 | −8.6 | −9.4 | −8.1 | −8.1 | −9.1 |

Band: no faster than +2%/yr. Idle wealth now always shrinks; Egypt
2025 is near-flat because its deposit rates are genuinely high.

### Rent floor — cheapest rent ÷ monthly living basket

0.46–0.61 (egy), 1.41–1.43 (usa), 1.68–1.69 (gbr), 0.72–0.79 (sau),
1.23–1.24 (deu), 0.89 (ind), 0.76–0.78 (bra), 0.83 (jpn), stable
across eras. Band 0.25–2.5: all pass. Note the basket excludes
rent, so usa/gbr cheapest rent above the whole basket is the real
shape of those markets, not a floor bug.

### Insurance floor — health premium as % of basket

10.9–13.3% in every country and era. Band 5–25%: all pass. It is
one flat formula (22% of the food basket) everywhere — priced
plausibly, modelled identically; country/era differentiation is
still absent and is not fixed by this slice.

### Tuition — cheapest university year ÷ a year of living basket

egy 0.01–0.03 (public), usa 1.22–1.23, gbr 0 in 1965/1995 then 1.16
in 2025, sau 0, deu 0.07, ind 0.77–0.78, bra 0, jpn 0.51.
Band ≤2 (free public passes): all pass.

### Business ROI — cafe first-year household net ÷ launch capital,
rich owner (30 years of basket in cash)

Before sinks, 2025: egy 0.754, usa 0.957, gbr 0.759, sau 1.929,
deu 0.689, ind 0.503, bra 1.391, jpn 0.971 — seven of eight above
the 0.65 band. After sinks:

| era | egy | usa | gbr | sau | deu | ind | bra | jpn |
|---|---|---|---|---|---|---|---|---|
| 1965 | −1.423 | 0.189 | 0.556 | −3.629 | −0.651 | 0.628 | −1.248 | −1.225 |
| 1995 | 0.867 FAIL | 0.904 FAIL | 0.820 FAIL | −0.176 | 0.661 FAIL | 0.516 | 0.230 | 0.976 FAIL |
| 2025 | 0.553 | 0.790 FAIL | 0.606 | 1.684 FAIL | 0.557 | 0.329 | 1.143 FAIL | 0.800 FAIL |

Sinks cut ROI by roughly 0.1–0.25 but do not fix the underlying
model: a cafe still pays back in under 18 months for a rich owner
in most modern countries, and Saudi 2025 returns 1.68× capital in
year one. The same cafe on a poor owner's cash (one year of basket)
starves and closes within the year (measured usa 2025) — business
performance rides on owner cash, which is the next balance problem,
not a sink problem. These nine FAILs stay in the probe output until
the business model itself is rebalanced.

## Money sinks (`src/systems/moneySinks.js`)

Settled monthly in `settleHouseholdMonth` §16, after rent, living
costs and loan payments, capped by cash+savings actually available
so a sink can never create debt. Each line posts to the ledger by
name (`monthly_settlement`) and prints its own row on the monthly
statement; sink lines sum to `summary.sinkTotal`, settlement rows
sum to the statement net, cash moves by the net (probed 3/3 eras).

1. **Maintenance** — 0.8%/yr of owned-home value + 0.5%/yr of
   appreciating collectibles, monthly. Building service charges,
   property tax, home insurance and car upkeep/fuel/insurance keep
   their existing lines; this is the repairs reserve they never
   covered. Unpaid maintenance becomes a backlog carried into next
   month's quote and wears condition down 1pt/month (floor 40) —
   not forgiven, not bank debt.
2. **Wealth fees** — accountancy/bank/filing at 0.25%/yr on liquid
   wealth above five years of living basket. Labelled as
   administration, not a tax where no wealth tax exists; income,
   business and property tax keep their own lines.
3. **Business reserve** — 10% of a profitable month's net, less
   growth reinvestment already charged in the shop's costs, capped
   at 1% of capital invested. Lands in `capitalInvested`
   (equipment), whose salvage is half, and buys no revenue boost —
   it cannot be withdrawn whole. Losing months reserve nothing.
4. **Family obligations** — liquid wealth above three years of
   basket with living parents/adult children/siblings: expected
   help of 0.08% of liquid/month, capped at half the basket, less
   any remittance already set. Credited to the recipients' own
   savings, split evenly — money moves, never prints.
5. **Charitable/legacy** — only if the will already leaves a
   charity percentage: that percentage (capped 10%) of monthly
   income above the basket, plus 0.05% of liquid/month above
   fifteen years of basket. Totalled in `money.charityGivenTotal`.
   No will percentage, no forced giving. Zakat keeps its own
   annual action.
6. **Lifestyle creep** — the larger of income creep (6% of kept
   income above twice the basket, capped 25% of income) and wealth
   creep (0.15% of liquid/month above ten years of basket), never
   both, scaled by chosen standard (frugal 0.35, comfortable 1,
   generous 0.7, lavish 0.4 — the basket already charges the
   standard itself). Kept income excludes shop gross takings and
   maturing-certificate principal; business profit counts.

A poor household with no property, business or surplus quotes zero
on every line (asserted in the test). An idle rich household pays
about 2.9% of liquid wealth a year in sinks (creep ~1.8, family
~1.0, fees ~0.2) on top of its living basket.

## Tests

`tests/weak-d-money-sinks.test.js` — own file, not in the release
gate list, per slice instruction. Covers poor-zero, rich lines and
caps, no-will-no-charity, frugal creep, settlement/ledger/statement
reconciliation, maintenance backlog and condition wear, business
reserve arithmetic, and the 123 balance probes.
`tests/bug-hunt-system.test.js`, `statement-totals`,
`statement-blocks`, `v585`, `gaps2-settlement` pass.
`tests/v676q-statement-net-equals-the-settlement-rows.test.js`
fails identically on base `b5d04856` (pre-existing, untouched).
