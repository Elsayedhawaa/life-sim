import { egyptHouseholdFor, nafisTopUpLocal } from '../data/economy.js';
import { businessBookCurrency } from '../core/businessRecord.js';
export { businessBookCurrency };
/* ============================================================================
   World Life 2.0 — v2.18 Worker 2: ONE source of truth for the numbers
   the player sees (spec §2/§3).

   Two numbers used to be computed in more than one place, in more than
   one way, and could disagree on screen:

   (a) A business's last-month net. The business card read
       biz.lastPL.net; the Finance tab showed revenue, costs and tax as
       three separate ledger lines and never stated the net; the Timeline
       never stated it at all. Now every render site reads
       businessLastMonthNet(S, biz), which reads ONLY biz.lastPL — the
       one folded P&L the monthly settlement itself posted (businessMonthly
       computeBusinessMonthFull). No site recomputes revenue − costs −
       tax, so the three sites cannot disagree.

   (b) The salary. The Career tab payslip ran computePayslip on the
       contract gross; the Finance tab showed the net the settlement
       actually paid — which is the gross AFTER the world-event salary
       multiplier and the real overtime rate. In a crisis year the two
       disagreed. Now the payslip reads salaryNetFor(S), which repeats
       the settlement's own arithmetic exactly (same inputs, same
       functions: computeOvertimePay on the job, worldEventEffects
       salary multiplier, computeMonthlyNetPay) — so the net on the
       Career tab IS the net in the Finance tab's salary line.

   Pure reads (except the lazy flag on the job record for the pay
   freeze, which setPayFreeze writes): nothing here moves money.
   ========================================================================== */

import { getCountry, formatMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import {
  computeMonthlyNetPay,
  computeOvertimePay,
  pensionShareFor,
  employerPensionPctFor,
  isPensionCitizen,
  jobLegalFloorGross
} from '../data/economy.js';
import { worldEventEffects, crisisSalaryMultForTrack } from './worldEvents.js';
import { canLegallyEarnSalary } from './economyEngine.js';

/* ------------------------------------------------------------------ */
/* (a) Business last-month net — one read of biz.lastPL.              */
/* ------------------------------------------------------------------ */

/* The business's last settled month, read from the one folded P&L.
   hasPL is false before the first month settles (or for a business
   with no P&L at all) — callers must say "no month settled yet",
   never invent a 0. */
/* THE MONEY A BUSINESS BOOKS IN. lastPL is in the business's book currency (a branch books in its group's money), which is not
   always the household's. A figure printed under the household's label without converting it is another currency's number
   with the wrong code on it (a GBP net of -775 read "-775 EGP", where the ledger books -4,113). */
export function bookToHousehold(S, amount, book) {
  return book && book !== S?.country ? Math.round(convertCurrency(Number(amount) || 0, book, S.country, S.year)) : Math.round(Number(amount) || 0);
}
/* The household's figure, then the book's own and the rate when the two differ: "-4,113 EGP (-775 GBP at 5.3071)". One formatter for every line that
   states a business figure beside household money. */
export function bookMoneyText(S, amount, book) {
  if (!book || book === S.country) return formatMoney(amount, S.country);
  return `${formatMoney(bookToHousehold(S, amount, book), S.country)} (${formatMoney(Math.round(Number(amount) || 0), book)} at ${convertCurrency(1, book, S.country, S.year).toFixed(4)})`;
}
export function businessLastMonthNet(S, biz) {
  if (!biz) return { hasPL: false, net: null, revenue: null, costs: null, tax: null, month: null, year: null, name: '' };
  const pl = biz.lastPL;
  if (!pl || typeof pl.net !== 'number') {
    return { hasPL: false, net: null, revenue: null, costs: null, tax: null, month: null, year: null, name: biz.name || '' };
  }
  return {
    hasPL: true,
    net: Math.round(pl.net),
    revenue: Math.round(pl.revenue || 0),
    costs: Math.round(pl.costs || 0),
    tax: Math.round(pl.tax || 0),
    month: pl.month ?? null,
    year: pl.year ?? null,
    name: biz.name || pl.name || '',
    book: businessBookCurrency(S, biz)
  };
}

/* Every business's last-month net, plus the portfolio total — the
   Finance tab and the Timeline both read this, never a local sum. */
export function businessesLastMonthNet(S) {
  const list = (S?.career?.businesses || []).filter((biz) => biz && !biz.dead).map((biz) => businessLastMonthNet(S, biz)); /* closed businesses are not counted: same list as the portfolio (openBusinesses) */
  const settled = list.filter((r) => r.hasPL);
  return {
    perBusiness: list,
    settledCount: settled.length,
    /* the totals are household money: each business's figure is converted from its own book before it is added */
    totalNet: settled.reduce((t, r) => t + bookToHousehold(S, r.net || 0, r.book), 0),
    totalRevenue: settled.reduce((t, r) => t + bookToHousehold(S, r.revenue || 0, r.book), 0),
    totalCosts: settled.reduce((t, r) => t + bookToHousehold(S, r.costs || 0, r.book), 0),
    totalTax: settled.reduce((t, r) => t + bookToHousehold(S, r.tax || 0, r.book), 0)
  };
}

/* One plain-words line per business, for the Finance tab and the
   Timeline — the same words, the same number, both places. */
export function businessNetLine(S, biz) {
  const r = businessLastMonthNet(S, biz);
  if (!r.hasPL) return `${r.name || 'Your business'}, no month settled yet.`;
  const when = r.month ? `${r.month}/${r.year}` : '';
  return `${r.name}, last month ${when ? `(${when}) ` : ''}net ${bookMoneyText(S, r.net, r.book)} (money taken in ${bookMoneyText(S, r.revenue, r.book)} − costs ${bookMoneyText(S, r.costs, r.book)} − tax ${bookMoneyText(S, r.tax, r.book)})`;
}

/* ------------------------------------------------------------------ */
/* (b) Salary — the settlement's own arithmetic, shared with the      */
/*     Career tab payslip. Mirrors economyEngine settleHouseholdMonth */
/*     §1 line for line: overtime from computeOvertimePay(job), the    */
/*     world-event salary multiplier on the whole gross, then          */
/*     computeMonthlyNetPay. A frozen job's gross does not rise — the  */
/*     freeze itself is enforced where gross changes (the yearly merit */
/*     rise and the raise negotiation); this function only REPORTS it, */
/*     in plain words on the payslip.                                  */
/* ------------------------------------------------------------------ */

export function isPayFrozen(S) {
  const job = S?.career?.job;
  if (!job || !S?.career?.employed) return false;
  return (Number(job.payFrozenUntilYear) || 0) >= (Number(S.year) || 0);
}

/* The cause named on the payslip. A save from before stored the whole clause ("pay is frozen while X lasts. No rises this year"); a new one stores the event name. */
function freezeCause(reason) {
  const r = String(reason || '').trim();
  const m = /^pay is frozen while (.+?) lasts\b/i.exec(r);
  const name = (m ? m[1] : r).trim();
  return !name || /^the crisis$/i.test(name) ? '' : name;
}
/* Three facts, one sentence each: how long it runs (the field holds the LAST frozen year), the cause, and what it does to the gross. The bold "No raises." heading comes from the screen. */
export function payFreezeSentence(job) {
  const year = Number(job?.payFrozenUntilYear) || 0, cause = freezeCause(job?.payFreezeReason);
  return `${year ? `There are no raises through ${year}. ` : ''}${cause ? `${cause[0].toUpperCase()}${cause.slice(1)} is the cause. ` : ''}Your gross does not rise while the freeze lasts.`;
}
export function payFreezeInfo(S) {
  const job = S?.career?.job;
  if (!isPayFrozen(S)) return { frozen: false, untilYear: null, reason: null };
  return {
    frozen: true,
    untilYear: Number(job.payFrozenUntilYear) || null,
    reason: job.payFreezeReason || 'pay is frozen while the crisis lasts'
  };
}

/* The payslip the Career tab shows. In a quiet month this is exactly
   computePayslip(job.monthlyGross, ...) — same overtime, same tax.
   In a crisis month it is the pay that actually lands (gross × the
   world-event salary multiplier), which is what the Finance tab's
   salary line already showed. withheld is true when the employer
   cannot legally pay at all: the net is 0, exactly as the Finance
   tab shows no salary line that month. */
/* The Nafis top-up the settlement will pay this month, or 0. Same
   eligibility and formula as settleRecurringHouseholdItems. */
export function nafisTopUpFor(S) {
  if (!(S?.country === 'uae' && S.year >= 2021 && (S.legal?.citizenships || []).includes('uae') && S.career?.employed && S.career?.job)) return 0;
  return nafisTopUpLocal({ hasDegree: (S.education?.degrees || []).length > 0,
    childCount: (S.relations?.childIds || []).filter(id => S.people?.[id]?.alive && S.people[id].age < 21).length, year: S.year });
}
export function salaryNetFor(S) {
  const job = S?.career?.job;
  const empty = {
    hasJob: false, withheld: false, baseGross: 0, overtimePay: 0, gross: 0,
    net: 0, incomeTax: 0, socialSecurity: 0, pensionContribution: 0,
    employerPension: 0, effectiveRate: 0, taxBands: [], socialPct: 0,
    taxFree: false, salaryMult: 1, payFrozen: false, freezeNote: '',
    workMode: 'normal', nafisTopUp: 0, totalTakeHome: 0
  };
  if (!S?.career?.employed || !job) return empty;
  const isCit = isPensionCitizen(S); /* GPSSA/GOSI: a permanent resident is still an expat */
  const frozen = isPayFrozen(S);
  const freezeNote = frozen
    ? payFreezeSentence(job)
    : '';
  if (!canLegallyEarnSalary(S)) {
    return { ...empty, hasJob: true, withheld: true, payFrozen: frozen, freezeNote, workMode: job.workMode || 'normal' };
  }
  const wEff = worldEventEffects(S, S.country);
  const salaryMult = crisisSalaryMultForTrack(wEff.salary || 1, job.track); /* v3.4: sector exposure scales the event cut */
  const overtimePay = job.workMode === 'overtime' ? computeOvertimePay(job, S.country) : 0;
  /* A saved job paid under the legal minimum prints what the monthly tick will repair it to (jobLegalFloorGross); the record itself is
     not touched here. */
  const baseGross = Math.max(0, Math.round(Number(job.monthlyGross) || 0), jobLegalFloorGross(S.country, S.year, S.month, job));
  const gross = Math.round((baseGross + overtimePay) * salaryMult);
  const pay = computeMonthlyNetPay(gross, S.country, S.year, isCit, egyptHouseholdFor(S));
  const net = Math.round(pay.net);
  /* Playtest: payslip said pay at 98% and take-home looked unchanged.
     Carry the no-crisis figure so the note can state both. */
  const netWithoutCrisis = Math.round(computeMonthlyNetPay(baseGross + overtimePay, S.country, S.year, isCit, egyptHouseholdFor(S)).net);
  const incomeTax = Math.round(pay.incomeTax);
  const socialSecurity = Math.max(0, gross - incomeTax - net);
  const pension = pensionShareFor(S.country, isCit, S.year);
  return {
    hasJob: true,
    withheld: false,
    baseGross,
    overtimePay,
    gross,
    net,
    netWithoutCrisis,
    incomeTax,
    socialSecurity,
    pensionContribution: Math.round(socialSecurity * pension.share),
    pensionModelled: pension.modelled,
    employerPension: Math.round(gross * employerPensionPctFor(S.country, isCit, S.year)),
    effectiveRate: pay.effectiveRate,
    taxBands: pay.taxBands,
    developmentDuty: pay.developmentDuty || 0,
    familyRelief: pay.familyRelief ?? null,
    taxBase: pay.taxBase,
    exemptMonthly: pay.exemptMonthly,
    socialPct: pay.socialPct,
    taxFree: pay.taxFree,
    salaryMult,
    salaryEventNames: wEff.activeNames || [],
    payFrozen: frozen,
    freezeNote,
    workMode: job.workMode || 'normal',
    nafisTopUp: nafisTopUpFor(S),
    totalTakeHome: net + nafisTopUpFor(S)
  };
}

/* The salary line the Finance tab's monthly statement already shows
   (from S.money.lastMonthSummary.incomeParts, written by the
   settlement). The Career tab compares its payslip against THIS —
   same label, same amount, no second computation. Returns null when
   no salary landed last month. */
export function financeSalaryLine(S) {
  const parts = S?.money?.lastMonthSummary?.incomeParts;
  if (!Array.isArray(parts)) return null;
  const part = parts.find((p) => typeof p.label === 'string' && p.label.startsWith('Pay from '));
  if (!part) return null;
  return { label: part.label, amount: Math.round(Number(part.amount) || 0) };
}
