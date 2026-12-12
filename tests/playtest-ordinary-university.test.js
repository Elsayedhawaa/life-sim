// Playtest 12 Dec 2026: a Brazilian life scored 77/100 at 18 and every
// listed university (USP, Unicamp, FGV) showed "0 majors open to you".
// Eight countries listed only elite universities, lowest admission
// index 75-85, so an ordinary score opened no university at home.
// Each country now lists one ordinary real university too.
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { getUniversitiesFor } = await import('../src/data/institutions.js');
const { eligibleMajorsFor } = await import('../src/systems/careerEducationEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');

for (const c of COUNTRY_IDS) {
  const unis = getUniversitiesFor(c, 2008);
  assert.ok(unis.length, `${c} lists universities in 2008`);
  const lowest = Math.min(...unis.map(u => u.cutoff ?? 99));
  assert.ok(lowest <= 65, `${c} has an ordinary university by 2008 (lowest index ${lowest})`);
}
// The played case: Brazil, 2008, score 77 opens majors somewhere at home.
{
  const s = createNewLifeState({ country: 'bra', seed: 113, birthYear: 1990, familyTier: 'middle', gender: 'f' });
  ensureExtendedState(s);
  s.player.age = 18; s.year = 2008; s.education.highSchoolScore = 77;
  const open = getUniversitiesFor('bra', 2008).map(u => [u.name, eligibleMajorsFor(s, u, 77).length]);
  assert.ok(open.some(([, n]) => n > 0), `score 77 opens majors in Brazil: ${JSON.stringify(open)}`);
  const ordinary = getUniversitiesFor('bra', 2008).find(u => u.id === 'bra_ufc');
  assert.ok(eligibleMajorsFor(s, ordinary, 65).length > 0, 'score 65 opens majors at the ordinary university');
}
// Era honesty: a university founded in 2005 is not offered in 1990.
assert.ok(!getUniversitiesFor('sgp', 1990).some(u => u.id === 'sgp_suss'), 'SUSS not offered before its founding');
assert.ok(getUniversitiesFor('bra', 1970).some(u => u.id === 'bra_ufc'), 'Federal University of Ceará offered in 1970');
console.log('playtest-ordinary-university OK: every country has an ordinary university, Brazil score 77 opens majors');
