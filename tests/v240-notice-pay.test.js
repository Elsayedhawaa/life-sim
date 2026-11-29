import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { tickCareerActionsMonthly, requestResign, ensureJobActionState } from '../src/systems/careerActions.js';

/* v2.40 — notice pay in lieu on employer-initiated endings.
   The employer ends the job immediately, so the notice period from the
   per-country NOTICE_SEVERANCE_RULES table is paid in lieu, on top of
   severance, in both paths that end a job for the employer's reasons:
   redundancy (makeRedundant) and dismissal after three warnings
   (dismissForCause via the monthly tick). Resignation serves notice and
   pays nothing. */

function lifeWithJob(country, monthlyGross, monthsInRole) {
  const s = createNewLifeState({ country, seed: 4242 });
  ensureExtendedState(s);
  s.year = 2026;
  s.month = 3;
  s.career.employed = true;
  s.career.job = {
    id: 'job-1', title: 'Accountant', employer: 'Fixture GmbH',
    monthlyGross, monthsInRole, performance: 70,
    contract: { kind: 'permanent' },
  };
  s.career.jobLoss ||= { lastJob: null };
  s.money.cash = 10_000;
  return s;
}

const journalText = (s) => (s.journal || []).map((e) => e.text || e.body || '').join('\n');

/* Germany, 17 years' service: severance 8.5 months plus 1 month notice
   paid in lieu (the table's DEU notice is 1 month, labelled modelled). */
{
  const s = lifeWithJob('deu', 4000, 204);
  makeRedundant(s, { force: true });
  assert.equal(s.career.employed, false);
  assert.equal(s.money.cash, 10_000 + 34_000 + 4_000, 'severance 8.5mo + notice 1mo paid');
  const j = journalText(s);
  assert.ok(j.includes('severance'), 'journal mentions severance');
  assert.ok(j.includes('notice pay in lieu'), 'journal mentions notice pay');
}

/* Switzerland: no statutory severance, but 2 months' notice is still paid. */
{
  const s = lifeWithJob('che', 7000, 60);
  makeRedundant(s, { force: true });
  assert.equal(s.money.cash, 10_000 + 14_000, 'notice pay only, no severance');
  assert.ok(journalText(s).includes('notice pay in lieu'), 'journal mentions notice pay');
}

/* USA: half a month's notice modelled as practice. At 5 years the modelled
   severance package (0.25mo/yr, rounded to 1.3mo) also pays. */
{
  const s = lifeWithJob('usa', 5000, 0);
  makeRedundant(s, { force: true });
  assert.equal(s.money.cash, 10_000 + 2500, 'half-month notice pay, no severance at 0 years');
  const s2 = lifeWithJob('usa', 5000, 60);
  makeRedundant(s2, { force: true });
  assert.equal(s2.money.cash, 10_000 + 6500 + 2500, 'modelled severance 1.3mo + notice 0.5mo at 5 years');
}

/* Dismissal after three warnings (monthly tick): notice pay in lieu also
   applies, and it never creates the v2.38 unemployment-benefit record. */
{
  const s = lifeWithJob('deu', 4000, 204);
  const st = ensureJobActionState(s);
  st.warnings = 3;
  st.lowPerfMonths = 0;
  tickCareerActionsMonthly(s);
  assert.equal(s.career.employed, false, 'dismissed on the tick after 3 warnings');
  assert.equal(s.money.cash, 10_000 + 34_000 + 4_000, 'severance + notice pay on dismissal');
  assert.ok(!s.career.unemploymentBenefit, 'no unemployment insurance after for-cause dismissal');
  assert.ok(journalText(s).includes('notice pay in lieu'), 'dismissal journal mentions notice pay');
}

/* Resignation serves notice and pays nothing — unchanged. */
{
  const s = lifeWithJob('deu', 4000, 204);
  const before = s.money.cash;
  requestResign(s);
  assert.equal(s.money.cash, before, 'no payout on resignation');
}

console.log('v2.40 notice-pay-in-lieu tests passed');
