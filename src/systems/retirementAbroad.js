/* Weak35-B — retirement abroad and pension portability: ONE owner.
 *
 * Before (measured on weak34 dc8f3366, grep-verified):
 * "retirement abroad", "retirement visa", "pension uprating",
 * "frozen pension" and "pension portability" in zero files
 * under src/. A retired life could move only on a work, golden
 * or family road, and the pension then converted once and kept
 * rising with the new country's prices — a UK pension in Canada
 * rose every January, the one thing a frozen pension never
 * does, and no screen ever said whether the pension would be
 * paid abroad, taxed where, or covered by what healthcare.
 *
 * Now, extending those owners and duplicating none of them:
 *  - a retirement residence application where the route is real
 *    among the 18 (UAE, Germany, France, Italy, Switzerland,
 *    Brazil, Türkiye, and the closed UK and Australia routes in
 *    their era), an honest no-route sentence for the rest, and
 *    a pointer to the existing premium residency for Saudi
 *    Arabia instead of a second Saudi route. Age, pension
 *    income or savings, passport and health-cover gates are
 *    read before any money moves; the fee and the pension
 *    transfer charge are quoted and charged to the unit, a
 *    refusal keeps the fee and refunds the transfer charge.
 *  - the move itself is the real relocation road
 *    (executeCountryRelocation): household, housing, tax
 *    residence and currency all move, a spouse who refuses
 *    stays and the marriage is separated by the move, and a
 *    business decision can pause the move exactly as it pauses
 *    every other move. Nothing here teleports.
 *  - pension portability locked before the move, in plain
 *    words: the state part converted once at the named rate to
 *    an exact monthly figure in destination money, paid abroad
 *    or stopped where the origin only pays its citizens,
 *    uprated each January with origin prices or frozen at the
 *    leaving figure by the modelled origin-by-destination
 *    table (usRetirement reads the stay record and indexes, or
 *    does not, accordingly), and the private part drawn as
 *    before less the origin's modelled withholding, taken as
 *    its own named ledger line. The pension is paid once, in
 *    the settlement of the country lived in; there is no second
 *    pension beside the origin residence.
 *  - healthcare abroad: public cover a resident joins, free
 *    where a reciprocal arrangement with the origin is
 *    modelled, or private cover that must be bought as a
 *    permit condition, charged monthly at exactly the quoted
 *    premium, with the gap named before applying.
 *  - renewal on the same gates, lapse after a named grace into
 *    a forced return, and a return-home road at a locked cost
 *    that restores the state pension to the figure it would
 *    have reached at home (modelled) and moves tax residence
 *    back. A tax return already due stays due; the tax-depth
 *    record is read, never rewritten.
 *
 * Money rules, the same as every weak slice: quote = charge to
 * the unit, every figure labelled modelled where printed, era
 * gates named in the words, outcomes hashed from the record
 * and the date, never the life's seeded stream. No money
 * printer: the pension abroad never passes the figure it would
 * have reached at home (frozen falls behind it, uprated only
 * keeps pace in origin money, and both conversions are locked
 * figures, not a rate to trade), while the fee, transfer
 * charge, health premium, withholding and return cost are all
 * sinks. A round trip costs money; the test measures it. */
import { ensureExtendedState, recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, getCountry, countryNameInSentence, COUNTRY_IDS } from '../data/countries.js';
import { convertCurrency, eraLocalCost, eraUsdCost } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import {
  RETIRE_COUNTRY, retireProfile, pensionOriginProfile, pensionUpratingFor,
  RECIPROCAL_HEALTH_ORIGINS, ensureRetireAbroadRecord
} from '../data/retirementAbroadData.js';
import { executeCountryRelocation, householdMovePolicy, hasValidPassport, entryBanWords } from './visaMigrationEngine.js';
import { paidOutPreviewMonthly } from './retirementMoney.js';
import { taxProfile } from './taxDepth.js';

export { RETIRE_COUNTRY, ensureRetireAbroadRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const moneyIn = (v, country) => formatMoney(round(v), country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const pctWord = r => `${Math.round(r * 1000) / 10}%`;
const countryName = id => getCountry(id)?.name || id;
export const ensureRetireAbroad = S => ensureRetireAbroadRecord(S);
const adult = S => (Number(S.player?.age) || 0) >= 18;
export const RETIRE_TRANSFER_USD = 250; /* modelled one-off pension transfer charge */
export const RETIRE_RETURN_USD = 1350; /* modelled fare and moving cost home */
function vitalsMove(S, key, delta) {
  const v = S.player?.vitals;
  if (v) v[key] = clamp((Number(v[key]) || 0) + delta);
}
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
const toPlayer = (S, amountNative, fromCountry) =>
  round(convertCurrency(amountNative, fromCountry, S.country, S.year));

/* The two pension parts in the money of the country lived in,
   read from the same fields the settlement pays. */
export function pensionParts(S) {
  const paid = S.career?.market?.pension?.paidOut;
  const priv = round(num(S.career?.privateDrawdownMonthly) || paidOutPreviewMonthly(S, paid));
  const state = S.career?.statePensionMonthly != null
    ? round(num(S.career.statePensionMonthly))
    : Math.max(0, round(num(S.career?.monthlyPension)) - priv);
  return { state, priv, total: state + priv };
}
const livingSpouse = S => (S.relations?.spouseIds || [])
  .map(id => S.people?.[id]).find(p => p && p.alive) || null;

/* Healthcare abroad for one origin-to-destination pair: the
   kind, the exact monthly premium in destination money, and
   the plain-words shape including the gap. */
export function retireHealthFor(S, origin, dest) {
  const h = retireProfile(dest).health;
  const reciprocal = h.kind === 'public' && h.reciprocal
    && RECIPROCAL_HEALTH_ORIGINS.includes(origin);
  const monthlyDest = h.kind === 'none' || reciprocal
    ? 0 : round(eraLocalCost(h.monthly2026, dest, S.year));
  const destName = countryName(dest);
  const words = h.kind === 'private'
    ? `Healthcare there is private cover you must buy as a condition of the permit: exactly ${moneyIn(monthlyDest, dest)} a month (modelled), charged monthly from arrival, and the permit cannot be renewed while a premium stands unpaid. The gap to know before you move: cover starts on arrival, and a condition you already have is not covered in the first 12 months (modelled).`
    : reciprocal
      ? `Healthcare there is the public cover a resident joins, and a reciprocal arrangement with ${countryNameInSentence(origin)} is modelled, so no premium stands. The gap to know before you move: the first 3 months cover emergency care only while your registration is made (modelled).`
      : h.kind === 'public' && monthlyDest > 0
        ? `Healthcare there is the public cover a resident joins, for a modelled resident contribution of exactly ${moneyIn(monthlyDest, dest)} a month, charged monthly from arrival. The gap to know before you move: the first 3 months cover emergency care only while your registration is made (modelled).`
        : h.kind === 'public'
          ? `Healthcare there is the public cover a resident joins, with no premium modelled. The gap to know before you move: the first 3 months cover emergency care only while your registration is made, and public waits are the price of free care (modelled).`
          : `No healthcare route is modelled for ${destName} on this road.`;
  return { kind: h.kind, reciprocal, monthlyDest, words };
}

export function retireAbroadQuote(S, dest) {
  const prof = retireProfile(dest).visa;
  const r = ensureRetireAbroad(S);
  const origin = S.career?.retirementCountry || S.country;
  const q = { ok: false, dest, origin, prof, lock: '', modelled: true };
  const destName = countryName(dest);
  if (!adult(S)) { q.lock = 'Retirement abroad in your own name opens at 18.'; return q; }
  if (dest === S.country) {
    q.lock = `You already live in ${countryNameInSentence(dest)}; retiring abroad means a different country (modelled).`;
    return q;
  }
  if ((S.legal?.citizenships || []).includes(dest)) {
    q.lock = `You hold ${getCountry(dest)?.adjective || destName} citizenship, so no retirement residence is needed there: living there is the move-home road on the Passport page, not a permit (modelled).`;
    return q;
  }
  if (prof.route === 'premium') {
    q.lock = `There is no retirement residence for ${countryNameInSentence(dest)} in ${S.year} (modelled). ${prof.note[0].toUpperCase()}${prof.note.slice(1)}. Nothing is charged.`;
    return q;
  }
  if (prof.route === 'none') {
    q.lock = `There is no retirement residence for ${countryNameInSentence(dest)} in ${S.year} (modelled). ${prof.note[0].toUpperCase()}${prof.note.slice(1)}. Nothing is charged.`;
    return q;
  }
  if (S.year < prof.from) {
    q.lock = `The ${prof.name} in ${countryNameInSentence(dest)} does not exist yet in ${S.year} (modelled from ${prof.from}): before it, a tourist entry is a visit with a leaving date, not a home. Nothing is charged.`;
    return q;
  }
  if (prof.until && S.year > prof.until) {
    q.lock = `The ${prof.name} in ${countryNameInSentence(dest)} closed to new applicants after ${prof.until} (modelled), so it cannot be applied for in ${S.year}. Nothing is charged.`;
    return q;
  }
  if (r.application) {
    q.lock = `A retirement residence application for ${countryName(r.application.dest)} is already waiting for its decision (modelled). One application at a time; nothing is charged.`;
    return q;
  }
  if (r.stay) {
    q.lock = `You already live in ${countryNameInSentence(r.stay.dest)} on a retirement residence (modelled). Return home before applying elsewhere; nothing is charged.`;
    return q;
  }
  if (r.cooldownUntilAbs != null && absIdx(S) < r.cooldownUntilAbs) {
    q.lock = `A refused retirement residence application rests for ${monthsWord(r.cooldownUntilAbs - absIdx(S))} more before another opens (modelled). Nothing is charged.`;
    return q;
  }
  if (!S.career?.retired) {
    q.lock = `The ${prof.name} in ${countryNameInSentence(dest)} is for a retired person (modelled): retire first, on the Career tab, so the pension it reads is the pension you draw. Nothing is charged.`;
    return q;
  }
  if (origin !== S.country) {
    q.lock = `Your pension comes from ${countryName(origin)} and you already live in ${countryNameInSentence(S.country)} (modelled): this road starts from the country that pays the pension, so the figures it locks are the figures you draw. Nothing is charged.`;
    return q;
  }
  if ((Number(S.player?.age) || 0) < prof.minAge) {
    q.lock = `The ${prof.name} in ${countryNameInSentence(dest)} opens at ${prof.minAge} (modelled). You are ${Number(S.player?.age) || 0}, so the application would fail on age. Nothing is charged.`;
    return q;
  }
  if (!hasValidPassport(S)) {
    q.lock = `The ${prof.name} in ${countryNameInSentence(dest)} needs a valid passport first (modelled); renew it on the Passport page. Nothing is charged.`;
    return q;
  }
  const ban = entryBanWords(S, dest);
  if (ban) { q.lock = `${ban} Nothing is charged.`; return q; }

  const parts = pensionParts(S);
  const originProf = pensionOriginProfile(origin);
  const statePaidAbroad = originProf.paysAbroad === 'yes'
    || (originProf.paysAbroad === 'citizen'
      && (S.legal?.citizenships || []).includes(origin));
  const uprating = pensionUpratingFor(origin, dest);
  const stateAbroadDest = statePaidAbroad
    ? round(convertCurrency(parts.state, origin, dest, S.year)) : 0;
  const privateAbroadDest = round(convertCurrency(parts.priv, origin, dest, S.year));
  const withholdingRate = originProf.withholding;
  const withholdingDest = round(privateAbroadDest * withholdingRate);
  const pensionAbroadDest = stateAbroadDest + privateAbroadDest - withholdingDest;
  const incomeFloorDest = round(eraLocalCost(prof.income2026, dest, S.year));
  const savingsFloorDest = prof.savings2026
    ? round(eraLocalCost(prof.savings2026, dest, S.year)) : 0;
  const savingsDest = round(convertCurrency(
    num(S.money?.cash) + num(S.money?.savings), origin, dest, S.year));
  const incomeMet = stateAbroadDest + privateAbroadDest >= incomeFloorDest;
  const savingsMet = savingsFloorDest > 0 && savingsDest >= savingsFloorDest;
  Object.assign(q, { parts, statePaidAbroad, uprating, stateAbroadDest,
    privateAbroadDest, withholdingRate, withholdingDest, pensionAbroadDest,
    incomeFloorDest, savingsFloorDest, savingsDest, incomeMet, savingsMet });
  if (!incomeMet && !savingsMet) {
    q.lock = `The ${prof.name} in ${countryNameInSentence(dest)} asks a pension of at least ${moneyIn(incomeFloorDest, dest)} a month paid there${savingsFloorDest ? `, or savings of at least ${moneyIn(savingsFloorDest, dest)}` : ''} (modelled floor). Your pension paid there would be ${moneyIn(stateAbroadDest + privateAbroadDest, dest)} a month${savingsFloorDest ? ` and your savings are about ${moneyIn(savingsDest, dest)}` : ''}, so the application would fail on income. Nothing is charged.`;
    return q;
  }

  const health = retireHealthFor(S, origin, dest);
  q.health = health;
  q.feeLocal = toPlayer(S, eraLocalCost(prof.fee2026, dest, S.year), dest);
  q.transferLocal = round(eraUsdCost(RETIRE_TRANSFER_USD, origin, S.year));
  q.totalLocal = q.feeLocal + q.transferLocal;
  q.returnCostDest = round(eraUsdCost(RETIRE_RETURN_USD, dest, S.year));
  q.refusalPct = incomeMet && stateAbroadDest + privateAbroadDest < incomeFloorDest * 1.3 ? 10 : 3;
  const rate = convertCurrency(1, origin, dest, S.year);
  q.rate = rate;
  const ownHomeThere = (S.housing?.properties || [])
    .some(p => p && p.country === dest && !p.rentedOut
      && !['shop', 'office'].includes(p.kind || p.shape));
  q.rentDest = ownHomeThere ? 0
    : round(eraLocalCost(getCountry(dest).monthlyBasket2026.rentModest, dest, S.year));
  const spouse = livingSpouse(S);
  const taxDest = taxProfile(dest);
  const stateWords = !statePaidAbroad
    ? `Your state pension of ${money(S, parts.state)} a month stops while you live abroad, because ${originProf.note}; it starts again at the home figure if you return (modelled).`
    : uprating === 'frozen'
      ? `Your state pension is paid abroad frozen (modelled): exactly ${moneyIn(stateAbroadDest, dest)} a month, converted once at the modelled rate of ${rate.toFixed(4)} ${getCountry(dest).currency} to 1 ${getCountry(origin).currency}, and it does not rise each January while you live in ${countryNameInSentence(dest)}, because ${originProf.note}. Returning home restores it to the figure it would have reached at home (modelled).`
      : `Your state pension is paid abroad uprated (modelled): exactly ${moneyIn(stateAbroadDest, dest)} a month to start, converted once at the modelled rate of ${rate.toFixed(4)} ${getCountry(dest).currency} to 1 ${getCountry(origin).currency}, then rising each January with ${getCountry(origin).adjective} prices, because ${originProf.note}.`;
  const privateWords = parts.priv > 0 && withholdingRate > 0
    ? `The private part, about ${moneyIn(privateAbroadDest, dest)} a month gross there, is drawn as before less ${pctWord(withholdingRate)} withheld by ${countryNameInSentence(origin)} (modelled), about ${moneyIn(withholdingDest, dest)} a month taken as its own named line, so the pension that lands is exactly ${moneyIn(pensionAbroadDest, dest)} a month before tax there.`
    : parts.priv > 0
      ? `The private part, about ${moneyIn(privateAbroadDest, dest)} a month gross there, is drawn as before with no withholding by ${countryNameInSentence(origin)} modelled, so the pension that lands is exactly ${moneyIn(pensionAbroadDest, dest)} a month before tax there.`
    : `You draw no private pension, so the pension that lands is exactly ${moneyIn(pensionAbroadDest, dest)} a month before tax there, and no withholding stands.`;
  const taxWords = taxDest.selfAssess
    ? `Tax residence moves to ${countryNameInSentence(dest)} (modelled): the pension is taxed there through its bands in the monthly settlement, and a tax return already due stays due where it was stamped.`
    : `Tax residence moves to ${countryNameInSentence(dest)} (modelled), which levies no personal income tax, so the pension lands untaxed there; a tax return already due stays due where it was stamped.`;
  const spouseWords = spouse
    ? ` ${spouse.firstName} moves with you if ${spouse.firstName} agrees to the move; a spouse who refuses stays in ${countryNameInSentence(origin)} and the marriage is separated by the move (modelled). If you die abroad, your estate is settled under ${getCountry(dest).adjective} law on the estate record, and a survivor pension follows the same abroad rules as yours (modelled).`
    : ` If you die abroad, your estate is settled under ${getCountry(dest).adjective} law on the estate record (modelled).`;
  q.ok = true;
  q.line = `Apply for the ${prof.name} in ${countryNameInSentence(dest)} (modelled${prof.until ? `, open to ${prof.until}` : ` from ${prof.from}`}): ${prof.note}. The fee is exactly ${money(S, q.feeLocal)} and the pension transfer charge is exactly ${money(S, q.transferLocal)}, ${money(S, q.totalLocal)} in all, charged now. ${incomeMet
    ? `Your pension paid there, ${moneyIn(stateAbroadDest + privateAbroadDest, dest)} a month gross, clears the modelled floor of ${moneyIn(incomeFloorDest, dest)} a month.`
    : `Your savings, about ${moneyIn(savingsDest, dest)}, clear the modelled savings gate of ${moneyIn(savingsFloorDest, dest)}.`} A decision takes about ${monthsWord(prof.waitMonths)}; about ${q.refusalPct}% of applications like this are refused (modelled), and a refusal keeps the fee and refunds the ${money(S, q.transferLocal)} transfer charge exactly. ${stateWords} ${privateWords} ${health.words} ${taxWords} The permit runs ${monthsWord(prof.months)} and is renewed on the same gates; letting it lapse past a 2-month grace ends in a forced return home. ${q.rentDest > 0 ? `Living there starts in a rented home at about ${moneyIn(q.rentDest, dest)} a month (modelled).` : `You own a home there, so no rent stands on arrival (modelled).`} The return home, whenever you choose it, costs exactly ${moneyIn(q.returnCostDest, dest)} in fare and moving (modelled).${spouseWords}`;
  return q;
}

export function applyRetireAbroad(S, dest) {
  ensureExtendedState(S);
  const q = retireAbroadQuote(S, dest);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (num(S.money.cash) < q.totalLocal)
    return cashRefusal(S, `The ${q.prof.name} application for ${countryName(dest)}`, q.totalLocal);
  walletMove(S, -q.totalLocal, `Retirement residence fee and pension transfer charge, ${countryName(dest)} (modelled)`, 'visa');
  const r = ensureRetireAbroad(S);
  r.application = { dest, origin: q.origin, appliedAbs: absIdx(S),
    readyAbs: absIdx(S) + Math.max(1, q.prof.waitMonths),
    feeLocal: q.feeLocal, transferLocal: q.transferLocal,
    refusalPct: q.refusalPct, months: q.prof.months,
    permitName: `${q.prof.name} (modelled)`,
    stateOriginMonthly: q.parts.state, privateOriginMonthly: q.parts.priv,
    statePaidAbroad: q.statePaidAbroad, uprating: q.uprating,
    stateAbroadDest: q.stateAbroadDest, withholdingRate: q.withholdingRate,
    healthKind: q.health.kind, healthMonthlyDest: q.health.monthlyDest,
    healthReciprocal: q.health.reciprocal,
    returnCostDest: q.returnCostDest, departureYear: S.year,
    grantedAwaitingMove: false };
  const msg = `You applied for the ${q.prof.name} in ${countryNameInSentence(dest)} and paid exactly ${money(S, q.totalLocal)}: ${money(S, q.feeLocal)} fee and ${money(S, q.transferLocal)} pension transfer charge (modelled). A decision is due in about ${monthsWord(q.prof.waitMonths)}.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, quote: q };
}
export function withdrawRetireAbroadApplication(S) {
  ensureExtendedState(S);
  const r = ensureRetireAbroad(S);
  if (!r.application) return { ok: false, msg: 'No retirement residence application is waiting (modelled). Nothing was charged.' };
  if (r.application.grantedAwaitingMove)
    return { ok: false, msg: 'The retirement residence is granted and the move is waiting on a business decision (modelled). Decide the business first; nothing was charged.' };
  const app = r.application;
  r.application = null;
  if (app.transferLocal > 0)
    walletMove(S, app.transferLocal, `Pension transfer charge refunded, ${countryName(app.dest)} (modelled)`, 'visa');
  const msg = `You withdrew the retirement residence application for ${countryName(app.dest)} (modelled). The ${money(S, app.feeLocal)} fee is kept and the ${money(S, app.transferLocal)} pension transfer charge came back exactly.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg };
}

/* The move has landed: lock the pension figures the quote
   promised, in destination money, and open the stay. */
function finalizeArrival(S) {
  const r = ensureRetireAbroad(S);
  const app = r.application;
  if (!app || S.country !== app.dest) return false;
  r.application = null;
  const spouse = livingSpouse(S);
  const spouseMoved = !!(spouse && spouse.residenceCountry === app.dest);
  r.stay = { origin: app.origin, dest: app.dest, permitName: app.permitName,
    startedAbs: absIdx(S), expiresAbs: absIdx(S) + app.months,
    months: app.months, renewals: 0,
    stateOriginMonthly: app.stateOriginMonthly,
    stateAbroadMonthly: app.stateAbroadDest,
    statePaidAbroad: app.statePaidAbroad, uprating: app.uprating,
    withholdingRate: app.withholdingRate,
    healthKind: app.healthKind, healthMonthlyDest: app.healthMonthlyDest,
    healthReciprocal: app.healthReciprocal,
    returnCostDest: app.returnCostDest, departureYear: app.departureYear,
    indexedYear: S.year, healthArrearsLocal: 0, withholdingArrearsLocal: 0,
    warnedAbs: null, spouseId: spouse ? spouse.id : null, spouseMoved };
  /* The locked figure is the pension: the settlement pays
     statePensionMonthly, and usRetirement indexes it each
     January only where the pair is uprated. */
  S.career.statePensionMonthly = app.stateAbroadDest;
  S.career.pensionIndexedYear = S.year;
  const parts = pensionParts(S);
  S.career.monthlyPension = app.stateAbroadDest + parts.priv;
  vitalsMove(S, 'happiness', 4);
  vitalsMove(S, 'stress', -2);
  const pensionWords = app.statePaidAbroad
    ? `Your state pension lands at exactly ${moneyIn(app.stateAbroadDest, app.dest)} a month, ${app.uprating === 'frozen' ? 'frozen there with no January rise' : 'rising each January with origin prices'} (modelled)`
    : `Your state pension stops while you live abroad and starts again at the home figure if you return (modelled)`;
  const spouseWords = spouse
    ? (spouseMoved ? ` ${spouse.firstName} moved with you.` : ` ${spouse.firstName} stayed in ${countryNameInSentence(app.origin)}; the marriage is separated by the move.`)
    : '';
  recordJournal(S, `You moved to ${countryNameInSentence(app.dest)} on the ${app.permitName}: ${monthsWord(app.months)} of residence, renewed on the same gates. ${pensionWords}. Tax residence is now ${countryNameInSentence(app.dest)} (modelled).${spouseWords}`, 'milestone');
  return true;
}

export function renewRetireAbroadQuote(S) {
  const r = ensureRetireAbroad(S);
  const stay = r.stay;
  if (!stay || S.country !== stay.dest)
    return { ok: false, lock: 'You do not live abroad on a retirement residence (modelled). Nothing is charged.' };
  const prof = retireProfile(stay.dest).visa;
  const arrearsLocal = round(num(stay.healthArrearsLocal)) + round(num(stay.withholdingArrearsLocal));
  if (arrearsLocal > 0)
    return { ok: false, arrearsLocal,
      lock: `The ${stay.permitName} in ${countryNameInSentence(stay.dest)} cannot be renewed while ${money(S, arrearsLocal)} of health premium and withholding unpaid amounts stand (modelled). Clear the arrears first; nothing is charged.` };
  const parts = pensionParts(S);
  const incomeFloorDest = round(eraLocalCost(prof.income2026, stay.dest, S.year));
  const savingsFloorDest = prof.savings2026
    ? round(eraLocalCost(prof.savings2026, stay.dest, S.year)) : 0;
  const savingsDest = round(num(S.money?.cash) + num(S.money?.savings));
  if (parts.total < incomeFloorDest
    && !(savingsFloorDest > 0 && savingsDest >= savingsFloorDest))
    return { ok: false,
      lock: `Renewing the ${stay.permitName} in ${countryNameInSentence(stay.dest)} asks a pension of at least ${moneyIn(incomeFloorDest, stay.dest)} a month${savingsFloorDest ? ` or savings of at least ${moneyIn(savingsFloorDest, stay.dest)}` : ''} (modelled floor). Your pension there is ${money(S, parts.total)} a month, so renewal would fail on income. Nothing is charged.` };
  const feeLocal = round(eraLocalCost(prof.fee2026, stay.dest, S.year));
  const monthsLeft = Math.max(0, stay.expiresAbs - absIdx(S));
  return { ok: true, feeLocal, months: prof.months, monthsLeft,
    line: `Renew the ${stay.permitName} in ${countryNameInSentence(stay.dest)} for ${monthsWord(prof.months)} more: fee exactly ${money(S, feeLocal)}, charged now (modelled). ${monthsWord(monthsLeft)} stand on the permit now, your pension of ${money(S, parts.total)} a month clears the modelled floor, and the health cover and pension figures run on as they stand.` };
}
export function renewRetireAbroad(S) {
  ensureExtendedState(S);
  const q = renewRetireAbroadQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (num(S.money.cash) < q.feeLocal) return cashRefusal(S, 'Renewing the retirement residence', q.feeLocal);
  walletMove(S, -q.feeLocal, `Retirement residence renewal fee, ${countryName(ensureRetireAbroad(S).stay.dest)} (modelled)`, 'visa');
  const stay = ensureRetireAbroad(S).stay;
  stay.expiresAbs = Math.max(stay.expiresAbs, absIdx(S)) + q.months;
  stay.renewals += 1;
  const msg = `You renewed the retirement residence in ${countryNameInSentence(stay.dest)} for ${monthsWord(q.months)} more and paid exactly ${money(S, q.feeLocal)} (modelled). The permit now runs ${monthsWord(stay.expiresAbs - absIdx(S))} from now.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, quote: q };
}
export function payRetireAbroadArrears(S) {
  ensureExtendedState(S);
  const stay = ensureRetireAbroad(S).stay;
  if (!stay) return { ok: false, msg: 'You do not live abroad on a retirement residence (modelled). Nothing was charged.' };
  const amount = round(num(stay.healthArrearsLocal)) + round(num(stay.withholdingArrearsLocal));
  if (amount <= 0) return { ok: false, msg: `No unpaid upkeep stands on the retirement residence in ${countryNameInSentence(stay.dest)} (modelled). Nothing was charged.` };
  if (num(S.money.cash) < amount) return cashRefusal(S, 'Clearing the retirement-abroad unpaid amounts', amount);
  walletMove(S, -amount, `Retirement-abroad unpaid amounts cleared, ${countryName(stay.dest)} (modelled)`, 'visa');
  stay.healthArrearsLocal = 0;
  stay.withholdingArrearsLocal = 0;
  const msg = `You cleared exactly ${money(S, amount)} of retirement-abroad unpaid amounts in ${countryNameInSentence(stay.dest)} (modelled).`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg };
}

/* Return home: the locked cost, the relocation road back, and
   the pension restored to the home figure (modelled). */
export function returnHomeQuote(S) {
  const stay = ensureRetireAbroad(S).stay;
  if (!stay || S.country !== stay.dest)
    return { ok: false, lock: 'You do not live abroad on a retirement residence (modelled). Nothing is charged.' };
  const arrearsLocal = round(num(stay.healthArrearsLocal)) + round(num(stay.withholdingArrearsLocal));
  const restoredOrigin = restoredStateFigure(S, stay);
  return { ok: true, costLocal: stay.returnCostDest, arrearsLocal,
    totalLocal: stay.returnCostDest + arrearsLocal, restoredOrigin,
    line: `Return to ${countryNameInSentence(stay.origin)} for good: fare and moving exactly ${money(S, stay.returnCostDest)}${arrearsLocal > 0 ? ` and arrears of exactly ${money(S, arrearsLocal)} cleared on the way` : ''}, ${money(S, stay.returnCostDest + arrearsLocal)} in all, charged now (modelled). Your state pension is restored to exactly ${moneyIn(restoredOrigin, stay.origin)} a month, the figure it would have reached at home${stay.uprating === 'frozen' ? ' while it stood frozen abroad' : ''} (modelled), the withholding and health premium abroad end, and tax residence moves back to ${countryNameInSentence(stay.origin)} (modelled). A tax return already due stays due where it was stamped.` };
}
function restoredStateFigure(S, stay) {
  if (stay.uprating === 'uprated' && stay.statePaidAbroad)
    return round(num(stay.stateOriginMonthly));
  /* Frozen, or stopped abroad: the home figure kept rising
     without you, and returning restores it (modelled). */
  const ratio = eraLocalCost(10000, stay.origin, S.year)
    / eraLocalCost(10000, stay.origin, stay.departureYear || S.year);
  return round(num(stay.stateOriginMonthly) * ratio);
}
function finalizeReturn(S) {
  const r = ensureRetireAbroad(S);
  if (!r.returning || !r.stay || S.country !== r.stay.origin) return false;
  const stay = r.stay;
  const restored = restoredStateFigure(S, stay);
  r.stay = null;
  r.returning = null;
  S.career.statePensionMonthly = restored;
  S.career.pensionIndexedYear = S.year;
  const parts = pensionParts(S);
  S.career.monthlyPension = restored + parts.priv;
  recordJournal(S, `You returned to ${countryNameInSentence(stay.origin)} for good (modelled). Your state pension stands at exactly ${moneyIn(restored, stay.origin)} a month, the figure it would have reached at home, and tax residence is ${countryNameInSentence(stay.origin)} again (modelled).`, 'milestone');
  return true;
}
export function returnHomeFromRetirementAbroad(S) {
  ensureExtendedState(S);
  const r = ensureRetireAbroad(S);
  const stay = r.stay;
  const q = returnHomeQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (r.returning) return { ok: false, msg: 'The return home is already waiting on a business decision (modelled). Decide the business first; nothing was charged.' };
  if (num(S.money.cash) < q.totalLocal) return cashRefusal(S, `Returning to ${countryName(stay.origin)}`, q.totalLocal);
  walletMove(S, -q.totalLocal, `Return home from retirement abroad, ${countryName(stay.origin)} (modelled)`, 'visa');
  stay.healthArrearsLocal = 0;
  stay.withholdingArrearsLocal = 0;
  r.returning = { origin: stay.origin, chargedLocal: q.totalLocal, forced: false };
  const citizen = (S.legal?.citizenships || []).includes(stay.origin);
  executeCountryRelocation(S, stay.origin,
    citizen ? { kind: 'citizen' }
      : { kind: 'permanent_resident', permitName: 'Returning resident (modelled)', familySponsored: true },
    householdMovePolicy('return'));
  if (S.country === stay.origin) {
    finalizeReturn(S);
    return { ok: true, msg: `You returned to ${countryNameInSentence(stay.origin)} for good and paid exactly ${moneyIn(q.totalLocal, stay.dest)} in fare, moving and unpaid amounts (modelled). Your state pension stands at exactly ${moneyIn(q.restoredOrigin, stay.origin)} a month, restored to the home figure (modelled).`, quote: q };
  }
  const msg = `The return to ${countryName(stay.origin)} is paid, exactly ${money(S, q.totalLocal)}, and waits on a business decision before the move lands (modelled).`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, quote: q };
}

/* ================= Monthly tick =================
   After the settlement, beside the visa tick in the game loop:
   the pension for the month has landed, so the health premium
   and the origin withholding are taken from money that is
   there, each as its own named line, or into arrears. Deduped
   by month. An old save with no record is charged nothing. */
export function tickRetireAbroadAfterSettlement(S) {
  if (!S || !adult(S)) return;
  const r = ensureRetireAbroad(S);
  const idx = absIdx(S);
  if (r.lastTickAbs === idx) return;
  r.lastTickAbs = idx;
  const payOrArrears = (stay, key, amount, label) => {
    if (amount <= 0) return true;
    if (num(S.money.cash) >= amount) { walletMove(S, -amount, label, 'visa'); return true; }
    stay[key] = round(num(stay[key])) + amount;
    return false;
  };

  /* A granted move or a paid return waiting on a business
     decision lands when the country changes. */
  if (r.application?.grantedAwaitingMove) finalizeArrival(S);
  if (r.returning) finalizeReturn(S);

  /* Application decision. */
  if (r.application && !r.application.grantedAwaitingMove && idx >= r.application.readyAbs) {
    const app = r.application;
    if (S.country !== app.origin) {
      r.application = null;
      if (app.transferLocal > 0)
        walletMove(S, app.transferLocal, `Pension transfer charge refunded, ${countryName(app.dest)} (modelled)`, 'visa');
      recordJournal(S, `The retirement residence application for ${countryName(app.dest)} ended because you no longer live in ${countryNameInSentence(app.origin)} (modelled). The ${moneyIn(app.feeLocal, app.origin)} fee is kept and the ${moneyIn(app.transferLocal, app.origin)} transfer charge came back exactly.`, 'visa');
    } else {
      const roll = hashSeed(`retire-abroad:${app.dest}:${app.readyAbs}:${S.seed ?? ''}`) % 100;
      if (roll < app.refusalPct) {
        r.application = null;
        if (app.transferLocal > 0)
          walletMove(S, app.transferLocal, `Pension transfer charge refunded, ${countryName(app.dest)} (modelled)`, 'visa');
        r.cooldownUntilAbs = idx + 6;
        recordJournal(S, `The ${app.permitName} application for ${countryName(app.dest)} was refused (modelled). The ${money(S, app.feeLocal)} fee is kept, the ${money(S, app.transferLocal)} pension transfer charge came back exactly, and another application opens in 6 months.`, 'visa');
      } else {
        app.grantedAwaitingMove = true;
        executeCountryRelocation(S, app.dest,
          { kind: 'permanent_resident', permitName: app.permitName, familySponsored: true },
          householdMovePolicy('golden'));
        if (!finalizeArrival(S))
          recordJournal(S, `The ${app.permitName} for ${countryName(app.dest)} was granted (modelled) and the move waits on a business decision before it lands.`, 'visa');
      }
    }
  }

  const stay = r.stay;
  if (!stay) return;
  if (S.country !== stay.dest) {
    /* Left by another road: the stay, its premium and its
       withholding end here, and no second pension stands. */
    r.stay = null;
    recordJournal(S, `You no longer live in ${countryNameInSentence(stay.dest)}, so the retirement residence there, its health premium and the pension withholding ended (modelled). The pension is paid once, in the country you live in.`, 'visa');
    return;
  }

  /* January: the uprated pension rose in the settlement; sync
     the record. The frozen pension did not rise, and says so. */
  if (S.month === 1 && stay.indexedYear < S.year) {
    if (stay.uprating === 'uprated' && stay.statePaidAbroad) {
      const ratio = eraLocalCost(10000, stay.origin, S.year)
        / eraLocalCost(10000, stay.origin, stay.indexedYear);
      stay.stateOriginMonthly = round(num(stay.stateOriginMonthly) * ratio);
      stay.stateAbroadMonthly = round(num(S.career.statePensionMonthly));
      recordJournal(S, `Your state pension abroad rose with ${getCountry(stay.origin).adjective} prices to exactly ${money(S, stay.stateAbroadMonthly)} a month (modelled uprating).`, 'money');
    } else if (stay.statePaidAbroad) {
      recordJournal(S, `January brought no rise to your state pension abroad: it stands frozen at exactly ${money(S, stay.stateAbroadMonthly)} a month while you live in ${countryNameInSentence(stay.dest)} (modelled). Returning home restores the home figure.`, 'money');
    }
    stay.indexedYear = S.year;
  }

  /* Health premium, exactly as quoted. */
  if (stay.healthMonthlyDest > 0) {
    const paid = payOrArrears(stay, 'healthArrearsLocal', stay.healthMonthlyDest,
      `Health cover abroad, ${countryName(stay.dest)} (modelled)`);
    if (!paid)
      recordJournal(S, `You could not pay the ${money(S, stay.healthMonthlyDest)} health premium in ${countryNameInSentence(stay.dest)}, so it stands unpaid: ${money(S, stay.healthArrearsLocal)} now stands, and the permit cannot be renewed while it stands (modelled).`, 'visa');
  }
  /* Origin withholding on the private part actually drawn. */
  const privDrawn = round(num(S.career?.privateDrawdownMonthly));
  const withholding = round(privDrawn * num(stay.withholdingRate));
  if (withholding > 0) {
    const paid = payOrArrears(stay, 'withholdingArrearsLocal', withholding,
      `Pension withholding by ${countryName(stay.origin)} on the private part (modelled ${pctWord(stay.withholdingRate)})`);
    if (!paid)
      recordJournal(S, `You could not pay the ${money(S, withholding)} pension withholding owed to ${countryName(stay.origin)}, so it stands unpaid: ${money(S, stay.withholdingArrearsLocal)} now stands (modelled).`, 'visa');
  }

  /* Permit expiry: warn, grace, forced return. */
  const monthsLeft = stay.expiresAbs - idx;
  if ((monthsLeft === 2 || monthsLeft === 1) && stay.warnedAbs !== idx) {
    stay.warnedAbs = idx;
    recordJournal(S, `Your ${stay.permitName} in ${countryNameInSentence(stay.dest)} runs out in ${monthsWord(monthsLeft)} (modelled). Renew it on the same gates, or letting it lapse past a 2-month grace ends in a forced return to ${countryNameInSentence(stay.origin)}.`, 'visa');
  }
  if (monthsLeft <= -2 && !r.returning) {
    const arrearsLocal = round(num(stay.healthArrearsLocal)) + round(num(stay.withholdingArrearsLocal));
    const totalLocal = stay.returnCostDest + arrearsLocal;
    let fareWords;
    if (num(S.money.cash) >= totalLocal) {
      walletMove(S, -totalLocal, `Forced return home from retirement abroad, ${countryName(stay.origin)} (modelled)`, 'visa');
      fareWords = `The fare, moving and unpaid amounts of exactly ${money(S, totalLocal)} were charged.`;
    } else {
      const paidNow = Math.max(0, round(num(S.money.cash)));
      if (paidNow > 0) walletMove(S, -paidNow, `Forced return home from retirement abroad, part paid (modelled)`, 'visa');
      fareWords = `The fare, moving and unpaid amounts came to ${money(S, totalLocal)} and only ${money(S, paidNow)} could be paid; the rest stands as a debt on the finished stay (modelled).`;
      r.finishedArrearsLocal = round(num(r.finishedArrearsLocal)) + (totalLocal - paidNow);
    }
    stay.healthArrearsLocal = 0;
    stay.withholdingArrearsLocal = 0;
    r.returning = { origin: stay.origin, chargedLocal: totalLocal, forced: true };
    recordJournal(S, `Your ${stay.permitName} in ${countryNameInSentence(stay.dest)} lapsed unrenewed past its grace, so you were returned to ${countryNameInSentence(stay.origin)} (modelled). ${fareWords}`, 'visa');
    const citizen = (S.legal?.citizenships || []).includes(stay.origin);
    executeCountryRelocation(S, stay.origin,
      citizen ? { kind: 'citizen' }
        : { kind: 'permanent_resident', permitName: 'Returning resident (modelled)', familySponsored: true },
      householdMovePolicy('return'));
    finalizeReturn(S);
  }
}

/* ================= Actions and panel ================= */
export function retireAbroadAction(S, kind, id, arg) {
  switch (kind) {
    case 'retire-apply': return applyRetireAbroad(S, arg);
    case 'retire-withdraw': return withdrawRetireAbroadApplication(S);
    case 'retire-renew': return renewRetireAbroad(S);
    case 'retire-return': return returnHomeFromRetirementAbroad(S);
    case 'retire-arrears': return payRetireAbroadArrears(S);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}
export function renderRetireAbroadHtml(S, esc) {
  if (!S || !adult(S)) return '';
  const r = ensureRetireAbroad(S);
  if (!r.stay && !r.application && !S.career?.retired
    && (Number(S.player?.age) || 0) < 55) return '';
  const btn = (kind, label, arg = '') =>
    `<button class="btn btn-sm" data-action="retire-abroad" data-kind="${kind}"${arg ? ` data-arg="${arg}"` : ''}>${esc(label)}</button>`;
  const lines = []; const buttons = [];
  if (r.application) {
    const app = r.application;
    lines.push(app.grantedAwaitingMove
      ? `The ${app.permitName} for ${countryName(app.dest)} is granted and the move waits on a business decision (modelled).`
      : `A ${app.permitName} application for ${countryName(app.dest)} is waiting for its decision (modelled). The ${money(S, app.feeLocal)} fee is paid and the ${money(S, app.transferLocal)} pension transfer charge stands; withdrawing keeps the fee and refunds the transfer charge exactly.`);
    if (!app.grantedAwaitingMove)
      buttons.push(btn('retire-withdraw', `Withdraw the application · ${money(S, app.transferLocal)} transfer charge back (modelled)`));
  } else if (r.stay) {
    const stay = r.stay;
    const parts = pensionParts(S);
    const monthsLeft = Math.max(0, stay.expiresAbs - absIdx(S));
    lines.push(`You live in ${countryNameInSentence(stay.dest)} on the ${stay.permitName} with ${monthsWord(monthsLeft)} left on the permit (modelled). Your pension there is ${money(S, parts.total)} a month gross: state ${money(S, parts.state)}${stay.statePaidAbroad ? (stay.uprating === 'frozen' ? ', frozen with no January rise' : ', rising each January with origin prices') : ', stopped while abroad'} and private ${money(S, parts.priv)}${stay.withholdingRate > 0 && parts.priv > 0 ? ` less ${pctWord(stay.withholdingRate)} withheld by ${countryNameInSentence(stay.origin)}` : ''} (modelled). Tax residence is ${countryNameInSentence(stay.dest)} (modelled).`);
    lines.push(stay.healthMonthlyDest > 0
      ? `Health cover there costs exactly ${money(S, stay.healthMonthlyDest)} a month (modelled), charged monthly; the permit cannot be renewed while a premium stands unpaid.`
      : `Healthcare there is the public cover a resident joins${stay.healthReciprocal ? ', free under the modelled reciprocal arrangement' : ', with no premium modelled'}.`);
    const arrearsLocal = round(num(stay.healthArrearsLocal)) + round(num(stay.withholdingArrearsLocal));
    if (arrearsLocal > 0) {
      lines.push(`Arrears of ${money(S, arrearsLocal)} stand on the stay (modelled).`);
      buttons.push(btn('retire-arrears', `Clear arrears · ${money(S, arrearsLocal)} (modelled)`));
    }
    const rq = renewRetireAbroadQuote(S);
    lines.push(rq.ok ? rq.line : rq.lock);
    if (rq.ok) buttons.push(btn('retire-renew', `Renew the permit · ${money(S, rq.feeLocal)} (modelled)`));
    const home = returnHomeQuote(S);
    if (home.ok) {
      lines.push(home.line);
      buttons.push(btn('retire-return', `Return to ${countryNameInSentence(stay.origin)} · ${money(S, home.totalLocal)} (modelled)`));
    }
  } else {
    const routeDests = COUNTRY_IDS.filter(id => retireProfile(id).visa.route === 'retire');
    for (const dest of routeDests) {
      const q = retireAbroadQuote(S, dest);
      lines.push(q.ok ? q.line : q.lock);
      if (q.ok) buttons.push(btn('retire-apply',
        `Apply for ${countryNameInSentence(dest)} · ${money(S, q.totalLocal)} (modelled)`, dest));
    }
    const noRoute = COUNTRY_IDS.filter(id => id !== S.country
      && retireProfile(id).visa.route === 'none')
      .map(id => countryName(id));
    if (noRoute.length)
      lines.push(`No retirement residence is modelled for ${noRoute.join(', ')}: a pension buys no residence there, and no button invents one (modelled).`);
    if (S.country !== 'sau')
      lines.push('Saudi Arabia has no retirement residence of its own modelled: premium residency already stands on the Passport page, and no second Saudi route is invented here (modelled).');
  }
  return `<div class="card"><div class="section-head"><h3>Retirement abroad</h3><span class="muted">Modelled figures</span></div><div class="ui-mb-2">${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div></div>`;
}
