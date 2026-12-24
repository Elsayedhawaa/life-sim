/* Mortality keyed draws (2026-12-24): counter-based uniforms keyed by
   life seed | player | year | purpose | key. The property, not a fixture:
   same seed, same life, same death year and cause whether or not a
   hazard-neutral card is inserted past 60 and whether or not the card
   stream is otherwise perturbed. This inverts the publisher's 20-life
   three-arm experiment (substituting/queueing the will card moved 13 of
   19/20 deaths under the sequential mortRand stream) into a gate.
   Probabilities are untouched; WHO baseline and weak3-c calibration are
   the flat-baseline proofs and run in their own files. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const mort = await import('../src/systems/mortalityModel.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickHealthAndMortalityYearly } = await import('../src/systems/healthDirectorEngine.js');
const { rand } = await import('../src/core/rng.js');

// 1. Invariance unit: arbitrary main-stream draws, other-purpose mortality
//    draws, and scene/journal/sceneCounts mutation between reads leave
//    every keyed uniform identical.
{
  const S = { seed: 424242, year: 2061, rngState: 12345, sceneCounts: {}, journal: [] };
  const slots = [['baseline', ''], ['accident', ''], ['critical', ''],
    ['disease', 'lung_cancer:2058'], ['onset', ''], ['onset-pick', ''],
    ['stage', 'colon_cancer:2061'], ['treatment', 'colon_cancer:2061:24732'],
    ['aging-sign', 'aging_memory']];
  const before = slots.map(([p, k]) => mort.mortDraw(S, p, k));
  for (let i = 0; i < 500; i++) rand(S);                       // card stream perturbed
  for (let i = 0; i < 50; i++) mort.mortDraw(S, 'unrelated-' + i, 'x');
  S.sceneCounts.will_card = 1; S.journal.push({ text: 'a card appeared' });
  S.mortalityRng = 987654321;                                  // old stream field is unread
  const after = slots.map(([p, k]) => mort.mortDraw(S, p, k));
  assert.deepEqual(after, before, 'keyed uniforms invariant under stream/scene perturbation');
  for (const u of before) assert.ok(u >= 0 && u < 1, 'uniform in [0,1)');
  // Adjacent years and sibling purposes are different slots.
  assert.notEqual(mort.mortDraw(S, 'baseline'), mort.mortDraw({ ...S, year: 2062 }, 'baseline'),
    'adjacent year, different uniform');
  assert.notEqual(mort.mortDraw(S, 'baseline'), mort.mortDraw(S, 'accident'),
    'sibling purpose, different uniform');
}

// 2. Uniformity sanity: mean near 1/2, no visible adjacent-year correlation
//    (the murmur finalizer doing its job on near-identical keys).
{
  const us = [];
  for (let seed = 1; seed <= 200; seed++)
    for (let year = 2026; year < 2126; year++)
      us.push(mort.mortDraw({ seed, year }, 'baseline'));
  const mean = us.reduce((a, b) => a + b, 0) / us.length;
  assert.ok(Math.abs(mean - 0.5) < 0.01, 'baseline draws uniform, mean ' + mean.toFixed(4));
  let num = 0, den = 0;
  for (let i = 0; i + 1 < us.length; i++) { num += (us[i] - mean) * (us[i + 1] - mean); den += (us[i] - mean) ** 2; }
  assert.ok(Math.abs(num / den) < 0.02, 'adjacent-year correlation near zero: ' + (num / den).toFixed(4));
}

// 3. The property: 20 seeded lives, three arms past 60 — no card,
//    substituted card, extra card — hazard-neutral choices scripted.
//    Death year and cause identical across arms in all 20.
function runLife(seed, arm) {
  const S = createNewLifeState({ country: 'egy', seed, birthYear: 1966, familyTier: 'middle', gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S);
  S.money.cash = 1e12; S.skills.fitness = 50; S.player.vitals.health = 85;
  S.medical.conditions = []; S.activeScene = null; S.sceneQueue = [];
  for (let age = 60; age <= 115 && !S.gameOver; age++) {
    S.player.age = age; S.year = 2026 + age - 60; S.month = 1; S.skills.fitness = 50;
    S.medical.lastCheckupYear = S.year;
    S.player.vitals.health = Math.min(92, S.player.vitals.health + 7);
    if (arm === 1) { // substituted card: scene stream + counts perturbed
      for (let i = 0; i < 37; i++) rand(S);
      S.sceneCounts = { ...(S.sceneCounts || {}), will_card: 1 };
    } else if (arm === 2) { // extra card: more draws, journal, queue churn
      for (let i = 0; i < 91; i++) rand(S);
      S.sceneCounts = { ...(S.sceneCounts || {}), will_card: 1, extra_card: age };
      S.journal = [...(S.journal || []), { text: 'extra card at ' + age }];
      mort.mortDraw(S, 'some-future-purpose', 'whatever');
    }
    tickHealthAndMortalityYearly(S);
    S.activeScene = null; S.sceneQueue = [];
    for (const cond of [...S.medical.conditions]) {
      cond.managed = true;
      if (mort.isSeriousCondition(cond.id) && cond.treatmentStatus !== 'treated') {
        S.month = 6;
        mort.runDiseaseTreatment(S, cond.id, 'private');
      }
    }
  }
  return { year: S.player.deathYear ?? null, age: S.player.age, cause: S.player.deathCause ?? null };
}
const rows = [];
for (let i = 0; i < 20; i++) {
  const seed = 777000000 + i * 104729;
  const arms = [runLife(seed, 0), runLife(seed, 1), runLife(seed, 2)];
  rows.push(`seed ${seed}: died ${arms[0].year} age ${arms[0].age} ${arms[0].cause}`);
  assert.deepEqual(arms[1], arms[0], `seed ${seed}: substituted card moved the death`);
  assert.deepEqual(arms[2], arms[0], `seed ${seed}: extra card moved the death`);
}
console.log('mortality keyed draws OK — 20 lives x 3 arms, death year/cause identical\n' + rows.join('\n'));
