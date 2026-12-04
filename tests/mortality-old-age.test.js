import assert from 'node:assert/strict';
/* v707 - OLD AGE HAS NO PLATEAU. The annual chance of dying used to be
   clamped at 0.6 and the life table stopped at 105, so from 105 on the
   hazard never rose again: a life could take a 40% chance of another year
   for ever, and the oldest age the game could print was unbounded. The table
   now carries the same source's older ages (SSA 2023 period life table) up to
   119 and the cap is certainty. This test pins the shape, not one number:
   the chance rises with age, reaches 1 by the last anchor, and no age above
   the table survives a year. */
const M = await import('../src/systems/mortalityModel.js');

const prob = (age, gender = 'm', country = 'egy') => M.baselineAnnualDeathProb({
  player: { age, gender },
  medical: { conditions: [] },
  vitals: { health: 100 },
  country,
  year: 2020
});

let last = 0;
for (const age of [60, 70, 80, 85, 90, 95, 100, 105]) {
  const q = prob(age);
  assert.ok(q >= last, `the chance at ${age} (${q}) is not below the chance at the younger age (${last})`);
  last = q;
}
assert.ok(prob(105) > 0.6, `at 105 the chance must be past the old 0.6 plateau, got ${prob(105)}`);
assert.equal(prob(119), 1, 'at the last table age the chance is certainty');
assert.equal(prob(125), 1, 'past the table nobody survives');
assert.ok(prob(110) > prob(105), 'the hazard keeps rising past 105');
console.log('mortality old age OK');
