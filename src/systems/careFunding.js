/* Weak31-B — care funding & capacity: ONE owner.
 *
 * Audit (2026-12-23, base weak30 d0c826c2): old-age care had a price
 * (completeLifeSystems oldAgeCareQuote), a claimed state share and an
 * LTC policy (preventiveHealth careFundingSplit, weak27-D), funeral
 * wishes with an advance directive and organ-donor record
 * (funeralWishes, weak26-D) — but no means test with capital limits,
 * tariff income, home disregard or 12-week disregard; no deferred
 * payment agreement against the home; no asset-deprivation lookback;
 * no family top-up; no full-funding assessment for severe nursing
 * need; no lasting power of attorney, guardianship or benefits
 * appointee; capacity loss changed nothing; and the advance
 * directive / organ-donor record was never read by a hospital scene.
 *
 * This module owns S.careFunding and every quote. The monthly care
 * charge still happens exactly once, in tickOldAgeCareMonthly, off
 * careFundingSplit — which now asks careFundingLayer here who pays
 * (state means share or claimed scheme share, never both; LTC policy;
 * family top-up; deferred accrual; then the player's cash), so quote
 * = charge and nothing is charged twice. A deferred balance is a
 * negative net-worth line (schema reads the stored balance), so the
 * estate deducts it once with no second subtraction.
 *
 * Everything priced or ruled here is MODELLED and labelled so on
 * screen: capital limits, tariff, disregards, lookback years,
 * deferred interest and equity floor, assessment waits, attorney and
 * court fees, and the years each arrangement reaches ordinary people
 * in each country. Plain English throughout. No assisted-dying or
 * self-harm content anywhere in this slice.
 */
import { ensureExtendedState, recordJournal, walletMove, netWorthLines } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraUsdCost, convertCurrency } from '../data/economy.js';
import { ensureFuneralWishes, careWish } from './funeralWishes.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const carePeriodLabel = p => `${MONTHS[((p - 1) % 12 + 12) % 12]} ${Math.floor((p - 1) / 12)}`;

/* Modelled rules by country. upper/lower are capital limits in 2026
   US-dollar terms, converted and era-priced like every other fee;
   the years are when each arrangement is modelled as reaching
   ordinary families, not statutes. twelveWeek: the first 12 weeks
   in a care home disregard the home. lookback: years a gift still
   counts as your capital (deprivation of assets). */
export const CARE_FUNDING_RULES = {
  egy: { upper: 8000, lower: 3000, meansFrom: 1960, deferredFrom: 2000, chcFrom: 1990, lpaFrom: 2000, twelveWeek: false, lookback: 3, deferredRate: 0.03, lpaFeeUsd: 60, courtFeeUsd: 90 },
  sau: { upper: 15000, lower: 5000, meansFrom: 1960, deferredFrom: 2010, chcFrom: 2000, lpaFrom: 2010, twelveWeek: false, lookback: 3, deferredRate: 0.02, lpaFeeUsd: 90, courtFeeUsd: 120 },
  uae: { upper: 15000, lower: 5000, meansFrom: 1971, deferredFrom: 2010, chcFrom: 2000, lpaFrom: 2010, twelveWeek: false, lookback: 3, deferredRate: 0.02, lpaFeeUsd: 90, courtFeeUsd: 120 },
  gbr: { upper: 30000, lower: 18500, meansFrom: 1948, deferredFrom: 1993, chcFrom: 1948, lpaFrom: 1985, twelveWeek: true, lookback: 5, deferredRate: 0.025, lpaFeeUsd: 110, courtFeeUsd: 160 },
  usa: { upper: 12000, lower: 2000, meansFrom: 1965, deferredFrom: 1993, chcFrom: 1965, lpaFrom: 1969, twelveWeek: true, lookback: 5, deferredRate: 0.03, lpaFeeUsd: 150, courtFeeUsd: 220 },
  deu: { upper: 20000, lower: 8000, meansFrom: 1961, deferredFrom: 2000, chcFrom: 1995, lpaFrom: 1992, twelveWeek: false, lookback: 5, deferredRate: 0.02, lpaFeeUsd: 100, courtFeeUsd: 150 },
  can: { upper: 20000, lower: 8000, meansFrom: 1960, deferredFrom: 1995, chcFrom: 1960, lpaFrom: 1978, twelveWeek: true, lookback: 5, deferredRate: 0.025, lpaFeeUsd: 120, courtFeeUsd: 180 },
  aus: { upper: 28000, lower: 12000, meansFrom: 1997, deferredFrom: 2014, chcFrom: 1997, lpaFrom: 1988, twelveWeek: true, lookback: 5, deferredRate: 0.03, lpaFeeUsd: 120, courtFeeUsd: 180 },
  nld: { upper: 25000, lower: 10000, meansFrom: 1968, deferredFrom: 2000, chcFrom: 1968, lpaFrom: 2011, twelveWeek: false, lookback: 5, deferredRate: 0.02, lpaFeeUsd: 110, courtFeeUsd: 160 },
  fra: { upper: 18000, lower: 7000, meansFrom: 2002, deferredFrom: 2000, chcFrom: 2002, lpaFrom: 2007, twelveWeek: false, lookback: 5, deferredRate: 0.02, lpaFeeUsd: 110, courtFeeUsd: 160 },
  jpn: { upper: 20000, lower: 8000, meansFrom: 2000, deferredFrom: 2000, chcFrom: 2000, lpaFrom: 2000, twelveWeek: false, lookback: 3, deferredRate: 0.015, lpaFeeUsd: 100, courtFeeUsd: 150 },
  ita: { upper: 16000, lower: 6000, meansFrom: 1980, deferredFrom: 2005, chcFrom: 1980, lpaFrom: 2004, twelveWeek: false, lookback: 5, deferredRate: 0.025, lpaFeeUsd: 100, courtFeeUsd: 150 },
  sgp: { upper: 18000, lower: 7000, meansFrom: 2002, deferredFrom: 2010, chcFrom: 2002, lpaFrom: 2010, twelveWeek: false, lookback: 5, deferredRate: 0.02, lpaFeeUsd: 110, courtFeeUsd: 160 },
  bra: { upper: 8000, lower: 3000, meansFrom: 1988, deferredFrom: 2010, chcFrom: 1988, lpaFrom: 2002, twelveWeek: false, lookback: 3, deferredRate: 0.04, lpaFeeUsd: 70, courtFeeUsd: 100 },
  ind: { upper: 6000, lower: 2000, meansFrom: 1960, deferredFrom: 2010, chcFrom: 1990, lpaFrom: 2000, twelveWeek: false, lookback: 3, deferredRate: 0.04, lpaFeeUsd: 50, courtFeeUsd: 80 },
  che: { upper: 30000, lower: 12000, meansFrom: 2011, deferredFrom: 2011, chcFrom: 2011, lpaFrom: 2013, twelveWeek: false, lookback: 5, deferredRate: 0.015, lpaFeeUsd: 140, courtFeeUsd: 200 },
  swe: { upper: 22000, lower: 9000, meansFrom: 1960, deferredFrom: 2000, chcFrom: 1960, lpaFrom: 2017, twelveWeek: false, lookback: 5, deferredRate: 0.02, lpaFeeUsd: 100, courtFeeUsd: 150 },
  tur: { upper: 9000, lower: 3500, meansFrom: 2005, deferredFrom: 2010, chcFrom: 2005, lpaFrom: 2005, twelveWeek: false, lookback: 3, deferredRate: 0.04, lpaFeeUsd: 60, courtFeeUsd: 90 },
};
export const careFundingRules = S => CARE_FUNDING_RULES[S.country]
  || { upper: 15000, lower: 6000, meansFrom: 1960, deferredFrom: 2000, chcFrom: 1990, lpaFrom: 2000, twelveWeek: false, lookback: 5, deferredRate: 0.025, lpaFeeUsd: 100, courtFeeUsd: 150 };
export const capitalLimits = S => {
  const r = careFundingRules(S);
  return { upper: Math.max(1, round(eraUsdCost(r.upper, S.country, S.year))), lower: Math.max(1, round(eraUsdCost(r.lower, S.country, S.year))) };
};

/* Old-save repair: no record means nothing was ever arranged; a
   malformed one returns to the empty shell. Balances are clamped,
   settled stamps kept, so nothing can accrue or settle twice. */
export function ensureCareFunding(S) {
  if (!S.careFunding || typeof S.careFunding !== 'object' || Array.isArray(S.careFunding))
    S.careFunding = { means: null, deferred: null, topUp: null, chc: { status: 'none' }, lpa: null, guardian: null, appointee: null, capacity: { lost: false }, courtSale: null, lastTickPeriod: null, lastRecordPeriod: null };
  const c = S.careFunding;
  for (const k of ['means', 'deferred', 'topUp', 'lpa', 'guardian', 'appointee', 'courtSale'])
    if (c[k] != null && (typeof c[k] !== 'object' || Array.isArray(c[k]))) c[k] = null;
  if (!c.chc || typeof c.chc !== 'object' || !['none', 'assessing', 'refused', 'appealing', 'granted'].includes(c.chc.status)) c.chc = { status: 'none' };
  if (!c.capacity || typeof c.capacity !== 'object') c.capacity = { lost: false };
  if (c.deferred) {
    c.deferred.balance = round(num(c.deferred.balance));
    c.deferred.interestPaid = round(num(c.deferred.interestPaid));
    if (!c.deferred.propId && !c.deferred.settled) c.deferred = null;
  }
  if (c.topUp) { c.topUp.monthly = round(num(c.topUp.monthly)); c.topUp.paidTotal = round(num(c.topUp.paidTotal)); if (!c.topUp.personId || c.topUp.monthly <= 0) c.topUp = null; }
  return c;
}

const adultLock = (S, what) => S.gameOver ? 'This life is over.' : (S.player?.age ?? 0) < 18 ? `${what} opens at 18.` : '';
const kinCandidates = S => {
  const rel = S.relations || {};
  return [...(rel.spouseIds || []), rel.partnerId, ...(rel.childIds || []), ...(rel.siblingIds || []), rel.fatherId, rel.motherId]
    .filter(Boolean).map(id => S.people?.[id])
    .filter(p => p?.alive && (p.age ?? 0) >= 18 && (p.residenceCountry || S.country) === S.country
      && p.relationshipProgress?.stage !== 'separated');
};
const personName = p => p?.fullName || p?.firstName || 'Family';

/* The home's equity on the one net-worth list (value less home debt
   and equity-release), so means test, deferred cap and estate all
   read the same figure. */
export function homeEquityLocal(S, propId) {
  const line = netWorthLines(S).find(l => l.id === 'home:' + propId);
  return line ? Math.max(0, round(line.value)) : 0;
}
export function currentHome(S) {
  return (S.housing?.properties || []).find(p => p.id === S.housing?.currentHomeId)
    || (S.housing?.properties || []).find(p => (p.country || S.country) === S.country) || null;
}
/* A spouse or dependant still living in the home disregards it. */
export function homeOccupant(S) {
  const rel = S.relations || {};
  const spouse = (rel.spouseIds || []).map(id => S.people?.[id])
    .find(p => p?.alive && p.relationshipProgress?.stage !== 'separated' && (p.residenceCountry || S.country) === S.country);
  if (spouse) return { person: spouse, why: `your spouse ${personName(spouse)} still lives there` };
  const dependant = (rel.childIds || []).map(id => S.people?.[id])
    .find(p => p?.alive && (p.residenceCountry || S.country) === S.country
      && ((p.age ?? 99) < 18 || num(p.vitals?.health ?? 100) < 50));
  if (dependant) return { person: dependant, why: `your dependant ${personName(dependant)} still lives there` };
  return null;
}

/* Asset deprivation: cash or a home given away inside the modelled
   lookback still counts as your capital, named plainly. Cash gifts
   read the one gift record (personalReceivables writes it); a home
   given away is recorded here by noteHomeGift when a deed passes. */
export function deprivationCapital(S) {
  const r = careFundingRules(S);
  const now = periodOf(S);
  let total = 0; const items = [];
  for (const g of S.money?.giftsGiven || []) {
    const at = (Number(g.year) || 0) * 12 + (Number(g.month) || 1);
    if (now - at < 0 || now - at > r.lookback * 12) continue;
    const amt = round(convertCurrency(num(g.amount), g.country || S.country, S.country, S.year));
    if (amt > 0) { total += amt; items.push({ kind: 'cash', amount: amt, year: g.year, personId: g.personId }); }
  }
  for (const g of ensureCareFunding(S).homeGifts || []) {
    const at = (Number(g.year) || 0) * 12 + (Number(g.month) || 1);
    if (now - at < 0 || now - at > r.lookback * 12) continue;
    const amt = round(convertCurrency(num(g.valueLocal), g.country || S.country, S.country, S.year));
    if (amt > 0) { total += amt; items.push({ kind: 'home', amount: amt, year: g.year, personId: g.personId }); }
  }
  return { total, items, lookbackYears: r.lookback };
}
export function noteHomeGift(S, prop, personId) {
  const c = ensureCareFunding(S);
  c.homeGifts = [...(c.homeGifts || []), { propId: prop?.id || null, valueLocal: round(num(prop?.valueInPlayerMoney) || num(prop?.nativeValue)), country: S.country, year: S.year, month: S.month, personId }].slice(-20);
  return c.homeGifts[c.homeGifts.length - 1];
}

/* ---- The means test ---- */
export function capitalAssessment(S) {
  const r = careFundingRules(S);
  const liquid = round(num(S.money?.cash)) + round(num(S.money?.savings))
    + (S.investments || []).reduce((n, i) => n + round(num(i.valueLocal)), 0);
  const home = currentHome(S);
  const homeEquity = home ? homeEquityLocal(S, home.id) : 0;
  const occupant = home ? homeOccupant(S) : null;
  const care = S.oldAgeCare;
  const careStart = care ? (Number(care.sinceYear) || S.year) * 12 + (Number(care.sinceMonth) || 1) : periodOf(S);
  const twelveWeekUntil = r.twelveWeek && care?.kind === 'care_home' ? careStart + 3 : null;
  let homeCounted = 0, homeReason = '';
  if (home && homeEquity > 0) {
    if (care?.kind !== 'care_home') homeReason = 'your home is not counted while care comes to you at home (modelled)';
    else if (occupant) homeReason = `your home is not counted because ${occupant.why} (modelled disregard)`;
    else if (twelveWeekUntil && periodOf(S) < twelveWeekUntil)
      homeReason = `your home is not counted for the first 12 weeks in the care home, until ${carePeriodLabel(twelveWeekUntil)} (modelled disregard)`;
    else { homeCounted = homeEquity; homeReason = 'your home counts as capital: nobody who disregards it lives there and the first 12 weeks have passed (modelled)'; }
  }
  const deprivation = deprivationCapital(S);
  return { liquid, home, homeEquity, homeCounted, homeReason, occupant, twelveWeekUntil,
    deprivation, capital: liquid + homeCounted + deprivation.total };
}
export function meansTestQuote(S, grossMonthly = S.oldAgeCare?.monthly || 0) {
  const r = careFundingRules(S);
  const { upper, lower } = capitalLimits(S);
  const a = capitalAssessment(S);
  const gross = round(num(grossMonthly));
  /* Tariff income between the limits: modelled £1 a week for every
     slice of capital above the lower limit, printed as one monthly
     figure — 1% of the excess a month, capped at the care price. */
  const tariffMonthly = a.capital > lower && a.capital < upper
    ? Math.min(gross || Infinity, Math.max(1, round((a.capital - lower) * 0.01))) : 0;
  const incomeMonthly = round(num(S.career?.monthlyPension));
  const personalAllowance = Math.max(1, round(eraUsdCost(160, S.country, S.year)));
  const incomeContribution = Math.max(0, incomeMonthly - personalAllowance);
  const band = a.capital >= upper ? 'self' : a.capital <= lower ? 'state' : 'tariff';
  const stateMonthly = band === 'self' ? 0
    : Math.max(0, Math.min(gross, gross - incomeContribution - tariffMonthly));
  const q = { ok: false, lock: '', ...a, upper, lower, tariffMonthly, incomeMonthly,
    personalAllowance, incomeContribution, band, gross, stateMonthly,
    selfMonthly: Math.max(0, gross - stateMonthly), rules: r };
  const lock = adultLock(S, 'A care means test');
  if (lock) q.lock = lock;
  else if (!S.oldAgeCare) q.lock = 'Arrange care first; the means test is assessed against a care arrangement (modelled).';
  else if (S.year < r.meansFrom) q.lock = `Not in ${S.year}: assessed state care funding reaches ordinary families here from ${r.meansFrom} (modelled); before that care is family and self-paid.`;
  q.ok = !q.lock;
  const depWords = a.deprivation.total > 0
    ? ` ${formatMoney(a.deprivation.total, S.country)} you gave away inside the last ${a.deprivation.lookbackYears} years still counts as your capital (modelled deprivation rule): giving money or a home away to pass the test does not work.` : '';
  q.words = q.lock || (band === 'self'
    ? `Means test (modelled): your counted capital is ${formatMoney(a.capital, S.country)}, at or above the upper limit of ${formatMoney(upper, S.country)}, so you self-fund: the state pays ${formatMoney(0, S.country)} and you pay the whole ${formatMoney(gross, S.country)} a month.${a.homeReason ? ` ${a.homeReason[0].toUpperCase() + a.homeReason.slice(1)}.` : ''}${depWords}`
    : band === 'state'
    ? `Means test (modelled): your counted capital is ${formatMoney(a.capital, S.country)}, at or below the lower limit of ${formatMoney(lower, S.country)}. You keep a personal allowance of ${formatMoney(personalAllowance, S.country)} a month from your income; ${incomeContribution > 0 ? `the other ${formatMoney(incomeContribution, S.country)} of your pension goes toward care and ` : ''}the state pays ${formatMoney(stateMonthly, S.country)} of the ${formatMoney(gross, S.country)} care price, so you pay ${formatMoney(q.selfMonthly, S.country)} a month.${a.homeReason ? ` ${a.homeReason[0].toUpperCase() + a.homeReason.slice(1)}.` : ''}${depWords}`
    : `Means test (modelled): your counted capital is ${formatMoney(a.capital, S.country)}, between the lower limit of ${formatMoney(lower, S.country)} and the upper limit of ${formatMoney(upper, S.country)}. Tariff income of ${formatMoney(tariffMonthly, S.country)} a month is assumed from that capital${incomeContribution > 0 ? `, and ${formatMoney(incomeContribution, S.country)} of your pension above the ${formatMoney(personalAllowance, S.country)} personal allowance goes toward care` : ''}; the state pays ${formatMoney(stateMonthly, S.country)} of the ${formatMoney(gross, S.country)} care price, so you pay ${formatMoney(q.selfMonthly, S.country)} a month.${a.homeReason ? ` ${a.homeReason[0].toUpperCase() + a.homeReason.slice(1)}.` : ''}${depWords}`);
  return q;
}
export function assessCareMeans(S) {
  ensureExtendedState(S);
  const c = ensureCareFunding(S);
  const q = meansTestQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (c.means && periodOf(S) - c.means.assessedPeriod < 3)
    return { ok: false, msg: `Your means were assessed in ${carePeriodLabel(c.means.assessedPeriod)} (modelled). A fresh assessment opens after three months, or sooner if your capital or who lives in your home changes.` };
  c.means = { capital: q.capital, upper: q.upper, lower: q.lower, band: q.band,
    tariffMonthly: q.tariffMonthly, incomeMonthly: q.incomeMonthly,
    personalAllowance: q.personalAllowance, homeCounted: q.homeCounted,
    homeReason: q.homeReason, twelveWeekUntil: q.twelveWeekUntil,
    deprivationTotal: q.deprivation.total, assessedPeriod: periodOf(S), country: S.country };
  const msg = `${q.words} The assessment replaces any earlier claimed state share, so the state never pays twice for the same care.`;
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}
function meansStateFor(S, gross) {
  const m = ensureCareFunding(S).means;
  if (!m) return null;
  if (m.band === 'self') return 0;
  const contribution = Math.max(0, num(m.incomeMonthly) - num(m.personalAllowance)) + num(m.tariffMonthly);
  return Math.max(0, Math.min(gross, gross - contribution));
}

/* ---- Deferred payment agreement ---- */
export function deferredQuote(S) {
  const r = careFundingRules(S);
  const c = ensureCareFunding(S);
  const home = currentHome(S);
  const equity = home ? homeEquityLocal(S, home.id) : 0;
  const { lower } = capitalLimits(S);
  const equityFloor = lower;
  const headroom = Math.max(0, equity - equityFloor - round(num(c.deferred?.balance)));
  const q = { ok: false, lock: '', home, equity, equityFloor, headroom,
    rate: r.deferredRate, balance: round(num(c.deferred?.balance)) };
  const lock = adultLock(S, 'A deferred payment agreement');
  if (lock) q.lock = lock;
  else if (c.deferred && !c.deferred.settled) q.lock = `A deferred payment agreement is already running against ${c.deferred.homeName || 'your home'}: ${formatMoney(q.balance, S.country)} owed so far (modelled).`;
  else if (!S.oldAgeCare || S.oldAgeCare.kind !== 'care_home') q.lock = 'Deferred payment is for care-home fees while your home stands empty or family live there (modelled). Arrange a care home first.';
  else if (!home || equity <= 0) q.lock = 'Deferred payment needs a home you own with equity in it to secure the charge (modelled).';
  else if (S.year < r.deferredFrom) q.lock = `Not in ${S.year}: deferred payment agreements reach ordinary families here from ${r.deferredFrom} (modelled).`;
  else if (headroom <= 0) q.lock = `Your home equity (${formatMoney(equity, S.country)}) leaves nothing above the protected equity floor of ${formatMoney(equityFloor, S.country)} to defer against (modelled).`;
  q.ok = !q.lock;
  q.words = q.lock || `Deferred payment (modelled): your share of the care-home fee is not paid from cash each month. It builds up as a charge on ${home.name}, with interest at ${(r.deferredRate * 100).toFixed(1)}% a year added monthly, and is settled exactly from the sale when the home is sold, or from your estate at death. The charge never eats into the last ${formatMoney(equityFloor, S.country)} of equity (modelled floor); your equity now is ${formatMoney(equity, S.country)}, so up to ${formatMoney(headroom, S.country)} can be deferred.`;
  return q;
}
export function startDeferredPayment(S) {
  ensureExtendedState(S);
  const q = deferredQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureCareFunding(S);
  c.deferred = { propId: q.home.id, homeName: q.home.name, balance: 0, interestPaid: 0,
    rate: q.rate, equityFloor: q.equityFloor, startedPeriod: periodOf(S), settled: null, lastInterestPeriod: periodOf(S) };
  recordJournal(S, q.words, 'health');
  return { ok: true, msg: 'Deferred payment agreement started (modelled).' };
}
export function stopDeferredPayment(S) {
  const c = ensureCareFunding(S);
  if (!c.deferred || c.deferred.settled) return { ok: false, msg: 'No deferred payment agreement is running.' };
  c.deferred.stoppedPeriod = periodOf(S);
  const msg = `Deferred payment stopped: no new fees are added to the charge. The ${formatMoney(c.deferred.balance, S.country)} already owed (modelled) stays secured on ${c.deferred.homeName || 'your home'}, interest still runs, and it is settled on sale or from your estate.`;
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}
/* Settled on sale: exact balance out of the proceeds, once. Any
   shortfall stays owed against the estate, named, never invented. */
export function settleDeferredOnSale(S, propId, proceeds = Infinity) {
  const c = ensureCareFunding(S);
  const d = c.deferred;
  if (!d || d.settled || d.propId !== propId || d.balance <= 0) return null;
  const paid = Math.min(d.balance, Math.max(0, round(num(proceeds))));
  if (paid > 0) walletMove(S, -paid, 'Deferred care charge settled from the home sale', 'health');
  const left = d.balance - paid;
  if (left <= 0) {
    d.settled = { how: 'sale', paid, year: S.year, month: S.month };
    d.balance = 0;
    recordJournal(S, `The deferred care charge of ${formatMoney(paid, S.country)} was settled exactly from the sale of ${d.homeName || 'your home'} (modelled). Nothing more is owed on it.`, 'health');
  } else {
    d.balance = left; d.propId = null;
    recordJournal(S, `${formatMoney(paid, S.country)} of the deferred care charge was settled from the sale; ${formatMoney(left, S.country)} is still owed and will be settled from your estate (modelled).`, 'health');
  }
  return { paid, left };
}
export function deferredEstateQuote(S) {
  const d = ensureCareFunding(S).deferred;
  if (!d || (d.balance <= 0 && !d.settled)) return { applies: false, due: 0, settled: d?.settled || null };
  return { applies: true, due: d.settled ? 0 : round(num(d.balance)), settled: d.settled || null,
    homeName: d.homeName || null, interestPaid: round(num(d.interestPaid)) };
}
/* Stamps the death settlement; the deduction itself is the negative
   net-worth line, so the estate takes it once and only once. */
export function settleDeferredAtDeath(S) {
  const c = ensureCareFunding(S);
  const d = c.deferred;
  if (!d || d.settled || d.balance <= 0) return deferredEstateQuote(S);
  if (!(S.gameOver || S.player?.alive === false)) return deferredEstateQuote(S);
  const due = d.balance;
  /* The balance stays on the record: the negative net-worth line is
     the deduction, and a rebuilt estate record must read the same
     figure. The settled stamp stops a second journal. */
  d.settled = { how: 'estate', paid: due, year: S.year, month: S.month };
  recordJournal(S, `The deferred care charge of ${formatMoney(due, S.country)} against ${d.homeName || 'your home'} was deducted from your estate, once (modelled).`, 'health');
  return { applies: true, due, settled: d.settled, homeName: d.homeName, interestPaid: round(num(d.interestPaid)) };
}

/* ---- Family top-up ---- */
export function topUpQuote(S) {
  const c = ensureCareFunding(S);
  const gross = round(num(S.oldAgeCare?.monthly));
  const kin = kinCandidates(S).filter(p => num(p.career?.savingsLocal) > 0);
  const person = kin[0] || null;
  const monthly = gross > 0 ? Math.max(1, round(gross * 0.25)) : 0;
  const q = { ok: false, lock: '', person, monthly, gross };
  const lock = adultLock(S, 'A family top-up');
  if (lock) q.lock = lock;
  else if (c.topUp) q.lock = `${c.topUp.name} already tops up your care by ${formatMoney(c.topUp.monthly, S.country)} a month (modelled); ${formatMoney(c.topUp.paidTotal, S.country)} paid so far.`;
  else if (!S.oldAgeCare || gross <= 0) q.lock = 'A family top-up needs a care arrangement with a monthly price to top up (modelled).';
  else if (!person) q.lock = 'No adult family member living in this country with savings of their own can top up your care (modelled).';
  else if (num(person.career?.savingsLocal) < monthly) q.lock = `${personName(person)} holds ${formatMoney(round(num(person.career?.savingsLocal)), S.country)} in savings, less than one month of the ${formatMoney(monthly, S.country)} top-up (modelled).`;
  q.ok = !q.lock;
  q.words = q.lock || `Family top-up (modelled): ${personName(person)} pays ${formatMoney(monthly, S.country)} a month of your ${formatMoney(gross, S.country)} care price, from their own savings, charged exactly each month care runs. It stops if they die, move away, or their savings run below one month.`;
  return q;
}
export function agreeFamilyTopUp(S) {
  ensureExtendedState(S);
  const q = topUpQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  ensureCareFunding(S).topUp = { personId: q.person.id, name: personName(q.person), monthly: q.monthly, paidTotal: 0, startedPeriod: periodOf(S) };
  recordJournal(S, q.words, 'health');
  return { ok: true, msg: `Family top-up agreed: ${formatMoney(q.monthly, S.country)} a month (modelled).` };
}
export function endFamilyTopUp(S) {
  const c = ensureCareFunding(S);
  if (!c.topUp) return { ok: false, msg: 'No family top-up is running.' };
  const msg = `The family top-up from ${c.topUp.name} ended after ${formatMoney(c.topUp.paidTotal, S.country)} paid in all (modelled). Your share of the care price rises by ${formatMoney(c.topUp.monthly, S.country)} a month from the next bill.`;
  c.topUp = null;
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}

/* ---- Full funding for severe nursing need (continuing-healthcare style) ---- */
export function severeNursingNeed(S) {
  const conds = S.medical?.conditions || [];
  const dementia = conds.find(x => x.id === 'dementia');
  const demYears = dementia ? (S.year - (Number(dementia.sinceYear) || S.year)) : 0;
  const severeConds = conds.filter(x => x.severity === 'severe');
  const health = num(S.player?.vitals?.health ?? 100);
  const reasons = [];
  if (dementia && (dementia.stage === 'advanced' || dementia.stage === 'moderate' || demYears >= 3)) reasons.push('dementia that needs nursing through the day and night');
  if (health < 25 && severeConds.length) reasons.push('severe illness with health under 25%');
  if (severeConds.length >= 2) reasons.push('two or more severe conditions needing nursing care');
  const borderline = !reasons.length && S.oldAgeCare?.kind === 'care_home'
    && (dementia || health < 35 || severeConds.length === 1);
  return { severe: reasons.length > 0 && S.oldAgeCare?.kind === 'care_home', borderline: !!borderline,
    reasons, health, dementiaStage: dementia?.stage || null };
}
export function chcQuote(S) {
  const r = careFundingRules(S);
  const c = ensureCareFunding(S);
  const need = severeNursingNeed(S);
  const q = { ok: false, lock: '', need, status: c.chc.status, waitMonths: 2 };
  const lock = adultLock(S, 'A full-funding assessment');
  if (lock) q.lock = lock;
  else if (c.chc.status === 'granted') q.lock = 'Full funding is already granted: the state pays the whole care price (modelled).';
  else if (c.chc.status === 'assessing' || c.chc.status === 'appealing') q.lock = `Your full-funding ${c.chc.status === 'appealing' ? 'appeal' : 'assessment'} is with the assessors; a decision is due in ${carePeriodLabel(c.chc.duePeriod)} (modelled wait).`;
  else if (!S.oldAgeCare || S.oldAgeCare.kind !== 'care_home') q.lock = 'Full funding is assessed for severe nursing need in a care home (modelled). Arrange a care home first.';
  else if (S.year < r.chcFrom) q.lock = `Not in ${S.year}: full state funding for severe nursing need reaches ordinary families here from ${r.chcFrom} (modelled).`;
  else if (c.chc.status === 'refused' && periodOf(S) < (c.chc.retryPeriod || 0) && !c.chc.appealed)
    q.lock = `Full funding was refused in ${carePeriodLabel(c.chc.refusedPeriod)} (modelled). You can appeal once, or apply again from ${carePeriodLabel(c.chc.retryPeriod)} if your need grows.`;
  q.ok = !q.lock;
  q.words = q.lock || `Full-funding assessment (modelled): assessors look at whether your need is mainly nursing — ${need.severe ? `your record shows ${need.reasons.join(' and ')}` : 'your record does not yet show severe nursing need, so refusal is likely'}. A decision takes about ${q.waitMonths} months. If granted, the state pays the whole care price and top-ups and deferred charges pause; if refused, you can appeal once.`;
  return q;
}
export function applyFullFunding(S) {
  ensureExtendedState(S);
  const c = ensureCareFunding(S);
  if (c.chc.status === 'refused' && !c.chc.appealed && periodOf(S) < (c.chc.retryPeriod || 0)) {
    c.chc = { status: 'appealing', duePeriod: periodOf(S) + 2, appealed: true, refusedPeriod: c.chc.refusedPeriod };
    const msg = `You appealed the full-funding refusal. A fresh panel decides by ${carePeriodLabel(c.chc.duePeriod)} (modelled wait); care funding stays as it is until then.`;
    recordJournal(S, msg, 'health');
    return { ok: true, msg };
  }
  const q = chcQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  c.chc = { status: 'assessing', duePeriod: periodOf(S) + q.waitMonths, appealed: false };
  recordJournal(S, q.words, 'health');
  return { ok: true, msg: `Full-funding assessment booked; decision due ${carePeriodLabel(c.chc.duePeriod)} (modelled).` };
}

/* ---- Capacity, attorney, guardian, appointee ---- */
export function capacityState(S) {
  const conds = S.medical?.conditions || [];
  const dementia = conds.find(x => x.id === 'dementia');
  const demYears = dementia ? (S.year - (Number(dementia.sinceYear) || S.year)) : 0;
  const health = num(S.player?.vitals?.health ?? 100);
  if (dementia && (dementia.stage === 'advanced' || dementia.stage === 'moderate' || demYears >= 3))
    return { lost: true, reason: 'dementia has taken away the ability to manage money and decisions' };
  if (health <= 15 && conds.some(x => x.severity === 'severe'))
    return { lost: true, reason: 'severe illness has taken away the ability to manage money and decisions for now' };
  return { lost: false, reason: '' };
}
export const attorneyOf = S => {
  const c = ensureCareFunding(S);
  if (c.lpa?.status === 'registered' && S.people?.[c.lpa.personId]?.alive)
    return { kind: 'attorney', personId: c.lpa.personId, name: c.lpa.name };
  if (c.guardian?.status === 'appointed')
    return { kind: 'guardian', personId: c.guardian.personId || null, name: c.guardian.name };
  return null;
};
export function lpaQuote(S) {
  const r = careFundingRules(S);
  const c = ensureCareFunding(S);
  const fee = Math.max(1, round(eraUsdCost(r.lpaFeeUsd, S.country, S.year)));
  const person = kinCandidates(S)[0] || null;
  const q = { ok: false, lock: '', fee, person, waitMonths: 2 };
  const lock = adultLock(S, 'A lasting power of attorney');
  if (lock) q.lock = lock;
  else if (capacityState(S).lost) q.lock = 'A lasting power of attorney must be made while you still have capacity (modelled). The court guardianship route is the one open now.';
  else if (c.lpa) q.lock = `${c.lpa.name} is already named as your attorney (${c.lpa.status === 'registered' ? 'registered' : `registering, ready ${carePeriodLabel(c.lpa.readyPeriod)}`}, modelled). Revoke it before naming another.`;
  else if (!person) q.lock = 'A lasting power of attorney names a trusted adult. No living adult spouse, child, sibling or parent in this country is on your record to name (modelled).';
  else if (S.year < r.lpaFrom) q.lock = `Not in ${S.year}: a registered lasting power of attorney reaches ordinary families here from ${r.lpaFrom} (modelled).`;
  else if (num(S.money?.cash) < fee) q.lock = `Making and registering the power costs ${formatMoney(fee, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)} in cash.`;
  q.ok = !q.lock;
  q.words = q.lock || `Lasting power of attorney (modelled): name ${personName(person)} to pay your bills and care fees if you lose capacity. It costs ${formatMoney(fee, S.country)} charged exactly, registration takes about ${q.waitMonths} months, and the attorney is bounded: they cannot sell your home or give your money away freely — a home sale needs court approval, and gifts are capped. While you have capacity, you stay in charge and can revoke it.`;
  return q;
}
export function makeLpa(S) {
  ensureExtendedState(S);
  const q = lpaQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  walletMove(S, -q.fee, 'Lasting power of attorney, making and registration', 'legal');
  ensureCareFunding(S).lpa = { personId: q.person.id, name: personName(q.person), fee: q.fee,
    status: 'registering', readyPeriod: periodOf(S) + q.waitMonths, madePeriod: periodOf(S) };
  recordJournal(S, q.words, 'legal');
  return { ok: true, msg: `Power of attorney made for ${formatMoney(q.fee, S.country)} (modelled); registration completes ${carePeriodLabel(periodOf(S) + q.waitMonths)}.` };
}
export function revokeLpa(S) {
  const c = ensureCareFunding(S);
  if (!c.lpa) return { ok: false, msg: 'No power of attorney is on record.' };
  if (capacityState(S).lost) return { ok: false, msg: 'You cannot revoke the power while capacity is lost (modelled); the court guards that door.' };
  const msg = `You revoked the power of attorney naming ${c.lpa.name} (modelled). The fee paid stays paid, and nobody can act for you unless you make a new one.`;
  c.lpa = null;
  recordJournal(S, msg, 'legal');
  return { ok: true, msg };
}
export function guardianshipQuote(S) {
  const r = careFundingRules(S);
  const c = ensureCareFunding(S);
  const fee = Math.max(1, round(eraUsdCost(r.courtFeeUsd, S.country, S.year)));
  const person = kinCandidates(S)[0] || null;
  const q = { ok: false, lock: '', fee, person, waitMonths: 3 };
  const lock = adultLock(S, 'Court guardianship');
  if (lock) q.lock = lock;
  else if (!capacityState(S).lost) q.lock = 'Court guardianship is for when capacity is already lost and no registered attorney stands ready (modelled). While you have capacity, a lasting power of attorney is the cheaper, kinder door.';
  else if (attorneyOf(S)) q.lock = `${attorneyOf(S).name} already acts for you as ${attorneyOf(S).kind} (modelled); the court does not appoint a second pair of hands.`;
  else if (c.guardian?.status === 'applying') q.lock = `The guardianship application is with the court; a decision is due in ${carePeriodLabel(c.guardian.readyPeriod)} (modelled wait).`;
  else if (num(S.money?.cash) + num(S.money?.savings) < fee) q.lock = `The court fee is ${formatMoney(fee, S.country)} (modelled), more than your cash and savings together.`;
  q.ok = !q.lock;
  q.words = q.lock || `Court guardianship (modelled): because capacity is lost and no attorney stands ready, the court appoints ${person ? personName(person) : 'a public guardian'} to pay your bills and care fees, bounded the same way an attorney is — no home sale without court approval, no free gifts. The court fee is ${formatMoney(fee, S.country)} charged exactly, and the court takes about ${q.waitMonths} months.`;
  return q;
}
export function applyGuardianship(S) {
  ensureExtendedState(S);
  const q = guardianshipQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  /* The fee comes from cash first, then savings — exact either way. */
  const fromCash = Math.min(round(num(S.money.cash)), q.fee);
  if (fromCash > 0) walletMove(S, -fromCash, 'Court guardianship fee', 'legal');
  if (q.fee - fromCash > 0) S.money.savings = round(num(S.money.savings)) - (q.fee - fromCash);
  ensureCareFunding(S).guardian = { personId: q.person?.id || null,
    name: q.person ? personName(q.person) : 'the public guardian', fee: q.fee,
    status: 'applying', readyPeriod: periodOf(S) + q.waitMonths };
  recordJournal(S, q.words, 'legal');
  return { ok: true, msg: `Guardianship applied for; the court decides by ${carePeriodLabel(periodOf(S) + q.waitMonths)} (modelled).` };
}
export function appointeeQuote(S) {
  const c = ensureCareFunding(S);
  const person = kinCandidates(S)[0] || null;
  const q = { ok: false, lock: '', person };
  const lock = adultLock(S, 'A benefits appointee');
  if (lock) q.lock = lock;
  else if (c.appointee) q.lock = `${c.appointee.name} is already your benefits appointee (modelled).`;
  else if (!person) q.lock = 'A benefits appointee is a trusted adult who receives your pension and benefits for you. Nobody suitable is on your record in this country (modelled).';
  q.ok = !q.lock;
  q.words = q.lock || `Benefits appointee (modelled): name ${personName(person)} to receive your pension and benefits and spend them on your care and bills if you cannot manage. It is free, it moves no money by itself, and it can be removed while you have capacity.`;
  return q;
}
export function nameAppointee(S) {
  ensureExtendedState(S);
  const q = appointeeQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  ensureCareFunding(S).appointee = { personId: q.person.id, name: personName(q.person), sincePeriod: periodOf(S) };
  recordJournal(S, q.words, 'legal');
  return { ok: true, msg: `${personName(q.person)} is now your benefits appointee (modelled).` };
}
export function removeAppointee(S) {
  const c = ensureCareFunding(S);
  if (!c.appointee) return { ok: false, msg: 'No benefits appointee is named.' };
  if (capacityState(S).lost) return { ok: false, msg: 'The appointee cannot be removed while capacity is lost (modelled); the paying office guards that door.' };
  const msg = `You removed ${c.appointee.name} as your benefits appointee (modelled). Your pension and benefits come to you directly again.`;
  c.appointee = null;
  recordJournal(S, msg, 'legal');
  return { ok: true, msg };
}
/* The attorney is bounded: no home sale without court approval, no
   free gifts. These gates are read by the sale and gift doors. */
export function attorneyHomeSaleGate(S, propId) {
  const c = ensureCareFunding(S);
  if (!capacityState(S).lost || !attorneyOf(S)) return null;
  if (c.courtSale?.propId === propId && c.courtSale.status === 'approved') return null;
  if (c.courtSale?.propId === propId && c.courtSale.status === 'applying')
    return `Court approval to sell this home is with the court until ${carePeriodLabel(c.courtSale.readyPeriod)} (modelled). ${attorneyOf(S).name} cannot sell it before then.`;
  return `Capacity is lost, so ${attorneyOf(S).name} acts for you — and an attorney cannot sell your home without court approval (modelled). Apply for approval on the Medical tab first.`;
}
export function courtSaleQuote(S) {
  const r = careFundingRules(S);
  const c = ensureCareFunding(S);
  const home = currentHome(S);
  const fee = Math.max(1, round(eraUsdCost(r.courtFeeUsd, S.country, S.year)));
  const q = { ok: false, lock: '', fee, home, waitMonths: 2 };
  if (!capacityState(S).lost || !attorneyOf(S)) q.lock = 'Court approval for a home sale is only needed while an attorney or guardian acts for you (modelled).';
  else if (!home) q.lock = 'There is no home on record to ask the court about (modelled).';
  else if (c.courtSale?.status === 'approved') q.lock = `The court already approved selling ${home.name} (modelled).`;
  else if (c.courtSale?.status === 'applying') q.lock = `Court approval is with the court until ${carePeriodLabel(c.courtSale.readyPeriod)} (modelled wait).`;
  else if (num(S.money?.cash) + num(S.money?.savings) < fee) q.lock = `The court fee is ${formatMoney(fee, S.country)} (modelled), more than your cash and savings together.`;
  q.ok = !q.lock;
  q.words = q.lock || `Court approval to sell ${home.name} (modelled): ${attorneyOf(S).name} asks the court, the fee is ${formatMoney(fee, S.country)} charged exactly, and the court takes about ${q.waitMonths} months. Until it approves, the home cannot be sold.`;
  return q;
}
export function applyCourtSaleApproval(S) {
  ensureExtendedState(S);
  const q = courtSaleQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const fromCash = Math.min(round(num(S.money.cash)), q.fee);
  if (fromCash > 0) walletMove(S, -fromCash, 'Court approval fee, home sale', 'legal');
  if (q.fee - fromCash > 0) S.money.savings = round(num(S.money.savings)) - (q.fee - fromCash);
  ensureCareFunding(S).courtSale = { propId: q.home.id, status: 'applying', fee: q.fee, readyPeriod: periodOf(S) + q.waitMonths };
  recordJournal(S, q.words, 'legal');
  return { ok: true, msg: `Court approval applied for; decision due ${carePeriodLabel(periodOf(S) + q.waitMonths)} (modelled).` };
}
export function attorneyGiftQuote(S, amount) {
  const cap = Math.max(1, round(eraUsdCost(250, S.country, S.year)));
  const amt = round(num(amount));
  if (!capacityState(S).lost || !attorneyOf(S)) return { ok: true, cap, lock: '' };
  if (amt > cap) return { ok: false, cap, lock: `${attorneyOf(S).name} acts for you and cannot give your money away freely: gifts are capped at ${formatMoney(cap, S.country)} (modelled), and ${formatMoney(amt, S.country)} is above that.` };
  return { ok: true, cap, lock: '' };
}

/* ---- Who pays this month: the layer careFundingSplit reads ---- */
export function careFundingLayer(S, gross, { schemeState = 0, hasPolicy = false } = {}) {
  const c = ensureCareFunding(S);
  const g = round(num(gross));
  const active = !!(c.means || c.chc.status === 'granted' || c.topUp || (c.deferred && !c.deferred.settled && !c.deferred.stoppedPeriod));
  if (g <= 0) return { active, state: 0, policy: 0, family: 0, deferred: 0, youPay: 0, chc: false, means: !!c.means };
  if (c.chc.status === 'granted')
    return { active: true, state: g, policy: 0, family: 0, deferred: 0, youPay: 0, chc: true, means: !!c.means };
  const meansState = meansStateFor(S, g);
  const state = meansState != null ? meansState : Math.min(g, round(num(schemeState)));
  let rest = g - state;
  const policy = hasPolicy ? Math.round(rest * 0.5) : 0;
  rest -= policy;
  let family = 0;
  if (c.topUp && rest > 0) {
    const p = S.people?.[c.topUp.personId];
    if (p?.alive && (p.residenceCountry || S.country) === S.country && num(p.career?.savingsLocal) >= c.topUp.monthly)
      family = Math.min(rest, c.topUp.monthly);
  }
  rest -= family;
  let deferred = 0;
  const d = c.deferred;
  if (d && !d.settled && !d.stoppedPeriod && rest > 0 && S.oldAgeCare?.kind === 'care_home') {
    const equity = d.propId ? homeEquityLocal(S, d.propId) : 0;
    const headroom = Math.max(0, equity - num(d.equityFloor) - round(num(d.balance)));
    deferred = Math.min(rest, headroom);
  }
  rest -= deferred;
  return { active, state, policy, family, deferred, youPay: Math.max(0, rest), chc: false, means: meansState != null };
}
export function careLayerWords(S, gross, layer) {
  const parts = [];
  if (layer.chc) return `Full funding for severe nursing need pays the whole ${formatMoney(gross, S.country)} care price (modelled); you pay ${formatMoney(0, S.country)} a month, and family top-ups and deferred charges pause.`;
  if (layer.state > 0) parts.push(`the state pays ${formatMoney(layer.state, S.country)}${layer.means ? ' on the means test' : ''}`);
  if (layer.policy > 0) parts.push(`your long-term-care policy pays ${formatMoney(layer.policy, S.country)}`);
  if (layer.family > 0) parts.push(`${ensureCareFunding(S).topUp?.name || 'family'} tops up ${formatMoney(layer.family, S.country)}`);
  if (layer.deferred > 0) parts.push(`${formatMoney(layer.deferred, S.country)} is deferred as a charge on your home`);
  if (!parts.length) return `You pay the whole ${formatMoney(gross, S.country)} care price yourself (modelled)${layer.means ? ': the means test assessed you as self-funding' : ''}.`;
  return `Of the ${formatMoney(gross, S.country)} care price, ${parts.join(', ')}; you pay ${formatMoney(layer.youPay, S.country)} a month from cash (modelled).`;
}
/* Records one settled month exactly once: deferred accrual and the
   family top-up charge land here, after tickOldAgeCareMonthly has
   taken the player's cash share off the same split. */
export function recordCareFundingMonth(S, split) {
  const c = ensureCareFunding(S);
  const now = periodOf(S);
  if (c.lastRecordPeriod === now) return null;
  c.lastRecordPeriod = now;
  const out = { deferredAdded: 0, familyPaid: 0 };
  if (split?.family > 0 && c.topUp) {
    const p = S.people?.[c.topUp.personId];
    if (p) {
      p.career = p.career || {};
      p.career.savingsLocal = round(num(p.career.savingsLocal)) - split.family;
      c.topUp.paidTotal = round(num(c.topUp.paidTotal)) + split.family;
      out.familyPaid = split.family;
    }
  }
  if (split?.deferred > 0 && c.deferred && !c.deferred.settled) {
    c.deferred.balance = round(num(c.deferred.balance)) + split.deferred;
    out.deferredAdded = split.deferred;
  }
  return out;
}

/* ---- Hospital scenes read the wishes record ---- */
export function hospitalWishesWords(S) {
  const w = ensureFuneralWishes(S);
  const c = ensureCareFunding(S);
  const bits = [];
  if (w.directive) {
    const wish = careWish(w.directive.careWishId);
    if (wish) bits.push(`Your advance directive is on the record and the team reads it: ${wish.text}. ${w.directive.namedName} is named to speak for you.`);
  }
  const att = attorneyOf(S);
  if (att && capacityState(S).lost) bits.push(`${att.name}, your ${att.kind}, is called to speak and pay bills for you, within the bounds on the record.`);
  if (w.organDonor?.registered) bits.push(`You are registered as an organ donor${w.organDonor.familyTold ? ' and your family knows' : '; your family has not been told, so they are asked'}. That record is read here too.`);
  return bits.join(' ');
}
export function noteHospitalWishes(S) {
  const words = hospitalWishesWords(S);
  if (!words) return '';
  const c = ensureCareFunding(S);
  if (c.wishesNotedPeriod === periodOf(S)) return words;
  c.wishesNotedPeriod = periodOf(S);
  recordJournal(S, `In hospital, your recorded wishes were read: ${words}`, 'health');
  return words;
}

/* ---- Monthly tick ---- */
export function tickCareFundingMonthly(S) {
  if (S.gameOver || (S.player?.age ?? 0) < 18) return null;
  const c = ensureCareFunding(S);
  const now = periodOf(S);
  if (c.lastTickPeriod === now) return null;
  c.lastTickPeriod = now;

  if (c.lpa?.status === 'registering' && now >= c.lpa.readyPeriod) {
    c.lpa.status = 'registered';
    recordJournal(S, `The lasting power of attorney naming ${c.lpa.name} is registered (modelled). It sleeps while you have capacity; if capacity is lost, ${c.lpa.name} pays your bills and care fees within the bounds on the record.`, 'legal');
  }
  if (c.guardian?.status === 'applying' && now >= c.guardian.readyPeriod) {
    c.guardian.status = 'appointed';
    recordJournal(S, `The court appointed ${c.guardian.name} as your guardian (modelled). They pay your bills and care fees within the same bounds as an attorney: no home sale without court approval, no free gifts.`, 'legal');
  }
  if (c.courtSale?.status === 'applying' && now >= c.courtSale.readyPeriod) {
    c.courtSale.status = 'approved';
    recordJournal(S, `The court approved selling your home (modelled). ${attorneyOf(S)?.name || 'Your attorney'} may sell it now; any deferred care charge is settled exactly from the proceeds.`, 'legal');
  }
  if ((c.chc.status === 'assessing' || c.chc.status === 'appealing') && now >= c.chc.duePeriod) {
    const need = severeNursingNeed(S);
    const granted = need.severe || (c.chc.status === 'appealing' && need.borderline);
    if (granted) {
      c.chc = { status: 'granted', grantedPeriod: now, appealed: !!c.chc.appealed };
      recordJournal(S, `Full funding granted (modelled): your need is mainly nursing${need.reasons.length ? ` — ${need.reasons.join(' and ')}` : ''} — so the state pays the whole care price from the next bill. Family top-ups and deferred charges pause while it runs.`, 'health');
    } else {
      const wasAppeal = c.chc.status === 'appealing';
      c.chc = { status: 'refused', refusedPeriod: now, retryPeriod: now + 12, appealed: wasAppeal };
      recordJournal(S, wasAppeal
        ? `The full-funding appeal was refused too (modelled): the panel found your need is care the means test covers, not mainly nursing. You can apply again from ${carePeriodLabel(now + 12)} if your need grows.`
        : `Full funding was refused (modelled): the assessors found your need is care the means test covers, not mainly nursing. You can appeal once on the Medical tab, or apply again from ${carePeriodLabel(now + 12)}.`, 'health');
    }
  }
  /* The 12-week disregard ends: the home joins the capital and the
     assessment is restruck, named, never silently. */
  if (c.means?.twelveWeekUntil && now >= c.means.twelveWeekUntil && c.means.homeCounted === 0) {
    const q = meansTestQuote(S);
    if (q.homeCounted > 0) {
      c.means = { ...c.means, capital: q.capital, band: q.band, tariffMonthly: q.tariffMonthly,
        homeCounted: q.homeCounted, homeReason: q.homeReason, twelveWeekUntil: null, assessedPeriod: now };
      recordJournal(S, `The first 12 weeks in the care home have passed, so your home now counts as capital (modelled). ${q.words}`, 'health');
    } else c.means.twelveWeekUntil = null;
  }
  /* Deferred interest, monthly, capped by the equity floor. */
  const d = c.deferred;
  if (d && !d.settled && d.balance > 0 && (d.lastInterestPeriod || 0) < now) {
    d.lastInterestPeriod = now;
    const equity = d.propId ? homeEquityLocal(S, d.propId) : Infinity;
    const headroom = Math.max(0, equity - num(d.equityFloor) - d.balance);
    const interest = Math.min(headroom, round(d.balance * num(d.rate) / 12));
    if (interest > 0) { d.balance += interest; d.interestPaid = round(num(d.interestPaid)) + interest; }
  }
  if (c.topUp) {
    const p = S.people?.[c.topUp.personId];
    if (!p?.alive || (p.residenceCountry || S.country) !== S.country) {
      recordJournal(S, `The family top-up from ${c.topUp.name} ended: they ${p?.alive ? 'no longer live in this country' : 'have died'}. ${formatMoney(c.topUp.paidTotal, S.country)} was paid in all (modelled), and your share of the care price rises from the next bill.`, 'health');
      c.topUp = null;
    }
  }
  /* Capacity transitions and the attorney paying bills, bounded. */
  const cap = capacityState(S);
  /* Capacity can be lost and regained more than three times in one
     life (journal census shard 1: x4 each way); the state still
     flips every time and the medical card still opens on it, but
     each journal line is capped at three sayings per life. */
  const lostSaid = Math.max(0, Number(c.capacity.lostSaid) || 0);
  const backSaid = Math.max(0, Number(c.capacity.backSaid) || 0);
  if (cap.lost && !c.capacity.lost) {
    c.capacity = { lost: true, reason: cap.reason, sincePeriod: now, lostSaid: lostSaid + 1, backSaid };
    const att = attorneyOf(S);
    if (lostSaid < 3) recordJournal(S, att
      ? `Capacity is lost: ${cap.reason}. ${att.name}, your ${att.kind}, now pays your bills and care fees for you, bounded — no home sale without court approval, no free gifts (modelled).${c.appointee ? ` ${c.appointee.name} receives your pension and benefits as appointee.` : ''}`
      : `Capacity is lost: ${cap.reason}. No attorney or guardian stands ready, so bills can go unpaid; the court guardianship route on the Medical tab is the door (modelled).${c.appointee ? ` ${c.appointee.name} receives your pension and benefits as appointee.` : ''}`, 'health');
    noteHospitalWishes(S);
  } else if (!cap.lost && c.capacity.lost) {
    c.capacity = { lost: false, recoveredPeriod: now, lostSaid, backSaid: backSaid + 1 };
    const att = attorneyOf(S);
    if (backSaid < 3) recordJournal(S, `Capacity is back: you manage your money and decisions yourself again${att ? `, and ${att.name} steps back to waiting, as the record says` : ''} (modelled).`, 'health');
  }
  if (cap.lost && attorneyOf(S)) {
    /* Bounded bill-paying: move savings to cash so the care bill and
       ordinary bills can be paid, capped each month, journalled
       when money actually moves. */
    const capAmt = Math.max(1, round(eraUsdCost(1500, S.country, S.year)));
    const careDue = round(num(S.oldAgeCare?.monthly));
    const want = Math.max(0, careDue + Math.max(1, round(eraUsdCost(400, S.country, S.year))) - round(num(S.money.cash)));
    const move = Math.min(capAmt, want, round(num(S.money.savings)));
    if (move > 0) {
      S.money.savings = round(num(S.money.savings)) - move;
      walletMove(S, move, `${attorneyOf(S).name} moved savings to pay your bills`, 'legal');
      recordJournal(S, `${attorneyOf(S).name} moved ${formatMoney(move, S.country)} from your savings to cash to pay your care and bills, inside the modelled monthly bound of ${formatMoney(capAmt, S.country)}. Your home was not touched and nothing was given away.`, 'legal');
    }
  }
  return c;
}

export function careFundingSummary(S) {
  const c = ensureCareFunding(S);
  return { ...c, capacityNow: capacityState(S), attorney: attorneyOf(S),
    meansQuote: S.oldAgeCare ? meansTestQuote(S) : null, deferredQuote: deferredQuote(S),
    topUpQuote: topUpQuote(S), chcQuote: chcQuote(S), lpaQuote: lpaQuote(S),
    guardianshipQuote: guardianshipQuote(S), appointeeQuote: appointeeQuote(S),
    courtSaleQuote: courtSaleQuote(S), estate: deferredEstateQuote(S) };
}

/* ---- Medical-tab card. Buttons print the quote that charges. ---- */
export function renderCareFundingHtml(S, esc) {
  if ((S.player?.age ?? 0) < 18) return '';
  const c = ensureCareFunding(S);
  const sum = careFundingSummary(S);
  const btn = (kind, label, disabled) => `<button class="btn btn-sm" data-action="care-funding" data-kind="${kind}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const lines = [];
  if (sum.capacityNow.lost) lines.push(`Capacity is lost: ${sum.capacityNow.reason}. ${sum.attorney ? `${esc(sum.attorney.name)}, your ${sum.attorney.kind}, pays your bills within bounds (modelled).` : 'No attorney or guardian stands ready (modelled).'}`);
  if (c.means) lines.push(`Means test assessed ${carePeriodLabel(c.means.assessedPeriod)}: counted capital ${esc(formatMoney(c.means.capital, S.country))} against limits ${esc(formatMoney(c.means.lower, S.country))}–${esc(formatMoney(c.means.upper, S.country))} (modelled)${c.means.band === 'self' ? ', self-funding' : c.means.band === 'tariff' ? `, tariff income ${esc(formatMoney(c.means.tariffMonthly, S.country))} a month` : ', state-funded above your income contribution'}.`);
  else if (S.oldAgeCare) lines.push(esc(sum.meansQuote.words));
  if (c.deferred && !c.deferred.settled) lines.push(`Deferred payment: ${esc(formatMoney(c.deferred.balance, S.country))} owed as a charge on ${esc(c.deferred.homeName || 'your home')} at ${(num(c.deferred.rate) * 100).toFixed(1)}% a year (modelled), settled on sale or from your estate; the last ${esc(formatMoney(c.deferred.equityFloor, S.country))} of equity is protected.`);
  if (c.topUp) lines.push(`${esc(c.topUp.name)} tops up your care by ${esc(formatMoney(c.topUp.monthly, S.country))} a month; ${esc(formatMoney(c.topUp.paidTotal, S.country))} paid so far (modelled).`);
  if (c.chc.status === 'granted') lines.push('Full funding for severe nursing need: the state pays the whole care price (modelled).');
  else if (c.chc.status === 'assessing' || c.chc.status === 'appealing') lines.push(`Full-funding ${c.chc.status === 'appealing' ? 'appeal' : 'assessment'} with the assessors; decision due ${carePeriodLabel(c.chc.duePeriod)} (modelled).`);
  else if (c.chc.status === 'refused') lines.push(`Full funding refused ${carePeriodLabel(c.chc.refusedPeriod)} (modelled)${c.chc.appealed ? '; apply again if your need grows' : '; you can appeal once'}.`);
  if (c.lpa) lines.push(`Lasting power of attorney: ${esc(c.lpa.name)} named, ${c.lpa.status === 'registered' ? 'registered' : `registering until ${carePeriodLabel(c.lpa.readyPeriod)}`} (modelled), bounded — no home sale without court approval, no free gifts.`);
  if (c.guardian) lines.push(`Court guardian: ${esc(c.guardian.name)}, ${c.guardian.status} (modelled).`);
  if (c.appointee) lines.push(`Benefits appointee: ${esc(c.appointee.name)} receives your pension and benefits for you if you cannot manage (modelled).`);
  const buttons = [];
  if (S.oldAgeCare && sum.meansQuote.ok) buttons.push(btn('means', c.means ? 'Fresh means assessment · free' : 'Care means test · free', false));
  if (!c.deferred && sum.deferredQuote.ok) buttons.push(btn('deferred-start', 'Defer care fees against my home', false));
  if (c.deferred && !c.deferred.settled && !c.deferred.stoppedPeriod) buttons.push(btn('deferred-stop', 'Stop deferring new fees', false));
  if (!c.topUp && sum.topUpQuote.ok) buttons.push(btn('topup', `Family top-up · ${esc(formatMoney(sum.topUpQuote.monthly, S.country))}/mo from ${esc(personName(sum.topUpQuote.person))}`, false));
  if (c.topUp) buttons.push(btn('topup-end', 'End family top-up', false));
  if (c.chc.status === 'refused' && !c.chc.appealed) buttons.push(btn('chc', 'Appeal full-funding refusal', false));
  else if (sum.chcQuote.ok) buttons.push(btn('chc', 'Full-funding assessment · severe nursing need', false));
  if (!c.lpa && sum.lpaQuote.ok) buttons.push(btn('lpa', `Lasting power of attorney · ${esc(formatMoney(sum.lpaQuote.fee, S.country))}`, S.money.cash < sum.lpaQuote.fee));
  if (c.lpa && !sum.capacityNow.lost) buttons.push(btn('lpa-revoke', 'Revoke power of attorney', false));
  if (sum.guardianshipQuote.ok) buttons.push(btn('guardianship', `Court guardianship · ${esc(formatMoney(sum.guardianshipQuote.fee, S.country))}`, false));
  if (!c.appointee && sum.appointeeQuote.ok) buttons.push(btn('appointee', `Benefits appointee · ${esc(personName(sum.appointeeQuote.person))} · free`, false));
  if (c.appointee && !sum.capacityNow.lost) buttons.push(btn('appointee-remove', 'Remove benefits appointee', false));
  if (sum.courtSaleQuote.ok) buttons.push(btn('court-sale', `Court approval to sell my home · ${esc(formatMoney(sum.courtSaleQuote.fee, S.country))}`, false));
  if (!lines.length && !buttons.length) return '';
  /* Folded behind a head that counts what is inside (records on file
     and choices on offer), so the medical page opens short; lost
     capacity opens it, because who acts for you is then the fact. */
  const headFacts = [
    ...(lines.length ? [`${lines.length} record${lines.length === 1 ? '' : 's'}`] : []),
    ...(buttons.length ? [`${buttons.length} choice${buttons.length === 1 ? '' : 's'}`] : []),
  ].join(', ');
  return `<details class="card" style="margin:8px 0"${sum.capacityNow.lost ? ' open' : ''}><summary><strong>Paying for care, and who acts for you</strong> (${headFacts})</summary>
    <div class="muted ui-note-xs">Modelled rules for ${esc(countryNameInSentence(S.country))} in ${S.year}, not sourced law. Every price printed is the price charged, and the state never pays twice for the same care.</div>
    ${lines.map(l => `<div class="muted ui-note-xs" style="margin-top:6px">${l}</div>`).join('')}
    ${buttons.length ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${buttons.join('')}</div>` : ''}
  </details>`;
}
export function careFundingAction(S, kind) {
  switch (kind) {
    case 'means': return assessCareMeans(S);
    case 'deferred-start': return startDeferredPayment(S);
    case 'deferred-stop': return stopDeferredPayment(S);
    case 'topup': return agreeFamilyTopUp(S);
    case 'topup-end': return endFamilyTopUp(S);
    case 'chc': return applyFullFunding(S);
    case 'lpa': return makeLpa(S);
    case 'lpa-revoke': return revokeLpa(S);
    case 'guardianship': return applyGuardianship(S);
    case 'appointee': return nameAppointee(S);
    case 'appointee-remove': return removeAppointee(S);
    case 'court-sale': return applyCourtSaleApproval(S);
    default: return { ok: false, msg: 'Care funding action unavailable.' };
  }
}
