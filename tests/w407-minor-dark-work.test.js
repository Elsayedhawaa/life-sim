// v398: dark cash work under 18 really differs from adult: more catches and the parents' trust drops.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateGig, takeSideOrStudentGig } from '../src/systems/completeLifeSystems.js';
import { V1_CASH_JOBS } from '../src/data/megaCareerEduMedical.js';
const idx = V1_CASH_JOBS.findIndex(g => g.id === 'card_dealer');
function run(age, seed) {
  const s = createNewLifeState({ country: 'usa', seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = age; s.player.vitals.smarts = 90; s.money.cash = 100000;
  const ev = evaluateGig(s, 'cash', idx); if (!ev.available) return null;
  const par = s.people[s.relations.fatherId]; const t0 = par ? par.rel.trust : 0;
  const r = takeSideOrStudentGig(s, 'cash', idx);
  return { caught: /Caught/.test(r.msg), told: /parents were told/.test(r.msg), trustDrop: par ? t0 - par.rel.trust : 0 };
}
let mCaught = 0, aCaught = 0, n = 0, told = 0, drops = 0;
for (let seed = 1; seed <= 400; seed++) { const m = run(16, seed), a = run(30, seed); if (!m || !a) continue; n++; if (m.caught) mCaught++; if (a.caught) aCaught++; if (m.told) told++; if (m.trustDrop >= 10) drops++; assert.equal(a.told, false); }
console.log('runs', n, 'minor caught', mCaught, 'adult caught', aCaught, 'told', told);
assert.ok(n > 100, 'enough runs'); assert.ok(mCaught > aCaught, 'minor caught more often');
assert.ok(told > 0 && drops === told, 'every catch of a minor tells the parents and drops trust 10');
console.log('w407 ok');
