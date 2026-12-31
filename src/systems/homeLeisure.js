/* Weak32-A — holiday clubs, spare-room letting and leisure homes:
 * ONE owner for the timeshare trap, short-term letting of the home
 * you live in, a lodger, an allotment plot, and a houseboat or
 * caravan leisure home. The country table and its honest
 * no-system cases live in data/homeLeisureData.js.
 *
 * Money rules, the same as every weak slice: quote = charge to the
 * unit, every figure labelled modelled where it is printed, era
 * gates named in the words, and no money printer — a timeshare
 * resells for a small share of its price, short-let nights are
 * capped and taxed with the platform cut taken first, one lodger
 * only, allotment produce is capped, and a leisure home only
 * depreciates while its mooring or pitch fees rise. Outcomes (a
 * consent, a complaint, an exit firm) use a hash of the record and
 * the date, never the life's seeded stream, so adding this system
 * does not move any other roll in a saved life. The monthly tick
 * runs after the settlement's wallet moves, beside the tenure
 * tick, and only ever touches records the player chose to start:
 * an old save with none of them is charged nothing and told
 * nothing. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { eraLocalCost } from '../data/economy.js';
import { hashSeed, clamp, nextId } from '../core/rng.js';
import {
  HOME_LEISURE_COUNTRY, homeLeisureProfile, coolingDaysFor,
  lodgerAllowance2026, platformPctFor, ensureHomeLeisureRecord
} from '../data/homeLeisureData.js';

export { HOME_LEISURE_COUNTRY, ensureHomeLeisureRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const yearsWord = n => `${n} year${n === 1 ? '' : 's'}`;
const nightsWord = n => `${n} night${n === 1 ? '' : 's'}`;
const weeksWord = n => `${n} week${n === 1 ? '' : 's'}`;
const pctWord = p => `${Math.round(p * 100)}%`;
const era = (S, anchor2026) => round(eraLocalCost(anchor2026, S.country, S.year));
const countryName = S => getCountry(S.country)?.name || S.country;
export const ensureHomeLeisure = S => ensureHomeLeisureRecord(S);
const adult = S => (Number(S.player?.age) || 0) >= 18;
function vitalsMove(S, key, delta) {
  const v = S.player?.vitals;
  if (v) v[key] = clamp((Number(v[key]) || 0) + delta);
}
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
/* The home you live in, owned or rented, in the country you live
   in. Short-letting and a lodger both stand on this record. */
export function livedHome(S) {
  const owned = (S.housing?.properties || []).find(p => p && p.id === S.housing?.currentHomeId
    && (p.country || S.country) === S.country && !p.ruralCabin);
  if (owned) return { prop: owned, owned: true, name: owned.name || 'your home',
    rooms: Math.max(1, round(owned.rooms) || 3),
    monthlyRentLocal: round(owned.nativeMonthlyRent) > 0 ? round(owned.nativeMonthlyRent)
      : era(S, homeLeisureProfile(S.country).lodger.roomRent) * 3 };
  if (S.housing?.playerLease?.status === 'active') {
    return { prop: null, owned: false, name: S.housing.currentHomeName || 'your rented home',
      rooms: 3, monthlyRentLocal: round(S.housing.monthlyRent) > 0
        ? round(S.housing.monthlyRent)
        : era(S, homeLeisureProfile(S.country).lodger.roomRent) * 3 };
  }
  return null;
}

/* ================= Timeshare / holiday club =================
 * The trap, priced before it is bought: a large price for one week
 * a year, maintenance that rises 4% a year modelled (faster than
 * the week is worth), an exchange fee to go anywhere else, resale
 * at a small share of the price, and fees that pass to an heir.
 * Cooling-off is the one clean exit, and only where and when the
 * law gives it. */
export function timeshareQuote(S) {
  const p = homeLeisureProfile(S.country);
  const ts = p.ts;
  if (ts.market === 'none') {
    return { ok: false, modelled: true,
      words: `No timeshare or holiday-club market is modelled in ${countryName(S)} (modelled), so there is nothing to buy.` };
  }
  const priceLocal = era(S, ts.price);
  const maintLocal = era(S, ts.maint);
  const exchangeLocal = era(S, ts.exchange);
  const coolingDays = coolingDaysFor(S.country, S.year);
  const resaleLocal = round(priceLocal * ts.resalePct);
  const termWords = ts.termYears > 0
    ? `the right runs for ${yearsWord(ts.termYears)}`
    : 'the right runs in perpetuity and passes to your heir with the fees';
  const coolingWords = coolingDays > 0
    ? `You get ${coolingDays} days to cancel for a full refund (modelled cooling-off); in monthly play, cancel in the month you buy.`
    : `There is no statutory cooling-off here in ${S.year} (modelled): once you sign, the only ways out are resale, surrender or an exit firm.`;
  const words = `A holiday-club week in ${countryName(S)} costs ${money(S, priceLocal)} (modelled), plus maintenance of ${money(S, maintLocal)} a year rising 4% a year, and ${money(S, exchangeLocal)} each time you exchange your week for another resort. ${coolingWords} Resale fetches about ${money(S, resaleLocal)} (${pctWord(ts.resalePct)} of the price, modelled) and falls from there, and ${termWords}. The week itself is worth roughly the maintenance in rent, so this is a holiday you prepay for, not an investment.`;
  return { ok: true, priceLocal, maintLocal, exchangeLocal, coolingDays,
    resaleLocal, resalePct: ts.resalePct, termYears: ts.termYears,
    market: ts.market, modelled: true, words };
}
export function buyTimeshare(S) {
  const h = ensureHomeLeisure(S);
  const q = timeshareQuote(S);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.priceLocal) return { ...cashRefusal(S, 'The holiday-club week', q.priceLocal), quote: q };
  walletMove(S, -q.priceLocal, 'Holiday-club week purchase (modelled)', 'housing');
  const rec = { id: nextId(S, 'timeshare'), country: S.country,
    boughtYear: S.year, boughtAbs: absIdx(S), priceLocal: q.priceLocal,
    maintLocal: q.maintLocal, maintChargedYear: S.year,
    termEndYear: q.termYears > 0 ? S.year + q.termYears : null,
    arrearsLocal: 0, usedYear: 0, exchangedYear: 0, exitAttempts: 0,
    coolingDays: q.coolingDays, modelled: true };
  h.timeshares.push(rec);
  const msg = `Bought a holiday-club week in ${countryName(S)} for ${money(S, q.priceLocal)} (modelled). Maintenance is ${money(S, q.maintLocal)} a year, rising 4% a year, first charged next January. ${q.coolingDays > 0 ? `You have ${q.coolingDays} days to cancel for a full refund (modelled cooling-off): cancel this month in monthly play.` : 'There is no cooling-off here (modelled), so this cannot simply be handed back.'}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: rec };
}
const findTimeshare = (S, id) => ensureHomeLeisure(S).timeshares.find(t => t.id === id) || null;
/* What a resale fetches today: the modelled share of the price,
   decaying 2% a year held, never below 1% of the price. This is
   also the net-worth and estate value: the burden is the fees,
   the asset is near worthless, and both are said plainly. */
export function timeshareResaleLocal(S, rec) {
  const ts = homeLeisureProfile(rec.country || S.country).ts;
  const held = Math.max(0, (Number(S.year) || 0) - (Number(rec.boughtYear) || 0));
  return Math.max(round(rec.priceLocal * 0.01),
    round(rec.priceLocal * ts.resalePct * Math.pow(0.98, held)));
}
export function timeshareWords(S, rec) {
  const resale = timeshareResaleLocal(S, rec);
  const term = rec.termEndYear ? `the right runs to ${rec.termEndYear}` : 'the right runs in perpetuity';
  const heir = rec.termEndYear
    ? 'if you die holding it, your heir inherits the week and the maintenance until the term ends'
    : 'if you die holding it, your heir inherits the week and the maintenance for good';
  return `Your holiday-club week (modelled): bought in ${rec.boughtYear} for ${money(S, rec.priceLocal)}, maintenance now ${money(S, rec.maintLocal)} a year rising 4% a year, resale worth about ${money(S, resale)}, ${term}${num(rec.arrearsLocal) > 0 ? `, and ${money(S, rec.arrearsLocal)} of maintenance stands in arrears` : ''}. ${heir[0].toUpperCase()}${heir.slice(1)} (modelled inheritance burden).`;
}
export function cancelTimeshareCoolingOff(S, id) {
  const h = ensureHomeLeisure(S);
  const rec = findTimeshare(S, id);
  if (!rec) return { ok: false, msg: 'That holiday-club week is no longer yours.' };
  if (!(rec.coolingDays > 0)) {
    return { ok: false, msg: `There was no statutory cooling-off when you bought in ${rec.boughtYear} (modelled), so the club will not simply take the week back. Resale, surrender or an exit firm are the ways out.` };
  }
  if (absIdx(S) > rec.boughtAbs) {
    return { ok: false, msg: `The ${rec.coolingDays}-day cooling-off on the week you bought in ${rec.boughtYear} has run out (modelled). Resale, surrender or an exit firm are the ways out now.` };
  }
  walletMove(S, rec.priceLocal, 'Holiday-club cooling-off refund (modelled)', 'housing');
  h.timeshares = h.timeshares.filter(t => t.id !== id);
  const msg = `Cancelled the holiday-club week inside the ${rec.coolingDays}-day cooling-off (modelled) and the full ${money(S, rec.priceLocal)} came back. No maintenance is owed.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, refundLocal: rec.priceLocal };
}
export function useTimeshareWeek(S, id, exchange = false) {
  const rec = findTimeshare(S, id);
  if (!rec) return { ok: false, msg: 'That holiday-club week is no longer yours.' };
  if (num(rec.arrearsLocal) > 0) {
    return { ok: false, msg: `The club will not book your week while ${money(S, rec.arrearsLocal)} of maintenance stands in arrears (modelled). Clear the arrears first.` };
  }
  if (exchange) {
    if (rec.exchangedYear === S.year) return { ok: false, msg: 'You already exchanged your week this year (modelled: one exchange a year).' };
    const feeLocal = era(S, homeLeisureProfile(rec.country || S.country).ts.exchange);
    if ((Number(S.money.cash) || 0) < feeLocal) return cashRefusal(S, 'Exchanging your week', feeLocal);
    walletMove(S, -feeLocal, 'Holiday-club exchange fee (modelled)', 'housing');
    rec.exchangedYear = S.year; rec.usedYear = S.year;
    vitalsMove(S, 'happiness', 4);
    const msg = `Exchanged your holiday-club week for a week at another resort for a ${money(S, feeLocal)} exchange fee (modelled). The maintenance for the year stands as it was.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, feeLocal };
  }
  if (rec.usedYear === S.year) return { ok: false, msg: 'You already used your holiday-club week this year (modelled: one week a year).' };
  rec.usedYear = S.year;
  vitalsMove(S, 'happiness', 4);
  const msg = `Used your holiday-club week this year (modelled). The week cost the ${money(S, rec.maintLocal)} yearly maintenance already charged, nothing more.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, feeLocal: 0 };
}
export function timeshareExitQuote(S, id, route) {
  const rec = findTimeshare(S, id);
  if (!rec) return { ok: false, modelled: true, words: 'That holiday-club week is no longer yours.' };
  const resaleLocal = timeshareResaleLocal(S, rec);
  const arrearsLocal = round(rec.arrearsLocal);
  if (route === 'resale') {
    const netLocal = resaleLocal - arrearsLocal;
    return { ok: true, route, resaleLocal, arrearsLocal, netLocal, modelled: true,
      words: `Selling your holiday-club week fetches ${money(S, resaleLocal)} (modelled resale, against ${money(S, rec.priceLocal)} paid)${arrearsLocal > 0 ? ` less ${money(S, arrearsLocal)} of maintenance arrears, so ${money(S, netLocal)} ${netLocal >= 0 ? 'comes to you' : 'is still owed by you'}` : ''}. The maintenance ends with the sale.` };
  }
  if (route === 'surrender') {
    const feeLocal = round(rec.maintLocal);
    const totalLocal = feeLocal + arrearsLocal;
    return { ok: true, route, feeLocal, arrearsLocal, totalLocal, modelled: true,
      words: `Handing the week back to the club (surrender) costs one year of maintenance, ${money(S, feeLocal)} (modelled)${arrearsLocal > 0 ? ` plus ${money(S, arrearsLocal)} of arrears, ${money(S, totalLocal)} in all` : ''}, and nothing comes back. The maintenance ends from the next January.` };
  }
  /* exit firm: the scam route, warned about in the quote itself */
  const feeLocal = Math.max(1, round(rec.priceLocal * 0.08));
  return { ok: true, route: 'exit-firm', feeLocal, arrearsLocal, modelled: true,
    words: `An exit firm will take ${money(S, feeLocal)} upfront to "get you out" of the holiday club (modelled). Most such firms are a scam: modelled here, about 85% of the time the money is gone, the week and the maintenance are still yours, and nothing has changed. Resale and surrender are slower and honest.` };
}
export function exitTimeshare(S, id, route) {
  const h = ensureHomeLeisure(S);
  const rec = findTimeshare(S, id);
  const q = timeshareExitQuote(S, id, route);
  if (!rec || !q.ok) return { ok: false, msg: q.words, quote: q };
  if (route === 'resale') {
    if (q.netLocal < 0 && (Number(S.money.cash) || 0) < -q.netLocal) {
      return { ok: false, quote: q, msg: `The resale fetches ${money(S, q.resaleLocal)} against ${money(S, q.arrearsLocal)} of arrears, so ${money(S, -q.netLocal)} would still be owed and you hold ${money(S, S.money.cash)} in cash. Nothing was sold.` };
    }
    if (q.netLocal !== 0) walletMove(S, q.netLocal, 'Holiday-club week resale (modelled)', 'housing');
    h.timeshares = h.timeshares.filter(t => t.id !== id);
    const msg = `Sold your holiday-club week for ${money(S, q.resaleLocal)} (modelled resale)${q.arrearsLocal > 0 ? `, cleared ${money(S, q.arrearsLocal)} of maintenance arrears out of it, and ${q.netLocal >= 0 ? `${money(S, q.netLocal)} came to you` : `paid ${money(S, -q.netLocal)} more to be clear of it`}` : ''}. You paid ${money(S, rec.priceLocal)} for it in ${rec.boughtYear}; the maintenance has ended.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q };
  }
  if (route === 'surrender') {
    if ((Number(S.money.cash) || 0) < q.totalLocal) return { ...cashRefusal(S, 'Surrendering the week', q.totalLocal), quote: q };
    walletMove(S, -q.totalLocal, 'Holiday-club surrender (modelled)', 'housing');
    h.timeshares = h.timeshares.filter(t => t.id !== id);
    const msg = `Surrendered your holiday-club week to the club for ${money(S, q.totalLocal)} (modelled: one year of maintenance${q.arrearsLocal > 0 ? ' plus the arrears' : ''}). Nothing came back, and no more maintenance is owed.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q };
  }
  if ((Number(S.money.cash) || 0) < q.feeLocal) return { ...cashRefusal(S, 'The exit firm', q.feeLocal), quote: q };
  walletMove(S, -q.feeLocal, 'Holiday-club exit firm fee (modelled)', 'housing');
  rec.exitAttempts = (rec.exitAttempts || 0) + 1;
  const worked = (hashSeed(`${rec.id}:exit:${rec.exitAttempts}`) % 100) < 15;
  if (worked) {
    h.timeshares = h.timeshares.filter(t => t.id !== id);
    const msg = `Against the odds, the exit firm got you out of the holiday club for the ${money(S, q.feeLocal)} already paid (modelled). The week and the maintenance are gone.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, worked, msg, quote: q };
  }
  vitalsMove(S, 'stress', 3);
  const msg = `The exit firm took ${money(S, q.feeLocal)} and vanished (modelled scam). The holiday-club week is still yours and the ${money(S, rec.maintLocal)} yearly maintenance still stands.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, worked, msg, quote: q };
}
export function payTimeshareArrears(S, id) {
  const rec = findTimeshare(S, id);
  if (!rec) return { ok: false, msg: 'That holiday-club week is no longer yours.' };
  const arrears = round(rec.arrearsLocal);
  if (arrears <= 0) return { ok: false, msg: 'No maintenance arrears stand on your holiday-club week.' };
  if ((Number(S.money.cash) || 0) < arrears) return cashRefusal(S, 'Clearing the maintenance arrears', arrears);
  walletMove(S, -arrears, 'Holiday-club maintenance arrears cleared (modelled)', 'housing');
  rec.arrearsLocal = 0;
  const msg = `Cleared ${money(S, arrears)} of holiday-club maintenance arrears (modelled). Your week can be booked again.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* ================= Short-term let of your own home =================
 * The spare room, or the whole home while you are away. This is
 * not the whole-home holiday letting propertyLandlord already
 * runs for a home you do not live in; it stands on the home you
 * live in, so consent, licence, night cap and neighbours all bite
 * where you sleep. */
function consentFor(S, home) {
  if (!home.owned) return { kind: 'landlord', label: 'your landlord' };
  const prop = home.prop;
  if ((Number(prop.monthsLeft) || 0) > 0 || prop.bankLoan) return { kind: 'lender', label: 'your mortgage lender' };
  if (prop.tenure?.kind === 'leasehold') return { kind: 'lease', label: 'the freeholder under your lease' };
  return { kind: 'none', label: 'nobody' };
}
export function shortLetQuote(S, mode = 'room') {
  const h = ensureHomeLeisure(S);
  const p = homeLeisureProfile(S.country);
  const home = livedHome(S);
  if (p.stl.licenceFrom === 9999) {
    return { ok: false, modelled: true,
      words: `Short stays under 3 months in your own home are not allowed here (modelled rule for ${countryName(S)}), so there is no short-term let to start. A lodger on a longer stay is a different thing.` };
  }
  if (!home) {
    return { ok: false, modelled: true,
      words: 'You need a home you live in, owned or rented, before you can short-let a spare room or the whole home while away (modelled).' };
  }
  if (h.shortLet) return { ok: false, modelled: true, words: `You already short-let ${h.shortLet.mode === 'room' ? 'your spare room' : 'your whole home while away'} at ${h.shortLet.homeName} (modelled). Stop that first.` };
  if (h.lodger) return { ok: false, modelled: true, words: `Your lodger ${h.lodger.name} lives in the spare room at ${h.lodger.homeName}, so it cannot also go to short-stay guests (modelled). End the lodger arrangement first.` };
  if (mode === 'room' && home.rooms < 2) {
    return { ok: false, modelled: true, words: `${home.name} has no spare room to let (modelled: ${home.rooms} room). Letting the whole home while away is the other route.` };
  }
  const consent = consentFor(S, home);
  const consentFeeLocal = consent.kind === 'none' ? 0 : round(home.monthlyRentLocal * 0.25);
  const licenceNeeded = p.stl.licenceFrom > 0 && S.year >= p.stl.licenceFrom;
  const licenceFeeLocal = licenceNeeded ? era(S, p.stl.licenceFee) : 0;
  const cap = p.stl.nightCap > 0 && S.year >= p.stl.capFrom ? p.stl.nightCap : 0;
  const nightlyLocal = Math.max(1, round((home.monthlyRentLocal / 30) * 1.9 * (mode === 'room' ? 0.45 : 1)));
  const platformPct = platformPctFor(S.year);
  const upfrontLocal = consentFeeLocal + licenceFeeLocal;
  const consentWords = consent.kind === 'none'
    ? 'No mortgage, lease or landlord consent stands in the way (modelled).'
    : consent.kind === 'landlord'
      ? `Your landlord must consent first (${money(S, consentFeeLocal)} modelled fee if they agree; they may refuse, and then nothing is charged).`
      : `${consent.label[0].toUpperCase()}${consent.label.slice(1)} must consent first (${money(S, consentFeeLocal)} modelled fee, with conditions on nights and insurance).`;
  const licenceWords = licenceNeeded
    ? `A licence or registration is required here from ${p.stl.licenceFrom} (modelled): ${money(S, licenceFeeLocal)} a year.`
    : p.stl.licenceFrom > 0
      ? `No licence or registration is required here yet in ${S.year} (modelled: from ${p.stl.licenceFrom}).`
      : `No licence or registration system is modelled in ${countryName(S)}.`;
  const capWords = cap > 0
    ? `Bookings stop at ${nightsWord(cap)} a year (modelled night cap from ${p.stl.capFrom}).`
    : 'No night cap is modelled here.';
  const words = `Short-letting ${mode === 'room' ? 'your spare room' : 'your whole home while away'} at ${home.name} (modelled): about ${money(S, nightlyLocal)} a night before costs, less ${pctWord(platformPct)} ${S.year < 2008 ? 'local agency fee (no platforms yet)' : 'platform fee'}, cleaning and wear per stay, and ${pctWord(p.stl.taxPct)} tax on the gross. ${consentWords} ${licenceWords} ${capWords} Neighbours can complain, and repeated complaints bring a fine and a suspension. Upfront to start: ${money(S, upfrontLocal)}.`;
  return { ok: true, mode, homeName: home.name, nightlyLocal, platformPct,
    taxPct: p.stl.taxPct, consentKind: consent.kind, consentFeeLocal,
    licenceNeeded, licenceFeeLocal, nightCap: cap, upfrontLocal,
    modelled: true, words };
}
export function startShortLet(S, mode = 'room') {
  const h = ensureHomeLeisure(S);
  const q = shortLetQuote(S, mode);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const home = livedHome(S);
  if (q.consentKind === 'landlord'
      && (hashSeed(`${home.prop?.id || home.name}:landlord-consent:${S.year}`) % 100) < 40) {
    const msg = `Your landlord refused consent to short-let at ${home.name} (modelled). Nothing was charged and no guests are booked. A lodger, or owning the home, is the other route.`;
    recordJournal(S, msg, 'housing');
    return { ok: false, refused: true, msg, quote: q };
  }
  if ((Number(S.money.cash) || 0) < q.upfrontLocal) return { ...cashRefusal(S, 'Starting the short-term let', q.upfrontLocal), quote: q };
  if (q.upfrontLocal > 0) walletMove(S, -q.upfrontLocal, 'Short-let consent and licence (modelled)', 'housing');
  h.shortLet = { homeId: home.prop?.id || 'rented', homeName: home.name, mode,
    startedAbs: absIdx(S), licenceYear: q.licenceNeeded ? S.year : 0,
    nightsYear: S.year, nightsThisYear: 0, complaints: 0, fineDueLocal: 0,
    suspendedUntilAbs: 0, consentKind: q.consentKind, monthsLet: 0,
    totalNetLocal: 0, modelled: true };
  const msg = `Started short-letting ${mode === 'room' ? 'your spare room' : 'your whole home while away'} at ${home.name} (modelled)${q.upfrontLocal > 0 ? ` for ${money(S, q.upfrontLocal)} upfront` : ' with nothing upfront to pay'}${q.nightCap > 0 ? `, capped at ${nightsWord(q.nightCap)} a year` : ''}. Guest money lands monthly, after the platform cut, cleaning, wear and tax.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: h.shortLet };
}
export function stopShortLet(S) {
  const h = ensureHomeLeisure(S);
  const rec = h.shortLet;
  if (!rec) return { ok: false, msg: 'You are not short-letting your home.' };
  h.shortLet = null;
  const msg = `Stopped short-letting ${rec.mode === 'room' ? 'your spare room' : 'your whole home'} at ${rec.homeName} (modelled). It netted ${money(S, rec.totalNetLocal)} over ${rec.monthsLet} month${rec.monthsLet === 1 ? '' : 's'} of guests${num(rec.fineDueLocal) > 0 ? `, and a ${money(S, rec.fineDueLocal)} neighbour fine still stands` : ''}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, fineDueLocal: round(rec.fineDueLocal) };
}
/* One month of guests, priced line by line. The tick credits
   exactly netLocal and journals exactly these lines, so the
   quote a player reads and the money that lands are one sum. */
export function shortLetMonthQuote(S, rec) {
  const p = homeLeisureProfile(S.country);
  const home = livedHome(S);
  const monthlyRentLocal = home && home.name === rec.homeName ? home.monthlyRentLocal
    : era(S, p.lodger.roomRent) * 3;
  const nightlyLocal = Math.max(1, round((monthlyRentLocal / 30) * 1.9 * (rec.mode === 'room' ? 0.45 : 1)));
  const roll = hashSeed(`${rec.homeId}:shortlet:${absIdx(S)}`) % 100;
  let nights = rec.mode === 'room' ? 4 + (roll % 7) : 6 + (roll % 9);
  const cap = p.stl.nightCap > 0 && S.year >= p.stl.capFrom ? p.stl.nightCap : 0;
  const usedThisYear = rec.nightsYear === S.year ? num(rec.nightsThisYear) : 0;
  if (cap > 0) nights = Math.max(0, Math.min(nights, cap - usedThisYear));
  const grossLocal = nightlyLocal * nights;
  const platformPct = platformPctFor(S.year);
  const platformLocal = round(grossLocal * platformPct);
  const stays = nights > 0 ? Math.max(1, Math.ceil(nights / 3)) : 0;
  const cleaningLocal = round(nightlyLocal * 0.35) * stays;
  const taxLocal = round(grossLocal * p.stl.taxPct);
  const wearLocal = round(grossLocal * 0.04);
  const netLocal = grossLocal - platformLocal - cleaningLocal - taxLocal - wearLocal;
  return { nights, nightlyLocal, grossLocal, platformPct, platformLocal,
    stays, cleaningLocal, taxPct: p.stl.taxPct, taxLocal, wearLocal,
    netLocal, nightCap: cap, usedThisYear, modelled: true };
}
export function shortLetWords(S, rec) {
  const q = shortLetMonthQuote(S, rec);
  const capWords = q.nightCap > 0
    ? `${rec.nightsYear === S.year ? num(rec.nightsThisYear) : 0} of ${nightsWord(q.nightCap)} used this year`
    : 'no night cap modelled here';
  return `Short-letting ${rec.mode === 'room' ? 'your spare room' : 'your whole home while away'} at ${rec.homeName} (modelled): ${capWords}, ${rec.complaints} neighbour complaint${rec.complaints === 1 ? '' : 's'} standing${num(rec.fineDueLocal) > 0 ? `, a ${money(S, rec.fineDueLocal)} fine to pay` : ''}${rec.suspendedUntilAbs > absIdx(S) ? ', bookings suspended' : ''}. A month like this one nets about ${money(S, q.netLocal)} from ${nightsWord(q.nights)} at ${money(S, q.nightlyLocal)} after the ${pctWord(q.platformPct)} platform cut, cleaning, wear and ${pctWord(q.taxPct)} tax.`;
}
export function shortLetComplaintAction(S, mode) {
  const h = ensureHomeLeisure(S);
  const rec = h.shortLet;
  if (!rec) return { ok: false, msg: 'You are not short-letting your home.' };
  if (mode === 'pay-fine') {
    const fine = round(rec.fineDueLocal);
    if (fine <= 0) return { ok: false, msg: 'No neighbour fine stands on your short-term let.' };
    if ((Number(S.money.cash) || 0) < fine) return cashRefusal(S, 'The neighbour fine', fine);
    walletMove(S, -fine, 'Short-let neighbour fine (modelled)', 'housing');
    rec.fineDueLocal = 0; rec.complaints = 0;
    const msg = `Paid the ${money(S, fine)} neighbour fine on your short-term let at ${rec.homeName} (modelled). The complaints are cleared.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg };
  }
  if (!(rec.complaints > 0)) return { ok: false, msg: `No neighbour complaint stands against your short-term let at ${rec.homeName}.` };
  rec.complaints -= 1;
  const msg = `You apologised to the neighbours at ${rec.homeName}, set quiet hours for guests and kept it down. ${rec.complaints} complaint${rec.complaints === 1 ? '' : 's'} now stand${rec.complaints === 1 ? 's' : ''} against the short-term let (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* ================= Lodger / rent-a-room =================
 * One lodger in the spare room, sharing your home. The tax-free
 * allowance is real in a few countries and plainly absent in the
 * rest; the lodger's rights against a tenant's are named, the
 * deposit is held money (a liability, not income), and notice is
 * the country's modelled notice. */
const LODGER_NAMES = ['Alex', 'Sam', 'Jordan', 'Priya', 'Omar', 'Lena', 'Mateo', 'Yuki', 'Nora', 'Felix'];
export function lodgerQuote(S) {
  const h = ensureHomeLeisure(S);
  const p = homeLeisureProfile(S.country);
  const home = livedHome(S);
  if (!home) return { ok: false, modelled: true, words: 'You need a home you live in, owned or rented, with a spare room before a lodger can move in (modelled).' };
  if (h.lodger) return { ok: false, modelled: true, words: `${h.lodger.name} already lodges in your spare room at ${h.lodger.homeName} (modelled). One lodger at a time.` };
  if (h.shortLet) return { ok: false, modelled: true, words: `Your spare room at ${h.shortLet.homeName} goes to short-stay guests, so a lodger cannot also live in it (modelled). Stop the short-term let first.` };
  if (home.rooms < 2) return { ok: false, modelled: true, words: `${home.name} has no spare room for a lodger (modelled: ${home.rooms} room).` };
  const rentLocal = Math.max(1, Math.min(era(S, p.lodger.roomRent), round(home.monthlyRentLocal * 0.45)));
  const depositLocal = round(rentLocal * p.lodger.depositWeeks * 12 / 52);
  const allowanceLocal = era(S, lodgerAllowance2026(S.country, S.year));
  const taxPct = p.stl.taxPct;
  const taxableMonthly = Math.max(0, rentLocal - round(allowanceLocal / 12));
  const taxMonthlyLocal = round(taxableMonthly * taxPct);
  const consent = consentFor(S, home);
  const allowanceWords = allowanceLocal > 0
    ? `The first ${money(S, allowanceLocal)} a year is tax-free under the rent-a-room allowance (modelled); tax at ${pctWord(taxPct)} falls only on the rest, about ${money(S, taxMonthlyLocal)} a month.`
    : `No rent-a-room tax-free allowance is modelled in ${countryName(S)}: tax at ${pctWord(taxPct)} falls on all of it, about ${money(S, taxMonthlyLocal)} a month.`;
  const words = `A lodger in your spare room at ${home.name} pays ${money(S, rentLocal)} a month (modelled), with a ${money(S, depositLocal)} deposit (${weeksWord(p.lodger.depositWeeks)} of rent) held against arrears and damage and returned at the end. ${allowanceWords} Rights: ${p.lodger.rights}. Notice either way is ${weeksWord(p.lodger.noticeWeeks)} (modelled)${consent.kind === 'landlord' ? ', and your landlord must agree to a lodger first' : consent.kind === 'lender' ? ', and your mortgage lender is told' : ''}. Sharing your home costs some peace: stress rises a little while a lodger lives with you.`;
  return { ok: true, homeName: home.name, rentLocal, depositLocal,
    allowanceLocal, taxPct, taxMonthlyLocal, netMonthlyLocal: rentLocal - taxMonthlyLocal,
    noticeWeeks: p.lodger.noticeWeeks, depositWeeks: p.lodger.depositWeeks,
    consentKind: consent.kind, modelled: true, words };
}
export function takeLodger(S) {
  const h = ensureHomeLeisure(S);
  const q = lodgerQuote(S);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const home = livedHome(S);
  if (q.consentKind === 'landlord'
      && (hashSeed(`${home.name}:lodger-consent:${S.year}`) % 100) < 30) {
    const msg = `Your landlord would not agree to a lodger at ${home.name} (modelled). Nobody moved in and nothing was charged.`;
    recordJournal(S, msg, 'housing');
    return { ok: false, refused: true, msg, quote: q };
  }
  const name = LODGER_NAMES[hashSeed(`${home.name}:lodger:${absIdx(S)}`) % LODGER_NAMES.length];
  walletMove(S, q.depositLocal, `Lodger deposit held, ${name} (modelled)`, 'housing');
  h.lodger = { homeId: home.prop?.id || 'rented', homeName: home.name, name,
    rentLocal: q.rentLocal, depositLocal: q.depositLocal, startedAbs: absIdx(S),
    arrearsLocal: 0, monthsLodged: 0, totalNetLocal: 0, modelled: true };
  vitalsMove(S, 'stress', 2);
  const msg = `${name} moved into your spare room at ${home.name} as a lodger (modelled): ${money(S, q.rentLocal)} a month, ${money(S, q.depositLocal)} deposit held, ${weeksWord(q.noticeWeeks)} notice either way. The deposit is ${name}'s money held by you, not income.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: h.lodger };
}
function settleLodgerEnd(S, reason) {
  const h = ensureHomeLeisure(S);
  const rec = h.lodger;
  if (!rec) return null;
  const arrearsLocal = round(rec.arrearsLocal);
  const damageLocal = (hashSeed(`${rec.name}:lodger-damage:${absIdx(S)}`) % 100) < 20
    ? round(rec.depositLocal * 0.3) : 0;
  const returnedLocal = Math.max(0, rec.depositLocal - arrearsLocal - damageLocal);
  const stillOwedLocal = Math.max(0, arrearsLocal + damageLocal - rec.depositLocal);
  if (returnedLocal > 0) walletMove(S, -returnedLocal, `Lodger deposit returned, ${rec.name} (modelled)`, 'housing');
  h.lodger = null;
  vitalsMove(S, 'stress', -2);
  const parts = [`${money(S, rec.depositLocal)} deposit held`];
  if (arrearsLocal > 0) parts.push(`${money(S, arrearsLocal)} of rent arrears taken from it`);
  if (damageLocal > 0) parts.push(`${money(S, damageLocal)} of damage taken from it`);
  parts.push(`${money(S, returnedLocal)} returned`);
  if (stillOwedLocal > 0) parts.push(`${money(S, stillOwedLocal)} still owed and written off`);
  const msg = `${reason} ${parts.join(', ')} (modelled). The spare room is yours again; the lodger netted you ${money(S, rec.totalNetLocal)} over ${rec.monthsLodged} month${rec.monthsLodged === 1 ? '' : 's'}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, returnedLocal, arrearsLocal, damageLocal, stillOwedLocal };
}
export function endLodger(S) {
  const h = ensureHomeLeisure(S);
  const rec = h.lodger;
  if (!rec) return { ok: false, msg: 'No lodger lives in your spare room.' };
  const p = homeLeisureProfile(S.country);
  return settleLodgerEnd(S,
    `You gave ${rec.name} the modelled ${weeksWord(p.lodger.noticeWeeks)} notice and the lodger arrangement at ${rec.homeName} ended.`);
}
export function lodgerWords(S, rec) {
  const p = homeLeisureProfile(S.country);
  const allowanceLocal = era(S, lodgerAllowance2026(S.country, S.year));
  return `${rec.name} lodges in your spare room at ${rec.homeName} (modelled): ${money(S, rec.rentLocal)} a month, ${money(S, rec.depositLocal)} deposit held${num(rec.arrearsLocal) > 0 ? `, ${money(S, rec.arrearsLocal)} of rent in arrears` : ''}, ${weeksWord(p.lodger.noticeWeeks)} notice either way${allowanceLocal > 0 ? `, first ${money(S, allowanceLocal)} a year tax-free (modelled rent-a-room allowance)` : ', no tax-free allowance modelled here'}.`;
}

/* ================= Allotment / community garden =================
 * A plot you rent from the council or association, after a
 * waitlist where one is real. Produce is capped at a modelled
 * household value, seeds cost money, and an uncultivated plot is
 * warned then taken back. No dwelling, no selling the produce
 * where allotment rules forbid it: the words say so. */
export function allotmentQuote(S) {
  const h = ensureHomeLeisure(S);
  const a = homeLeisureProfile(S.country).allot;
  if (a.system === 'none') {
    return { ok: false, modelled: true,
      words: `No allotment or community-garden system is modelled in ${countryName(S)} (modelled), so there is no plot to apply for.` };
  }
  if (h.allotment) return { ok: false, modelled: true, words: 'You already hold or wait for a plot (modelled). One plot at a time.' };
  const rentLocal = era(S, a.rent);
  const produceCapLocal = era(S, a.produceCap);
  const seedsLocal = era(S, a.seeds);
  const words = `${a.system === 'allotment' ? 'An allotment' : 'A community garden'} plot in ${countryName(S)} (modelled): about ${a.plotM2} m², rent ${money(S, rentLocal)} a year, a waitlist of up to ${yearsWord(a.waitMax)}, seeds about ${money(S, seedsLocal)} a year, and a harvest worth at most ${money(S, produceCapLocal)} a year in food you do not buy. The plot must be cultivated: an untended year brings a warning, a second brings eviction. Nobody may live on it${a.system === 'allotment' ? ' and the produce is for your household, not for sale' : ''} (modelled rules).`;
  return { ok: true, system: a.system, rentLocal, produceCapLocal, seedsLocal,
    waitMax: a.waitMax, plotM2: a.plotM2, modelled: true, words };
}
export function applyAllotment(S) {
  const h = ensureHomeLeisure(S);
  const q = allotmentQuote(S);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const waitYears = hashSeed(`${S.country}:allotment-wait:${absIdx(S)}`) % (q.waitMax + 1);
  if (waitYears > 0) {
    h.allotment = { status: 'waiting', waitYearsLeft: waitYears, appliedAbs: absIdx(S),
      rentLocal: q.rentLocal, rentChargedYear: 0, tendedYear: 0, harvestedYear: 0,
      warnings: 0, plotM2: q.plotM2, modelled: true };
    const msg = `You joined the waitlist for ${q.system === 'allotment' ? 'an allotment' : 'a community garden'} plot (modelled): about ${yearsWord(waitYears)} to wait. Nothing is charged while you wait.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, waiting: true, waitYears, msg, quote: q };
  }
  if ((Number(S.money.cash) || 0) < q.rentLocal) return { ...cashRefusal(S, 'The first year of plot rent', q.rentLocal), quote: q };
  walletMove(S, -q.rentLocal, 'Allotment plot rent (modelled)', 'housing');
  h.allotment = { status: 'plot', waitYearsLeft: 0, appliedAbs: absIdx(S),
    rentLocal: q.rentLocal, rentChargedYear: S.year, tendedYear: 0, harvestedYear: 0,
    warnings: 0, plotM2: q.plotM2, modelled: true };
  const msg = `A ${q.plotM2} m² ${q.system === 'allotment' ? 'allotment' : 'community garden'} plot is yours with no wait (modelled): first rent ${money(S, q.rentLocal)} paid. Tend it this year or the warnings start.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, waiting: false, waitYears: 0, msg, quote: q };
}
export function acceptAllotment(S) {
  const h = ensureHomeLeisure(S);
  const rec = h.allotment;
  if (!rec || rec.status !== 'offered') return { ok: false, msg: 'No plot has been offered to you.' };
  const rentLocal = era(S, homeLeisureProfile(S.country).allot.rent);
  if ((Number(S.money.cash) || 0) < rentLocal) return cashRefusal(S, 'The first year of plot rent', rentLocal);
  walletMove(S, -rentLocal, 'Allotment plot rent (modelled)', 'housing');
  rec.status = 'plot'; rec.rentLocal = rentLocal; rec.rentChargedYear = S.year;
  const msg = `You took the ${rec.plotM2} m² plot you waited for (modelled): first rent ${money(S, rentLocal)} paid. Tend it this year or the warnings start.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, rentLocal };
}
export function tendAllotment(S) {
  const rec = ensureHomeLeisure(S).allotment;
  if (!rec || rec.status !== 'plot') return { ok: false, msg: 'You hold no plot to tend.' };
  if (rec.tendedYear === S.year) return { ok: false, msg: 'You already tended the plot this year (modelled).' };
  const seedsLocal = era(S, homeLeisureProfile(S.country).allot.seeds);
  if ((Number(S.money.cash) || 0) < seedsLocal) return cashRefusal(S, 'Seeds and compost for the plot', seedsLocal);
  walletMove(S, -seedsLocal, 'Allotment seeds and compost (modelled)', 'housing');
  rec.tendedYear = S.year;
  vitalsMove(S, 'happiness', 2);
  const msg = `You dug, sowed and tended your ${rec.plotM2} m² plot for ${money(S, seedsLocal)} of seeds and compost (modelled). The harvest comes later this year.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, seedsLocal };
}
export function harvestAllotment(S) {
  const rec = ensureHomeLeisure(S).allotment;
  if (!rec || rec.status !== 'plot') return { ok: false, msg: 'You hold no plot to harvest.' };
  if (rec.tendedYear !== S.year) return { ok: false, msg: 'Nothing was sown on the plot this year, so there is no harvest (modelled). Tend it first.' };
  if (rec.harvestedYear === S.year) return { ok: false, msg: 'You already took this year\'s harvest from the plot (modelled: one harvest a year).' };
  const capLocal = era(S, homeLeisureProfile(S.country).allot.produceCap);
  const share = 0.6 + (hashSeed(`allotment-harvest:${S.year}`) % 41) / 100;
  const produceLocal = Math.min(capLocal, round(capLocal * share));
  rec.harvestedYear = S.year;
  walletMove(S, produceLocal, 'Allotment harvest, food not bought (modelled)', 'housing');
  vitalsMove(S, 'happiness', 2);
  const msg = `Harvest from your ${rec.plotM2} m² plot (modelled): ${money(S, produceLocal)} of food you did not have to buy, under the ${money(S, capLocal)} yearly cap. It is household food, not stock for sale.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, produceLocal, capLocal };
}
export function giveUpAllotment(S) {
  const h = ensureHomeLeisure(S);
  const rec = h.allotment;
  if (!rec) return { ok: false, msg: 'You hold no plot and wait for none.' };
  h.allotment = null;
  const msg = rec.status === 'plot'
    ? `You gave up your ${rec.plotM2} m² plot (modelled). The rent already paid does not come back, and the next person on the waitlist takes it.`
    : 'You left the plot waitlist (modelled). Nothing was charged while you waited.';
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}
export function allotmentWords(S, rec) {
  if (rec.status === 'waiting') return `You are on the plot waitlist (modelled): about ${yearsWord(Math.max(1, rec.waitYearsLeft))} still to wait, nothing charged meanwhile.`;
  if (rec.status === 'offered') return `A ${rec.plotM2} m² plot has been offered to you (modelled): first rent ${money(S, era(S, homeLeisureProfile(S.country).allot.rent))} to take it.`;
  return `Your ${rec.plotM2} m² plot (modelled): rent ${money(S, rec.rentLocal)} a year, ${rec.tendedYear === S.year ? 'tended this year' : 'not yet tended this year'}${rec.warnings > 0 ? `, ${rec.warnings} cultivation warning${rec.warnings === 1 ? '' : 's'} standing` : ''}. An untended year brings a warning; a second brings eviction.`;
}

/* ================= Houseboat / caravan leisure home =================
 * Bought for holidays, charged every year whether used or not,
 * and worth less every year. The plain truth in every quote: a
 * leisure mooring or pitch is not a main home, so this never
 * replaces the home you live in. */
export function leisureHomeQuote(S, kind = 'boat') {
  const h = ensureHomeLeisure(S);
  const l = homeLeisureProfile(S.country).leisure;
  const label = kind === 'boat' ? 'houseboat' : 'caravan';
  if (l[kind] === 'none') {
    return { ok: false, kind, modelled: true,
      words: `No ${label} leisure-home market is modelled in ${countryName(S)} (modelled), so there is none to buy.` };
  }
  if (h.leisureHome) return { ok: false, kind, modelled: true, words: `You already own a ${h.leisureHome.kind === 'boat' ? 'houseboat' : 'caravan'} leisure home (modelled). Sell it before buying another.` };
  const priceLocal = era(S, kind === 'boat' ? l.boatPrice : l.caravanPrice);
  const pitchLocal = era(S, kind === 'boat' ? l.mooring : l.pitch);
  const licenceLocal = era(S, l.licence);
  const winteriseLocal = era(S, l.winterise);
  const annualLocal = pitchLocal + licenceLocal + winteriseLocal;
  const words = `A ${label} leisure home in ${countryName(S)} costs ${money(S, priceLocal)} (modelled), then ${money(S, annualLocal)} every year whether you use it or not: ${money(S, pitchLocal)} ${kind === 'boat' ? 'mooring' : 'pitch'} fees, ${money(S, licenceLocal)} licence and ${money(S, winteriseLocal)} winterisation. It loses about ${pctWord(l.deprPct)} of its value a year (modelled depreciation). A leisure ${kind === 'boat' ? 'mooring' : 'pitch'} is not a main home (modelled truth): you cannot simply live there year-round, so this sits beside the home you live in, never instead of it.`;
  return { ok: true, kind, priceLocal, pitchLocal, licenceLocal, winteriseLocal,
    annualLocal, deprPct: l.deprPct, modelled: true, words };
}
export function buyLeisureHome(S, kind = 'boat') {
  const h = ensureHomeLeisure(S);
  const q = leisureHomeQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.priceLocal) return { ...cashRefusal(S, `The ${kind === 'boat' ? 'houseboat' : 'caravan'}`, q.priceLocal), quote: q };
  walletMove(S, -q.priceLocal, `${kind === 'boat' ? 'Houseboat' : 'Caravan'} leisure home purchase (modelled)`, 'housing');
  h.leisureHome = { kind, country: S.country, boughtYear: S.year,
    priceLocal: q.priceLocal, valueLocal: q.priceLocal, arrearsLocal: 0,
    feesChargedYear: S.year, usedYear: 0, modelled: true };
  const msg = `Bought a ${kind === 'boat' ? 'houseboat' : 'caravan'} leisure home for ${money(S, q.priceLocal)} (modelled). Yearly fees of about ${money(S, q.annualLocal)} start next January, and it is a holiday place, not your main home.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: h.leisureHome };
}
export function leisureHomeFees(S, rec) {
  const l = homeLeisureProfile(rec.country || S.country).leisure;
  const pitchLocal = era(S, rec.kind === 'boat' ? l.mooring : l.pitch);
  const licenceLocal = era(S, l.licence);
  const winteriseLocal = era(S, l.winterise);
  return { pitchLocal, licenceLocal, winteriseLocal,
    annualLocal: pitchLocal + licenceLocal + winteriseLocal, deprPct: l.deprPct };
}
export function leisureHomeWords(S, rec) {
  const f = leisureHomeFees(S, rec);
  const label = rec.kind === 'boat' ? 'houseboat' : 'caravan';
  return `Your ${label} leisure home (modelled): bought in ${rec.boughtYear} for ${money(S, rec.priceLocal)}, worth about ${money(S, rec.valueLocal)} now, fees ${money(S, f.annualLocal)} a year (${money(S, f.pitchLocal)} ${rec.kind === 'boat' ? 'mooring' : 'pitch'}, ${money(S, f.licenceLocal)} licence, ${money(S, f.winteriseLocal)} winterisation)${num(rec.arrearsLocal) > 0 ? `, ${money(S, rec.arrearsLocal)} of fees in arrears` : ''}. A leisure ${rec.kind === 'boat' ? 'mooring' : 'pitch'} is not a main home.`;
}
export function useLeisureHome(S) {
  const rec = ensureHomeLeisure(S).leisureHome;
  if (!rec) return { ok: false, msg: 'You own no houseboat or caravan leisure home.' };
  if (rec.usedYear === S.year) return { ok: false, msg: 'You already took your leisure-home holiday this year (modelled).' };
  rec.usedYear = S.year;
  vitalsMove(S, 'happiness', 4);
  const msg = `A holiday week in your ${rec.kind === 'boat' ? 'houseboat' : 'caravan'} (modelled). The yearly fees already charged are what it cost; the week itself was free.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}
export function sellLeisureHome(S) {
  const h = ensureHomeLeisure(S);
  const rec = h.leisureHome;
  if (!rec) return { ok: false, msg: 'You own no houseboat or caravan leisure home to sell.' };
  const grossLocal = round(rec.valueLocal * 0.9);
  const arrearsLocal = round(rec.arrearsLocal);
  const netLocal = grossLocal - arrearsLocal;
  if (netLocal < 0 && (Number(S.money.cash) || 0) < -netLocal) {
    return { ok: false, msg: `Selling the ${rec.kind === 'boat' ? 'houseboat' : 'caravan'} fetches ${money(S, grossLocal)} against ${money(S, arrearsLocal)} of fee arrears, so ${money(S, -netLocal)} would still be owed and you hold ${money(S, S.money.cash)} in cash. Nothing was sold.` };
  }
  if (netLocal !== 0) walletMove(S, netLocal, `${rec.kind === 'boat' ? 'Houseboat' : 'Caravan'} leisure home sale (modelled)`, 'housing');
  h.leisureHome = null;
  const msg = `Sold your ${rec.kind === 'boat' ? 'houseboat' : 'caravan'} leisure home for ${money(S, grossLocal)} (modelled: 90% of its ${money(S, rec.valueLocal)} value)${arrearsLocal > 0 ? `, cleared ${money(S, arrearsLocal)} of fee arrears out of it, and ${netLocal >= 0 ? `${money(S, netLocal)} came to you` : `paid ${money(S, -netLocal)} more to be clear of it`}` : ''}. You paid ${money(S, rec.priceLocal)} in ${rec.boughtYear}; the yearly fees have ended.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, grossLocal, netLocal };
}

/* What these holdings are worth to net worth and the estate: a
   timeshare at its resale figure less arrears, a leisure home at
   its depreciated value less arrears, a lodger's deposit as money
   held for someone else. schema.js reads this and never reprices. */
export function homeLeisureNetWorth(S) {
  const h = S?.homeLeisure;
  if (!h || typeof h !== 'object') return { timeshareLocal: 0, leisureLocal: 0, lodgerDepositLocal: 0 };
  const timeshareLocal = (Array.isArray(h.timeshares) ? h.timeshares : [])
    .reduce((n, t) => n + timeshareResaleLocal(S, t) - round(t.arrearsLocal), 0);
  const leisureLocal = h.leisureHome
    ? round(h.leisureHome.valueLocal) - round(h.leisureHome.arrearsLocal) : 0;
  const lodgerDepositLocal = h.lodger ? round(h.lodger.depositLocal) : 0;
  return { timeshareLocal, leisureLocal, lodgerDepositLocal };
}

/* Monthly tick, after the settlement's wallet moves. January
   carries the yearly charges (maintenance rising 4%, licence
   renewal, plot rent and cultivation warnings, leisure-home fees
   and depreciation); every month carries guest money and lodger
   rent. A charge cash cannot cover goes into arrears with a
   journal line, never silently out of an empty account. The tick
   is deduped by month, so a settlement run twice charges once. */
export function tickHomeLeisureAfterSettlement(S) {
  if (!S || !adult(S)) return;
  const h = ensureHomeLeisure(S);
  const idx = absIdx(S);
  if (h.lastTickAbs === idx) return;
  h.lastTickAbs = idx;
  const january = S.month === 1;
  const payOrArrears = (rec, amount, label, arrearsWords) => {
    if (amount <= 0) return true;
    if ((Number(S.money.cash) || 0) >= amount) {
      walletMove(S, -amount, label, 'housing');
      return true;
    }
    rec.arrearsLocal = round(rec.arrearsLocal) + amount;
    recordJournal(S, arrearsWords(amount, rec.arrearsLocal), 'housing');
    return false;
  };

  /* Timeshares: term expiry, then maintenance up 4% and charged. */
  if (january) {
    for (const rec of [...h.timeshares]) {
      if (rec.termEndYear && S.year > rec.termEndYear) {
        h.timeshares = h.timeshares.filter(t => t.id !== rec.id);
        recordJournal(S, `Your holiday-club right ran out at the end of ${rec.termEndYear} (modelled term). The week and the maintenance are finished; nothing comes back.`, 'housing');
        continue;
      }
      if (rec.maintChargedYear >= S.year) continue;
      const yearsRisen = S.year - rec.maintChargedYear;
      rec.maintLocal = round(rec.maintLocal * Math.pow(1.04, yearsRisen));
      rec.maintChargedYear = S.year;
      const paid = payOrArrears(rec, rec.maintLocal,
        'Holiday-club yearly maintenance (modelled)',
        (amount, total) => `You could not pay the ${money(S, amount)} holiday-club maintenance, so it went into arrears: ${money(S, total)} now stands (modelled). The week cannot be booked until it is cleared.`);
      if (paid) {
        recordJournal(S, `Holiday-club maintenance for ${S.year}: ${money(S, rec.maintLocal)} charged (modelled, up 4% on last year). Your week is there to use or exchange.`, 'housing');
      }
    }
  }

  /* Short-term let: licence renewal in January, guests monthly. */
  const stl = h.shortLet;
  if (stl) {
    const p = homeLeisureProfile(S.country);
    if (january && p.stl.licenceFrom > 0 && p.stl.licenceFrom !== 9999
        && S.year >= p.stl.licenceFrom && stl.licenceYear < S.year) {
      const feeLocal = era(S, p.stl.licenceFee);
      if ((Number(S.money.cash) || 0) >= feeLocal) {
        walletMove(S, -feeLocal, 'Short-let licence renewal (modelled)', 'housing');
        stl.licenceYear = S.year;
        recordJournal(S, `Short-let licence renewed for ${S.year}: ${money(S, feeLocal)} (modelled).`, 'housing');
      } else {
        stl.suspendedUntilAbs = Math.max(stl.suspendedUntilAbs || 0, idx + 2);
        recordJournal(S, `You could not pay the ${money(S, feeLocal)} short-let licence renewal, so guest bookings at ${stl.homeName} are suspended until it is paid (modelled).`, 'housing');
      }
    }
    if (stl.nightsYear !== S.year) { stl.nightsYear = S.year; stl.nightsThisYear = 0; }
    if (stl.suspendedUntilAbs > idx) {
      /* suspended: no guests, no money, the panel says why */
    } else {
      const q = shortLetMonthQuote(S, stl);
      if (q.nights > 0) {
        stl.nightsThisYear = num(stl.nightsThisYear) + q.nights;
        stl.monthsLet += 1;
        stl.totalNetLocal += q.netLocal;
        if (q.netLocal !== 0) walletMove(S, q.netLocal, 'Short-let guest money, net (modelled)', 'housing');
        recordJournal(S, `Short-let guests at ${stl.homeName}: ${nightsWord(q.nights)} at ${money(S, q.nightlyLocal)} made ${money(S, q.grossLocal)} gross, less ${money(S, q.platformLocal)} platform cut (${pctWord(q.platformPct)}), ${money(S, q.cleaningLocal)} cleaning, ${money(S, q.wearLocal)} wear and ${money(S, q.taxLocal)} tax (${pctWord(q.taxPct)}), so ${money(S, q.netLocal)} net (modelled).${q.nightCap > 0 ? ` ${stl.nightsThisYear} of ${nightsWord(q.nightCap)} used this year.` : ''}`, 'housing');
        if (q.nightCap > 0 && stl.nightsThisYear >= q.nightCap) {
          recordJournal(S, `The ${nightsWord(q.nightCap)} yearly cap on your short-term let at ${stl.homeName} is reached (modelled), so no more guests are booked this year.`, 'housing');
        }
        const complaintChance = q.nights >= 10 ? 25 : 10;
        if ((hashSeed(`${stl.homeId}:shortlet-complaint:${idx}`) % 100) < complaintChance) {
          stl.complaints += 1;
          vitalsMove(S, 'stress', 2);
          if (stl.complaints >= 3 && round(stl.fineDueLocal) <= 0) {
            const home = livedHome(S);
            stl.fineDueLocal = round((home?.monthlyRentLocal || era(S, p.lodger.roomRent) * 3) * 0.5);
            stl.suspendedUntilAbs = idx + 2;
            recordJournal(S, `Neighbours complained about your short-stay guests at ${stl.homeName} again. That is ${stl.complaints} complaints, so a ${money(S, stl.fineDueLocal)} fine stands and bookings are suspended for 2 months (modelled). Pay the fine or apologise and keep guests quiet.`, 'housing');
          } else {
            recordJournal(S, `A neighbour complained about your short-stay guests at ${stl.homeName}. That is ${stl.complaints} complaint${stl.complaints === 1 ? '' : 's'} standing (modelled); 3 bring a fine and a suspension.`, 'housing');
          }
        }
      }
    }
  }

  /* Lodger: rent monthly, tax withheld over the allowance,
     arrears chased, a January chance they move on. */
  const lodger = h.lodger;
  if (lodger) {
    const p = homeLeisureProfile(S.country);
    const allowanceMonthly = round(era(S, lodgerAllowance2026(S.country, S.year)) / 12);
    const taxLocal = round(Math.max(0, lodger.rentLocal - allowanceMonthly) * p.stl.taxPct);
    if (january && lodger.monthsLodged >= 6
        && (hashSeed(`${lodger.name}:lodger-leaves:${S.year}`) % 100) < 20) {
      settleLodgerEnd(S, `${lodger.name} gave notice and moved out of your spare room at ${lodger.homeName}.`);
    } else if (num(lodger.arrearsLocal) > 0) {
      if ((hashSeed(`${lodger.name}:lodger-arrears:${idx}`) % 100) < 70) {
        const dueLocal = lodger.rentLocal + round(lodger.arrearsLocal);
        const netLocal = dueLocal - taxLocal;
        walletMove(S, netLocal, `Lodger rent and arrears, net of tax, ${lodger.name} (modelled)`, 'housing');
        lodger.totalNetLocal += netLocal;
        lodger.monthsLodged += 1;
        const arrearsLocal = round(lodger.arrearsLocal);
        lodger.arrearsLocal = 0;
        recordJournal(S, `${lodger.name} caught up: ${money(S, lodger.rentLocal)} rent plus ${money(S, arrearsLocal)} of arrears, less ${money(S, taxLocal)} tax, so ${money(S, netLocal)} net (modelled).`, 'housing');
      } else {
        settleLodgerEnd(S, `${lodger.name} left your spare room at ${lodger.homeName} owing rent.`);
      }
    } else if ((hashSeed(`${lodger.name}:lodger-late:${idx}`) % 100) < 8) {
      lodger.arrearsLocal = lodger.rentLocal;
      lodger.monthsLodged += 1;
      recordJournal(S, `${lodger.name} could not pay this month's ${money(S, lodger.rentLocal)} lodger rent, so it stands in arrears against the ${money(S, lodger.depositLocal)} deposit (modelled).`, 'housing');
    } else {
      const netLocal = lodger.rentLocal - taxLocal;
      walletMove(S, netLocal, `Lodger rent, net of tax, ${lodger.name} (modelled)`, 'housing');
      lodger.totalNetLocal += netLocal;
      lodger.monthsLodged += 1;
      if (january) {
        recordJournal(S, `Lodger rent at ${lodger.homeName}: ${money(S, lodger.rentLocal)} a month less ${money(S, taxLocal)} tax, so ${money(S, netLocal)} net (modelled${allowanceMonthly > 0 ? `, after the ${money(S, allowanceMonthly * 12)} yearly tax-free allowance` : ', no tax-free allowance modelled here'}).`, 'housing');
      }
    }
  }

  /* Allotment: waitlist counts down each January; plot rent,
     cultivation warnings and eviction with it. */
  const allot = h.allotment;
  if (allot && january) {
    if (allot.status === 'waiting') {
      allot.waitYearsLeft -= 1;
      if (allot.waitYearsLeft <= 0) {
        allot.status = 'offered';
        recordJournal(S, `A ${allot.plotM2} m² plot has come up for you after the wait (modelled). Take it from the Real Estate tab and pay the first rent, or leave it for the next person.`, 'housing');
      }
    } else if (allot.status === 'plot' && allot.rentChargedYear < S.year) {
      if (allot.tendedYear < S.year - 1) {
        allot.warnings += 1;
        if (allot.warnings >= 2) {
          h.allotment = null;
          recordJournal(S, `Your ${allot.plotM2} m² plot stood uncultivated through a second year, so the association took it back (modelled eviction). No more rent is charged.`, 'housing');
        } else {
          recordJournal(S, `Your ${allot.plotM2} m² plot stood uncultivated last year: that is warning ${allot.warnings} (modelled). Tend it this year or it is taken back.`, 'housing');
        }
      }
      if (h.allotment && allot.rentChargedYear < S.year) {
        allot.rentLocal = era(S, homeLeisureProfile(S.country).allot.rent);
        allot.rentChargedYear = S.year;
        if ((Number(S.money.cash) || 0) >= allot.rentLocal) {
          walletMove(S, -allot.rentLocal, 'Allotment plot rent (modelled)', 'housing');
          recordJournal(S, `Plot rent for ${S.year}: ${money(S, allot.rentLocal)} charged (modelled). Tend the plot this year and the harvest is yours.`, 'housing');
        } else {
          allot.warnings += 1;
          recordJournal(S, `You could not pay the ${money(S, allot.rentLocal)} plot rent for ${S.year}, so a warning stands on the plot (modelled): ${allot.warnings} in all.`, 'housing');
          if (allot.warnings >= 2) {
            h.allotment = null;
            recordJournal(S, `With 2 warnings standing, the association took your ${allot.plotM2} m² plot back (modelled eviction).`, 'housing');
          }
        }
      }
    }
  }

  /* Leisure home: yearly fees itemised, value depreciates. */
  const leisure = h.leisureHome;
  if (leisure && january && leisure.feesChargedYear < S.year) {
    const yearsGone = S.year - leisure.feesChargedYear;
    const f = leisureHomeFees(S, leisure);
    leisure.valueLocal = Math.max(1, round(leisure.valueLocal * Math.pow(1 - f.deprPct, yearsGone)));
    leisure.feesChargedYear = S.year;
    const label = leisure.kind === 'boat' ? 'houseboat' : 'caravan';
    const paid = payOrArrears(leisure, f.annualLocal,
      `${label[0].toUpperCase()}${label.slice(1)} yearly fees (modelled)`,
      (amount, total) => `You could not pay the ${money(S, amount)} yearly ${label} fees, so they went into arrears: ${money(S, total)} now stands (modelled), taken from the price if you sell.`);
    if (paid) {
      recordJournal(S, `Yearly ${label} fees for ${S.year}: ${money(S, f.annualLocal)} charged (modelled: ${money(S, f.pitchLocal)} ${leisure.kind === 'boat' ? 'mooring' : 'pitch'}, ${money(S, f.licenceLocal)} licence, ${money(S, f.winteriseLocal)} winterisation). The ${label} is worth about ${money(S, leisure.valueLocal)} now.`, 'housing');
    }
  }
}

export function homeLeisureAction(S, kind, id, arg) {
  switch (kind) {
    case 'ts-buy': return buyTimeshare(S);
    case 'ts-cancel': return cancelTimeshareCoolingOff(S, id);
    case 'ts-use': return useTimeshareWeek(S, id, false);
    case 'ts-exchange': return useTimeshareWeek(S, id, true);
    case 'ts-resale': return exitTimeshare(S, id, 'resale');
    case 'ts-surrender': return exitTimeshare(S, id, 'surrender');
    case 'ts-exit-firm': return exitTimeshare(S, id, 'exit-firm');
    case 'ts-arrears': return payTimeshareArrears(S, id);
    case 'stl-start': return startShortLet(S, arg === 'whole' ? 'whole' : 'room');
    case 'stl-stop': return stopShortLet(S);
    case 'stl-apologise': return shortLetComplaintAction(S, 'apologise');
    case 'stl-pay-fine': return shortLetComplaintAction(S, 'pay-fine');
    case 'lodger-take': return takeLodger(S);
    case 'lodger-end': return endLodger(S);
    case 'allot-apply': return applyAllotment(S);
    case 'allot-accept': return acceptAllotment(S);
    case 'allot-tend': return tendAllotment(S);
    case 'allot-harvest': return harvestAllotment(S);
    case 'allot-give-up': return giveUpAllotment(S);
    case 'leisure-buy': return buyLeisureHome(S, arg === 'caravan' ? 'caravan' : 'boat');
    case 'leisure-use': return useLeisureHome(S);
    case 'leisure-sell': return sellLeisureHome(S);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}

/* Real Estate panel: each system with its quote and its buttons,
   reachable whether or not anything is owned yet. Each fact once;
   a country with no system says so in one line. */
export function renderHomeLeisureHtml(S, esc) {
  if (!S || !adult(S)) return '';
  const h = ensureHomeLeisure(S);
  const btn = (kind, label, id = '', arg = '') =>
    `<button class="btn btn-sm" data-action="home-leisure" data-kind="${kind}"${id ? ` data-id="${esc(id)}"` : ''}${arg ? ` data-arg="${arg}"` : ''}>${esc(label)}</button>`;
  const section = (title, lines, buttons) =>
    `<div class="ui-mb-2"><strong>${esc(title)}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`;
  const blocks = [];

  /* Timeshare */
  {
    const lines = []; const buttons = [];
    for (const rec of h.timeshares) {
      lines.push(timeshareWords(S, rec));
      if (rec.coolingDays > 0 && absIdx(S) <= rec.boughtAbs) {
        buttons.push(btn('ts-cancel', `Cancel in cooling-off · ${money(S, rec.priceLocal)} back`, rec.id));
      }
      buttons.push(btn('ts-use', 'Use your week this year', rec.id));
      const exchangeLocal = era(S, homeLeisureProfile(rec.country || S.country).ts.exchange);
      buttons.push(btn('ts-exchange', `Exchange your week · ${money(S, exchangeLocal)} fee (modelled)`, rec.id));
      const resale = timeshareExitQuote(S, rec.id, 'resale');
      lines.push(resale.words);
      buttons.push(btn('ts-resale', `Sell the week · ${money(S, resale.resaleLocal)} (modelled)`, rec.id));
      const surrender = timeshareExitQuote(S, rec.id, 'surrender');
      lines.push(surrender.words);
      buttons.push(btn('ts-surrender', `Surrender the week · ${money(S, surrender.totalLocal)} (modelled)`, rec.id));
      const exitFirm = timeshareExitQuote(S, rec.id, 'exit-firm');
      lines.push(exitFirm.words);
      buttons.push(btn('ts-exit-firm', `Pay an exit firm · ${money(S, exitFirm.feeLocal)} upfront (modelled)`, rec.id));
      if (num(rec.arrearsLocal) > 0) buttons.push(btn('ts-arrears', `Clear maintenance arrears · ${money(S, rec.arrearsLocal)}`, rec.id));
    }
    const q = timeshareQuote(S);
    lines.push(q.words);
    if (q.ok) buttons.push(btn('ts-buy', `Buy a holiday-club week · ${money(S, q.priceLocal)} (modelled)`));
    blocks.push(section('Holiday club (timeshare)', lines, buttons));
  }

  /* Short-term let + lodger share the spare room, so they share a
     section and the conflict is said where the choice is. */
  {
    const lines = []; const buttons = [];
    if (h.shortLet) {
      lines.push(shortLetWords(S, h.shortLet));
      if (h.shortLet.complaints > 0) buttons.push(btn('stl-apologise', 'Apologise to the neighbours'));
      if (num(h.shortLet.fineDueLocal) > 0) buttons.push(btn('stl-pay-fine', `Pay the neighbour fine · ${money(S, h.shortLet.fineDueLocal)}`));
      buttons.push(btn('stl-stop', 'Stop short-letting'));
    } else {
      for (const mode of ['room', 'whole']) {
        const q = shortLetQuote(S, mode);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('stl-start',
          mode === 'room' ? `Short-let your spare room · ${money(S, q.upfrontLocal)} upfront (modelled)`
            : `Short-let the whole home while away · ${money(S, q.upfrontLocal)} upfront (modelled)`, '', mode));
        if (!q.ok) break;
      }
    }
    if (h.lodger) {
      lines.push(lodgerWords(S, h.lodger));
      buttons.push(btn('lodger-end', `Give ${h.lodger.name} notice and end the lodger arrangement`));
    } else {
      const q = lodgerQuote(S);
      lines.push(q.words);
      if (q.ok) buttons.push(btn('lodger-take', `Take a lodger · ${money(S, q.rentLocal)} a month (modelled)`));
    }
    blocks.push(section('Spare room: short stays or a lodger', lines, buttons));
  }

  /* Allotment */
  {
    const lines = []; const buttons = [];
    if (h.allotment) {
      lines.push(allotmentWords(S, h.allotment));
      if (h.allotment.status === 'offered') {
        buttons.push(btn('allot-accept', `Take the plot · ${money(S, era(S, homeLeisureProfile(S.country).allot.rent))} first rent (modelled)`));
      }
      if (h.allotment.status === 'plot') {
        buttons.push(btn('allot-tend', `Tend the plot · ${money(S, era(S, homeLeisureProfile(S.country).allot.seeds))} seeds (modelled)`));
        buttons.push(btn('allot-harvest', 'Take the harvest'));
      }
      buttons.push(btn('allot-give-up', h.allotment.status === 'plot' ? 'Give up the plot' : 'Leave the waitlist'));
    } else {
      const q = allotmentQuote(S);
      lines.push(q.words);
      if (q.ok) buttons.push(btn('allot-apply', 'Apply for a plot'));
    }
    blocks.push(section('Allotment / community garden', lines, buttons));
  }

  /* Leisure home */
  {
    const lines = []; const buttons = [];
    if (h.leisureHome) {
      lines.push(leisureHomeWords(S, h.leisureHome));
      buttons.push(btn('leisure-use', 'Take a leisure-home holiday'));
      const grossLocal = round(h.leisureHome.valueLocal * 0.9);
      buttons.push(btn('leisure-sell', `Sell it · ${money(S, grossLocal)} (modelled)`));
    } else {
      for (const kind of ['boat', 'caravan']) {
        const q = leisureHomeQuote(S, kind);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('leisure-buy',
          `Buy a ${kind === 'boat' ? 'houseboat' : 'caravan'} · ${money(S, q.priceLocal)} (modelled)`, '', kind));
      }
    }
    blocks.push(section('Houseboat / caravan leisure home', lines, buttons));
  }

  /* Folded behind a head counting the choices inside, so My Home
     opens short (fold-home-shop); every choice stays rendered. */
  const choices = blocks.join('').match(/<button/g)?.length || 0;
  return `<details class="card"><summary><strong>Holiday club, spare room and leisure home</strong> (${choices} choice${choices === 1 ? '' : 's'}, modelled figures)</summary>${blocks.join('')}</details>`;
}
