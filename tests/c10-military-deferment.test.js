// c10: a student deferment ends with the degree (Military and National Service Act 127/1980, art. 8: postponement runs
// until the qualification is obtained, and never past 28). A graduate is never shown "Deferred as a student" again.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {tickUniversityAndConscriptionMonthly} from '../src/systems/careerEducationEngine.js';
import {marriageReadinessChecks} from '../src/systems/marriageFamilyEngine.js';

const mk = (age, degrees, year = 1997) => {
  const S = createNewLifeState({country:'egy', seed:11, gender:'m'});
  ensureExtendedState(S);
  S.player.age = age;
  S.year = year;
  S.month = 4;
  S.education.degrees = degrees.slice();
  S.education.university = null;
  S.education.stage = 'completed';
  S.legal.military.applicable = true;
  S.legal.military.status = 'deferred_student';
  S.legal.military.monthsRemaining = 0;
  return S;
};

// The save: 26, degree taken in 1992, still labelled "Deferred as a student".
const S = mk(26, ['business']);
// On load, before any monthly tick, the screen already tells the truth.
const preTick = marriageReadinessChecks(S).find(c => c.id === 'military');
assert.equal(preTick.detail, 'Liable for service, not yet called up', 'no "deferred student" for a graduate on load');
assert.equal(S.legal.military.status, 'deferred_student', 'the stored state is untouched by the label');
tickUniversityAndConscriptionMonthly(S);
assert.equal(S.legal.military.status, 'liable', 'a graduate is liable, not a deferred student');
assert.ok(S.journal.some(j => /Your student deferment ended when you took your degree/.test(j.text || j.msg || '')),
  'the journal says why the deferment ended');
const row = marriageReadinessChecks(S).find(c => c.id === 'military');
assert.ok(row, 'the military row still shows');
assert.equal(row.detail, 'Liable for service, not yet called up');
assert.ok(!/Deferred as a student/.test(JSON.stringify(marriageReadinessChecks(S))), 'old wording is gone');

// Still studying, no degree yet, under 28: the deferment stands.
const studying = mk(23, []);
tickUniversityAndConscriptionMonthly(studying);
assert.equal(studying.legal.military.status, 'deferred_student');

// A student who turns 28 loses it (art. 8 caps the age during the deferment at 28).
const old = mk(28, []);
tickUniversityAndConscriptionMonthly(old);
assert.equal(old.legal.military.status, 'liable');
assert.ok(old.journal.some(j => /You turned 28, so the student deferment ends there/.test(j.text || j.msg || '')));


// An only son whose deferment lapses is exempted, not put on the roll: the exemption wins over liable.
const only = mk(26, ['business']);
only.relations.siblingIds = [];
only.legal.citizenships = ['egy'];
only.player.vitals.health = 100;
tickUniversityAndConscriptionMonthly(only);
assert.equal(only.legal.military.status, 'exempt', 'only son is exempted, not liable');
assert.equal(only.legal.military.exemptionReason, 'Only Son (Waheed Family Exemption)');
assert.equal(marriageReadinessChecks(only).find(c => c.id === 'military').detail, 'Exempt');

// A save already carrying an exemption reason reads Exempt on load, before any monthly tick.
const stored = mk(26, ['business']);
stored.legal.military.exemptionReason = 'Only Son (Waheed Family Exemption)';
assert.equal(marriageReadinessChecks(stored).find(c => c.id === 'military').detail, 'Exempt', 'stored exemption reads on load');
tickUniversityAndConscriptionMonthly(stored);
assert.equal(stored.legal.military.status, 'exempt');
assert.equal(stored.legal.military.exemptionReason, 'Only Son (Waheed Family Exemption)');

console.log('c10 military deferment ends with the degree or at 28, and an exemption wins over liable');
