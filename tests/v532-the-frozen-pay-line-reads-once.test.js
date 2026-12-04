// Re-pinned with the Work tab rewording: the first sentence said "The freeze runs through YEAR" and the tab heading said "Pay frozen." beside a payslip that is cut; a freeze stops raises only, so both now say no raises. The rest of the contract is unchanged.
// v532: the payslip's freeze note says three things in three sentences (runs through YEAR, the cause, the gross does not rise),
// never repeats "Pay is frozen", and the year it names is the last frozen year: still shown in that year, gone the year after.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { salaryNetFor, isPayFrozen, payFreezeSentence } from '../src/systems/moneyTruth.js';
const mk = (year, reason) => { const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990 }); ensureExtendedState(S); S.year = year; S.career.employed = true; S.career.job = { employer: 'Fixture Co', title: 'Clerk', track: 'office', monthlyGross: 20000, payFrozenUntilYear: 2023, payFreezeReason: reason }; return S; };
for (const reason of ['The War in Ukraine', 'pay is frozen while The War in Ukraine lasts. No rises this year']) {
  const S = mk(2023, reason), note = salaryNetFor(S).freezeNote;
  assert.equal(note, 'There are no raises through 2023. The War in Ukraine is the cause. Your gross does not rise while the freeze lasts.', reason);
  assert.ok(!/until/.test(note) && !/Pay is frozen/i.test(note) && !/, [a-z]/.test(note.replace(/\.$/, '')), 'no repeat, no "until", no comma-joined lowercase clause');
  assert.equal(isPayFrozen(S), true, 'still frozen in the named year');
  const S2 = mk(2024, reason); assert.equal(isPayFrozen(S2), false, 'free the year after'); assert.equal(salaryNetFor(S2).freezeNote, '');
}
assert.equal(payFreezeSentence({ payFrozenUntilYear: 2010, payFreezeReason: 'pay is frozen while the crisis lasts' }), 'There are no raises through 2010. Your gross does not rise while the freeze lasts.');
console.log('v532 ok');
