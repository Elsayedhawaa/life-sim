# Automated bug hunting

Live playing finds UI/text nonsense but is slow and cards get rotated
uninspected. This system is the other half: seeded headless lives with
invariant checks, a curated action matrix, and a deduped bug ledger.
Muse still plays sampled lives in the browser for what automation
misses; Instinct gates/merges/verifies live. Elsayed only rules design
choices — no note-taking burden.

## Run it

```
node scripts/bug-hunt.mjs                 # 18 lives, one per country, wealth/era rotated
node scripts/bug-hunt.mjs --lives 72      # 18 countries x 4 wealth classes (era rotated)
node scripts/bug-hunt.mjs --countries egy,usa --wealth poor,ultra_rich --eras 1965,2005
node scripts/bug-hunt.mjs --actions-only  # action matrix only, seconds
node scripts/bug-hunt.mjs --balance --actions-only  # + 123 balance probes
node scripts/bug-hunt.mjs --seed 12345 --out /tmp/hunt
```

Exit 1 when critical/high bugs are found, so it can gate a branch.
Output: `bug-ledger.md` + `bug-ledger.json` in `--out` (default cwd).
One life takes roughly 12 s, so 72 lives is about 15 minutes serial —
a coffee, not an afternoon — and lives are independent, so shard by
`--countries` to parallelise. A life that does not die is reported at
the age it actually stopped at (`alive@63 (maxSteps)`), never at the
age cap.

## What it checks

**Seeded lives** (`scripts/bug-hunt-lib.mjs: runLife`): every country ×
wealth class (poor/middle/rich/ultra_rich) × era (1965/1980/1995/2005),
birth to death, scene choices varied by position — never always first.
After every turn, invariants:

- age matches date of birth; month in range; stats 0–100
- money finite; loan balances never negative; certificates mature
- city belongs to the country lived in
- relations exist; no dead spouse/partner still active; spouse ≠ ex;
  children younger than the player
- passport issued ≤ expiry; no visa application OPEN past its deadline;
  no visitor visa pending for your own citizenship
- journal free of `undefined`/`NaN`/`[object`; no mahr/shabka/qa'ima/
  salonat leakage outside Egypt/Gulf contexts
- at death, estate value equals the net-worth lines less pension
- same scene dealt 6+ times in a row is flagged; two scenes
  alternating A/B/A/B 12 times within a month are flagged as a loop
  (each switch used to reset the repeat run, so the loop was invisible)
- a life that exhausts its steps without dying, before the age cap,
  is a high-severity `no-death` finding, not a silent pass; reaching
  the age cap alive is the cap working, not a bug

**Action matrix** (`runActionMatrix`, 50 probes, ~5 s): curated engine
actions probed normal / insufficient / repeat-click / expired /
own-country / quote=charge / save-reload. Coverage: passport renewal,
consular visa apply, savings deposit/withdraw, gold round trip;
personal-loan borrow (ceiling, cooling-off) and recorded-debt repay;
credit-card apply/repeat/ineligible tier, minimum and full payment,
close with and without a balance; bank certificate buy and normal
maturity (principal + final coupon, checked against a never-bought
clone through the monthly settlement); health-insurance buy and claim
(the insured hospital bill is the quoted discounted bill), car
insurance year; car buy/sell and licence/insufficient refusals; home
rent, cash buy/sell round trip, mortgage, early principal repay, and
the low-income mortgage refusal; job apply (eligible, ineligible,
repeat), promotion interview; business launch (total charge equals
the named ledger lines: capital + opening stock + first rent + staff
starting costs) and close salvage; engagement and wedding
quote=charge, baby toggle, divorce plan-to-court; trip plan/cancel/
take and the foreign-trip visa gate; shopping buy/resell, pet
adoption, surgery, postgraduate enrolment, zakat, remittance and
hawala corridor quotes, will/charity clamp. A refusal must charge
nothing and say why; a repeat must not double-charge; a round trip
must not mint money. A few probes seed state a played life would have
earned (valid licence, experienced salary, a spouse who wants
children, a degree, family back home) — each such fixture is named in
the probe detail.

**Known probe bugs:** none. `KNOWN_PROBE_BUGS` in
`scripts/bug-hunt-lib.mjs` is empty since the 72-life fixes
(2026-12-19) — `applyForJob (repeat-same-job)` now refuses in
`checkJobApplication` instead of re-hiring you and resetting
`monthsInRole`. The gate test still asserts the failing set is
exactly that list, so a new probe failure breaks the gate until it
is fixed or listed there with the bug named.

**Bug ledger** (`buildLedger`): findings deduped by kind + normalised
detail, severity (critical/high/medium/low), occurrence count, lives
affected with seed for exact reproduction, first evidence, and a
regression-test slot. Fixing a bug means: reproduce from the seed,
fix, add the regression test named in the ledger, re-run the hunt.

## Limits, honestly

- Headless engine only: no rendering, layout, banner, overlay or
  card-wording checks. Browser lives still cover those.
- Scene choices are varied but not inspected; a nonsense card with
  consistent state passes here and needs a human/browser pass.
- The action matrix is curated, not all 430 rendered actions; extend
  `runActionMatrix` when a new money/state action lands.
- Invariants are necessary, not sufficient: plausible-but-wrong
  economics need balance probes, not consistency checks. Those now
  exist (`--balance`, 123 probes: wealth snowball, rent/insurance
  floors, tuition, business ROI, money-sink ledger, eight countries
  × 1965/1995/2025; design and numbers in
  `docs/BALANCE-MONEY-SINKS.md`). They are not gated, and business
  ROI failures stay reported until that model is rebalanced.

## Gate

`tests/bug-hunt-system.test.js` is in the release gate list: it runs
the action matrix plus two short seeded lives and asserts the harness
itself works (probes pass except the known-bug list, ledger dedupes,
invariants catch planted corruption). Ledger regressions live in
`tests/bug-hunt-ledger-fixes.test.js` and
`tests/bug-hunt-72-fixes.test.js`, also gated. Full hunts stay a
manual/branch command — the gate must stay fast.
