/* Weak36-B — benefits & support depth: ONE owner.
 *
 * Audit (2026-12-24, base weak35 85d8a362, grep-verified):
 * "carer allowance", "pension credit", "housing benefit",
 * "free school meals", "blue badge", "bereavement benefit" and
 * "council tax reduction" in ZERO files under src/. The support
 * layer under the existing owners did not exist: child benefit
 * (parentalLeave) paid per child with no school-meal help beside
 * it, the disability benefit (insuranceCompletion) replaced income
 * with no mobility extra-costs payment beside it, the state
 * pension (retirementMoney) had no means-tested top-up under it,
 * renters got no housing-cost support, low earners no in-work
 * top-up, a family carer got nothing, a widow or widower got
 * nothing, and the banded local-tax bill (civicLocal, weak33-B)
 * had discounts but no means-tested reduction.
 *
 * This module owns S.benefitsSupport and every quote. The monthly
 * money lands exactly once, in the household settlement beside
 * family benefits, off settleBenefitsSupportMonth here, so quote =
 * settlement and nothing pays twice. The rules that keep it honest:
 *  - assessed income reads the records the game already keeps:
 *    the wage (withheld on family leave or sabbatical, so leave
 *    pay is read instead), spouse income, the pension, and the
 *    unemployment, disability and leave amounts that actually
 *    paid this month, passed in by the settlement;
 *  - no double pay: the carer allowance does not pay in a month
 *    unemployment pay or sick leave paid (the overlapping-benefit
 *    shape), the in-work top-up needs recorded work, and each
 *    means-tested payment counts as income for the next scheme in
 *    a fixed order, so the schemes taper against each other
 *    instead of stacking whole;
 *  - means test on recorded capital: cash, savings, investments
 *    and a second property count, the main home does not, tariff
 *    income is assumed between the limits, and a gift recorded
 *    inside the lookback still counts as your capital (the
 *    careFunding deprivation shape), so giving money away to pass
 *    the test does not work;
 *  - claim wait, then payment; review and recertification on the
 *    modelled cycle; eligibility rechecked every settled month;
 *  - overpayment recovery bounded: a review that finds income
 *    rose, or capital hidden by a gift after claiming, raises an
 *    overpayment capped at three months of the payment, recovered
 *    at a bounded share of later payments, never from nowhere;
 *    hiding capital also bars new claims for six months and marks
 *    the credit record once, bounded;
 *  - stops at death and on moving abroad, named in the journal;
 *  - honest locks: no scheme modelled here, not yet in this era,
 *    citizen-only in the Gulf, Egypt's thin system said plainly.
 *
 * Everything priced or ruled here is MODELLED and labelled so on
 * screen. Plain English throughout, each fact once.
 */
import { ensureExtendedState, recordJournal } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraUsdCost, eraLocalCost, convertCurrency } from '../data/economy.js';
import { BENEFIT_RULES, BENEFIT_SCHEMES, BENEFIT_LABELS,
  benefitRules, ensureBenefitsRecord } from '../data/benefitsSupportData.js';
import { onFamilyLeave } from './parentalLeave.js';
import { disabilityBenefitQuote, incapacityRecord } from './insuranceCompletion.js';
import { localTaxHomes, localTaxQuote } from './civicLocal.js';
import { parkingMonthlyQuote } from './transportMobility.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const benefitPeriodLabel = p => `${MONTHS[((p - 1) % 12 + 12) % 12]} ${Math.floor((p - 1) / 12)}`;
const money = (S, n) => formatMoney(round(n), S.country);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const childrenWord = n => `${n} ${n === 1 ? 'child' : 'children'}`;
const personName = p => p?.fullName || p?.firstName || 'Family';
const isCitizen = S => (S.legal?.citizenships || []).includes(S.country);
const usd = (S, amount) => amount > 0 ? Math.max(1, round(eraUsdCost(amount, S.country, S.year))) : 0;

/* Modelled pension age by country: the pension-age top-up opens
   there, beside the state pension the retirement owner pays. */
export const BENEFIT_PENSION_AGE = {
  egy: 60, sau: 60, uae: 60, gbr: 66, usa: 67, deu: 67, can: 65,
  aus: 67, nld: 67, fra: 64, jpn: 65, ita: 67, sgp: 65, bra: 65,
  ind: 60, che: 65, swe: 66, tur: 60,
};
const MEANS_TESTED = ['pensionTopUp', 'housing', 'inWork', 'schoolMeals', 'localTaxReduction'];
/* Fixed assessment order: each payment counts as income for the
   next scheme, so support tapers against itself. Carer and
   bereavement payments count; the mobility payment does not,
   because it is for extra costs, not income. */
const ASSESS_ORDER = ['carer', 'bereavement', 'pensionTopUp', 'housing',
  'inWork', 'schoolMeals', 'localTaxReduction', 'mobility'];

/* ---- Assessed income, off the records that already stand ---- */
export function assessedIncome(S, opts = {}) {
  const onLeave = !!onFamilyLeave(S);
  const onSabbatical = (S.workPatterns?.sabbatical?.monthsLeft || 0) > 0;
  const wage = S.career?.employed && S.career?.job && !onLeave && !onSabbatical
    ? round(num(S.career.job.monthlyGross)) : 0;
  let leavePay = 0;
  if (opts.leavePay != null) leavePay = round(num(opts.leavePay));
  else if (onLeave) {
    const lv = onFamilyLeave(S);
    const used = Math.round((lv.totalMonths - lv.monthsLeft) * 10) / 10;
    let seen = 0, seg = lv.schedule.at(-1);
    for (const s of lv.schedule) { if (used < seen + s.months) { seg = s; break; } seen += s.months; }
    leavePay = round(num(seg?.monthlyNet));
  }
  const spouse = (S.relations?.spouseIds || []).map(id => S.people?.[id])
    .filter(p => p?.alive && (p.residenceCountry || S.country) === S.country)
    .reduce((n, p) => n + round(num(p.career?.monthlyIncomeNative)), 0);
  const pension = S.career?.retired ? round(num(S.career.monthlyPension)) : 0;
  const unemployment = opts.unemploymentPaid != null ? round(num(opts.unemploymentPaid))
    : (S.career?.unemployment?.monthsLeft > 0 && !S.career?.employed
      ? round(num(S.career.unemployment.monthlyBenefit)) : 0);
  const disability = opts.disabilityPaid != null ? round(num(opts.disabilityPaid))
    : round(num(disabilityBenefitQuote(S)?.payable));
  const business = (S.career?.businesses || [])
    .filter(b => b && !b.dead && b.lastPL && b.lastPL.year === S.year
      && b.lastPL.month === S.month && b.lastPL.profit > 0)
    .reduce((n, b) => n + round(convertCurrency(b.lastPL.profit,
      b.figuresCurrency || b.country || S.country, S.country, S.year)), 0);
  const creator = round(num(S.creatorChannel?.monthlyIncomeLocal));
  const earnings = wage + business + creator;
  const total = earnings + leavePay + spouse + pension + unemployment + disability;
  return { wage, leavePay, spouse, pension, unemployment, disability,
    business, creator, earnings, total, onLeave };
}

/* ---- Capital, tariff and the gift lookback ---- */
export function benefitCapital(S) {
  const rules = benefitRules(S.country);
  const liquid = round(num(S.money?.cash)) + round(num(S.money?.savings))
    + (S.investments || []).reduce((n, i) => n + round(num(i.valueLocal)), 0);
  const secondHomes = (S.housing?.properties || [])
    .filter(p => p.id !== S.housing?.currentHomeId && (p.country || S.country) === S.country)
    .reduce((n, p) => n + round(num(p.valueInPlayerMoney) || num(p.nativeValue)), 0);
  const now = periodOf(S);
  let gifts = 0; const giftItems = [];
  for (const g of S.money?.giftsGiven || []) {
    const at = (Number(g.year) || 0) * 12 + (Number(g.month) || 1);
    if (now - at < 0 || now - at > rules.lookbackYears * 12) continue;
    const amt = round(convertCurrency(num(g.amount), g.country || S.country, S.country, S.year));
    if (amt > 0) { gifts += amt; giftItems.push({ amount: amt, year: g.year, at }); }
  }
  const upper = usd(S, rules.capitalUpperUsd);
  const lower = usd(S, rules.capitalLowerUsd);
  const capital = liquid + secondHomes + gifts;
  const tariffMonthly = capital > lower && capital < upper
    ? Math.max(1, round((capital - lower) * rules.tariffRate)) : 0;
  return { liquid, secondHomes, gifts, giftItems, capital, upper, lower,
    tariffMonthly, overCapital: capital >= upper, lookbackYears: rules.lookbackYears };
}

/* ---- Who and what the schemes read ---- */
const relativeHealth = p => num(p?.vitals?.health ?? 100);
export function careNeedRelative(S) {
  const rel = S.relations || {};
  const ids = [...(rel.spouseIds || []), rel.partnerId, rel.fatherId, rel.motherId,
    ...(rel.siblingIds || []), ...(rel.childIds || [])].filter(Boolean);
  let best = null;
  for (const id of ids) {
    const p = S.people?.[id];
    if (!p?.alive || (p.residenceCountry || S.country) !== S.country) continue;
    const health = relativeHealth(p);
    const severe = (p.medical?.conditions || []).some(c =>
      ['severe', 'critical'].includes(c.severity));
    const need = health < 50 || severe || ((p.age ?? 0) >= 80 && health < 65);
    if (!need) continue;
    const hoursWeek = health < 25 || severe ? 40 : health < 40 ? 35 : 20;
    if (!best || hoursWeek > best.hoursWeek) best = { person: p, health, severe, hoursWeek };
  }
  return best;
}
export function mobilityNeed(S) {
  const health = num(S.player?.vitals?.health ?? 100);
  const severe = (S.medical?.conditions || []).filter(c =>
    ['severe', 'critical'].includes(c.severity));
  const incapacity = incapacityRecord(S);
  const reasons = [];
  if (severe.length) reasons.push(`a severe condition on your medical record (${String(severe[0].label || severe[0].id).toLowerCase()})`);
  if (health < 40) reasons.push(`recorded health under 40% (now ${round(health)}%)`);
  if (!severe.length && (incapacity.incapacity || incapacity.injury)) reasons.push('a recorded incapacity that stops work');
  return { need: reasons.length > 0, reasons, health };
}
export const schoolAgeChildren = S => (S.relations?.childIds || [])
  .map(id => S.people?.[id])
  .filter(c => c?.alive && (c.residenceCountry || S.country) === S.country
    && c.age >= 5 && c.age <= 16);
const dependentChildren = S => (S.relations?.childIds || [])
  .map(id => S.people?.[id])
  .filter(c => c?.alive && (c.residenceCountry || S.country) === S.country && c.age < 18);
export function bereavementCandidate(S) {
  const b = ensureBenefitsRecord(S);
  const now = periodOf(S);
  const ids = new Set([...(S.relations?.spouseIds || []), S.relations?.partnerId].filter(Boolean));
  for (const p of Object.values(S.people || {}))
    if (p && ['spouse', 'partner'].includes(p.role)) ids.add(p.id);
  let best = null;
  for (const id of ids) {
    const p = S.people?.[id];
    if (!p || p.alive || !p.deathYear) continue;
    if (b.bereavementClaimedIds.includes(p.id)) continue;
    const diedAt = (Number(p.deathYear) || 0) * 12 + (Number(p.deathMonth) || 1);
    const monthsAgo = now - diedAt;
    if (monthsAgo < 0 || monthsAgo > 12) continue;
    if (!best || diedAt > best.diedAt) best = { person: p, diedAt, monthsAgo };
  }
  return best;
}
export function localTaxBill(S) {
  const homes = localTaxHomes(S)
    .filter(h => (h.country || S.country) === S.country);
  const home = homes.find(h => h.id === S.housing?.currentHomeId) || homes[0] || null;
  if (!home) return null;
  const q = localTaxQuote(S, home);
  return { home, quote: q, monthly: q.monthly, taxName: q.taxName };
}
export function badgeParkingRebate(S) {
  const cars = (S.cars || []).filter(c => c.moveDecision !== 'store'
    && (c.country || S.country) === S.country);
  if (!cars.length) return 0;
  return parkingMonthlyQuote(S, cars[0], 0);
}
const sickLeaveMonth = S => !!(S.career?.employed
  && S.career?.job?.actionState?.sickLeavePeriod === periodOf(S));

/* ---- One quote per scheme, assessed in the fixed order ---- */
function taperCut(S, rule, income, tariffMonthly) {
  const disregard = usd(S, rule.disregardUsd);
  const cut = round(Math.max(0, income - disregard) * (rule.taper || 0));
  return { disregard, cut, tariffMonthly };
}
function schemeQuoteInner(S, scheme, ctx) {
  const rules = benefitRules(S.country);
  const rule = rules[scheme];
  const label = BENEFIT_LABELS[scheme];
  const q = { scheme, label, ok: false, lock: '', lockKind: '', monthly: 0,
    base: 0, taperCut: 0, tariffMonthly: 0, disregard: 0,
    income: ctx.income, capital: ctx.capital, modelled: true };
  const lock = (kind, msg) => { q.lockKind = kind; q.lock = msg; q.line = msg; return q; };
  if (S.gameOver || S.player?.alive === false) return lock('ended', 'This life is over.');
  if ((S.player?.age ?? 0) < 18)
    return lock('age', `${label} opens at 18 (modelled).`);
  if (!rule || !rule.from)
    return lock('none', `There is no ${label.toLowerCase()} modelled in ${countryNameInSentence(S.country)} (modelled). ${rules.note} Nothing is charged.`);
  if (S.year < rule.from)
    return lock('era', `Not in ${S.year}: ${label.toLowerCase()} reaches ordinary people in ${countryNameInSentence(S.country)} from ${rule.from} (modelled). Before that, this support does not stand here. Nothing is charged.`);
  if (rules.citizenOnly && !isCitizen(S))
    return lock('citizen', `${label} in ${countryNameInSentence(S.country)} is a citizen scheme in this game (modelled). As an expatriate you do not receive it; end-of-service money is the expatriate road, not a benefit. Nothing is charged.`);
  const claimed = ensureBenefitsRecord(S).claims[scheme];
  const fraudBar = ensureBenefitsRecord(S).fraudBarUntilPeriod;
  if (fraudBar && periodOf(S) < fraudBar && !claimed)
    return lock('fraud', `New benefit claims are barred until ${benefitPeriodLabel(fraudBar)} after capital was hidden while claiming (modelled, bounded). Nothing is charged.`);
  const means = MEANS_TESTED.includes(scheme);
  if (means && ctx.capital.overCapital)
    return lock('capital', `${label} is means-tested (modelled): your counted capital is ${money(S, ctx.capital.capital)}, at or above the limit of ${money(S, ctx.capital.upper)}, so it pays ${money(S, 0)}. Cash, savings, investments and a second property count; your main home does not${ctx.capital.gifts > 0 ? `; ${money(S, ctx.capital.gifts)} you gave away inside the last ${plural(ctx.capital.lookbackYears, 'year')} still counts as your capital, so giving money away to pass the test does not work` : ''}.`);
  const tariff = means ? ctx.capital.tariffMonthly : 0;
  const finish = (base, extraCut = 0) => {
    const t = taperCut(S, rule, ctx.income, tariff);
    q.base = base; q.disregard = t.disregard;
    q.taperCut = t.cut; q.extraCut = extraCut; q.tariffMonthly = tariff;
    q.monthly = Math.max(0, base - q.taperCut - extraCut - tariff);
    q.ok = true;
    return q;
  };
  const taperWords = () => {
    const bits = [];
    if (q.taperCut > 0) bits.push(`less a taper cut of ${money(S, q.taperCut)} on assessed income of ${money(S, ctx.income)} a month above the ${money(S, q.disregard)} disregard`);
    if (q.tariffMonthly > 0) bits.push(`less tariff income of ${money(S, q.tariffMonthly)} assumed from capital between the limits`);
    return bits.length ? `, ${bits.join(', ')}` : '';
  };

  if (scheme === 'carer') {
    const need = careNeedRelative(S);
    q.relative = need;
    if (!need)
      return lock('eligibility', `${label} pays a person who cares for a named relative who needs care (modelled). No spouse, parent, sibling or child living here with recorded poor health or a severe condition is on your record, so there is nobody named to care for.`);
    if (need.hoursWeek < (rule.hoursWeek || 35))
      return lock('eligibility', `${label} here asks at least ${rule.hoursWeek} hours of care a week (modelled). Caring for ${personName(need.person)} is modelled at ${need.hoursWeek} hours a week on their recorded health, so it does not reach the line yet.`);
    const limit = usd(S, rule.earningsLimitUsd || 0);
    q.earningsLimit = limit;
    const overLimit = Math.max(0, ctx.assessed.earnings - limit);
    const limitCut = limit > 0 ? round(overLimit * 0.5) : 0;
    finish(usd(S, rule.usd), limitCut);
    q.line = `${label} (modelled): you care for ${personName(need.person)}, modelled at ${need.hoursWeek} hours a week on their recorded health. It pays ${money(S, q.base)} a month${taperWords()}${limit > 0 ? `; earnings above the ${money(S, limit)} a month limit cut it by half the excess${limitCut > 0 ? `, which is ${money(S, limitCut)} at your recorded earnings of ${money(S, ctx.assessed.earnings)}` : ''}` : ''}, so ${money(S, q.monthly)} a month. It does not pay in a month unemployment pay or sick leave paid, and it stops if ${personName(need.person)} dies, moves away or recovers.`;
    return q;
  }
  if (scheme === 'pensionTopUp') {
    const pensionAge = BENEFIT_PENSION_AGE[S.country] || 66;
    q.pensionAge = pensionAge;
    if ((S.player?.age ?? 0) < pensionAge)
      return lock('eligibility', `${label} opens at pension age, ${pensionAge} here (modelled), beside the state pension. You are ${S.player.age}, so it does not stand yet.`);
    finish(usd(S, rule.usd));
    q.line = `${label} (modelled): a guaranteed floor of ${money(S, q.base)} a month at pension age${taperWords()}, so ${money(S, q.monthly)} a month beside your pension of ${money(S, ctx.assessed.pension)}. It is reviewed on the modelled cycle and stops if you move abroad.`;
    return q;
  }
  if (scheme === 'housing') {
    const rent = S.housing?.mode === 'rent' ? round(num(S.housing.monthlyRent)) : 0;
    q.rent = rent;
    if (rent <= 0)
      return lock('eligibility', `${label} helps with rent you actually pay (modelled). No monthly rent stands on your record — you own, live with family, or live rent-free — so there is no rent to support.`);
    const localCap = Math.max(1, round(eraLocalCost(
      getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year)));
    const cap = Math.min(usd(S, rule.usd), localCap);
    q.cap = cap;
    const eligibleRent = Math.min(rent, cap);
    q.eligibleRent = eligibleRent;
    finish(eligibleRent);
    q.line = `${label} (modelled): your rent is ${money(S, rent)} a month, capped at the local rent cap of ${money(S, cap)}, so ${money(S, eligibleRent)} is eligible${taperWords()}, and support pays ${money(S, q.monthly)} a month toward it. It never pays more than the rent, and it stops when the tenancy ends or you move abroad.`;
    return q;
  }
  if (scheme === 'inWork') {
    const working = ctx.assessed.earnings > 0;
    if (!working)
      return lock('eligibility', `${label} tops up low recorded earnings (modelled). No wage, business profit or creator income stands on your record this month, so there is no pay to top up; unemployment pay is the road while you have no job, and the two never pay for the same month of no work.`);
    const kids = Math.min(dependentChildren(S).length, 2);
    q.childrenBoost = kids;
    const base = round(usd(S, rule.usd) * (1 + 0.25 * kids));
    finish(base);
    q.line = `${label} (modelled): up to ${money(S, base)} a month on low earnings${kids ? `, including a quarter more for each of ${kids} dependent ${kids === 1 ? 'child' : 'children'}` : ''}${taperWords()}, so ${money(S, q.monthly)} a month beside recorded earnings of ${money(S, ctx.assessed.earnings)}. It tapers away as earnings rise and stops when work stops.`;
    return q;
  }
  if (scheme === 'schoolMeals') {
    const kids = schoolAgeChildren(S);
    q.children = kids.length;
    if (!kids.length)
      return lock('eligibility', `${label} helps with school meals and school costs for a child aged 5 to 16 living with you here (modelled). No such child is on your record.`);
    const perChild = usd(S, rule.usd);
    q.perChild = perChild;
    finish(perChild * kids.length);
    q.line = `${label} (modelled): ${money(S, perChild)} a month for each of ${kids.length} school-age ${kids.length === 1 ? 'child' : 'children'} living with you here${taperWords()}, so ${money(S, q.monthly)} a month. It is beside child benefit, not instead of it, and it stops as each child passes 16.`;
    return q;
  }
  if (scheme === 'mobility') {
    const need = mobilityNeed(S);
    q.need = need;
    if (!need.need)
      return lock('eligibility', `${label} is for extra costs that come with a recorded disability or severe condition (modelled). Your record shows none — no severe condition and health at ${round(need.health)}% — so it does not stand. The disability benefit is the income road when a condition stops work; this is the extra-costs road beside it.`);
    finish(usd(S, rule.usd));
    const rebate = rule.badge ? badgeParkingRebate(S) : 0;
    q.badge = !!rule.badge;
    q.parkingRebate = rebate;
    q.line = `${label} (modelled): your record shows ${need.reasons.join(' and ')}. ${q.base > 0 ? `It pays ${money(S, q.base)} a month for extra costs${taperWords()}, so ${money(S, q.monthly)} a month, beside any disability benefit, because that replaces income and this meets costs.` : 'No mobility extra-costs payment is modelled here, so this claim is for the parking badge alone.'}${rule.badge
      ? ` A parking badge stands with it: the monthly parking charge on your first car here, ${money(S, rebate)} at the current quote, is rebated whole while the badge stands, never more than the charge.`
      : ' No parking badge is modelled here, so no parking charge is rebated.'} It is reviewed on the modelled cycle and stops if the need ends or you move abroad.`;
    return q;
  }
  if (scheme === 'bereavement') {
    const standing = ensureBenefitsRecord(S).claims.bereavement;
    if (standing && standing.country === S.country) {
      q.lump = standing.lumpLocal; q.monthsTotal = standing.monthsTotal;
      q.base = standing.monthlyLocal; q.monthly = standing.monthlyLocal; q.ok = true;
      q.line = `${label} (modelled): ${standing.deceasedName} died, and the claim stands at ${money(S, standing.monthlyLocal)} a month for ${plural(standing.monthsTotal, 'month')} with a lump sum of ${money(S, standing.lumpLocal)} in the first payment. It stops if you remarry.`;
      return q;
    }
    const cand = bereavementCandidate(S);
    q.candidate = cand;
    if (!cand)
      return lock('eligibility', `${label} follows the death of a spouse or partner inside the last 12 months, claimed once for that person (modelled). No such death stands unclaimed on your record.`);
    const kids = dependentChildren(S).length;
    const withChildren = kids > 0;
    q.lump = usd(S, rule.usd);
    q.monthsTotal = withChildren ? (rule.childMonths || rule.months) : rule.months;
    q.children = kids;
    finish(usd(S, withChildren ? (rule.childMonthlyUsd || rule.monthlyUsd) : rule.monthlyUsd));
    q.line = `${label} (modelled): ${personName(cand.person)} died ${plural(cand.monthsAgo, 'month')} ago. It pays a lump sum of ${money(S, q.lump)} with the first payment, then ${money(S, q.monthly)} a month for ${plural(q.monthsTotal, 'month')}${withChildren ? `, the longer and higher rate because ${kids} dependent ${kids === 1 ? 'child lives' : 'children live'} with you` : ''}. It is claimed once for ${personName(cand.person)}, it stops if you remarry, and the months do not run past ${plural(q.monthsTotal, 'month')} however long the grief lasts.`;
    return q;
  }
  if (scheme === 'localTaxReduction') {
    const bill = localTaxBill(S);
    q.bill = bill;
    if (!bill || bill.monthly <= 0)
      return lock('eligibility', `${label} reduces a banded local-tax bill that stands on your record (modelled). No such bill stands here — no owned home with a yearly local tax — so there is no bill to reduce, and no second charge is invented to reduce.`);
    const maxReduction = Math.min(bill.monthly, round(bill.monthly * (rule.maxPct || 0) / 100));
    q.maxReduction = maxReduction;
    finish(maxReduction);
    q.monthly = Math.min(bill.monthly, q.monthly);
    q.line = `${label} (modelled): your banded ${bill.taxName} bill on ${bill.home.name} is ${money(S, bill.monthly)} a month after any discount already claimed. Reduction takes up to ${rule.maxPct}% of it${taperWords()}, so ${money(S, q.monthly)} a month comes back as a rebate beside the bill, never more than the bill itself, and the bill is never charged twice.`;
    return q;
  }
  return lock('none', `${label} is not modelled here.`);
}

/* Quotes for every scheme, assessed in the fixed order so each
   claimed (or quoted) payment counts as income for the next. */
export function benefitQuotes(S, opts = {}) {
  const assessed = assessedIncome(S, opts);
  const capital = benefitCapital(S);
  const claims = ensureBenefitsRecord(S).claims;
  let income = assessed.total;
  const out = {};
  for (const scheme of ASSESS_ORDER) {
    const q = schemeQuoteInner(S, scheme, {
      income, assessed, capital, forSettlement: !!opts.forSettlement });
    out[scheme] = q;
    const counts = scheme !== 'mobility';
    if (counts && q.ok && (claims[scheme] || opts.includeScheme === scheme))
      income += q.monthly;
  }
  return { quotes: out, assessed, capital };
}
export function benefitQuote(S, scheme, opts = {}) {
  return benefitQuotes(S, { ...opts, includeScheme: scheme }).quotes[scheme];
}

/* ---- Claim, stop ---- */
export function claimBenefit(S, scheme) {
  ensureExtendedState(S);
  const existing = ensureBenefitsRecord(S).claims[scheme];
  if (existing && existing.country === S.country)
    return { ok: false, msg: `${BENEFIT_LABELS[scheme]} is already claimed here (${existing.status === 'waiting'
      ? `decision due ${benefitPeriodLabel(existing.readyPeriod)}`
      : `${money(S, existing.paidTotal)} paid so far, review ${benefitPeriodLabel(existing.reviewPeriod)}`}, modelled). One claim at a time.` };
  const q = benefitQuote(S, scheme);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (q.monthly <= 0 && !(scheme === 'mobility' && q.badge))
    return { ok: false, msg: `${q.label} would pay ${money(S, 0)} a month at your assessed income (modelled), so there is nothing to claim yet. ${q.line}` };
  const rules = benefitRules(S.country);
  const b = ensureBenefitsRecord(S);
  const now = periodOf(S);
  const claim = { country: S.country, status: 'waiting', claimedPeriod: now,
    readyPeriod: now + rules.waitMonths,
    reviewPeriod: now + rules.waitMonths + rules.reviewMonths,
    paidTotal: 0, monthsPaid: 0, nilMonths: 0,
    incomeAtReview: benefitQuotes(S).assessed.total, paidSinceReview: 0 };
  if (scheme === 'carer') {
    claim.relativeId = q.relative.person.id;
    claim.relativeName = personName(q.relative.person);
  }
  if (scheme === 'bereavement') {
    claim.deceasedId = q.candidate.person.id;
    claim.deceasedName = personName(q.candidate.person);
    claim.lumpLocal = q.lump;
    claim.monthlyLocal = q.monthly;
    claim.monthsTotal = q.monthsTotal;
    claim.lumpPaid = false;
    b.bereavementClaimedIds = [...b.bereavementClaimedIds, q.candidate.person.id].slice(-10);
  }
  b.claims[scheme] = claim;
  const msg = `${q.line} The claim is in: a decision is due in ${benefitPeriodLabel(claim.readyPeriod)} after a modelled wait of ${plural(rules.waitMonths, 'month')}, payment runs from that month, and the claim is reviewed in ${benefitPeriodLabel(claim.reviewPeriod)}.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg: `${q.label} claimed (modelled): decision due ${benefitPeriodLabel(claim.readyPeriod)}, then ${money(S, q.monthly)} a month at the current quote.` };
}
export function stopBenefit(S, scheme) {
  const b = ensureBenefitsRecord(S);
  const claim = b.claims[scheme];
  if (!claim) return { ok: false, msg: `${BENEFIT_LABELS[scheme]} is not claimed.` };
  delete b.claims[scheme];
  const msg = `${BENEFIT_LABELS[scheme]} stopped at your word (modelled). ${money(S, claim.paidTotal)} was paid in all over ${plural(claim.monthsPaid, 'month')}; nothing already paid is taken back for stopping.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
function endClaim(S, scheme, reason) {
  const b = ensureBenefitsRecord(S);
  const claim = b.claims[scheme];
  if (!claim) return;
  delete b.claims[scheme];
  recordJournal(S, `${BENEFIT_LABELS[scheme]} ended: ${reason} ${money(S, claim.paidTotal)} was paid in all over ${plural(claim.monthsPaid, 'month')} (modelled).`, 'money');
}
function raiseOverpayment(S, amount, why) {
  const b = ensureBenefitsRecord(S);
  const amt = Math.max(0, round(amount));
  if (amt <= 0) return 0;
  const existing = b.overpayment?.balance || 0;
  b.overpayment = { balance: existing + amt,
    monthlyRecovery: Math.max(1, round((existing + amt) / 12)), why };
  recordJournal(S, `An overpayment of ${money(S, amt)} stands against your benefits: ${why} It is recovered at a bounded share of later benefit payments, ${money(S, b.overpayment.monthlyRecovery)} a month at most, and never from money that was not benefit (modelled).`, 'money');
  return amt;
}

/* ---- Monthly settlement, called by the household settlement ---- */
export function settleBenefitsSupportMonth(S, opts = {}) {
  const b = ensureBenefitsRecord(S);
  const now = periodOf(S);
  const out = { lines: [], total: 0 };
  if (b.lastSettlePeriod === now) return out;
  b.lastSettlePeriod = now;
  if (S.gameOver || S.player?.alive === false) {
    for (const scheme of Object.keys(b.claims))
      endClaim(S, scheme, 'this life has ended, and support does not pay after death.');
    return out;
  }
  const { quotes, assessed } = benefitQuotes(S, { ...opts, forSettlement: true });
  let benefitPaid = 0;
  for (const scheme of ASSESS_ORDER) {
    const claim = b.claims[scheme];
    if (!claim) continue;
    const label = BENEFIT_LABELS[scheme];
    if (claim.country !== S.country) {
      endClaim(S, scheme, `you moved to ${countryNameInSentence(S.country)}, and support claimed in another country does not travel. Claim again where you now live if it stands there.`);
      continue;
    }
    if (claim.status === 'waiting') {
      if (now < claim.readyPeriod) continue;
      claim.status = 'active';
      recordJournal(S, `${label} was granted after the modelled claim wait (modelled). Payment runs from this month while the record holds, reviewed in ${benefitPeriodLabel(claim.reviewPeriod)}.`, 'money');
    }
    /* Capital hidden by a gift after claiming: bounded fraud
       consequence. The gift already counts in the means test; a
       gift made while claiming a means-tested scheme also ends
       that claim, raises a capped overpayment and bars new claims. */
    if (MEANS_TESTED.includes(scheme)) {
      const hidden = (S.money?.giftsGiven || [])
        .map(g => ({ ...g, at: (Number(g.year) || 0) * 12 + (Number(g.month) || 1) }))
        .filter(g => g.at > claim.claimedPeriod && g.at <= now
          && !claim.hiddenGiftAt?.includes(g.at));
      if (hidden.length) {
        claim.hiddenGiftAt = [...(claim.hiddenGiftAt || []), ...hidden.map(g => g.at)];
        const giftTotal = hidden.reduce((n, g) => n + round(convertCurrency(
          num(g.amount), g.country || S.country, S.country, S.year)), 0);
        const monthlyNow = Math.max(1, quotes[scheme].monthly || claim.lastMonthly || 1);
        const over = Math.min(giftTotal, claim.paidTotal, monthlyNow * 3);
        b.fraudBarUntilPeriod = now + 6;
        if (S.money && Number.isFinite(Number(S.money.creditScore)))
          S.money.creditScore = Math.max(300, round(S.money.creditScore) - 20);
        endClaim(S, scheme, `capital was given away while claiming, which the means test counts as still yours. New claims are barred for six months and the credit record is marked once (modelled, bounded).`);
        raiseOverpayment(S, over, 'benefit was paid while capital was hidden by a gift.');
        continue;
      }
    }
    const q = quotes[scheme];
    /* Review and recertification on the modelled cycle. */
    if (now >= claim.reviewPeriod) {
      if (!q.ok && q.lockKind !== 'capital') {
        endClaim(S, scheme, `the review found the record no longer supports it. ${q.lock}`);
        continue;
      }
      const incomeRose = claim.incomeAtReview > 0
        && assessed.total > claim.incomeAtReview * 1.25
        && claim.paidSinceReview > 0;
      if (incomeRose && MEANS_TESTED.includes(scheme)) {
        const over = Math.min(round(claim.paidSinceReview * 0.25),
          Math.max(1, (q.monthly || claim.lastMonthly || 1) * 3));
        raiseOverpayment(S, over, 'the review found assessed income had risen by more than a quarter since the last review while payment ran at the old rate.');
      }
      claim.incomeAtReview = assessed.total;
      claim.paidSinceReview = 0;
      claim.reviewPeriod = now + benefitRules(S.country).reviewMonths;
      recordJournal(S, `${label} was reviewed and recertified (modelled): ${q.ok ? `${money(S, q.monthly)} a month at the current quote` : 'payment stands at nothing while capital is over the limit'}, next review ${benefitPeriodLabel(claim.reviewPeriod)}.`, 'money');
    }
    if (!q.ok) {
      if (q.lockKind === 'capital') {
        if (!claim.capitalNoted) {
          claim.capitalNoted = true;
          recordJournal(S, `${label} pays ${money(S, 0)} this month: counted capital is at or above the limit (modelled). The claim stands until review, and payment resumes if capital falls below the limit.`, 'money');
        }
        continue;
      }
      endClaim(S, scheme, q.lock);
      continue;
    }
    claim.capitalNoted = false;
    /* Overlapping-benefit rule for the carer allowance. */
    if (scheme === 'carer' && (assessed.unemployment > 0 || sickLeaveMonth(S))) {
      recordJournal(S, `${label} did not pay this month: ${assessed.unemployment > 0 ? 'unemployment pay' : 'sick leave'} paid, and the two never pay together (modelled). The claim stands.`, 'money');
      continue;
    }
    if (scheme === 'bereavement') {
      const remarried = (S.relations?.spouseIds || []).some(id => {
        const p = S.people?.[id];
        return p?.alive && p.id !== claim.deceasedId;
      });
      if (remarried) {
        endClaim(S, scheme, 'you remarried, and the bereavement payment stops there.');
        continue;
      }
      if (claim.monthsPaid >= claim.monthsTotal) {
        endClaim(S, scheme, `the ${plural(claim.monthsTotal, 'month')} of payment have run.`);
        continue;
      }
      if (!claim.lumpPaid) {
        claim.lumpPaid = true;
        out.lines.push({ label: `${label} lump sum for ${claim.deceasedName} (modelled)`,
          amount: claim.lumpLocal });
        benefitPaid += claim.lumpLocal;
        claim.paidTotal += claim.lumpLocal;
      }
      const monthly = claim.monthlyLocal;
      out.lines.push({ label: `${label} for ${claim.deceasedName} (modelled, ${plural(claim.monthsTotal - claim.monthsPaid - 1, 'month')} left after this)`,
        amount: monthly });
      benefitPaid += monthly;
      claim.paidTotal += monthly;
      claim.monthsPaid += 1;
      claim.lastMonthly = monthly;
      if (claim.monthsPaid >= claim.monthsTotal)
        recordJournal(S, `${label} for ${claim.deceasedName} has paid its last month: a lump sum and ${plural(claim.monthsTotal, 'month')} in all, ${money(S, claim.paidTotal)} (modelled). It does not run again for the same person.`, 'money');
      continue;
    }
    const monthly = q.monthly;
    if (monthly <= 0 && scheme === 'mobility' && q.badge && q.parkingRebate > 0) {
      out.lines.push({ label: 'Parking badge concession: parking charge rebated (modelled)',
        amount: q.parkingRebate });
      benefitPaid += q.parkingRebate;
      claim.paidTotal += q.parkingRebate;
      claim.monthsPaid += 1;
      continue;
    }
    if (monthly <= 0) {
      claim.nilMonths = (claim.nilMonths || 0) + 1;
      if (claim.nilMonths >= 6) {
        endClaim(S, scheme, 'the taper took it to nothing for six months running, so the claim closes. Claim again if income falls.');
      }
      continue;
    }
    claim.nilMonths = 0;
    let lineLabel = `${label} (modelled)`;
    if (scheme === 'carer') lineLabel = `${label} for caring for ${claim.relativeName || personName(q.relative.person)} (modelled)`;
    if (scheme === 'schoolMeals') lineLabel = `${label} for ${q.children} school-age ${q.children === 1 ? 'child' : 'children'} (modelled)`;
    if (scheme === 'localTaxReduction') lineLabel = `${label} rebate on ${q.bill.home.name} (modelled)`;
    out.lines.push({ label: lineLabel, amount: monthly });
    benefitPaid += monthly;
    claim.paidTotal += monthly;
    claim.paidSinceReview = (claim.paidSinceReview || 0) + monthly;
    claim.monthsPaid += 1;
    claim.lastMonthly = monthly;
    if (scheme === 'mobility' && q.badge && q.parkingRebate > 0) {
      out.lines.push({ label: 'Parking badge concession: parking charge rebated (modelled)',
        amount: q.parkingRebate });
      benefitPaid += q.parkingRebate;
      claim.paidTotal += q.parkingRebate;
    }
  }
  /* Overpayment recovery: a bounded share of this month's benefit,
     never more than the balance, never from other money. */
  if (b.overpayment?.balance > 0 && benefitPaid > 0) {
    const recovery = Math.min(b.overpayment.balance, b.overpayment.monthlyRecovery,
      Math.max(1, round(benefitPaid * 0.25)));
    if (recovery > 0) {
      out.lines.push({ label: 'Benefit overpayment recovery (modelled)', amount: -recovery });
      b.overpayment.balance -= recovery;
      if (b.overpayment.balance <= 0) {
        b.overpayment = null;
        recordJournal(S, 'The benefit overpayment is recovered in full (modelled). Nothing more is taken.', 'money');
      }
    }
  }
  out.total = out.lines.reduce((n, l) => n + l.amount, 0);
  return out;
}

/* ---- Panel and action ---- */
export function benefitsAction(S, kind, id) {
  if (kind === 'claim') return claimBenefit(S, id);
  if (kind === 'stop') return stopBenefit(S, id);
  return { ok: false, msg: 'That benefit action is not modelled.' };
}
export function renderBenefitsHtml(S, esc) {
  if (!S || (S.player?.age ?? 0) < 18) return '';
  const rules = benefitRules(S.country);
  const b = ensureBenefitsRecord(S);
  const { quotes } = benefitQuotes(S);
  const blocks = [];
  for (const scheme of BENEFIT_SCHEMES) {
    const q = quotes[scheme];
    const claim = b.claims[scheme];
    const lines = [];
    const buttons = [];
    if (claim) {
      lines.push(claim.status === 'waiting'
        ? `${q.label}: claimed, decision due ${benefitPeriodLabel(claim.readyPeriod)} (modelled wait). At the current quote it pays ${money(S, q.monthly)} a month from then.`
        : `${q.label}: running, ${money(S, q.monthly)} a month at the current quote, ${money(S, claim.paidTotal)} paid in all over ${plural(claim.monthsPaid, 'month')}, review ${benefitPeriodLabel(claim.reviewPeriod)} (modelled).`);
      buttons.push(`<button class="btn btn-sm" data-action="benefits" data-kind="stop" data-id="${scheme}">Stop ${esc(q.label.toLowerCase())}</button>`);
    } else {
      lines.push(q.line);
      if (q.ok) buttons.push(`<button class="btn btn-sm" data-action="benefits" data-kind="claim" data-id="${scheme}">Claim ${esc(q.label.toLowerCase())} · ${esc(money(S, q.monthly))} a month (modelled)</button>`);
    }
    blocks.push(`<div class="ui-mb-2"><strong>${esc(q.label)}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`);
  }
  const over = b.overpayment?.balance > 0
    ? `<p>An overpayment of ${esc(money(S, b.overpayment.balance))} stands against your benefits, recovered at ${esc(money(S, b.overpayment.monthlyRecovery))} a month at most from later benefit payments (modelled, bounded).</p>` : '';
  return `<details class="card card-elevated tap-section" data-panel="fin-benefits"><summary><span>Benefits and support: carer, pension top-up, housing, in-work, school meals, mobility, bereavement, local-tax reduction</span><span class="hud-pill mono">Modelled figures</span></summary><p class="muted">${esc(rules.note)} Every figure is modelled, not sourced law. Each payment is means-tested or gated on the record named, tapers against assessed income, and counts as income for the next scheme, so support never stacks whole.</p>${over}${blocks.join('')}</details>`;
}
export { BENEFIT_RULES, BENEFIT_SCHEMES, BENEFIT_LABELS, ensureBenefitsRecord };
