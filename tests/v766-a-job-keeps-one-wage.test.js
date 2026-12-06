/* v766 (parent ruling, 6 Dec 2026) - A JOB RECORD KEEPS ONE WAGE. career.job.monthlyIncomeLocal is the person's own-country
   money under a second name, never written by current code, read only by the hand-over as a fallback. It is folded into the job's
   monthlyGross, which is the payslip the person reads, and deleted. A real payslip is never overwritten.
   Three cases: a legacy wage with no payslip becomes the payslip; a legacy wage beside a real payslip is dropped and the payslip
   stands; and a person with no job record is untouched. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

const open = () => {
  const S = createNewLifeState({ country: 'egy', seed: 9 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 40;
  S.people = {};
  return S;
};

/* case 1: the legacy wage is the payslip when there is none */
{
  const S = open();
  S.people.p_a = { id: 'p_a', alive: true, age: 30, role: 'child', residenceCountry: 'egy',
    career: { title: 'Operations Coordinator', employer: 'Nile Logistics', employed: true, monthlyIncomeNative: 9000, wageModel: 1,
      job: { title: 'Operations Coordinator', employer: 'Nile Logistics', monthlyIncomeLocal: 9000, bossId: null } } };
  ensureExtendedState(S);
  const job = S.people.p_a.career.job;
  assert.equal(job.monthlyGross, 9000, 'the legacy wage becomes the payslip');
  assert.equal(job.monthlyIncomeLocal, undefined, 'and the second name is gone');
}

/* case 2: a real payslip is not overwritten */
{
  const S = open();
  S.people.p_b = { id: 'p_b', alive: true, age: 30, role: 'child', residenceCountry: 'egy',
    career: { title: 'Nurse', employer: 'Clinic', employed: true, monthlyIncomeNative: 12000, wageModel: 1,
      job: { title: 'Nurse', employer: 'Clinic', monthlyGross: 12000, monthlyIncomeLocal: 9000 } } };
  ensureExtendedState(S);
  const job = S.people.p_b.career.job;
  assert.equal(job.monthlyGross, 12000, 'the payslip stands');
  assert.equal(job.monthlyIncomeLocal, undefined, 'and the legacy field is still deleted, so no later load can resurrect it');
}

/* case 3: no job record, nothing to fold */
{
  const S = open();
  S.people.p_c = { id: 'p_c', alive: true, age: 30, role: 'child', residenceCountry: 'egy', career: { title: 'Seeking Work', monthlyIncomeNative: 0, wageModel: 1 } };
  ensureExtendedState(S);
  assert.equal(S.people.p_c.career.job, undefined, 'a person with no job keeps none');
  assert.equal(S.people.p_c.career.monthlyIncomeNative, 0, 'and nothing else moved');
}

console.log('v766 job one wage: ok');
