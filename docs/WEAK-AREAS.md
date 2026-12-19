# Weak / cheap / naive areas — audit and rubric

Evidence: `node scripts/weak-area-audit.mjs` (counts below, 2026-12-19)
plus the 2/4/6-lives playtests. This is about depth and feel, not bugs:
a system can be bug-free and still cheap.

## Evidence snapshot

- 311 source files, ~201k lines; 432 distinct player actions, 668 render sites
- 1,503 test files, 385 in the release gate (25.6%)
- 660 scene choice blocks, average 2.51 choices, 332 with ≤2 choices (50%)
- 22 handler-only actions (dispatched, never rendered — dead content)
- Catalogue mentions in src/data: egy 583, usa 477, sau 390 … ind 126,
  bra/aus 129, sgp 130 — Egypt has 4.6× India's catalogue depth
- Thinnest systems are 2–8 line re-export shims (companyGroup,
  companyRestock, businessImprovements…) — breadth on paper, one real
  implementation behind many names
- God files: views.js 9,484 lines / 242 actions; megaCareerEduMedical
  22,606 lines; completeLifeSystems 5,797 / 170 exports
- 2,451 "modelled" markers — honest labelling, but a measure of how
  much of the economy is invented rather than sourced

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
- **Cheap**: scene choices — half the cards are binary, average 2.51;
  consequences often end at the toast. Text repetition is the felt
  result: same card, name swapped.
- **Naive models**: happiness/peace settling bands, promotion
  performance, business projections, rich-allowance/wealth snowball,
  insurance/rent floors — single-curve models where life is multi-cause.
- **Thin breadth**: ind/bra/aus/sgp/jpn catalogues ~¼ of Egypt's;
  Switzerland/Sweden/Turkey shells in earlier audits; schools/hospitals
  missing for Osaka/Rio/Toulouse in play.
- **Dead content**: 22 handler-only actions; business shim modules
  (2–8 lines) promise systems that are one engine; hawala/Embassy-desk
  style titled-but-absent UI was the player-facing version.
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
6. **Dead-content sweep**: render or remove the 22 handler-only
   actions; collapse shim modules or give them real rules.
7. **Catalogue as decisions**: condition/era/finance terms that make
   the cheap car sometimes wrong and the expensive school sometimes right.
8. **Text generation**: journal/cards from state (who, wants, history)
   with repetition caps per template per life — measure with the hunt's
   scene-repeat invariant.

Re-run `scripts/weak-area-audit.mjs` after each phase; the counts
moving is the proof, not the claim.
