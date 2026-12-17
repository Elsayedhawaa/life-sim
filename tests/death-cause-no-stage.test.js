import assert from 'node:assert/strict';
import { rollMortality } from '../src/systems/mortalityModel.js';
/* A death cause names the illness, never its stage: "of lung cancer
   (stage IV) after years of failing health" reads like a chart note, not
   how anyone would say it. The stage still drives the odds and still
   shows on diagnosis and treatment lines; it just stays out of the
   cause. All three rollMortality paths that name a condition are swept:
   the disease roll, the critical-health ("failing health") roll, and
   the baseline old-age roll naming the worst real condition. */
const mk = (seed, cond, health, age) => ({
  seed, year: 2033, country: 'egy', gameOver: false,
  player: { age, gender: 'm', vitals: { health } },
  skills: { fitness: 50 },
  medical: { conditions: [{ ...cond }] }
});
const sweep = (cond, health, age, seeds = 2000) => {
  const counts = {};
  for (let seed = 1; seed <= seeds; seed++) {
    const r = rollMortality(mk(seed, cond, health, age));
    if (!r) continue;
    assert.equal(r.died, true);
    assert.ok(!r.cause.includes('(stage'), `death cause prints a stage: ${r.cause}`);
    counts[r.cause] = (counts[r.cause] || 0) + 1;
  }
  return counts;
};

/* Critical health: treated heart disease carries a real risk, so the
   failing-health roll names it. Its stage is "stable" on the record. */
const failing = sweep(
  { id: 'heart_disease', label: 'Heart Disease', stage: 'stable', sinceYear: 2030, managed: true, treatmentStatus: 'treated' },
  2, 60);
assert.ok(failing['of heart disease after years of failing health'] > 0,
  `the failing-health path was reached: ${JSON.stringify(failing)}`);
assert.deepEqual(Object.keys(failing).sort(),
  ['in a car accident', 'of heart disease', 'of heart disease after years of failing health']);

/* Disease roll: untreated stage IV lung cancer. */
const cancer = sweep(
  { id: 'lung_cancer', label: 'Lung Cancer', stage: 'IV', sinceYear: 2030, managed: false, treatmentStatus: 'untreated' },
  50, 60);
assert.ok(cancer['of lung cancer'] > 0, `the disease path was reached: ${JSON.stringify(cancer)}`);
assert.deepEqual(Object.keys(cancer).sort(), ['in a car accident', 'of lung cancer']);

/* Baseline roll at 80 naming the worst real condition: the treated
   heart disease alone (1.5%/yr) cannot account for this many named
   deaths in 2000 seeds, so the baseline path is the one naming it. */
const baseline = sweep(
  { id: 'heart_disease', label: 'Heart Disease', stage: 'stable', sinceYear: 2030, managed: true, treatmentStatus: 'treated' },
  50, 80);
assert.ok(baseline['of heart disease'] > 100,
  `the baseline path named the condition: ${JSON.stringify(baseline)}`);
assert.deepEqual(Object.keys(baseline).sort(), ['in a car accident', 'of heart disease']);

console.log('death cause no stage OK', JSON.stringify({ failing, cancer, baseline }));
