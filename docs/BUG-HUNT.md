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
node scripts/bug-hunt.mjs --seed 12345 --out /tmp/hunt
```

Exit 1 when critical/high bugs are found, so it can gate a branch.
Output: `bug-ledger.md` + `bug-ledger.json` in `--out` (default cwd).
One life takes roughly 5–10 s; 72 lives is a coffee, not an afternoon,
and lives are independent, so shard by `--countries` to parallelise.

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
- same scene dealt 6+ times in a row is flagged

**Action matrix** (`runActionMatrix`): curated engine actions probed
normal / insufficient / repeat-click / expired / own-country /
quote=charge / save-reload — passport renewal, consular visa apply,
savings deposit/withdraw, gold buy/sell round trip, bank certificate,
credit-card pay-full, JSON save round trip. A refusal must charge
nothing and say why; a repeat must not double-charge; a round trip
must not mint money.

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
- The action matrix is curated, not all 413 data-actions; extend
  `runActionMatrix` when a new money/state action lands.
- Invariants are necessary, not sufficient: plausible-but-wrong
  economics (rent 68/month, insurance 1/month) need balance probes,
  not consistency checks.

## Gate

`tests/bug-hunt-system.test.js` is in the release gate list: it runs
the action matrix plus two short seeded lives and asserts the harness
itself works (probes pass, ledger dedupes, invariants catch planted
corruption). Full hunts stay a manual/branch command — the gate must
stay fast.
