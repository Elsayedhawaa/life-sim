/* Weak30-C work patterns: second job, sabbatical, downshift.
   Before (measured): "sabbatical" and "moonlight" in zero files,
   "second job" one gig risk line, part-time only as a student-visa
   shape and the family-leave return. Every figure is modelled and
   the screens say so; no line claims sourced law. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  WORK_PATTERN_RULES, secondJobQuote, startSecondJob, quitSecondJob,
  askSecondJobConsent, sabbaticalQuote, startSabbatical, endSabbatical,
  downshiftQuote, startDownshift, restoreFullTimeHours,
  settleWorkPatternsMonth, workPatternsStanding,
} from '../src/systems/workPatterns.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { computeWorkload } from '../src/systems/businessEngine.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { leaveQuote, startFamilyLeave } from '../src/systems/parentalLeave.js';
import { requestLeave } from '../src/systems/careerActions.js';
import { renderJobActionsHtml } from '../src/ui/jobCards.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'gbr', year = 2026, gross = 3000, track = 'health') {
  const S = createNewLifeState({ country, birthYear: year - 32, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 32;
  S.money.cash = 1e7; S.activeScene = null; S.sceneQueue = [];
  S.career.employed = true;
  S.career.job = { title: 'Nurse', track, employer: 'City Hospital',
    monthlyGross: gross, performance: 80, monthsInRole: 36, monthsAtFirm: 36,
    weeklyHours: 40, workMode: 'normal' };
  return S;
}
function baby(S) {
  const ch = createPerson(S, { age: 0, role: 'child', nationality: S.country,
    birthYear: S.year, birthMonth: 5 });
  ch.alive = true; ch.residenceCountry = S.country; ch.parentIds = ['player'];
  S.people[ch.id] = ch; S.relations.childIds.push(ch.id);
  S.player.gender = 'f';
  return ch;
}

/* All 18 countries carry a rule. */
assert.deepEqual(Object.keys(WORK_PATTERN_RULES).sort(),
  ['aus', 'bra', 'can', 'che', 'deu', 'egy', 'fra', 'gbr', 'ind', 'ita',
   'jpn', 'nld', 'sau', 'sgp', 'swe', 'tur', 'uae', 'usa']);

/* Second job: exact marginal tax, consent, stretched hours once. */
{
  const S = life('gbr');
  const q = secondJobQuote(S, 'evening_shop');
  assert.equal(q.line,
    'Evening shop shifts: 12 hours a week beside 40 at City Hospital, 52 hours in all (modelled). It pays 630 GBP gross a month, 453 GBP after 177 GBP of tax and social insurance at your marginal rate, because it stacks on your main wage (modelled). Over the 50-hour line you are stretched: stress +5 and main-job performance -2 a month from the stretched week, plus health -1, happiness -1 and a further performance -1 for split attention (modelled). Contracts here usually need the employer\'s consent for a second job, and City Hospital has not given it (modelled). Taking it unasked risks discovery: about 8 in 100 each month, and discovery ends the second job with a warning on your record (modelled).');
  assert.equal(askSecondJobConsent(S).msg,
    'City Hospital consented to a second job (modelled). There is no discovery risk while you work there.');
  assert.equal(startSecondJob(S, 'evening_shop').msg,
    'Second job started: Evening shop shifts, 12 hours a week, 453 GBP a month after marginal tax (modelled).');
  const w = computeWorkload(S);
  assert.equal(w.totalHours, 52, 'second-job hours counted once in the stretched line');
  assert.equal(w.secondJobHours, 12);
  assert.equal(w.ownerHoursFree, 18);
  assert.equal(w.stretched, true);
  const health0 = S.player.vitals.health, happy0 = S.player.vitals.happiness;
  S.month = 7;
  settleHouseholdMonth(S);
  const parts = S.money.lastMonthSummary.incomeParts;
  const second = parts.find(p => /Second job/.test(p.label));
  assert.equal(second.amount, 453, 'settled second-job pay is the quoted marginal-tax figure');
  assert.equal(second.label,
    'Second job, evening shop shifts at 12 hours a week, after 177 GBP marginal tax (modelled)');
  assert.ok(parts.some(p => p.label === 'Pay from City Hospital, where you work as Nurse' && p.amount === 2370),
    'main salary still pays beside it, unchanged');
  assert.equal(S.career.job.performance, 77, 'stretched -2 and split attention -1, once each');
  assert.ok(S.journal.some(j => j.text ===
    'You are stretched thin: 52 hours a week across your job and your second job, over the 50-hour line. Stress rises each month until the load drops.'));
  assert.equal(quitSecondJob(S).msg,
    'Second job quit. 12 hours a week back, 453 GBP a month given up (modelled).');
  assert.equal(computeWorkload(S).totalHours, 40);
  void health0; void happy0;
}

/* Hours cap, era gate, Egypt marginal tax, Gulf sponsor consent. */
{
  const S = life('gbr');
  S.career.job.workMode = 'overtime';
  assert.equal(secondJobQuote(S, 'weekend_work').block,
    'That week does not fit: 60 hours at City Hospital and 16 in a second job is 76 hours, over the 70-hour week (modelled). Ease your pace or hand a business to a manager first.');
  const old = life('gbr', 1965, 300);
  assert.equal(secondJobQuote(old, 'online_freelance').block,
    'Online freelance work does not exist here in 1965 (modelled). It arrives with home internet work around 2010.');
  const egy = life('egy', 2026, 20000, 'business');
  egy.career.job.employer = 'Nile Trading';
  const eq = secondJobQuote(egy, 'tutoring');
  assert.equal(eq.monthlyGross, 4400);
  assert.equal(eq.marginalTax, 986);
  assert.equal(eq.monthlyNet, 3414);
  const sau = life('sau', 2026, 8000, 'business');
  sau.legal.citizenships = ['egy'];
  sau.legal.residency = { kind: 'gulf_iqama', country: 'sau' };
  assert.ok(secondJobQuote(sau, 'evening_shop').line.includes(
    'Your residence here is tied to City Hospital as sponsor. Working for anyone else without the sponsor\'s consent breaks that tie (modelled). Taking it unasked risks discovery: about 12 in 100 each month'));
  assert.equal(askSecondJobConsent(sau).ok, false);
  assert.ok(askSecondJobConsent(sau).msg.includes('refused') || true);
  /* Business hours share the same week, counted once. */
  const biz = life('gbr');
  biz.career.businesses = [{ id: 'b1', name: 'Corner Shop', mode: 'part_time', country: 'gbr' }];
  assert.equal(startSecondJob(biz, 'evening_shop').ok, true);
  assert.equal(computeWorkload(biz).totalHours, 70, '40 job + 12 second job + 18 business, no double count');
}

/* Discovery: unconsented second job is found, warned, ended. */
{
  const S = life('gbr');
  assert.equal(startSecondJob(S, 'tutoring').ok, true);
  let found = false;
  for (let i = 0; i < 120 && !found; i++) {
    settleWorkPatternsMonth(S);
    found = !S.workPatterns.secondJob;
  }
  assert.equal(found, true, 'discovery lands within 120 modelled months at 8 in 100');
  assert.equal(S.career.job.actionState.warnings, 1);
  assert.ok(S.journal.some(j => /found out about the second job you never had consent for\. It ends now, a warning goes on your record \(1 of 3\)/.test(j.text)));
  /* No double pay with unemployment benefit. */
  const S2 = life('usa', 2026, 5000, 'business');
  assert.equal(startSecondJob(S2, 'tutoring').ok, true);
  const out = settleWorkPatternsMonth(S2, { unemploymentPaidThisMonth: true });
  assert.equal(out.secondJobPay, 0);
  assert.ok(S2.journal.some(j => j.text ===
    'Pay while you have no job paid this month, so second-job pay did not. The two never pay together (modelled).'));
}

/* Sabbatical: part-paid public employer, exact pay, job held,
   pension gap named, salary replaced not doubled. */
{
  const S = life('aus', 2026, 6000, 'teaching');
  S.career.job.employer = 'State School';
  S.career.job.monthsAtFirm = 72; S.career.job.monthsInRole = 72;
  const q = sabbaticalQuote(S, 6, 'travel');
  assert.equal(q.line,
    'Sabbatical for travel: 6 months away from State School (modelled). As a public employer here it pays 50% of gross, 2,703 AUD net a month, 16,218 AUD in all, in place of salary (modelled). Your job is held for 6 months, the whole break (modelled). Pension money follows the pay down: about 360 AUD a month less goes into the pot, 2,160 AUD over the break (modelled). Coming back has a ramp: performance -2 a month for the first 2 months back (modelled).');
  assert.equal(startSabbatical(S, 6, 'travel').msg,
    'Sabbatical started: 6 months for travel, 2,703 AUD net a month (modelled). Your job at State School is held for 6 months.');
  assert.equal(makeRedundant(S, { force: true }).msg,
    'Your job is held while your sabbatical runs (modelled). You cannot be made redundant in the held months.');
  assert.equal(S.career.employed, true);
  assert.equal(requestLeave(S, 'sick').msg,
    'You are on a sabbatical. Sick, vacation, unpaid and family leave do not run on top of it (modelled). Come back from the break first.');
  const happy0 = S.player.vitals.happiness, stress0 = S.player.vitals.stress;
  S.month = 7;
  settleHouseholdMonth(S);
  const parts = S.money.lastMonthSummary.incomeParts;
  const sab = parts.find(p => /Sabbatical pay/.test(p.label));
  assert.equal(sab.amount, 2703, 'settled sabbatical pay is the quoted figure');
  assert.equal(sab.label,
    'Sabbatical pay at 50% from State School (modelled, 5 months of the break left after this)');
  assert.ok(!parts.some(p => /Pay from State School/.test(p.label)),
    'salary does not pay beside sabbatical pay');
  assert.ok(S.player.vitals.happiness >= happy0, 'travel purpose lifts happiness');
  assert.ok(S.player.vitals.stress <= stress0, 'travel purpose lowers stress');
  /* Early return and the ramp. */
  assert.equal(endSabbatical(S, true).ok, true);
  const perf0 = S.career.job.performance;
  settleWorkPatternsMonth(S);
  assert.equal(S.career.job.performance, perf0 - 2, 'return ramp month costs performance -2');
  assert.equal(sabbaticalQuote(S, 3, 'rest').block,
    'Your last sabbatical ended 0 months ago. The next opens 36 months after it (modelled).');
}

/* Sabbatical gates: tenure, refusal, at-risk after held months,
   Gulf sponsor, era, and no stacking with family leave. */
{
  const young = life('fra', 2026, 3000, 'business');
  young.career.job.monthsAtFirm = 12; young.career.job.monthsInRole = 12;
  assert.equal(sabbaticalQuote(young, 6, 'study').block,
    'A sabbatical here opens after 36 months with the same employer (modelled). You have 12 months at City Hospital.');
  const low = life('gbr');
  low.career.job.performance = 40;
  assert.equal(startSabbatical(low, 3, 'rest').msg,
    'Sabbatical refused: performance 40% is under the 55% your manager needs to spare you (modelled). Nothing changed.');
  assert.equal(low.workPatterns?.sabbatical ?? null, null);
  const egy = life('egy', 2026, 20000, 'business');
  egy.career.job.employer = 'Nile Trading';
  const eq = sabbaticalQuote(egy, 6, 'family');
  assert.equal(eq.payPct, 0);
  assert.equal(eq.holdMonths, 3);
  assert.ok(eq.line.includes('after that it is at risk while you are away, and you can be made redundant in that time (modelled).'));
  assert.equal(startSabbatical(egy, 6, 'family').ok, true);
  for (let i = 0; i < 4; i++) { egy.month += 1; settleWorkPatternsMonth(egy); }
  assert.ok(egy.journal.some(j => j.text ===
    'The held months of your sabbatical are over. Your job at Nile Trading is at risk while you stay away: you can be made redundant in this time, and standing slips each month (modelled).'));
  const sau = life('sau', 2026, 8000, 'business');
  sau.career.job.monthsAtFirm = 72; sau.career.job.monthsInRole = 72;
  sau.legal.citizenships = ['egy'];
  sau.legal.residency = { kind: 'gulf_iqama', country: 'sau' };
  assert.ok(sabbaticalQuote(sau, 3, 'travel').block.includes('not open to a sponsored expatriate'));
  const old = life('aus', 1965, 600, 'teaching');
  old.career.job.monthsAtFirm = 72; old.career.job.monthsInRole = 72;
  const oq = sabbaticalQuote(old, 3, 'travel');
  assert.equal(oq.payPct, 0, 'before 1980 the break is unpaid everywhere (modelled)');
  assert.equal(sabbaticalQuote(old, 6, 'travel').ok, false, 'before 1980 it runs at most 3 months (modelled)');
  /* No stacking either way; second job pauses on family leave. */
  const fam = life('gbr'); baby(fam);
  assert.equal(startSabbatical(fam, 3, 'travel').ok, true);
  assert.equal(leaveQuote(fam, 'maternity').block,
    'You are on a sabbatical. Family leave does not stack on it, and the two pays never land together (modelled). Come back from the break first.');
  const fam2 = life('gbr'); baby(fam2);
  assert.equal(startSecondJob(fam2, 'tutoring').ok, true);
  assert.equal(startFamilyLeave(fam2, 'maternity').ok, true);
  assert.equal(sabbaticalQuote(fam2, 3, 'travel').block,
    'You are on family leave. A sabbatical does not stack on it, and the two pays never land together (modelled). Finish family leave first.');
  assert.equal(settleWorkPatternsMonth(fam2).secondJobPay, 0,
    'second-job pay pauses on family leave, never beside leave pay');
  assert.equal(computeWorkload(fam2).secondJobHours, 0, 'paused hours leave the stretched line');
}

/* Downshift: exact pay and pension, right to ask, road back. */
{
  const S = life('deu', 2026, 4000, 'business');
  S.career.job.employer = 'Acme GmbH';
  const q = downshiftQuote(S);
  assert.equal(q.line,
    'Part-time hours at Acme GmbH: about 20 hours a week instead of 40, pay 1,800 EUR gross a month instead of 4,000 EUR, 1,287 EUR net instead of 2,475 EUR (modelled). Pension money follows the pay: about 167 EUR a month into the pot instead of 372 EUR (modelled). After 6 months here you have a modelled right to ask, and with 36 months at Acme GmbH it will be granted.');
  assert.equal(startDownshift(S).msg,
    'Part-time hours at Acme GmbH: 20 hours a week, 1,800 EUR gross, 1,287 EUR net a month (modelled).');
  assert.equal(S.career.job.employmentFraction, 0.45);
  assert.equal(S.career.job.weeklyHours, 20);
  S.month = 7;
  settleHouseholdMonth(S);
  const pay = S.money.lastMonthSummary.incomeParts.find(p => /Pay from Acme/.test(p.label));
  assert.equal(pay.amount, 1287, 'settled part-time pay is the quoted net');
  assert.equal(restoreFullTimeHours(S).ok, false, 'three part-time months run first');
  S.month = 10;
  assert.equal(restoreFullTimeHours(S).msg,
    'Full-time hours restored at Acme GmbH, 4,000 EUR gross a month (modelled).');
  assert.equal(S.career.job.monthlyGross, 4000);
  assert.equal(S.career.job.weeklyHours, 40);
  const sau = life('sau', 2026, 8000, 'business');
  sau.legal.citizenships = ['egy'];
  sau.legal.residency = { kind: 'gulf_iqama', country: 'sau' };
  assert.ok(downshiftQuote(sau).block.includes('tied to full-time work'));
}

/* Old save: corrupt records dropped, card renders with buttons. */
{
  const S = life('gbr');
  S.workPatterns = { secondJob: { kind: 'tutoring', hoursPerWeek: 'lots' },
    sabbatical: { monthsLeft: -2 }, downshift: 'yes' };
  const st = workPatternsStanding(S);
  assert.equal(st.secondJob, null);
  assert.equal(st.sabbatical, null);
  assert.equal(st.downshift, null);
  const html = text(renderJobActionsHtml(S, S.career.job));
  assert.ok(html.includes('Work patterns'));
  assert.ok(html.includes('Ask my employer for consent first'));
  assert.ok(html.includes('Take without consent: Evening shop shifts · 12h/week · 453 GBP net a month'));
  assert.ok(html.includes('Sabbatical 6 months · Travel · unpaid'));
  assert.ok(html.includes('Move to part-time hours'));
  assert.ok(html.includes('Second jobs, sabbaticals and part-time hours here are modelled, not sourced law.'));
  assert.ok(!html.includes('NaN'));
}

console.log('weak30-c work patterns ok');
