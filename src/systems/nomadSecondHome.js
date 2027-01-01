/* Weak34-D — digital-nomad visas and second homes: ONE owner.
 *
 * Before (measured on weak33 2f050913, grep-verified): "nomad"
 * in zero files under src/; remote work abroad (weak27-B) was
 * a destination-free instant charge with a generic 183-day
 * line, no right to be anywhere, no day count and no living
 * costs; a second home was only the empty-or-second-home
 * premium inside the local-tax bill (weak33-B, 5 of 18
 * countries), with no difference between a furnished home kept
 * for your own stays and a bare empty one, no standing
 * utilities, no keyholder, and no tax line at all in Germany,
 * Italy, Switzerland, the Netherlands, India, Japan or Sweden
 * where a real second-home charge stands.
 *
 * Now, extending those owners and duplicating none of them:
 *  - a nomad visa application where the route is real (UAE
 *    2021, Brazil 2022, Japan, Italy, Türkiye 2024), an honest
 *    no-route sentence for the other 13 and for every year
 *    before a route opens, an income floor read off the remote
 *    job weak27-B granted, health cover paid up front, a
 *    decision wait, refusal with the fee kept and the cover
 *    refunded to the unit, then a stay: locked monthly living
 *    costs in the destination, a day counter, a warning before
 *    the modelled 183-day tax-residence line and one exact
 *    settlement when it is crossed (destination tax less the
 *    home withholding already paid, and no credit where home
 *    levies no income tax), no local job, renewals where the
 *    route allows them, and a locked return fare at the end.
 *    The stay is yours alone; family stays home, said plainly.
 *  - second homes (owned, not your main home, not a shop or
 *    office, not a rural cabin, not a flat inside a building
 *    you let): kept furnished for your stays or left bare
 *    empty, a utilities standing charge, an optional keyholder
 *    who checks the place, visits that reset the empty-day
 *    count, a burst-pipe risk on a home left unchecked, and
 *    the second-home tax line where one stands. The tax is
 *    charged here ONLY where civicLocal's local-tax bill
 *    carries no empty/second-home premium — the premium is
 *    read from that owner and named, never charged twice.
 *    A home let long-term is the tenant's home and a home let
 *    to holiday guests already pays its guest tax in
 *    propertyLandlord, so both pay no second-home line here.
 *    Property tax, insurance and service charges stay with
 *    their existing owners; nothing here re-charges them.
 *
 * Money rules, the same as every weak slice: quote = charge
 * to the unit, every figure labelled modelled where printed,
 * era gates named in the words, outcomes hashed from the
 * record and the date, never the life's seeded stream. No
 * money printer: a nomad stay costs living money every month
 * and settles tax past 183 days, and a second home only ever
 * costs — letting it is the existing landlord road. */
import { ensureExtendedState, recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, getCountry, countryNameInSentence, COUNTRY_IDS } from '../data/countries.js';
import { convertCurrency, eraLocalCost, eraUsdCost } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import {
  NOMAD_COUNTRY, nomadProfile, secondHomeRateFor, ensureNomadRecord
} from '../data/nomadSecondHomeData.js';
import { civicRule, localTaxQuote } from './civicLocal.js';
import { isShopOrOffice } from './propertyLandlord.js';

export { NOMAD_COUNTRY, ensureNomadRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const moneyIn = (v, country) => formatMoney(round(v), country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const daysWord = n => `${n} day${n === 1 ? '' : 's'}`;
const pctWord = r => `${Math.round(r * 1000) / 10}%`;
const countryName = id => getCountry(id)?.name || id;
export const ensureNomad = S => ensureNomadRecord(S);
const adult = S => (Number(S.player?.age) || 0) >= 18;
const GULF_NO_INCOME_TAX = ['sau', 'uae'];
export const NOMAD_TAX_RATE = 0.15; /* modelled destination tax on stint pay */
export const NOMAD_HOME_CREDIT = 0.10; /* modelled home withholding credited */
export const SECOND_HOME_RENT_YIELD = 0.035; /* modelled yearly rent share of value */
function vitalsMove(S, key, delta) {
  const v = S.player?.vitals;
  if (v) v[key] = clamp((Number(v[key]) || 0) + delta);
}
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
const basketOf = id => getCountry(id)?.monthlyBasket2026 || {};
const toPlayer = (S, amountNative, fromCountry) =>
  round(convertCurrency(amountNative, fromCountry, S.country, S.year));

/* ================= Second homes =================
   A whole owned home that is not the home you live in. Flats
   inside a building you own are the landlord road's units,
   and a rural cabin carries its own running-cost block in the
   settlement, so neither is a second home here. */
export function secondHomes(S) {
  return (S.housing?.properties || []).filter(p => p && !p.ruralCabin
    && !isShopOrOffice(p) && !(Array.isArray(p.units) && p.units.length)
    && p.id !== S.housing?.currentHomeId
    && p.id !== S.housing?.currentHomeUnitId && !p.ownerOccupied);
}
const homeRecord = (S, home) => {
  const n = ensureNomad(S);
  if (!n.homes[home.id]) {
    const furnished = Object.keys(home.furnishedRooms || {}).length > 0 || !!home.furnished;
    n.homes[home.id] = { use: furnished ? 'kept' : 'empty', keyholder: false,
      emptyDays: 0, arrearsLocal: 0, lastChargedIdx: null, lastVisitAbs: null,
      announced: false };
  }
  const rec = n.homes[home.id];
  if (rec.use !== 'kept' && rec.use !== 'empty') rec.use = 'kept';
  rec.keyholder = !!rec.keyholder;
  rec.emptyDays = round(num(rec.emptyDays));
  rec.arrearsLocal = round(num(rec.arrearsLocal));
  return rec;
};
const homeValueNative = (S, home) => {
  const cid = home.country || S.country;
  if (num(home.nativeValue) > 0) return round(home.nativeValue);
  return round(convertCurrency(num(home.valueInPlayerMoney), S.country, cid, S.year));
};
/* One month of second-home standing costs, in the player's
   money. Pure read apart from normalising the record. The
   local-tax premium is read from civicLocal and reported,
   never added: where it stands, this tax line is zero. */
export function secondHomeMonthQuote(S, home) {
  const cid = home.country || S.country;
  const prof = nomadProfile(cid).second;
  const rec = homeRecord(S, home);
  const valueNative = homeValueNative(S, home);
  const letOut = !!home.rentedOut;
  const shortLet = letOut && home.tenantMode === 'short_term';
  const civicPremiumPct = civicRule(S, cid).emptyPct || 0;
  let civicPremiumMonthly = 0;
  if (!letOut && civicPremiumPct > 0) {
    try { civicPremiumMonthly = round(localTaxQuote(S, home).premiumAnnual / 12); }
    catch { civicPremiumMonthly = 0; }
  }
  const rate = secondHomeRateFor(cid, S.year);
  const taxApplies = !letOut && civicPremiumPct === 0 && rate > 0
    && (!prof.emptyOnly || rec.use === 'empty');
  const taxBaseNative = prof.kind === 'rentShare'
    ? valueNative * SECOND_HOME_RENT_YIELD : valueNative;
  const taxLocal = taxApplies
    ? toPlayer(S, taxBaseNative * rate / 12, cid) : 0;
  const basket = basketOf(cid);
  const standingLocal = letOut ? 0
    : toPlayer(S, eraLocalCost((basket.utilities || 0) * 0.35, cid, S.year), cid);
  const keyholderLocal = !letOut && rec.keyholder
    ? toPlayer(S, eraLocalCost((basket.rentModest || 0) * 0.07, cid, S.year), cid) : 0;
  const totalLocal = taxLocal + standingLocal + keyholderLocal;
  const q = { home, rec, country: cid, use: rec.use, letOut, shortLet,
    taxName: prof.taxName, taxKind: prof.kind, taxRate: rate, taxLocal,
    civicPremiumPct, civicPremiumMonthly, standingLocal, keyholderLocal,
    totalLocal, arrearsLocal: rec.arrearsLocal, emptyDays: rec.emptyDays };
  const taxWords = letOut
    ? (shortLet
      ? `It is let to holiday guests, who already carry their guest tax, so no second-home tax line stands here`
      : `It is let long-term and is the tenant's home, so no second-home tax line stands here`)
    : civicPremiumPct > 0
      ? `The ${prof.taxName} bill already carries a ${civicPremiumPct}% empty or second-home premium, about ${money(S, civicPremiumMonthly)} a month of that bill (modelled), so this line charges no second tax for the same thing`
      : taxLocal > 0
        ? `${prof.taxName} at ${pctWord(rate)} a year${prof.kind === 'rentShare' ? ' of a modelled yearly rent (3.5% of value)' : ' of value'} is ${money(S, taxLocal)} a month (modelled; ${prof.note})`
        : `No second-home tax stands on it in ${S.year} (modelled; ${prof.note})`;
  q.line = `${home.name} in ${countryNameInSentence(cid)} is your second home, ${rec.use === 'kept' ? 'kept furnished for your own stays' : 'left bare and empty'}${letOut ? '' : `, unchecked for ${daysWord(rec.emptyDays)}`}. ${taxWords}. ${letOut
    ? 'Utilities and checking are the letting road\'s lines while it is let, so nothing moves here this month.'
    : `Standing utilities are ${money(S, standingLocal)} a month${rec.keyholder ? ` and the keyholder who checks it weekly is ${money(S, keyholderLocal)} a month` : ' and no keyholder checks it'} (modelled), so exactly ${money(S, totalLocal)} a month moves here. Property tax, insurance and service charges stay on their own lines and are not charged again.`}${rec.arrearsLocal > 0 ? ` Arrears of ${money(S, rec.arrearsLocal)} stand on it.` : ''}`;
  return q;
}
const findSecondHome = (S, id) => secondHomes(S).find(h => h.id === id) || null;
export function designateSecondHome(S, homeId, use) {
  ensureExtendedState(S);
  const home = findSecondHome(S, homeId);
  if (!home) return { ok: false, msg: 'That home is not a second home on record.' };
  if (!adult(S)) return { ok: false, msg: 'A second home in your own name opens at 18.' };
  const rec = homeRecord(S, home);
  const next = use === 'empty' ? 'empty' : 'kept';
  if (rec.use === next)
    return { ok: false, msg: `${home.name} is already ${next === 'kept' ? 'kept furnished for your stays' : 'left bare and empty'} (modelled). Nothing changed.` };
  rec.use = next;
  const q = secondHomeMonthQuote(S, home);
  const msg = `${home.name} is now ${next === 'kept' ? 'kept furnished for your own stays' : 'left bare and empty'} (modelled). ${q.line}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}
export function setKeyholder(S, homeId, on) {
  ensureExtendedState(S);
  const home = findSecondHome(S, homeId);
  if (!home) return { ok: false, msg: 'That home is not a second home on record.' };
  if (!adult(S)) return { ok: false, msg: 'A second home in your own name opens at 18.' };
  const rec = homeRecord(S, home);
  if (rec.keyholder === !!on)
    return { ok: false, msg: on
      ? `A keyholder already checks ${home.name} (modelled). Nothing changed.`
      : `No keyholder checks ${home.name} (modelled). Nothing changed.` };
  rec.keyholder = !!on;
  const q = secondHomeMonthQuote(S, home);
  const msg = on
    ? `A keyholder now checks ${home.name} weekly for ${money(S, q.keyholderLocal)} a month, charged with the second-home lines (modelled). A checked home does not sit unchecked, so the burst-pipe risk of a long empty stretch does not build.`
    : `The keyholder for ${home.name} is cancelled (modelled). Nobody checks it now, so a long unchecked stretch carries its burst-pipe risk again.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}
export function visitSecondHomeQuote(S, home) {
  const cid = home.country || S.country;
  const fareLocal = cid === S.country
    ? round(eraLocalCost((basketOf(S.country).transport || 0) * 2, S.country, S.year))
    : round(eraUsdCost(350, S.country, S.year));
  return { fareLocal, country: cid,
    line: `Visit ${home.name} in ${countryNameInSentence(cid)}: travel is exactly ${money(S, fareLocal)} (modelled), charged now. A visit resets its unchecked stretch to 0 days and you see the place with your own eyes.` };
}
export function visitSecondHome(S, homeId) {
  ensureExtendedState(S);
  const home = findSecondHome(S, homeId);
  if (!home) return { ok: false, msg: 'That home is not a second home on record.' };
  if (!adult(S)) return { ok: false, msg: 'A second home in your own name opens at 18.' };
  const rec = homeRecord(S, home);
  if (rec.lastVisitAbs === absIdx(S))
    return { ok: false, msg: `You already visited ${home.name} this month (modelled). Nothing was charged.` };
  const q = visitSecondHomeQuote(S, home);
  if (num(S.money.cash) < q.fareLocal) return cashRefusal(S, `Visiting ${home.name}`, q.fareLocal);
  walletMove(S, -q.fareLocal, `Visit to second home, ${home.name} (modelled)`, 'housing');
  rec.lastVisitAbs = absIdx(S);
  rec.emptyDays = 0;
  vitalsMove(S, 'happiness', 3);
  vitalsMove(S, 'stress', -2);
  const msg = `You visited ${home.name} for exactly ${money(S, q.fareLocal)} in travel (modelled). The place is aired and checked, and its unchecked stretch starts again from 0 days.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}
export function paySecondHomeArrears(S, homeId) {
  ensureExtendedState(S);
  const home = findSecondHome(S, homeId);
  if (!home) return { ok: false, msg: 'That home is not a second home on record.' };
  const rec = homeRecord(S, home);
  if (rec.arrearsLocal <= 0)
    return { ok: false, msg: `No arrears stand on ${home.name} (modelled). Nothing was charged.` };
  if (num(S.money.cash) < rec.arrearsLocal)
    return cashRefusal(S, `Clearing the arrears on ${home.name}`, rec.arrearsLocal);
  const amount = rec.arrearsLocal;
  walletMove(S, -amount, `Second-home arrears cleared, ${home.name} (modelled)`, 'housing');
  rec.arrearsLocal = 0;
  const msg = `You cleared exactly ${money(S, amount)} of second-home arrears on ${home.name} (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* ================= Digital-nomad visa ================= */
const remoteJob = S => (S.career?.employed && S.career?.job?.remote ? S.career.job : null);
const hasPassport = S => (S.legal?.passports || [])
  .some(p => (S.legal?.citizenships || []).includes(p.country) && p.expiresYear > S.year);
export function nomadDaysInYear(S, dest, year = S.year) {
  return round(num(ensureNomad(S).days[`${dest}:${year}`]));
}
export function nomadQuote(S, dest) {
  const prof = nomadProfile(dest).visa;
  const n = ensureNomad(S);
  const q = { ok: false, dest, prof, lock: '', modelled: true };
  const destName = countryName(dest);
  if (!adult(S)) { q.lock = 'A nomad visa in your own name opens at 18.'; return q; }
  if (dest === S.country) {
    q.lock = `You already live in ${countryNameInSentence(dest)}; no visa is needed to work remotely from your own home (modelled).`;
    return q;
  }
  if ((S.legal?.citizenships || []).includes(dest)) {
    q.lock = `You hold ${getCountry(dest)?.adjective || destName} citizenship, so no nomad visa is needed there: living there is the relocation road, not a temporary stay (modelled).`;
    return q;
  }
  if (prof.route === 'none') {
    q.lock = `There is no digital-nomad visa for ${destName} in ${S.year} (modelled). ${prof.note[0].toUpperCase()}${prof.note.slice(1)}. Nothing is charged.`;
    return q;
  }
  if (S.year < prof.from) {
    q.lock = `The ${prof.name} in ${destName} does not exist yet in ${S.year} (modelled from ${prof.from}): before it, a tourist entry is not a right to live there and work remotely. Nothing is charged.`;
    return q;
  }
  if (n.application) {
    q.lock = `A nomad application for ${countryName(n.application.dest)} is already waiting for its decision (modelled). One application at a time; nothing is charged.`;
    return q;
  }
  if (n.stay) {
    q.lock = `You are already on a nomad stay in ${countryName(n.stay.dest)} with ${monthsWord(n.stay.monthsLeft)} left (modelled). End it or let it run out before applying elsewhere; nothing is charged.`;
    return q;
  }
  if (n.cooldownUntilAbs != null && absIdx(S) < n.cooldownUntilAbs) {
    q.lock = `A refused or finished nomad application rests for ${monthsWord(n.cooldownUntilAbs - absIdx(S))} more before another opens (modelled). Nothing is charged.`;
    return q;
  }
  const job = remoteJob(S);
  if (!job) {
    q.lock = `The ${prof.name} in ${destName} is for remote work paid from abroad (modelled): it needs a remote job first, asked for on the Career tab. Nothing is charged.`;
    return q;
  }
  if (!hasPassport(S)) {
    q.lock = `The ${prof.name} in ${destName} needs a valid passport first (modelled); renew it on the Passport page. Nothing is charged.`;
    return q;
  }
  const incomeFloorNative = round(eraLocalCost(prof.income2026, dest, S.year));
  const grossNative = round(convertCurrency(num(job.monthlyGross), S.country, dest, S.year));
  q.incomeFloorNative = incomeFloorNative;
  q.grossNative = grossNative;
  q.employer = job.employer;
  if (grossNative < incomeFloorNative) {
    q.lock = `The ${prof.name} in ${destName} asks remote income of at least ${moneyIn(incomeFloorNative, dest)} a month (modelled floor). ${job.employer} pays about ${moneyIn(grossNative, dest)} a month, so the application would fail on income. Nothing is charged.`;
    return q;
  }
  q.feeLocal = toPlayer(S, eraLocalCost(prof.fee2026, dest, S.year), dest);
  q.insuranceMonthlyLocal = toPlayer(S, eraLocalCost(prof.insurance2026, dest, S.year), dest);
  q.insuranceLocal = q.insuranceMonthlyLocal * prof.months;
  q.totalLocal = q.feeLocal + q.insuranceLocal;
  const b = basketOf(dest);
  q.livingMonthlyLocal = toPlayer(S, eraLocalCost(
    (b.rentModest || 0) + (b.foodAdult || 0) + (b.utilities || 0) + (b.phoneInternet || 0),
    dest, S.year), dest);
  q.returnFareLocal = round(eraUsdCost(350, S.country, S.year));
  q.refusalPct = grossNative < incomeFloorNative * 1.3 ? 10 : 3;
  q.ok = true;
  q.line = `Apply for the ${prof.name} in ${destName} (modelled from ${prof.from}): ${prof.note}. The fee is exactly ${money(S, q.feeLocal)} and health cover for the ${monthsWord(prof.months)} is exactly ${money(S, q.insuranceLocal)}, ${money(S, q.totalLocal)} in all, charged now. Your remote pay from ${job.employer}, about ${moneyIn(grossNative, dest)} a month, clears the modelled floor of ${moneyIn(incomeFloorNative, dest)} a month. A decision takes about ${monthsWord(prof.waitMonths)}; about ${q.refusalPct}% of applications like this are refused (modelled), and a refusal keeps the fee and refunds the ${money(S, q.insuranceLocal)} cover exactly. If granted, living there costs exactly ${money(S, q.livingMonthlyLocal)} a month, the stay is yours alone while family stays home, ${prof.renewals > 0 ? `it can be renewed ${prof.renewals} time${prof.renewals === 1 ? '' : 's'} at the same fee and cover` : 'it cannot be renewed in place'}, and the return fare of exactly ${money(S, q.returnFareLocal)} is charged when the stay ends. Days there count toward tax residence: past 183 days in one calendar year, a modelled settlement of ${pctWord(NOMAD_TAX_RATE)} of the stint pay${GULF_NO_INCOME_TAX.includes(S.country) ? ', with no home withholding to credit because home levies no income tax,' : ` less a ${pctWord(NOMAD_HOME_CREDIT)} credit for home withholding already paid`} is charged once for that year.`;
  return q;
}
export function applyNomad(S, dest) {
  ensureExtendedState(S);
  const q = nomadQuote(S, dest);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (num(S.money.cash) < q.totalLocal)
    return cashRefusal(S, `The ${q.prof.name} application for ${countryName(dest)}`, q.totalLocal);
  walletMove(S, -q.totalLocal, `Nomad visa fee and health cover, ${countryName(dest)} (modelled)`, 'visa');
  const n = ensureNomad(S);
  n.application = { dest, appliedAbs: absIdx(S),
    readyAbs: absIdx(S) + Math.max(1, q.prof.waitMonths),
    feeLocal: q.feeLocal, insuranceLocal: q.insuranceLocal,
    livingMonthlyLocal: q.livingMonthlyLocal, returnFareLocal: q.returnFareLocal,
    refusalPct: q.refusalPct, months: q.prof.months, renewalsLeft: q.prof.renewals };
  const msg = `You applied for the ${q.prof.name} in ${countryName(dest)} and paid exactly ${money(S, q.totalLocal)}: ${money(S, q.feeLocal)} fee and ${money(S, q.insuranceLocal)} health cover (modelled). A decision is due in about ${monthsWord(q.prof.waitMonths)}.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, quote: q };
}
export function withdrawNomadApplication(S) {
  ensureExtendedState(S);
  const n = ensureNomad(S);
  if (!n.application) return { ok: false, msg: 'No nomad application is waiting (modelled). Nothing was charged.' };
  const app = n.application;
  n.application = null;
  if (app.insuranceLocal > 0)
    walletMove(S, app.insuranceLocal, `Nomad health cover refunded, ${countryName(app.dest)} (modelled)`, 'visa');
  const msg = `You withdrew the nomad application for ${countryName(app.dest)} (modelled). The ${money(S, app.feeLocal)} fee is kept and the ${money(S, app.insuranceLocal)} health cover came back exactly.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg };
}
function endStay(S, why) {
  const n = ensureNomad(S);
  const stay = n.stay;
  if (!stay) return null;
  n.stay = null;
  const fare = round(num(stay.returnFareLocal));
  let fareWords = '';
  if (fare > 0) {
    if (num(S.money.cash) >= fare) {
      walletMove(S, -fare, `Return fare from nomad stay, ${countryName(stay.dest)} (modelled)`, 'visa');
      fareWords = ` The return fare of exactly ${money(S, fare)} was charged.`;
    } else {
      stay.arrearsLocal = round(num(stay.arrearsLocal)) + fare;
      fareWords = ` The return fare of ${money(S, fare)} could not be paid and stands as arrears of ${money(S, stay.arrearsLocal)} on the finished stay.`;
      n.finishedArrearsLocal = round(num(n.finishedArrearsLocal)) + stay.arrearsLocal;
    }
  }
  const days = nomadDaysInYear(S, stay.dest);
  const msg = `${why} You spent ${daysWord(days)} in ${countryName(stay.dest)} this calendar year (modelled day count).${fareWords}`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg };
}
export function endNomadStay(S) {
  ensureExtendedState(S);
  const n = ensureNomad(S);
  if (!n.stay) return { ok: false, msg: 'You are not on a nomad stay (modelled). Nothing was charged.' };
  return endStay(S, `You ended the nomad stay in ${countryName(n.stay.dest)} early and came home (modelled).`);
}
export function renewNomadQuote(S) {
  const n = ensureNomad(S);
  const stay = n.stay;
  if (!stay) return { ok: false, lock: 'You are not on a nomad stay (modelled). Nothing is charged.' };
  const prof = nomadProfile(stay.dest).visa;
  if (stay.renewalsLeft <= 0)
    return { ok: false, lock: `The ${prof.name} in ${countryName(stay.dest)} cannot be renewed in place (modelled): when the ${monthsWord(stay.monthsLeft)} left run out you come home, and a fresh application opens after the rest. Nothing is charged.` };
  const feeLocal = toPlayer(S, eraLocalCost(prof.fee2026, stay.dest, S.year), stay.dest);
  const insuranceLocal = toPlayer(S, eraLocalCost(prof.insurance2026, stay.dest, S.year), stay.dest) * prof.months;
  return { ok: true, feeLocal, insuranceLocal, totalLocal: feeLocal + insuranceLocal,
    months: prof.months, renewalsLeft: stay.renewalsLeft,
    line: `Renew the ${prof.name} in ${countryName(stay.dest)} for ${monthsWord(prof.months)} more: fee exactly ${money(S, feeLocal)} and health cover exactly ${money(S, insuranceLocal)}, ${money(S, feeLocal + insuranceLocal)} in all, charged now (modelled). ${stay.renewalsLeft} renewal${stay.renewalsLeft === 1 ? '' : 's'} stand${stay.renewalsLeft === 1 ? 's' : ''} in all, counting this one. Living costs and the day counter run on as before.` };
}
export function renewNomadStay(S) {
  ensureExtendedState(S);
  const q = renewNomadQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (num(S.money.cash) < q.totalLocal) return cashRefusal(S, 'Renewing the nomad stay', q.totalLocal);
  walletMove(S, -q.totalLocal, `Nomad visa renewal fee and health cover (modelled)`, 'visa');
  const stay = ensureNomad(S).stay;
  stay.monthsLeft += q.months;
  stay.renewalsLeft -= 1;
  const msg = `You renewed the nomad stay in ${countryName(stay.dest)} for ${monthsWord(q.months)} more and paid exactly ${money(S, q.totalLocal)} (modelled). ${monthsWord(stay.monthsLeft)} now stand on the stay.`;
  recordJournal(S, msg, 'visa');
  return { ok: true, msg, quote: q };
}
/* The modelled tax-residence settlement for the stay's year so
   far: destination tax on the stint pay less the home credit.
   Pure read; the tick charges exactly this figure once. */
export function nomadTaxQuote(S) {
  const stay = ensureNomad(S).stay;
  if (!stay) return { ok: false, lock: 'You are not on a nomad stay (modelled).' };
  const job = remoteJob(S);
  const gross = round(num(job?.monthlyGross));
  const months = round(num(stay.monthsThisYear));
  const destTaxLocal = round(gross * months * NOMAD_TAX_RATE);
  const creditLocal = GULF_NO_INCOME_TAX.includes(S.country)
    ? 0 : round(gross * months * NOMAD_HOME_CREDIT);
  const dueLocal = Math.max(0, destTaxLocal - creditLocal);
  const days = nomadDaysInYear(S, stay.dest);
  return { ok: true, days, months, gross, destTaxLocal, creditLocal, dueLocal,
    settled: stay.taxSettledYear === S.year,
    line: `${daysWord(days)} in ${countryName(stay.dest)} this calendar year (modelled day count, 30 days a month of stay). Past 183 days, tax residence can move there: the modelled settlement is ${pctWord(NOMAD_TAX_RATE)} of the stint pay for ${monthsWord(months)} at ${money(S, gross)} a month, ${money(S, destTaxLocal)}${creditLocal > 0 ? `, less a ${money(S, creditLocal)} credit for home withholding already paid, so ${money(S, dueLocal)} due` : `, with no home withholding to credit, so ${money(S, dueLocal)} due`}${stay.taxSettledYear === S.year ? ', already settled for this year' : ', charged once when the line is crossed'}.` };
}

/* ================= Monthly tick =================
   After the settlement's wallet moves, beside the home-leisure
   tick. Deduped by month. Only records the player started or
   homes they own are touched; an old save with neither is
   charged nothing and told nothing. */
export function tickNomadSecondHomeAfterSettlement(S) {
  if (!S || !adult(S)) return;
  const n = ensureNomad(S);
  const idx = absIdx(S);
  if (n.lastTickAbs === idx) return;
  n.lastTickAbs = idx;
  const payOrArrears = (rec, amount, label) => {
    if (amount <= 0) return true;
    if (num(S.money.cash) >= amount) { walletMove(S, -amount, label, 'housing'); return true; }
    rec.arrearsLocal = round(num(rec.arrearsLocal)) + amount;
    return false;
  };

  /* Application decision. */
  if (n.application && idx >= n.application.readyAbs) {
    const app = n.application;
    n.application = null;
    const roll = hashSeed(`nomad:${app.dest}:${app.readyAbs}:${S.seed ?? ''}`) % 100;
    if (roll < app.refusalPct) {
      if (app.insuranceLocal > 0)
        walletMove(S, app.insuranceLocal, `Nomad health cover refunded, ${countryName(app.dest)} (modelled)`, 'visa');
      n.cooldownUntilAbs = idx + 6;
      recordJournal(S, `The ${nomadProfile(app.dest).visa.name} application for ${countryName(app.dest)} was refused (modelled). The ${money(S, app.feeLocal)} fee is kept, the ${money(S, app.insuranceLocal)} health cover came back exactly, and another application opens in 6 months.`, 'visa');
    } else {
      n.stay = { dest: app.dest, monthsLeft: app.months, renewalsLeft: app.renewalsLeft,
        livingMonthlyLocal: app.livingMonthlyLocal, returnFareLocal: app.returnFareLocal,
        monthsThisYear: 0, taxSettledYear: null, warnedYear: null, arrearsLocal: 0,
        startedAbs: idx };
      recordJournal(S, `The ${nomadProfile(app.dest).visa.name} for ${countryName(app.dest)} was granted (modelled): ${monthsWord(app.months)} to live there and work remotely for your employer abroad, no local job. Living costs of exactly ${money(S, app.livingMonthlyLocal)} a month start now, and days there count toward the 183-day tax-residence line.`, 'visa');
    }
  }

  /* The stay itself. */
  if (n.stay) {
    const stay = n.stay;
    if (!remoteJob(S)) {
      endStay(S, `The remote job ended, so the nomad stay in ${countryName(stay.dest)} ended with it and you came home (modelled).`);
    } else {
      if (stay.monthsYear !== S.year) { stay.monthsYear = S.year; stay.monthsThisYear = 0; }
      const paid = payOrArrears(stay, stay.livingMonthlyLocal,
        `Nomad living costs, ${countryName(stay.dest)} (modelled)`);
      if (!paid)
        recordJournal(S, `You could not pay the ${money(S, stay.livingMonthlyLocal)} nomad living costs in ${countryName(stay.dest)}, so they went into arrears: ${money(S, stay.arrearsLocal)} now stands (modelled).`, 'visa');
      stay.monthsLeft -= 1;
      stay.monthsThisYear += 1;
      const key = `${stay.dest}:${S.year}`;
      n.days[key] = round(num(n.days[key])) + 30;
      const days = n.days[key];
      if (days >= 150 && days <= 183 && stay.warnedYear !== S.year) {
        stay.warnedYear = S.year;
        const tq = nomadTaxQuote(S);
        recordJournal(S, `You have spent ${daysWord(days)} in ${countryName(stay.dest)} this calendar year (modelled). ${tq.line}`, 'visa');
      }
      if (days > 183 && stay.taxSettledYear !== S.year) {
        const tq = nomadTaxQuote(S);
        stay.taxSettledYear = S.year;
        if (tq.dueLocal > 0) {
          const settled = payOrArrears(stay, tq.dueLocal,
            `Nomad tax-residence settlement, ${countryName(stay.dest)} (modelled)`);
          recordJournal(S, settled
            ? `Past 183 days in ${countryName(stay.dest)} this year, tax residence can move there (modelled). You settled exactly ${money(S, tq.dueLocal)}: ${money(S, tq.destTaxLocal)} destination tax on ${monthsWord(tq.months)} of stint pay${tq.creditLocal > 0 ? ` less a ${money(S, tq.creditLocal)} credit for home withholding already paid` : ', with no home withholding to credit'}.`
            : `Past 183 days in ${countryName(stay.dest)} this year, tax residence can move there (modelled). The settlement of ${money(S, tq.dueLocal)} could not be paid and went into arrears: ${money(S, stay.arrearsLocal)} now stands.`, 'visa');
        }
      }
      if (n.stay && stay.monthsLeft <= 0)
        endStay(S, `The nomad stay in ${countryName(stay.dest)} ran out and you came home (modelled).`);
    }
  }

  /* Second homes: standing lines, empty stretch, incident. */
  for (const home of secondHomes(S)) {
    const rec = homeRecord(S, home);
    if (rec.lastChargedIdx === idx) continue;
    rec.lastChargedIdx = idx;
    const q = secondHomeMonthQuote(S, home);
    if (!rec.announced) {
      rec.announced = true;
      recordJournal(S, q.line, 'housing');
    } else if (S.month === 1 && q.totalLocal > 0) {
      recordJournal(S, `${home.name} second-home lines for ${S.year}: exactly ${money(S, q.totalLocal)} a month (modelled)${q.taxLocal > 0 ? `, including ${money(S, q.taxLocal)} ${q.taxName}` : ''}.`, 'housing');
    }
    if (q.totalLocal > 0) {
      const paid = payOrArrears(rec, q.totalLocal,
        `Second-home standing costs, ${home.name} (modelled)`);
      if (!paid)
        recordJournal(S, `You could not pay the ${money(S, q.totalLocal)} second-home lines on ${home.name}, so they went into arrears: ${money(S, rec.arrearsLocal)} now stands (modelled).`, 'housing');
    }
    if (!home.rentedOut) {
      rec.emptyDays += 30;
      if (!rec.keyholder && rec.emptyDays >= 90
          && (hashSeed(`${home.id}:second-home-pipe:${idx}`) % 100) < 8) {
        const repairLocal = Math.max(1, toPlayer(S,
          homeValueNative(S, home) * 0.004, home.country || S.country));
        home.conditionPct = clamp((Number(home.conditionPct ?? 100)) - 8);
        const paid = payOrArrears(rec, repairLocal,
          `Burst pipe repair, ${home.name} (modelled)`);
        recordJournal(S, paid
          ? `A pipe burst at ${home.name} while it stood unchecked for ${daysWord(rec.emptyDays)} (modelled). The repair cost exactly ${money(S, repairLocal)} and the home's condition fell. A keyholder or a visit keeps a home checked.`
          : `A pipe burst at ${home.name} while it stood unchecked for ${daysWord(rec.emptyDays)} (modelled). The ${money(S, repairLocal)} repair could not be paid and went into arrears: ${money(S, rec.arrearsLocal)} now stands, and the home's condition fell.`, 'housing');
        rec.emptyDays = 0;
      }
    } else {
      rec.emptyDays = 0;
    }
  }
}

/* ================= Actions and panel ================= */
export function nomadSecondHomeAction(S, kind, id, arg) {
  switch (kind) {
    case 'nomad-apply': return applyNomad(S, arg);
    case 'nomad-withdraw': return withdrawNomadApplication(S);
    case 'nomad-end': return endNomadStay(S);
    case 'nomad-renew': return renewNomadStay(S);
    case 'home-designate': return designateSecondHome(S, id, arg);
    case 'home-keyholder': return setKeyholder(S, id, arg === 'on');
    case 'home-visit': return visitSecondHome(S, id);
    case 'home-arrears': return paySecondHomeArrears(S, id);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}
export function renderNomadSecondHomeHtml(S, esc) {
  if (!S || !adult(S)) return '';
  const n = ensureNomad(S);
  const btn = (kind, label, id = '', arg = '') =>
    `<button class="btn btn-sm" data-action="nomad-second" data-kind="${kind}"${id ? ` data-id="${esc(id)}"` : ''}${arg ? ` data-arg="${arg}"` : ''}>${esc(label)}</button>`;
  const section = (title, lines, buttons) =>
    `<div class="ui-mb-2"><strong>${esc(title)}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`;
  const blocks = [];

  /* Nomad visa. */
  {
    const lines = []; const buttons = [];
    if (n.application) {
      lines.push(`A ${nomadProfile(n.application.dest).visa.name} application for ${countryName(n.application.dest)} is waiting for its decision (modelled). The ${money(S, n.application.feeLocal)} fee is paid and the ${money(S, n.application.insuranceLocal)} health cover stands; withdrawing keeps the fee and refunds the cover exactly.`);
      buttons.push(btn('nomad-withdraw', `Withdraw the application · ${money(S, n.application.insuranceLocal)} cover back (modelled)`));
    } else if (n.stay) {
      const stay = n.stay;
      lines.push(`You are on a nomad stay in ${countryName(stay.dest)} with ${monthsWord(stay.monthsLeft)} left (modelled). Living costs are exactly ${money(S, stay.livingMonthlyLocal)} a month and the return fare of exactly ${money(S, stay.returnFareLocal)} is charged when the stay ends.`);
      lines.push(nomadTaxQuote(S).line);
      const rq = renewNomadQuote(S);
      lines.push(rq.ok ? rq.line : rq.lock);
      if (rq.ok) buttons.push(btn('nomad-renew', `Renew the stay · ${money(S, rq.totalLocal)} (modelled)`));
      buttons.push(btn('nomad-end', `End the stay and come home · ${money(S, stay.returnFareLocal)} fare (modelled)`));
    } else {
      const routeDests = COUNTRY_IDS.filter(id => nomadProfile(id).visa.route === 'nomad');
      for (const dest of routeDests) {
        const q = nomadQuote(S, dest);
        lines.push(q.ok ? q.line : q.lock);
        if (q.ok) buttons.push(btn('nomad-apply',
          `Apply for ${countryName(dest)} · ${money(S, q.totalLocal)} (modelled)`, '', dest));
      }
      const noRoute = COUNTRY_IDS.filter(id => id !== S.country
        && nomadProfile(id).visa.route === 'none')
        .map(id => countryName(id));
      if (noRoute.length)
        lines.push(`No digital-nomad visa is modelled for ${noRoute.join(', ')}: a tourist entry there is not a right to live and work remotely, and no button invents one (modelled).`);
    }
    blocks.push(section('Working abroad (digital-nomad visa)', lines, buttons));
  }

  /* Second homes. */
  {
    const lines = []; const buttons = [];
    const homes = secondHomes(S);
    if (!homes.length) {
      lines.push('You own no second home (modelled). A home you own and do not live in stands here with its standing costs: utilities, an optional keyholder, and the second-home tax where one stands, never a second charge for a premium the local tax bill already carries.');
    }
    for (const home of homes) {
      const q = secondHomeMonthQuote(S, home);
      lines.push(q.line);
      if (!q.letOut) {
        buttons.push(btn('home-designate',
          q.use === 'kept' ? `Leave ${home.name} bare and empty` : `Keep ${home.name} furnished for your stays`,
          home.id, q.use === 'kept' ? 'empty' : 'kept'));
        buttons.push(btn('home-keyholder',
          q.rec.keyholder ? `Cancel the keyholder for ${home.name}`
            : `Hire a keyholder for ${home.name} · ${money(S, toPlayer(S, eraLocalCost((basketOf(home.country || S.country).rentModest || 0) * 0.07, home.country || S.country, S.year), home.country || S.country))} a month (modelled)`,
          home.id, q.rec.keyholder ? 'off' : 'on'));
        const vq = visitSecondHomeQuote(S, home);
        buttons.push(btn('home-visit', `Visit ${home.name} · ${money(S, vq.fareLocal)} travel (modelled)`, home.id));
      }
      if (q.arrearsLocal > 0)
        buttons.push(btn('home-arrears', `Clear arrears on ${home.name} · ${money(S, q.arrearsLocal)} (modelled)`, home.id));
    }
    blocks.push(section('Second home', lines, buttons));
  }

  return `<div class="card"><div class="section-head"><h3>Second home and working abroad</h3><span class="muted">Modelled figures</span></div>${blocks.join('')}</div>`;
}
