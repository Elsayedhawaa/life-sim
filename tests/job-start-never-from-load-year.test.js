import assert from 'node:assert';
import { ensureExtendedState, createNewLifeState } from '../src/core/schema.js';
import { runRelocationContinuation } from '../src/systems/visaMigrationEngine.js';

/* A JOB'S START IS A FACT ABOUT WHEN IT BEGAN, NEVER ABOUT WHEN THE SAVE WAS OPENED.
   The load path once wrote S.year into startYear for any job that had none, so an old save
   opened in 2026 reported a job that began in 2026. These cases pin the rule. */

/* 1. An old save with no start year and no counter loads with null and writes no history row. */
{
  const S = createNewLifeState({ country: 'egy', city: 'Alexandria', name: 'Test Life' });
  S.year = 2026; S.month = 12;
  S.career = { employed: true, job: { employer: 'CIB', title: 'Analyst', track: 'banking', monthlyGross: 12000 } };
  ensureExtendedState(S);
  assert.equal(S.career.job.startYear ?? null, null, 'the load year must not become a start year');
  assert.equal(S.career.job.startMonth ?? null, null, 'and no month either');
  assert.equal((S.career.jobHistory || []).length, 0, 'opening a save must not invent a history row');
}

/* 2. Loading the same save twice changes nothing the second time, and the start counts back from the firm tenure. */
{
  const S = createNewLifeState({ country: 'egy', city: 'Alexandria', name: 'Test Life' });
  S.year = 2026; S.month = 12;
  S.career = { employed: true, job: { employer: 'CIB', title: 'Analyst', track: 'banking', monthlyGross: 12000, monthsAtFirm: 30 } };
  ensureExtendedState(S);
  const first = JSON.stringify(S.career.job);
  const firstHistory = JSON.stringify(S.career.jobHistory || []);
  ensureExtendedState(S);
  assert.equal(JSON.stringify(S.career.job), first, 'a second load must not move the start');
  assert.equal(JSON.stringify(S.career.jobHistory || []), firstHistory, 'nor add a history row');
  assert.equal(S.career.job.startYear, 2024, 'Dec 2026 less 30 months is Jun 2024');
  assert.equal(S.career.job.startMonth, 6);
}

/* 3. A promotion resets monthsInRole, so a role count is not a start. Only the firm tenure is counted. */
{
  const S = createNewLifeState({ country: 'egy', city: 'Alexandria', name: 'Test Life' });
  S.year = 2026; S.month = 12;
  S.career = {
    employed: true,
    lastPromotion: { employer: 'CIB', at: 2026 * 12 + 9 },
    job: { employer: 'CIB', title: 'Senior Analyst', track: 'banking', monthlyGross: 18000, monthsInRole: 3 },
  };
  ensureExtendedState(S);
  assert.equal(S.career.job.startYear ?? null, null, 'a post-promotion role count must not be dressed as a start');
}

/* 4. A skilled relocation writes a job record, like every other branch that creates a job. */
{
  const S = createNewLifeState({ country: 'egy', city: 'Alexandria', name: 'Test Life' });
  S.year = 2026; S.month = 5;
  S.career.yearsExperience = 4;
  runRelocationContinuation(S, {
    kind: 'skilled',
    trackId: 'software',
    sponsorEmployer: 'Siemens',
    monthlyGross: 4200,
    destCountry: 'deu',
    workVisaName: 'EU Blue Card',
  });
  assert.equal(S.career.job.employer, 'Siemens', 'the skilled branch still creates the job');
  const history = S.career.jobHistory || [];
  assert.equal(history.length, 1, 'and it writes exactly one job record');
  assert.equal(history[0].employer, 'Siemens');
  assert.equal(history[0].startYear, 2026);
  assert.equal(history[0].startMonth, 5);
  assert.equal(history[0].endYear, null, 'the record is open');
}
