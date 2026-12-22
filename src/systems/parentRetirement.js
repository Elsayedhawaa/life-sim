/* v336 W105 — Funded parent retirement.
   The v322 retirement model already reads the parent's own money (early at
   60 with 5x annual income saved, late past 64 when savings run under one
   year, 70 regardless; pension = 52% of the last income). What did not
   exist: the player could not fund a parent's retirement — only watch.

   DESIGN CALLS (all disclosed):
   1. THE PLEDGE IS A PENSION TOP-UP. The pension rule replaces 52% of the
      last income; the player may pledge the other 48%, monthly, in the
      parent's own currency at the era rate. The number comes from the same
      pension rule the retirement model uses — not an invented allowance.
   2. THE PLEDGE MAKES RETIREMENT POSSIBLE, NOT FREE. A working parent aged
      60+ with an active pledge retires at the next yearly check even when
      their own savings would not carry it (the 'relied' flag records that
      the retirement counts on the player's money). Under 60 the pledge can
      be promised but the parent keeps working — the model's own timing.
   3. REAL RECURRING COST. The pledge settles inside the ONE monthly
      settlement (economyEngine, next to remittances): the player is charged
      the converted amount and the parent's savings grow by the native
      amount (the same treatment remittances already use).
   4. SHORTFALL HAS CONSEQUENCES. A month the player cannot pay counts a
      miss. Three misses cancel the pledge: recorded deeds (trust down,
      resentment up), a journal line, and a parent whose retirement RELIED
      on the pledge goes back to work part-time at 35% of their last income
      (a game rule, not a labor study) — recorded as a real income change,
      not narrated.
   5. CANCELLATION IS ALLOWED AND HONEST. The player may end the pledge;
      it costs the same recorded deeds as a lapse. A parent who already
      retired on it goes back to work part-time as in call 4. */

import { convertCurrency } from '../data/economy.js';
import { formatMoney } from '../data/countries.js';
import { recordJournal } from '../core/schema.js';
import { clamp } from '../core/rng.js';
import { rememberDeed } from './soulEngine.js';

export const RETIREMENT_TOPUP_SHARE = 0.48; /* pension covers 52% (soulEngine); the pledge tops up the rest */
export const RETURN_WORK_SHARE = 0.35;      /* part-time income after a lapsed funded retirement (call 4) */

function parentFor(S, parentId) {
  const p = S.people?.[parentId];
  if (!p || !p.alive || (p.role !== 'father' && p.role !== 'mother')) return null;
  return p;
}

export function retirementSupportQuote(S, parentId) {
  const p = parentFor(S, parentId);
  if (!p) return { ok: false, reason: 'No such living parent.' };
  if ((S.player?.age ?? 0) < 18) return { ok: false, reason: 'You must be 18 to make this promise.' };
  const c = p.career || {};
  if (c.retirementSupport?.active) return { ok: false, reason: 'The pledge is already running.' };
  if (c.title === 'Retired' || c.retiredYear) return { ok: false, reason: 'Already retired, the pledge had to come before.' };
  if ((p.age ?? 0) < 58) return { ok: false, reason: 'Retirement funding opens from age 58.' };
  if (!(c.monthlyIncomeNative > 0)) return { ok: false, reason: 'No recorded income to top up.' };
  /* soulEngine lets a parent stop from 60 with five years of pay saved; a parent who already holds that needs no pledge. */
  if ((Number(c.savingsLocal) || 0) >= c.monthlyIncomeNative * 12 * 5) return { ok: false, canStopAlone: true, reason: `${p.firstName} already has enough put by to stop, so there is nothing to top up.` };
  const R = p.residenceCountry || S.country;
  const monthlyNative = Math.round(c.monthlyIncomeNative * RETIREMENT_TOPUP_SHARE);
  const monthlyPlayer = Math.round(convertCurrency(monthlyNative, R, S.country, S.year));
  return {
    ok: true, parentId, parentName: p.firstName, role: p.role, age: p.age, country: R,
    monthlyNative, monthlyPlayer,
    pledgePercent: Math.round(RETIREMENT_TOPUP_SHARE * 100), pensionPercent: Math.round((1 - RETIREMENT_TOPUP_SHARE) * 100),
    retiresNow: p.age >= 60,
    incomeLocal: c.monthlyIncomeNative,
  };
}

export function fundParentRetirement(S, parentId) {
  const q = retirementSupportQuote(S, parentId);
  if (!q.ok) return q;
  const p = S.people[parentId];
  /* Weak14-A: promise, cancel, promise again farmed respect (+8 a
     cycle, measured) because each new promise paid the full deed
     bonus and each cancel took back less. The bonus is for the first
     promise to this parent; a re-promise after a cancel is recorded
     in the journal, and the parent remembers the cancel. */
  const promisedBefore = !!p.career.retirementSupport?.promisedOnce;
  p.career.retirementSupport = { monthlyNative: q.monthlyNative, country: q.country, sinceYear: S.year, sinceMonth: S.month, missed: 0, active: true, relied: false, promisedOnce: true };
  if (!promisedBefore) rememberDeed(S, p, 'gift', `You promised to fund their retirement: ${formatMoney(q.monthlyNative, q.country)} a month, topping the pension up to the full salary.`, { affection: 12, trust: 10, respect: 8 });
  recordJournal(S, `You promised your ${p.role} a funded retirement: ${formatMoney(q.monthlyPlayer, S.country)} a month from your money, topping the pension up to the full salary.${q.retiresNow ? ' They can stop working now.' : ' They keep working until 60 at the earliest.'}`, 'family');
  return { ok: true, msg: `Pledge recorded: ${formatMoney(q.monthlyPlayer, S.country)}/month to your ${p.role}.` };
}

export function cancelParentRetirementSupport(S, parentId) {
  const p = parentFor(S, parentId);
  const sup = p?.career?.retirementSupport;
  if (!p || !sup?.active) return { ok: false, msg: 'No running pledge to end.' };
  sup.active = false;
  const wasRetiredOnIt = p.career.title === 'Retired' && sup.relied;
  rememberDeed(S, p, 'refused_help', 'You ended the retirement support you had promised.', { affection: -8, trust: -10, resentment: 8 });
  if (wasRetiredOnIt) returnToWorkPartTime(S, p, sup);
  recordJournal(S, `You ended the retirement pledge to your ${p.role}.${wasRetiredOnIt ? ' They had stopped working counting on it.' : ''}`, 'family');
  return { ok: true, msg: 'Pledge ended.' };
}

/* A parent whose funded retirement loses its money goes back to work
   part-time (call 4): a real recorded income, not a narrated one. */
export function returnToWorkPartTime(S, p, sup) {
  /* Base is the last working income; where that was not recorded, the
     pension on file is 52% of it, so the base is recovered from the record
     rather than returning to work at zero pay. The retirement flags clear
     with the title, or income indexing and the pledge quote would keep
     reading this working parent as retired. */
  const base = Number(p.career.previousIncomeLocal) || Math.round((Number(p.career.monthlyIncomeNative) || 0) / (1 - RETIREMENT_TOPUP_SHARE));
  p.career.title = 'Part-time (out of retirement)';
  delete p.career.retiredYear;
  if (sup) { sup.relied = false; sup.active = false; }
  p.career.monthlyIncomeNative = Math.round(base * RETURN_WORK_SHARE);
  recordJournal(S, `Without the pledged support, your ${p.role} could not afford to stay retired. Back to part-time work at about a third of the old salary.`, 'family');
}
