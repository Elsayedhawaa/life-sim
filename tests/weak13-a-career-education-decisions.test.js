import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { askForMore, requestLeave, leavePreview, actionPreviews, ensureJobActionState, bonusQuote, sickLeaveQuote } from '../src/systems/careerActions.js';
import { getJobContract, setStudyEffort, joinClub } from '../src/systems/careerEducationEngine.js';
import { tripLeaveImpact } from '../src/systems/completeLifeSystems.js';
import { formatMoney } from '../src/data/countries.js';

/* Weak13-A — career/education decisions. Audit (Egypt/USA probes,
   seed 11) found five naive/dead/money-wrong decisions:
   1. "Ask for a better shift" succeeded on an office-hours job, again
      in later years, and the contract still printed the old roster:
      nothing was stored. It now only exists on a night/weekend
      roster, and a granted daytime roster lives on the job record.
   2. Negotiated extra vacation days vanished at the year rollover
      (24 days in 2026, 21 in 2027), while asking yearly stacked
      without limit. They now carry into later years and stop at
      five extra days in total (modelled).
   3. A bonus of half a month's pay landed untaxed (10,000 EGP on a
      20,000 EGP wage). It is pay, so tax and deductions come out
      through the same net-pay maths as overtime: 7,754 EGP lands.
   4. Sick leave claimed "Paid" in the USA, where no paid sick days
      exist by law, and never counted the year's paid days anywhere.
      It now follows the contract card's own country figure.
   5. Toggling study effort farmed vitals (+10 smarts, +15 happiness,
      +40 stress in ten toggles) and one sitting joined all eight
      school clubs (+13 smarts, +21 happiness). Effort effects belong
      to the school year; clubs cap at two at a time per level
      (modelled). */
function mk(country = 'egy', track = 'software') {
  const s = createNewLifeState({ country, seed: 11, birthYear: 1990 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 36;
  s.career.employed = true;
  s.career.job = { title: 'Dev', track, employer: 'Test Co', monthlyGross: 20000, performance: 95, monthsInRole: 36, monthsAtFirm: 36, level: 1, workMode: 'normal' };
  s.money.cash = 1000000;
  return s;
}
const askPreview = (s, kind) => actionPreviews(s).ask.find(a => a.kind === kind).preview;

/* 1. Shift: nothing to ask away on office hours; a real roster change sticks. */
{
  const s = mk();
  assert.equal(getJobContract(s).shift, 'Office hours, 40 hours a week');
  assert.equal(askPreview(s, 'shift'),
    'Your shift is already daytime (office hours, 40 hours a week). There are no nights to ask away.');
  const vitals = JSON.stringify(s.player.vitals);
  assert.equal(askForMore(s, 'shift').msg,
    'Your shift is already daytime (office hours, 40 hours a week). There are no nights to ask away.');
  assert.equal(JSON.stringify(s.player.vitals), vitals, 'a locked ask pays no stress or happiness');
  assert.equal(ensureJobActionState(s).lastAskYear.shift, undefined, 'a locked ask does not spend this year’s chance');
}
{
  const s = mk('egy', 'medicine');
  assert.equal(getJobContract(s).shift, 'Rotating shifts: days, nights and on-call weekends');
  const res = askForMore(s, 'shift');
  assert.equal(res.msg, 'Mostly daytime shifts agreed and put on your contract, stress −3, happiness +3.');
  assert.equal(getJobContract(s).shift, 'Mostly daytime shifts, agreed with your manager',
    'the contract prints the roster that was granted');
  s.year = 2027;
  assert.equal(askForMore(s, 'shift').msg,
    'You already have mostly daytime shifts, agreed with your manager. There is no better shift to ask for.');
  assert.equal(askPreview(s, 'shift'),
    'You already have mostly daytime shifts, agreed with your manager. There is no better shift to ask for.');
}

/* 2. Extra vacation days carry into later years and stop at five. */
{
  const s = mk();
  assert.equal(askPreview(s, 'vacation'),
    'Up to 3 more paid days off a year (you have 0 extra now, five at most, modelled), added to your real balance every year. Needs a good year behind you. Your manager can say no.');
  assert.equal(askForMore(s, 'vacation').msg,
    '3 extra vacation days added. You now have 3 extra days a year, every year.');
  assert.deepEqual({ ...s.career.job.leave }, { annualDays: 24, usedDays: 0, year: 2026, extraDays: 3 });
  s.year = 2027;
  assert.deepEqual({ ...getJobContract(s).leave }, { annualDays: 24, usedDays: 0, year: 2027, extraDays: 3 },
    'the negotiated days are still there next year; only the used days reset');
  /* A trip quoted in the new year counts them too. */
  s.career.job.leave = { annualDays: 24, usedDays: 0, year: 2026, extraDays: 3 };
  assert.equal(tripLeaveImpact(s, { id: 'x', days_typical: 25 }).unpaidDays, 1,
    'a 25-day trip against 21 + 3 negotiated days leaves 1 unpaid day, not 4');
}
{
  const s = mk();
  const leave = getJobContract(s).leave;
  leave.extraDays = 4; leave.annualDays += 4;
  assert.equal(askForMore(s, 'vacation').msg,
    '1 extra vacation day added. You now have 5 extra days a year, every year.',
    'the grant stops at the five-day cap instead of stacking past it');
  s.year = 2027;
  assert.equal(askPreview(s, 'vacation'),
    'You already have 5 extra vacation days a year, the most this contract carries (modelled).');
  assert.equal(askForMore(s, 'vacation').msg,
    'You already have 5 extra vacation days a year, the most this contract carries (modelled).');
}

/* 3. Bonus: quote equals charge, taxed like pay. */
{
  const s = mk();
  assert.deepEqual(bonusQuote(s), { gross: 10000, net: 7754 });
  assert.equal(askPreview(s, 'bonus'),
    'A one-off bonus of 10,000 EGP gross if they agree, 7,754 EGP after tax and deductions. Needs strong performance and a manager who rates you. And the company has to be able to afford it.');
  const cash0 = s.money.cash;
  assert.equal(askForMore(s, 'bonus').msg,
    'Bonus approved: 10,000 EGP gross, 7,754 EGP after tax and deductions, paid into your account.');
  assert.equal(s.money.cash - cash0, 7754, 'the net in the quote is the money that lands');
}

/* 4. Sick leave follows the country's paid sick days. */
{
  const s = mk('usa');
  s.career.job.monthlyGross = 5000;
  assert.equal(leavePreview(s).sick,
    'No paid sick days by law here, so 3 days are unpaid: 413 USD less pay. Once per month, no vacation days spent. Performance −1 (you were away), stress −4, health +2.');
  const cash0 = s.money.cash;
  assert.equal(requestLeave(s, 'sick').msg,
    'Sick leave taken: 0 paid, 3 unpaid (413 USD less pay), stress −4, health +2, performance −1.');
  assert.equal(cash0 - s.money.cash, 413, 'quote equals charge');
}
{
  const s = mk();
  assert.equal(leavePreview(s).sick,
    'Paid from your sick days: 90 of 90 paid sick days left this year, and this uses 3. Once per month, no vacation days spent. Performance −1 (you were away), stress −4, health +2.');
  const cash0 = s.money.cash;
  assert.equal(requestLeave(s, 'sick').msg,
    'Sick leave approved (paid), stress −4, health +2, performance −1. 87 paid sick days left this year.');
  assert.equal(s.money.cash, cash0, 'paid sick days cost no pay');
  s.month = 7;
  assert.match(leavePreview(s).sick, /^Paid from your sick days: 87 of 90 paid sick days left this year, and this uses 3\./);
}
{
  /* Canada: 10 paid days a year, 9 already used, so 1 paid and 2 unpaid. */
  const s = mk('can');
  const st = ensureJobActionState(s);
  st.sickPaidYear = 2026; st.sickPaidDaysUsed = 9;
  const q = sickLeaveQuote(s);
  assert.deepEqual({ paid: q.paidDays, unpaid: q.unpaidDays }, { paid: 1, unpaid: 2 });
  assert.equal(leavePreview(s).sick,
    `1 paid sick day left of 10 a year, so 2 of these 3 days are unpaid: ${formatMoney(q.deduction, 'can')} less pay. Once per month, no vacation days spent. Performance −1 (you were away), stress −4, health +2.`);
  const cash0 = s.money.cash;
  assert.equal(requestLeave(s, 'sick').msg,
    `Sick leave taken: 1 paid, 2 unpaid (${formatMoney(q.deduction, 'can')} less pay), stress −4, health +2, performance −1.`);
  assert.equal(cash0 - s.money.cash, q.deduction, 'quote equals charge');
  assert.equal(st.sickPaidDaysUsed, 10, 'the last paid day is now used');
}

/* 5. Study effort and clubs cannot be farmed in one sitting. */
{
  const s = mk();
  s.education.stage = 'high'; s.player.age = 16;
  const vitals = JSON.stringify(s.player.vitals);
  for (let i = 0; i < 10; i++) { setStudyEffort(s, 'hard'); setStudyEffort(s, 'coasting'); }
  assert.equal(JSON.stringify(s.player.vitals), vitals, 'ten effort toggles move no vitals');
  assert.equal(setStudyEffort(s, 'hard').msg,
    'Studying hard now. Marks and stress move over the school year, not today.');
}
{
  const s = mk();
  s.education.stage = 'high'; s.player.age = 16;
  assert.equal(joinClub(s, 'football').msg, 'Joined Football Team!');
  assert.equal(joinClub(s, 'music').msg, 'Joined Music Club!');
  assert.equal(joinClub(s, 'debate').msg,
    'You are already in two school clubs. Two at a time is the limit (modelled): each club takes real evenings.');
  assert.deepEqual(s.education.clubs, ['football', 'music']);
  /* The cap is per level: university clubs are a separate two. */
  s.player.age = 19; s.education.stage = 'university';
  s.education.university = { name: 'Test University' };
  assert.equal(joinClub(s, 'student_union').msg, 'Joined Student Union!');
}

console.log('Weak13-A: shift asks need a night roster and stick on the contract, extra vacation days carry over and cap at five, bonuses land net of tax, sick pay follows the country rule, and effort/clubs cannot be farmed in one sitting.');
