# Weak / cheap / naive areas — audit and rubric

Evidence: `node scripts/weak-area-audit.mjs` (counts below, 2026-12-19)
plus the 2/4/6-lives playtests. This is about depth and feel, not bugs:
a system can be bug-free and still cheap.

## Evidence snapshot

Verified 2026-12-19 by running the script and by independent grep
counts (`find`/`wc`/`grep -rhoE`); where they disagreed, the script
was fixed and the numbers below are the corrected ones.

- 311 source files, 201,192 lines (wc-style; `find src -name '*.js'
  -exec cat {} + | wc -l` reads 201,191 — one file has no trailing
  newline); 430 distinct rendered actions (428 literal
  `data-action="…"` names + file-lawsuit/commit-crime rendered via an
  `action:` field), 662 literal render sites + 6 dynamic
  `data-action="${…}"` sites
- 1,504 test files, 386 in the release gate (25.7%)
- 758 labelled scene choice blocks (of 769 `choices:[…]` arrays; 11
  build their choices by map/spread with no literal `label:`, and 26
  further `choices:` values are not array literals — neither is
  counted), average 2.52 choices, 376 with ≤2 choices (49.6%)
- 20 handler-only actions (dispatched in main.js, never rendered —
  dead content; file-lawsuit/commit-crime were false positives)
- Catalogue mentions in src/data by the script's regex proxy
  (quoted code, `: code`, or `code:`): egy 583, usa 477, sau 390 …
  ind 126, bra/aus 129, sgp 130 — Egypt 4.6× India by that proxy.
  The exact ratio is method-dependent (quoted codes only: egy 518,
  ind 84, 6.2×); the direction is not.
- Thinnest systems by lines are NOT re-export shims: companyGroup,
  companyRestock, businessImprovements… are dense one-line modules,
  1–7 lines but 989–7,463 bytes each. Line count alone misreads
  them; judge thinness by bytes/exports, which the audit now prints.
- God files: views.js 9,483 lines / 240 literal actions;
  megaCareerEduMedical 22,606 lines; completeLifeSystems 5,796 /
  170 exports
- 2,451 "modelled" markers (case-insensitive; 2,338 lower-case
  exact) — honest labelling, but a measure of how much of the
  economy is invented rather than sourced

## Scoring rubric (per system, 0–5 each, evidence required)

| Axis | 0 | 3 | 5 |
|---|---|---|---|
| Depth | one number moves | state, costs, failure modes | chains: choice → consequence → later callback |
| Breadth | one country/era | all 18, era-gated | country law/culture genuinely differs |
| Choices | 1–2, one obviously right | 3+ with trade-offs | no dominant option, NPCs react |
| Consequences | toast only | money/stat/state persist | other people/systems remember |
| Text | template with name swapped | varied, state-aware | generated from who/wants/history |
| Pacing | monthly spam or dead years | decisions at life beats | quiet months, loud turning points |
| Model | flat % / invented | sourced bands, labelled modelled | real law/prices, era curves |

Score with counts: actions, catalogue rows per country, choice-block
sizes, test mentions, playtest pass/fail. A score without a count is
an opinion; the audit script supplies the counts.

## Current reading (playtests + counts)

- **Strong**: Egypt/Gulf marriage, kafala/iqama, zakat/gam'iya,
  property/landlord, estate law — depth 4, breadth 3 (Egypt-heavy).
- **Cheap**: scene choices — half the cards are binary (376 of 758
  labelled blocks ≤2 choices), average 2.52; consequences often end
  at the toast. Text repetition is the felt result: same card, name
  swapped.
- **Naive models**: happiness/peace settling bands, promotion
  performance, business projections, rich-allowance/wealth snowball,
  insurance/rent floors — single-curve models where life is multi-cause.
- **Thin breadth**: ind/bra/aus/sgp/jpn catalogues ~¼ of Egypt's;
  Switzerland/Sweden/Turkey shells in earlier audits; schools/hospitals
  missing for Osaka/Rio/Toulouse in play.
- **Dead content**: 20 handler-only actions; hawala/Embassy-desk
  style titled-but-absent UI was the player-facing version. (The
  dense one-line business modules are real implementations, not
  shims — see the snapshot.)
- **Pacing**: adult monthly cards make a full life ~800–1,000 steps
  headless and impractical manually; childhood yearly is right.
  Quiet-month aggregation exists but low-stakes repeats still dominate.
- **Catalogue dumps**: shop/cars/education lists are deep as data,
  shallow as decisions — price/era/condition rarely change the choice.

## Expansion opportunities, ranked by felt value per effort

1. **Choice depth**: lift binary scenes to 3+ with a cost on every
   option and an NPC-memory callback (soulEngine already tracks wants).
2. **Consequence chains**: job loss → visa → housing → family stress
   as one chain, not four independent cards.
3. **Country parity packs**: ind/bra/aus/sgp schools, hospitals,
   employers, marriage/divorce law — target egy-level mentions ÷2 first.
4. **Model upgrades**: happiness from causes (debt, health, family,
   work) not a settling band; promotion from evidence (pieces, quality,
   attendance) with the maths printed.
5. **Pacing**: adult quiet months auto-aggregate; cards only at beats
   (offer, illness, family, money threshold) — target ≤300 decisions/life.
6. **Dead-content sweep**: render or remove the 20 handler-only
   actions.
7. **Catalogue as decisions**: condition/era/finance terms that make
   the cheap car sometimes wrong and the expensive school sometimes right.
8. **Text generation**: journal/cards from state (who, wants, history)
   with repetition caps per template per life — measure with the hunt's
   scene-repeat invariant.

Re-run `scripts/weak-area-audit.mjs` after each phase; the counts
moving is the proof, not the claim.
