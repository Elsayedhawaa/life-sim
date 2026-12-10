import assert from 'node:assert';
import { recordJobStart, recordJobEnd, recordRedundancy, recordPromotion, recordRepaidLoan, recordGraduation } from '../src/systems/deedRecords.js';
import { payNarrativeLoan } from '../src/systems/narrativeLoans.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { hireIntoJob, resignCurrentJob } from '../src/systems/careerEducationEngine.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { payRecordedDebt } from '../src/systems/recordedDebtPayments.js';
import { sendToPrison } from '../src/systems/jail.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { EVENTS_WORKPLACE_HARD } from '../src/data/eventsWorkplaceHard.js';

/* Job history: start and end stamped, second job closes the first. */
{
  const S = { year: 2020, month: 3, career: {} };
  recordJobStart(S, { employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics' });
  S.year = 2023; S.month = 6;
  recordJobEnd(S, 'resigned', { employer: 'Vodafone', title: 'Junior Analyst' });
  recordJobStart(S, { employer: 'CIB', title: 'Analyst', track: 'banking' });
  assert.deepEqual(S.career.jobHistory[0], { employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', startYear: 2020, startMonth: 3, endYear: 2023, endMonth: 6, endReason: 'resigned' });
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
/* Load is not a deed: unknown job start stays blank, never load year. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  S.year = 2020; S.month = 1;
  S.career.employed = true;
  S.career.job = { employer: 'Starting Firm', title: 'Clerk', track: 'admin', monthlyGross: 9000 };
  ensureExtendedState(S);
  assert.equal(S.career.job.startYear, undefined, 'blank stays blank on load');
  assert.equal((S.career.jobHistory || []).length, 0);
}
/* Derived from recorded tenure: 24 months at firm in Jan 2020 = Jan 2018. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  S.year = 2020; S.month = 1;
  S.career.employed = true;
  S.career.job = { employer: 'Tenure Firm', title: 'Clerk', track: 'admin', monthlyGross: 9000, monthsAtFirm: 24 };
  ensureExtendedState(S);
  assert.equal(S.career.job.startYear, 2018);
  assert.equal(S.career.jobHistory[0].startYear, 2018);
}


/* Load derivation: an employer mention is not a hire; a hire line is. */
{
  const mk = journal => {
    const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
    S.year = 2020; S.month = 1; S.career.employed = true;
    S.career.job = { employer: 'Mention Firm', title: 'Clerk', track: 'admin', monthlyGross: 9000 };
    S.journal = journal;
    ensureExtendedState(S);
    return S;
  };
  const mention = mk([{ year: 2019, month: 5, text: 'Annual pay review at Mention Firm: pay rose.' }]);
  assert.equal(mention.career.job.startYear, undefined, 'employer mention does not date the job');
  assert.equal((mention.career.jobHistory || []).length, 0);
  const hire = mk([{ year: 2018, month: 4, text: 'Accepted an offer as Clerk at Mention Firm (9,000 EGP/month gross), reporting to Mona Adel.' }]);
  assert.equal(hire.career.job.startYear, 2018, 'hire line dates the job');
  assert.equal(hire.career.jobHistory[0].startYear, 2018);
}

/* Job endings recorded: prison, redundancy-package card, unpaid-wages leave. */
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2021; S.month = 2; S.player.age = 31;
  hireIntoJob(S, { id: 'egy_analytics_0', employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', level: 0, monthlyGross: 20000 }, { partTimeOnly: false });
  S.year = 2023;
  sendToPrison(S, 6, 'theft');
  assert.equal(S.career.job, null);
  assert.equal(S.career.jobHistory[0].endYear, 2023);
  assert.equal(S.career.jobHistory[0].endReason, 'prison');
}
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2021; S.month = 2; S.player.age = 31; S.money.cash = 100000;
  hireIntoJob(S, { id: 'egy_analytics_0', employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', level: 0, monthlyGross: 20000 }, { partTimeOnly: false });
  const ev = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_career_fired');
  const scene = ev.build(S, { boss: { firstName: 'Mona', fullName: 'Mona Adel' } });
  S.year = 2024;
  scene.choices[0].effect(S);
  assert.equal(S.career.job, null);
  assert.equal(S.career.redundancies[0].employer, 'Vodafone', 'redundancy-package card leaves redundancy record');
  assert.equal(S.career.redundancies[0].year, 2024);
  assert.equal(S.career.jobHistory[0].endReason, 'redundancy');
}
{
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2021; S.month = 2; S.player.age = 31;
  hireIntoJob(S, { id: 'egy_analytics_0', employer: 'Vodafone', title: 'Junior Analyst', track: 'analytics', level: 0, monthlyGross: 20000 }, { partTimeOnly: false });
  const ev = EVENTS_WORKPLACE_HARD.find(e => e.id === 'ev_hard_wage_theft');
  const scene = ev.build(S);
  S.year = 2022;
  scene.choices[2].effect(S);
  assert.equal(S.career.job, null);
  assert.equal(S.career.jobHistory[0].endReason, 'unpaid_wages');
}

console.log('deed field records ok');
