import assert from 'node:assert';
import { recordJobStart, recordJobEnd, recordRedundancy, recordPromotion, recordRepaidLoan, recordGraduation } from '../src/systems/deedRecords.js';
import { payNarrativeLoan } from '../src/systems/narrativeLoans.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { hireIntoJob, resignCurrentJob } from '../src/systems/careerEducationEngine.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { payRecordedDebt } from '../src/systems/recordedDebtPayments.js';

/* Job history: start and end stamped, second job closes the first. */
{
  const S = { year: 2020, month: 3, career: {} };
  recordJobStart(S, { employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics' });
  S.year = 2023; S.month = 6;
  recordJobEnd(S, 'resigned', { employer: 'Vodafone', title: 'Junior Analyst' });
  recordJobStart(S, { employer: 'CIB', title: 'Analyst', track: 'banking' });
  assert.deepEqual(S.career.jobHistory[0], { employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', level: null, startYear: 2020, startMonth: 3, endYear: 2023, endMonth: 6, endReason: 'resigned' }); /* weak18-B: level recorded on the deed, null when the job carried none */
  assert.equal(S.career.jobHistory[1].endYear, null, 'current job open');
}

/* Redundancy, promotion, repaid loan, graduation records. */
{
  const S = { year: 2024, month: 9, career: {}, money: {}, education: {} };
  recordRedundancy(S, { employer: 'Vodafone', title: 'Analyst', deliveredBy: 'Mona Adel' });
  assert.deepEqual(S.career.redundancies[0], { employer: 'Vodafone', title: 'Analyst', year: 2024, month: 9, deliveredBy: 'Mona Adel' });
  recordPromotion(S, { employer: 'CIB', title: 'Senior Analyst', previousTitle: 'Analyst', noticedBy: 'Karim Nour' });
  assert.deepEqual(S.career.promotions[0], { employer: 'CIB', title: 'Senior Analyst', previousTitle: 'Analyst', year: 2024, month: 9, noticedBy: 'Karim Nour' });
  recordRepaidLoan(S, { id: 'loan1', label: 'Personal loan', lender: 'CIB', principal: 50000 });
  recordRepaidLoan(S, { id: 'loan1', label: 'Personal loan', lender: 'CIB', principal: 50000 });
  assert.equal(S.money.repaidLoans.length, 1, 'repaid loan kept once');
  assert.equal(S.money.repaidLoans[0].repaidYear, 2024);
  recordGraduation(S, { majorId: 'cs', majorLabel: 'Computer Science', university: 'Cairo University', country: 'egy' });
  assert.equal(S.education.degreeRecords[0].year, 2024);
  assert.equal(S.education.degreeRecords[0].university, 'Cairo University');
}

/* Real paths: hire writes history, resign closes it. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2020; S.month = 1; S.player.age = 30;
  hireIntoJob(S, { id: 'egy_analytics_0', employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', level: 0, monthlyGross: 20000 }, { partTimeOnly: false });
  assert.equal(S.career.jobHistory.length, 1, 'hire recorded');
  assert.equal(S.career.jobHistory[0].employer, 'Vodafone');
  assert.equal(S.career.jobHistory[0].startYear, 2020);
  S.year = 2022;
  resignCurrentJob(S);
  assert.equal(S.career.jobHistory[0].endYear, 2022, 'resign closes history');
  assert.equal(S.career.jobHistory[0].endReason, 'resigned');
}

/* Real path: redundancy leaves its own record. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2021; S.month = 4; S.player.age = 31;
  hireIntoJob(S, { id: 'egy_analytics_0', employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', level: 0, monthlyGross: 20000 }, { partTimeOnly: false });
  S.year = 2023;
  const r = makeRedundant(S, { force: true });
  assert.equal(r.ok, true);
  assert.equal(S.career.redundancies[0].employer, 'Vodafone');
  assert.equal(S.career.redundancies[0].year, 2023);
  assert.equal(S.career.jobHistory[0].endReason, 'redundancy');
}

/* Real path: a loan paid off is kept, not vanished. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2025; S.month = 2; S.money.cash = 100000;
  S.money.loans = [{ id: 'loan9', label: 'Personal loan', balance: 10000, monthlyPayment: 1000, annualRate: 0, remainingMonths: 10, country: 'egy' }];
  const r = payRecordedDebt(S, 'loan', 'loan9', 1);
  assert.equal(r.ok, true);
  assert.equal(S.money.loans.length, 0, 'loan cleared from open list');
  assert.equal(S.money.repaidLoans[0].id, 'loan9', 'repaid record kept');
  assert.equal(S.money.repaidLoans[0].repaidYear, 2025);
}

/* Gap 1: narrative payoff and landlord payoff both keep repaidLoans. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.money.cash = 100000;
  S.money.loans = [{ id: 'narr1', label: 'Corner loan shop', balance: 5000, narrativeKind: 'payday', country: 'egy' }];
  assert.equal(payNarrativeLoan(S, 'narr1').ok, true);
  assert.equal(S.money.repaidLoans[0].id, 'narr1');
  assert.equal(S.money.repaidLoans[0].repaidYear, 2025);
}
/* Gap 2, REWRITTEN under the ruling of 10 Dec: the load no longer stamps a start year.
   This block used to assert that opening a save gave a job startYear 2020 and a history entry,
   which is the invented-number rule now removed: a job's start is stamped at creation by
   recordJobStart, never by the year the save was opened. An old job with no counter keeps null. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  S.year = 2020; S.month = 1;
  S.career.employed = true;
  S.career.job = { employer: 'Starting Firm', title: 'Clerk', track: 'admin', monthlyGross: 9000 };
  ensureExtendedState(S);
  assert.equal(S.career.job.startYear ?? null, null, 'the load year is not a start year');
  assert.equal((S.career.jobHistory || []).length, 0, 'and the load invents no history row');
}

console.log('deed field records ok');
