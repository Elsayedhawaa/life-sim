import assert from 'node:assert/strict';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { UNIVERSITIES, getUniversitiesFor } from '../src/data/institutions.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { eligibleMajorsFor, presentPostHighSchoolCrossroads } from '../src/systems/careerEducationEngine.js';

/* Playtest finding (bra, born 1975, score 76): every home university showed
   "0 majors open to you" because most countries listed only elite
   institutions. A middling score must have a real, less-selective route. */
function stateAt(country, year, score) {
  const S = createNewLifeState({ country, seed: 7, birthYear: Math.max(1960, year - 18) });
  ensureExtendedState(S);
  S.year = year; S.player.age = 18; S.education.stage = 'graduated_high'; S.education.highSchoolScore = score;
  return S;
}
for (const c of COUNTRY_IDS) {
  const S = stateAt(c, 2026, 60);
  const open = getUniversitiesFor(c, 2026).filter(u => eligibleMajorsFor(S, u, 60).length > 0);
  assert.ok(open.length >= 1, `${c} 2026: score 60 must open at least one university, got none`);
}
{ /* the exact playtest case */
  const S = stateAt('bra', 1993, 76);
  const open = getUniversitiesFor('bra', 1993).filter(u => eligibleMajorsFor(S, u, 76).length > 0);
  assert.ok(open.length >= 1, 'bra 1993 score 76 must have an open university');
}
/* Era: placeholder founded=1950 put NYU Abu Dhabi, GUC, BUE, KAUST and peers
   decades before they existed. */
assert.ok(!getUniversitiesFor('uae', 2009).some(u => u.name === 'NYU Abu Dhabi'), 'NYU Abu Dhabi must not exist in 2009');
assert.ok(getUniversitiesFor('uae', 2010).some(u => u.name === 'NYU Abu Dhabi'), 'NYU Abu Dhabi exists from 2010');
assert.ok(!getUniversitiesFor('egy', 2001).some(u => u.name === 'German University in Cairo'), 'GUC must not exist in 2001');
assert.ok(!getUniversitiesFor('bra', 1965).some(u => u.name === 'Unicamp'), 'Unicamp must not exist in 1965');
assert.equal(UNIVERSITIES.sau.find(u => u.name === 'KAUST').founded, 2009, 'KAUST founded 2009');
const placeholders = Object.values(UNIVERSITIES).flat().filter(u => u.founded === 1950).map(u => u.name);
assert.deepEqual(placeholders.sort(), ['Ain Shams University', 'State University'],
  `only Ain Shams (really 1950) and the generic State University may carry 1950, got ${placeholders}`);
/* Dead crossroads must say so plainly and name the score that opens a row. */
{
  const S = stateAt('sgp', 1993, 60);
  presentPostHighSchoolCrossroads(S);
  const scene = S.activeScene || S.sceneQueue.shift();
  assert.ok(scene, 'crossroads scene queued');
  assert.match(scene.text, /No university here is open at that score/, 'crossroads says plainly nothing is open');
  const locked = scene.choices.find(c => /NUS/.test(c.label));
  assert.match(locked.lockReason, /easiest major needs \d+/, 'locked row names the score needed');
}
console.log('playtest university access + era ok: score 60 opens a university in all 18 countries (2026), bra 1993/76 fixed, no pre-founding universities');
