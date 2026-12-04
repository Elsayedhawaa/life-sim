/* v2.38 — unemployment insurance after involuntary job loss.
   Numbers come from UNEMPLOYMENT_BENEFIT in src/data/economy.js (per-scheme
   notes there); these tests pin the mechanics, not the policy choices. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { resignCurrentJob } from '../src/systems/careerEducationEngine.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { computeMonthlyNetPay, eraLocalCost } from '../src/data/economy.js';

function employedState(country, gross, monthsInRole) {
  const s = createNewLifeState({ country, seed: 77 });
  ensureExtendedState(s);
  s.player.age = 40;
  s.year = 2026;
  s.month = 3;
  s.money.cash = 100000;
  s.career.employed = true;
  s.career.jobLoss ||= { lastJob: null };
  s.career.job = { employer: 'Fixture Ltd', title: 'Engineer', track: 'software', level: 1, monthlyGross: gross, monthsInRole, performance: 80, workMode: 'normal' };
  return s;
}

/* 1. Germany: 60% of net, capped — created on redundancy with >=12 months */
{
  const s = employedState('deu', 8000, 24);
  const r = makeRedundant(s, { force: true });
  assert.equal(r.ok, true);
  const ub = s.career.unemployment;
  assert.ok(ub, 'DEU redundancy should create a benefit');
  const expected = Math.min(Math.round(computeMonthlyNetPay(8000, 'deu', 2026, true).net * 0.6), eraLocalCost(2900, 'deu', 2026));
  assert.equal(ub.monthlyBenefit, expected);
  assert.equal(ub.monthsLeft, 12);
}

/* 2. Benefit pays monthly while unemployed, decrements, and is recorded */
{
  const s = employedState('deu', 8000, 24);
  makeRedundant(s, { force: true });
  const before = s.career.unemployment.monthlyBenefit;
  settleHouseholdMonth(s);
  assert.equal(s.career.unemployment.monthsLeft, 11);
  assert.ok(s.money.lastMonthSummary.incomeParts.some(p => /Unemployment benefit/.test(p.label) && p.amount === before), 'benefit line recorded in the month summary');
}

/* 3. Benefit exhausts after its duration and is cleared with a journal note */
{
  const s = employedState('uae', 15000, 24);
  makeRedundant(s, { force: true });
  assert.equal(s.career.unemployment.monthsLeft, 3);
  settleHouseholdMonth(s); settleHouseholdMonth(s); settleHouseholdMonth(s);
  assert.equal(s.career.unemployment, null, 'UAE benefit ends after 3 months');
  assert.ok(s.journal.some(j => JSON.stringify(j).includes('unemployment benefit has ended')));
}

/* 4. Re-employment stops payment (settlement gate) */
{
  const s = employedState('deu', 8000, 24);
  makeRedundant(s, { force: true });
  s.career.employed = true;
  s.career.job = { employer: 'New Ltd', title: 'Engineer', monthlyGross: 9000, monthsInRole: 0, performance: 80 };
  const cashBefore = s.money.cash;
  settleHouseholdMonth(s);
  assert.equal(s.career.unemployment.monthsLeft, 12, 'no benefit month consumed while employed');
  assert.ok(s.money.cash > cashBefore, 'salary still pays normally');
}

/* 5. Resignation never creates a benefit */
{
  const s = employedState('deu', 8000, 24);
  const r = resignCurrentJob(s);
  assert.ok(r.ok);
  assert.equal(s.career.unemployment ?? null, null);
}

/* 6. Short tenure (<12 months in role) gets no benefit */
{
  const s = employedState('deu', 8000, 6);
  makeRedundant(s, { force: true });
  assert.equal(s.career.unemployment ?? null, null);
}

/* 7. Singapore has no unemployment insurance — honest null */
{
  const s = employedState('sgp', 9000, 36);
  makeRedundant(s, { force: true });
  assert.equal(s.career.unemployment ?? null, null);
}

/* 8. USA: 50% of net but capped at the era-scaled cap */
{
  const s = employedState('usa', 20000, 24);
  makeRedundant(s, { force: true });
  assert.equal(s.career.unemployment.monthlyBenefit, eraLocalCost(2600, 'usa', 2026));
  assert.equal(s.career.unemployment.monthsLeft, 6);
}

/* 9. UK: flat JSA rate, not wage-linked */
{
  const s = employedState('gbr', 4000, 24);
  makeRedundant(s, { force: true });
  assert.equal(s.career.unemployment.monthlyBenefit, eraLocalCost(392, 'gbr', 2026));
}

/* 10. Sweden: the playtest cliff now has a floor — 80% capped */
{
  const s = employedState('swe', 42000, 24);
  makeRedundant(s, { force: true });
  const ub = s.career.unemployment;
  assert.ok(ub, 'SWE redundancy creates a benefit');
  assert.equal(ub.monthlyBenefit, Math.min(Math.round(computeMonthlyNetPay(42000, 'swe', 2026, true).net * 0.8), eraLocalCost(27200, 'swe', 2026)));
}

/* 11. The active claim is visible on the Career tab */
{
  const v = await import('../src/ui/views.js');
  const s = employedState('deu', 8000, 24);
  makeRedundant(s, { force: true });
  const html = v.renderWorkTabHtml(s, { workSub: 'jobs' });
  assert.ok(html.includes('Unemployment Insurance'), 'benefit card renders on the Career tab');
  assert.ok(html.includes('2,547'), 'benefit amount renders');
  /* v670 - this used to assert the literal '12 month(s) left'. 0057 (plurals-and-sentence-case) deliberately replaced the
     "(s)" form with a real plural, so the pill now reads "12 months left". The card still renders; the wording changed. */
  assert.ok(/12 months? left/.test(html), 'months-left pill renders');
  const s2 = employedState('sgp', 9000, 36);
  makeRedundant(s2, { force: true });
  assert.ok(!v.renderWorkTabHtml(s2, { workSub: 'jobs' }).includes('Unemployment Insurance'), 'no card where no scheme exists');
}

console.log('v2.38 unemployment insurance: per-country creation, monthly payment, exhaustion, re-employment gate, resignation/short-tenure/no-scheme exclusions, caps, flat rates and the Career tab card all pass');
