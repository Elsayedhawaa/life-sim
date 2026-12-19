/* Ledger fixes (2026-12-19 bug hunt): university cities the country
   list omitted, and the scene-repeat false positive on navigation
   pickers whose locked choices the hunt used to "pick" repeatedly. */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');
const { COUNTRY_IDS, cityBelongsToCountry } = await import('../src/data/countries.js');
const { UNIVERSITY_CITY, getUniversitiesFor, universityCity } = await import('../src/data/institutions.js');
const { presentPostHighSchoolCrossroads, presentUniversityMajorPicker } = await import('../src/systems/careerEducationEngine.js');
const { presentAbroadDestinations } = await import('../src/systems/studyAbroadScenes.js');
const hunt = await import('../scripts/bug-hunt-lib.mjs');

/* 1. The three ledger cities, whole: enrolment moves the player to
   the university's city, so each must belong to its country. */
assert.equal(cityBelongsToCountry('Jouy-en-Josas', 'fra'), true, 'Jouy-en-Josas (HEC Paris) is in France');
assert.equal(cityBelongsToCountry('Fortaleza', 'bra'), true, 'Fortaleza (UFC) is in Brazil');
assert.equal(cityBelongsToCountry('Manipal', 'ind'), true, 'Manipal is in India');

/* 2. The whole class, not just the three the ledger happened to hit:
   every university city offered in any country/era belongs to that
   country, and no UNIVERSITY_CITY value belongs nowhere. */
for (const country of COUNTRY_IDS)
  for (const year of [1960, 1980, 2000, 2026])
    for (const uni of getUniversitiesFor(country, year)) {
      const city = universityCity(uni, year);
      if (city) assert.equal(cityBelongsToCountry(city, country), true,
        `${uni.name} sits in ${city}, which must belong to ${country} (${year})`);
    }
for (const [uniId, city] of Object.entries(UNIVERSITY_CITY))
  assert.ok(COUNTRY_IDS.some(c => cityBelongsToCountry(city, c)),
    `${uniId} city ${city} belongs to at least one country`);

/* 3. The invariant itself was not weakened to pass: a true pairing
   is clean, a wrong pairing still flags. */
{
  const S = createNewLifeState({ country: 'fra', birthYear: 1980, seed: 7, wealthClass: 'middle' });
  ensureExtendedState(S);
  S.city = 'Jouy-en-Josas';
  assert.ok(!hunt.checkInvariants(S).some(f => f.kind === 'city-country'),
    'living in Jouy-en-Josas, France raises no city-country finding');
  S.city = 'London';
  assert.ok(hunt.checkInvariants(S).some(f => f.kind === 'city-country' && f.detail === 'living in London but country is fra'),
    'living in London, France still raises the whole city-country finding');
}

/* 4. Scene repeat: locked picker choices are disabled buttons, so
   the hunt must never pick one while an answerable choice exists.
   Major picker with every major unaffordable: only the exits. */
function poorGraduate() {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1965, wealthClass: 'poor' });
  ensureExtendedState(S);
  S.year = 1983; S.month = 9; S.player.age = 18;
  S.money.cash = 0; S.money.savings = 0;
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 85;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
{
  const S = poorGraduate();
  const uni = getUniversitiesFor('egy', 1983).find(u => u.id === 'egy_aastmt');
  presentUniversityMajorPicker(S, uni);
  assert.equal(S.activeScene.title, 'Arab Academy for Science & Tech: Pick Your Major');
  const locked = S.activeScene.choices.filter(c => typeof c.available === 'function' && !c.available(S));
  assert.ok(locked.length >= 7, `fixture really has ${locked.length} locked majors, the old 7x repeat`);
  for (let salt = 0; salt < 20; salt++) {
    const idx = hunt.pickSceneChoiceIndex(S, S.activeScene, salt);
    assert.ok(['Choose a different university', 'Decide later, leave university for now'].includes(S.activeScene.choices[idx].label),
      `salt ${salt} picks an exit, never a locked major`);
  }
}
/* Study-abroad destinations, all locked for a penniless graduate:
   only the way back is answerable. */
{
  const S = poorGraduate();
  presentAbroadDestinations(S);
  assert.equal(S.activeScene.title, 'Study abroad: where?');
  for (let salt = 0; salt < 20; salt++) {
    const idx = hunt.pickSceneChoiceIndex(S, S.activeScene, salt);
    assert.equal(S.activeScene.choices[idx].label, 'Back to the university choices',
      `salt ${salt} picks the back exit, never a locked destination`);
  }
}
/* The crossroads loop the ledger flagged now answers and moves on:
   no title is presented 7 times in a row, every pick is answerable. */
{
  const S = poorGraduate();
  presentPostHighSchoolCrossroads(S);
  const titles = [];
  let lastScene = null;
  for (let step = 0; step < 40 && S.activeScene; step++) {
    const scene = S.activeScene;
    if (scene !== lastScene) { titles.push(scene.title); lastScene = scene; }
    const idx = hunt.pickSceneChoiceIndex(S, scene, step + 1);
    const chosen = scene.choices[idx];
    assert.ok(typeof chosen.available !== 'function' || chosen.available(S),
      `step ${step} on "${scene.title}" picks an answerable choice`);
    const r = resolveActiveSceneChoice(S, idx);
    assert.equal(r.ok, true, `step ${step} on "${scene.title}" resolves instead of refusing`);
    if (!S.activeScene && S.sceneQueue.length) S.activeScene = S.sceneQueue.shift();
  }
  let run = 1, worst = 1;
  for (let i = 1; i < titles.length; i++) { run = titles[i] === titles[i - 1] ? run + 1 : 1; worst = Math.max(worst, run); }
  assert.ok(worst < 7, `no scene title is dealt 7 times in a row (worst run ${worst}: ${titles.join(' -> ')})`);
  assert.ok(S.education.university || S.education.stage === 'completed',
    'the crossroads settles into university or work instead of looping');
}
console.log('ok bug-hunt ledger fixes');
