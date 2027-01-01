/* Weak35-A — luxury ownership / rich money sinks: ONE owner.
 *
 * Before (measured on weak34 dc8f3366, grep-verified): yacht
 * in 3 files, private jet in 1, racehorse in 0, art collection
 * in 2, watch collection in 0. A rich life ended with tens of
 * millions and no decision needing it; wealth's carrying costs
 * were only the moneySinks lines, and nothing a rich player
 * could buy ever billed them again.
 *
 * Now, extending those owners and duplicating none: a yacht
 * in four size tiers, a private jet owned outright, a
 * fractional share (from 1986, the NetJets era), prepaid
 * charter hours (from 1965, before fractional existed), a
 * racehorse outright or a syndicate share, art pieces, watch
 * pieces and a wine cellar. Each carries a purchase price
 * with a named modelled purchase tax, monthly upkeep locked
 * at purchase (crew, mooring or hangar, insurance,
 * maintenance, storage, training), depreciation on a stated
 * curve or hashed yearly drift, resale with a spread and a
 * wait, and a named line in net worth and the estate, so it
 * is never silent cash. Charter-out income is bounded below
 * upkeep by construction and racehorse prize money is skewed
 * so most horses lose: neither is a money printer, and the
 * test measures both over seeds. Banks do not lend against
 * these here; the quote says cash only in plain words.
 *
 * Money rules, the same as every weak slice: quote = charge
 * to the unit, the monthly tick charges exactly the quoted
 * upkeep, every figure labelled modelled where printed, era
 * gates and country locks named in the words, outcomes hashed
 * from the record and the date, never the life's seeded
 * stream. Unpaid upkeep becomes arrears named on the asset
 * and netted in net worth; arrears past half the value force
 * a sale. Insurance sits inside upkeep; an incident charges
 * the deductible and the insurer carries the rest, named. */
import { ensureExtendedState, recordJournal, walletMove, moveBalance, nextId } from '../core/schema.js';
import { formatMoney, getCountry, countryNameInSentence } from '../data/countries.js';
import { convertCurrency, priceFactor } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import {
  LUXURY_TIERS, LUXURY_TIER_BY_ID, LUXURY_KIND_WORD, LUXURY_COUNTRY_LOCK,
  luxuryTaxRule, ensureLuxuryRecord
} from '../data/luxuryOwnershipData.js';

export { LUXURY_TIERS, ensureLuxuryRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const pctWord = r => `${Math.round(r * 1000) / 10}%`;
const aPct = r => { const w = pctWord(r); return `${/^(8|11|18)/.test(w) ? 'an' : 'a'} ${w}`; };
const adult = S => (Number(S.player?.age) || 0) >= 18;
export const ensureLuxury = S => ensureLuxuryRecord(S);
const tierOf = a => LUXURY_TIER_BY_ID[a.tierId];
const hashFrac = key => (hashSeed(key) % 100000) / 100000;

/* Catalogue price in the player's money: a globally traded
   good, deflated by the US price index to the year and
   converted at the market rate. Never cost-of-living scaled:
   a yacht in Egypt is not cheap because rent is. */
export function luxuryPriceLocal(S, tier) {
  const usdEra = tier.priceUsd2026 * priceFactor('usa', S.year);
  return Math.max(1, round(convertCurrency(usdEra, 'usa', S.country, S.year)));
}

/* What an owned asset is worth today, in the player's money,
   before arrears. Curve kinds read the stated curve off the
   price paid; drift kinds carry their stored value; charter
   hours are worth the hours left at the locked hourly rate. */
export function luxuryValueLocal(S, a) {
  const tier = tierOf(a);
  if (!tier) return 0;
  if (tier.kind === 'charter') return round(num(a.hoursLeft) * num(a.hourlyLocal));
  if (tier.driftLo != null) return round(num(a.valueLocal));
  const ageMonths = a.boughtAbs == null ? 0 : Math.max(0, absIdx(S) - a.boughtAbs);
  let factor;
  if (tier.kind === 'horse') {
    factor = ageMonths < 12 ? 1 : ageMonths < 36 ? 0.85 : ageMonths < 60 ? 0.5 : 0.08;
  } else {
    factor = Math.max(tier.floor, tier.instant * Math.pow(tier.yearly, ageMonths / 12));
    if (a.charterOut || a.charterMonths > 0)
      factor *= Math.pow(0.99, Math.floor(num(a.charterMonths) / 12));
  }
  return round(num(a.priceLocal) * factor);
}
export const luxuryNetLocal = (S, a) => luxuryValueLocal(S, a) - round(num(a.arrearsLocal));

/* One month of upkeep for an owned asset: the figure locked
   at purchase (a retired horse at 40% of its racing upkeep),
   so the quote and the tick can never drift apart. */
export function luxuryUpkeepLocal(S, a) {
  return round(num(a.upkeepMonthlyLocal));
}

export function luxuryBuyQuote(S, tierId) {
  const tier = LUXURY_TIER_BY_ID[tierId];
  const q = { ok: false, tier, lock: '', modelled: true };
  if (!tier) { q.lock = 'That is not a luxury asset on the list (modelled). Nothing is charged.'; return q; }
  if (!adult(S)) { q.lock = 'Luxury ownership in your own name opens at 18.'; return q; }
  const countryLock = LUXURY_COUNTRY_LOCK[S.country]?.[tier.kind];
  if (countryLock) { q.lock = `${countryLock} Nothing is charged.`; return q; }
  if (S.year < tier.from) {
    q.lock = tier.kind === 'fraction'
      ? `A fractional jet share does not exist yet in ${S.year} (modelled from ${tier.from}, the NetJets era): before it, a private jet is owned whole or chartered by the hour. Nothing is charged.`
      : tier.kind === 'charter'
        ? `Charter hours on a private jet are not sold yet in ${S.year} (modelled from ${tier.from}): business jets themselves are new. Nothing is charged.`
        : `The ${tier.name} is not sold yet in ${S.year} (modelled from ${tier.from}). Nothing is charged.`;
    return q;
  }
  q.priceLocal = luxuryPriceLocal(S, tier);
  const tax = luxuryTaxRule(S.country, S.year);
  q.taxName = tax.name; q.taxRate = tax.rate;
  q.taxLocal = round(q.priceLocal * tax.rate);
  q.totalLocal = q.priceLocal + q.taxLocal;
  q.upkeepMonthlyLocal = round(q.priceLocal * tier.upkeepPct / 12);
  q.valueOnDayOneLocal = tier.kind === 'charter' ? q.priceLocal
    : tier.driftLo != null || tier.kind === 'horse' ? q.priceLocal
    : round(q.priceLocal * tier.instant);
  q.ok = true;
  const upkeepWords = tier.kind === 'charter'
    ? `The ${tier.hours} hours are prepaid, cost nothing monthly, and expire unused after ${monthsWord(tier.expiryMonths)}; each flight uses 5 hours`
    : `Upkeep is exactly ${money(S, q.upkeepMonthlyLocal)} a month for ${tier.upkeepParts}, locked at purchase and charged monthly`;
  const valueWords = tier.kind === 'charter' ? ''
    : tier.driftLo != null
      ? ` Its value drifts with the market, modelled between ${pctWord(tier.driftLo)} and +${pctWord(tier.driftHi)} a year, and selling waits ${tier.delayLo} to ${tier.delayHi} months and gives up ${aPct(tier.spread)} spread.`
      : tier.kind === 'horse'
        ? ` A racing career runs about 5 years; after it the horse is retired, upkeep falls to 40% and prize money stops. Prize money is skewed: most months pay nothing and most horses lose money overall. Selling waits ${tier.delayLo} to ${tier.delayHi} months and gives up ${aPct(tier.spread)} spread.`
        : ` It is worth about ${money(S, q.valueOnDayOneLocal)} the day you buy it and less every year after (modelled curve, floor ${pctWord(tier.floor)} of the price). Selling waits ${tier.delayLo} to ${tier.delayHi} months and gives up ${aPct(tier.spread)} spread.${tier.charterCap > 0 ? ` You may charter it out, but charter income is modelled below upkeep: it softens the bill, it never pays for the asset.` : ' A fractional share cannot be chartered out; the operator\'s rules are the price of the smaller cheque.'}`;
  q.line = `Buy the ${tier.name} in ${countryNameInSentence(S.country)} (modelled): price exactly ${money(S, q.priceLocal)} plus modelled ${q.taxName} of exactly ${money(S, q.taxLocal)} (${pctWord(q.taxRate)}), ${money(S, q.totalLocal)} in all, charged now in cash. Banks do not lend against this here, so it is cash only and savings are not touched. ${upkeepWords}.${valueWords} It stands in your net worth and your estate by name at its value less any unpaid upkeep, never as silent cash.`;
  return q;
}

function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}

export function buyLuxury(S, tierId) {
  ensureExtendedState(S);
  const q = luxuryBuyQuote(S, tierId);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (num(S.money.cash) < q.totalLocal)
    return cashRefusal(S, `The ${q.tier.name}`, q.totalLocal);
  walletMove(S, -q.totalLocal, `Bought ${q.tier.name}, price and modelled ${q.taxName} (modelled)`, 'luxury');
  const lx = ensureLuxury(S);
  const a = {
    id: nextId(S, 'lux'), tierId: q.tier.id, kind: q.tier.kind, name: q.tier.name,
    country: S.country, boughtAbs: absIdx(S), boughtYear: S.year,
    priceLocal: q.priceLocal, taxLocal: q.taxLocal,
    valueLocal: q.valueOnDayOneLocal,
    upkeepMonthlyLocal: q.upkeepMonthlyLocal,
    baseUpkeepMonthlyLocal: q.upkeepMonthlyLocal,
    arrearsLocal: 0, charterOut: false, charterMonths: 0,
    listedAbs: null, saleReadyAbs: null,
    hoursLeft: q.tier.hours || 0,
    hourlyLocal: q.tier.hours ? round(q.priceLocal / q.tier.hours) : 0,
    expiresAbs: q.tier.expiryMonths ? absIdx(S) + q.tier.expiryMonths : null,
    retired: false, lastTickAbs: absIdx(S), driftYear: S.year,
    totalUpkeepLocal: 0, totalIncomeLocal: 0, announced: true
  };
  lx.assets.push(a);
  const v = S.player?.vitals;
  if (v) { v.happiness = clamp((Number(v.happiness) || 0) + (q.priceLocal > 1000000 ? 5 : 3)); v.stress = clamp((Number(v.stress) || 0) - 2); }
  const msg = `You bought the ${a.name} for exactly ${money(S, q.totalLocal)}: ${money(S, q.priceLocal)} price and ${money(S, q.taxLocal)} modelled ${q.taxName} (modelled). ${q.tier.kind === 'charter'
    ? `${a.hoursLeft} charter hours stand ready and expire after ${monthsWord(q.tier.expiryMonths)} unused.`
    : `Upkeep of exactly ${money(S, a.upkeepMonthlyLocal)} a month starts next month.`}`;
  recordJournal(S, msg, 'luxury');
  return { ok: true, msg, quote: q, asset: a };
}

const findAsset = (S, id) => ensureLuxury(S).assets.find(a => a.id === id) || null;

/* The exact resale formula, quoted before listing and charged
   at completion: value at sale less the spread, less unpaid upkeep. */
export function luxurySaleQuote(S, a) {
  const tier = tierOf(a);
  const value = luxuryValueLocal(S, a);
  const spreadLocal = round(value * tier.spread);
  const proceeds = value - spreadLocal - round(num(a.arrearsLocal));
  return { valueLocal: value, spreadLocal, spreadPct: tier.spread,
    arrearsLocal: round(num(a.arrearsLocal)), proceedsLocal: proceeds,
    delayLo: tier.delayLo, delayHi: tier.delayHi,
    line: `Sell the ${a.name} (modelled): it is worth ${money(S, value)} today, a buyer waits ${tier.delayLo} to ${tier.delayHi} months, the ${pctWord(tier.spread)} spread takes ${money(S, spreadLocal)}${a.arrearsLocal > 0 ? ` and arrears of ${money(S, a.arrearsLocal)} come off` : ''}, so at today's value exactly ${money(S, proceeds)} would land${proceeds < 0 ? ', meaning you pay the shortfall' : ''}. Upkeep runs until the sale completes, and the final figure uses the value on the day it completes.` };
}
export function listLuxuryForSale(S, id) {
  ensureExtendedState(S);
  const a = findAsset(S, id);
  if (!a) return { ok: false, msg: 'That luxury asset is not on record (modelled). Nothing was charged.' };
  if (!adult(S)) return { ok: false, msg: 'Luxury ownership in your own name opens at 18.' };
  if (a.kind === 'charter')
    return { ok: false, msg: `Prepaid charter hours cannot be sold on (modelled): fly them or let them expire. Nothing was charged.` };
  if (a.listedAbs != null)
    return { ok: false, msg: `The ${a.name} is already listed for sale (modelled). Nothing changed.` };
  const tier = tierOf(a);
  const delay = tier.delayLo + Math.floor(hashFrac(`${a.id}:lux-sale:${absIdx(S)}`) * (tier.delayHi - tier.delayLo + 1));
  a.listedAbs = absIdx(S);
  a.saleReadyAbs = absIdx(S) + delay;
  const q = luxurySaleQuote(S, a);
  const msg = `${q.line} A buyer is modelled in ${monthsWord(delay)}.`;
  recordJournal(S, `You listed the ${a.name} for sale (modelled). A buyer is modelled in ${monthsWord(delay)}; upkeep runs until then.`, 'luxury');
  return { ok: true, msg, quote: q, delayMonths: delay };
}
export function cancelLuxurySale(S, id) {
  ensureExtendedState(S);
  const a = findAsset(S, id);
  if (!a) return { ok: false, msg: 'That luxury asset is not on record (modelled). Nothing was charged.' };
  if (a.listedAbs == null)
    return { ok: false, msg: `The ${a.name} is not listed for sale (modelled). Nothing changed.` };
  a.listedAbs = null; a.saleReadyAbs = null;
  const msg = `You took the ${a.name} off the market (modelled). Upkeep of exactly ${money(S, a.upkeepMonthlyLocal)} a month runs on.`;
  recordJournal(S, msg, 'luxury');
  return { ok: true, msg };
}
export function setLuxuryCharterOut(S, id, on) {
  ensureExtendedState(S);
  const a = findAsset(S, id);
  if (!a) return { ok: false, msg: 'That luxury asset is not on record (modelled). Nothing was charged.' };
  const tier = tierOf(a);
  if (!(tier.charterCap > 0))
    return { ok: false, msg: `The ${a.name} cannot be chartered out (modelled). Nothing changed.` };
  if (a.charterOut === !!on)
    return { ok: false, msg: on
      ? `The ${a.name} is already chartered out when you are not using it (modelled). Nothing changed.`
      : `The ${a.name} is already kept for your own use only (modelled). Nothing changed.` };
  a.charterOut = !!on;
  const msg = on
    ? `The ${a.name} is now chartered out when you are not using it (modelled). Charter income is modelled below the ${money(S, a.upkeepMonthlyLocal)} monthly upkeep, so it softens the bill and never pays for the asset, and charter wear lowers its value a little faster.`
    : `The ${a.name} is kept for your own use only again (modelled). Charter income stops; upkeep of exactly ${money(S, a.upkeepMonthlyLocal)} a month runs on.`;
  recordJournal(S, msg, 'luxury');
  return { ok: true, msg };
}
export function flyCharterHours(S, id) {
  ensureExtendedState(S);
  const a = findAsset(S, id);
  if (!a || a.kind !== 'charter')
    return { ok: false, msg: 'No charter hours stand on that record (modelled). Nothing was charged.' };
  if (num(a.hoursLeft) < 5)
    return { ok: false, msg: `Only ${num(a.hoursLeft)} charter hour${num(a.hoursLeft) === 1 ? '' : 's'} stand left and one flight uses 5 (modelled). Nothing was charged.` };
  a.hoursLeft -= 5;
  a.valueLocal = luxuryValueLocal(S, a);
  const v = S.player?.vitals;
  if (v) { v.happiness = clamp((Number(v.happiness) || 0) + 4); v.stress = clamp((Number(v.stress) || 0) - 3); }
  const msg = `You flew on your charter hours (modelled). ${a.hoursLeft} hour${a.hoursLeft === 1 ? '' : 's'} stand left${a.hoursLeft === 0 ? ' and the block is finished' : ''}.`;
  recordJournal(S, msg, 'luxury');
  if (a.hoursLeft === 0) {
    const lx = ensureLuxury(S);
    lx.assets = lx.assets.filter(x => x.id !== a.id);
  }
  return { ok: true, msg };
}
export function drinkWine(S, id) {
  ensureExtendedState(S);
  const a = findAsset(S, id);
  if (!a || a.kind !== 'wine')
    return { ok: false, msg: 'No wine cellar stands on that record (modelled). Nothing was charged.' };
  const drunk = round(num(a.valueLocal) * 0.10);
  a.valueLocal = Math.max(0, round(num(a.valueLocal)) - drunk);
  const v = S.player?.vitals;
  if (v) v.happiness = clamp((Number(v.happiness) || 0) + 3);
  const msg = `You opened the good bottles from the ${a.name} (modelled). About ${money(S, drunk)} of wine is drunk and gone; the cellar is worth ${money(S, a.valueLocal)} now.`;
  recordJournal(S, msg, 'luxury');
  return { ok: true, msg };
}
export function payLuxuryArrears(S, id) {
  ensureExtendedState(S);
  const a = findAsset(S, id);
  if (!a) return { ok: false, msg: 'That luxury asset is not on record (modelled). Nothing was charged.' };
  if (num(a.arrearsLocal) <= 0)
    return { ok: false, msg: `No unpaid upkeep stands on the ${a.name} (modelled). Nothing was charged.` };
  if (num(S.money.cash) < a.arrearsLocal)
    return cashRefusal(S, `Clearing the arrears on the ${a.name}`, a.arrearsLocal);
  const amount = round(a.arrearsLocal);
  walletMove(S, -amount, `Luxury unpaid upkeep cleared, ${a.name} (modelled)`, 'luxury');
  a.arrearsLocal = 0;
  const msg = `You cleared exactly ${money(S, amount)} of unpaid upkeep on the ${a.name} (modelled).`;
  recordJournal(S, msg, 'luxury');
  return { ok: true, msg };
}

/* Charter-out income for one month, hashed: often nothing,
   never as much as upkeep (cap is a share of upkeep below
   100%), so chartering cannot become a money printer. */
export function luxuryCharterIncomeLocal(S, a, idx = absIdx(S)) {
  const tier = tierOf(a);
  if (!a.charterOut || !(tier.charterCap > 0)) return 0;
  const f = hashFrac(`${a.id}:lux-charter:${idx}`);
  if (f < 0.25) return 0;
  return round(num(a.upkeepMonthlyLocal) * tier.charterCap * ((f - 0.25) / 0.75));
}
/* Racehorse prize money for one month, hashed and skewed:
   most months nothing, a rare month a real prize. Expected
   value sits well below upkeep; the test measures it. */
export function luxuryPrizeLocal(S, a, idx = absIdx(S)) {
  if (a.kind !== 'horse' || a.retired) return 0;
  const upkeep = num(a.baseUpkeepMonthlyLocal);
  const roll = hashSeed(`${a.id}:lux-prize:${idx}`) % 1000;
  const f = hashFrac(`${a.id}:lux-prize-size:${idx}`);
  if (roll < 750) return 0;
  if (roll < 920) return round(upkeep * (0.2 + 0.6 * f));
  if (roll < 980) return round(upkeep * (1.5 + 2.5 * f));
  return round(upkeep * (8 + 17 * f));
}

function payOrArrears(S, a, amount, label) {
  if (amount <= 0) return true;
  if (num(S.money.cash) >= amount) { walletMove(S, -amount, label, 'luxury'); return true; }
  a.arrearsLocal = round(num(a.arrearsLocal)) + amount;
  return false;
}
function settleShortfall(S, amount, label) {
  /* A sale shortfall is paid cash, then savings, then a named
     loan, the divorce settlement's road. */
  const pull = Math.min(Math.max(0, amount - num(S.money.cash)), num(S.money.savings));
  if (pull) { moveBalance(S, 'savings', -pull, label, 'bank'); walletMove(S, pull, label, 'bank'); }
  const paid = Math.min(num(S.money.cash), amount);
  if (paid) walletMove(S, -paid, label, 'luxury');
  const debt = amount - paid;
  if (debt > 0) {
    S.money.loans = S.money.loans || [];
    S.money.loans.push({ id: nextId(S, 'loan'), label, balance: debt,
      monthlyPayment: Math.max(1, Math.ceil(debt / 24)), annualRate: 0,
      remainingMonths: 24, country: S.country, missedMonths: 0,
      inCollections: true, purpose: 'luxury_sale_shortfall' });
  }
  return debt;
}
function completeSale(S, a, forced) {
  const q = luxurySaleQuote(S, a);
  const lx = ensureLuxury(S);
  lx.assets = lx.assets.filter(x => x.id !== a.id);
  let debtWords = '';
  if (q.proceedsLocal >= 0) {
    if (q.proceedsLocal > 0)
      walletMove(S, q.proceedsLocal, `Sold ${a.name}, value less spread and unpaid upkeep (modelled)`, 'luxury');
  } else {
    const debt = settleShortfall(S, -q.proceedsLocal, `Luxury sale shortfall, ${a.name} (modelled)`);
    if (debt > 0) debtWords = ` ${money(S, debt)} of the shortfall stands as a loan.`;
  }
  const msg = forced
    ? `Arrears on the ${a.name} passed half its value, so it was sold to cover them (modelled): worth ${money(S, q.valueLocal)}, spread ${money(S, q.spreadLocal)}, arrears ${money(S, q.arrearsLocal)}, so ${q.proceedsLocal >= 0 ? `exactly ${money(S, q.proceedsLocal)} landed` : `a shortfall of ${money(S, -q.proceedsLocal)} was settled`}.${debtWords}`
    : `The ${a.name} sold (modelled): worth ${money(S, q.valueLocal)}, spread ${money(S, q.spreadLocal)}${q.arrearsLocal > 0 ? `, arrears ${money(S, q.arrearsLocal)}` : ''}, so ${q.proceedsLocal >= 0 ? `exactly ${money(S, q.proceedsLocal)} landed` : `a shortfall of ${money(S, -q.proceedsLocal)} was settled`}.${debtWords}`;
  recordJournal(S, msg, 'luxury');
  return msg;
}

/* ================= Monthly tick =================
   After the settlement's wallet moves, beside the nomad tick.
   Deduped by month per asset. Only assets the player bought
   are touched; an old save with none is charged nothing and
   told nothing. */
export function tickLuxuryAfterSettlement(S) {
  if (!S || !adult(S)) return;
  const lx = ensureLuxury(S);
  if (!lx.assets.length) return;
  const idx = absIdx(S);
  for (const a of [...lx.assets]) {
    if (a.lastTickAbs === idx) continue;
    a.lastTickAbs = idx;
    const tier = tierOf(a);

    /* Charter hours expire unused, named, never silently. */
    if (a.kind === 'charter') {
      a.valueLocal = luxuryValueLocal(S, a);
      if (a.expiresAbs != null && idx >= a.expiresAbs && a.hoursLeft > 0) {
        recordJournal(S, `${a.hoursLeft} prepaid charter hour${a.hoursLeft === 1 ? '' : 's'} expired unused (modelled): about ${money(S, a.valueLocal)} of flying is gone.`, 'luxury');
        lx.assets = lx.assets.filter(x => x.id !== a.id);
      }
      continue;
    }

    /* A horse retires after about 5 racing years. */
    const ageMonths = a.boughtAbs == null ? 0 : Math.max(0, idx - a.boughtAbs);
    if (a.kind === 'horse' && !a.retired && ageMonths >= 60) {
      a.retired = true;
      a.upkeepMonthlyLocal = round(num(a.baseUpkeepMonthlyLocal) * 0.4);
      recordJournal(S, `The ${a.name} is retired from racing (modelled). Prize money stops and upkeep falls to exactly ${money(S, a.upkeepMonthlyLocal)} a month for keep; selling or keeping it is your choice.`, 'luxury');
    }

    /* Yearly value drift for art, watches and wine, each
       January, hashed from the asset and the year. Wine held
       past 25 years fades. */
    if (tier.driftLo != null && S.month === 1 && a.driftYear !== S.year) {
      a.driftYear = S.year;
      const f = hashFrac(`${a.id}:lux-drift:${S.year}`);
      let pct = tier.driftLo + (tier.driftHi - tier.driftLo) * f;
      if (a.kind === 'wine' && ageMonths > 300) pct -= 0.05;
      a.valueLocal = Math.max(0, round(num(a.valueLocal) * (1 + pct)));
    }
    a.valueLocal = luxuryValueLocal(S, a);

    /* Upkeep: exactly the quoted figure, or arrears named. */
    const upkeep = luxuryUpkeepLocal(S, a);
    if (upkeep > 0) {
      const paid = payOrArrears(S, a, upkeep,
        `Luxury upkeep, ${a.name}: ${tier.upkeepParts} (modelled)`);
      a.totalUpkeepLocal = round(num(a.totalUpkeepLocal)) + upkeep;
      if (!paid)
        recordJournal(S, `You could not pay the ${money(S, upkeep)} upkeep on the ${a.name}, so it stands unpaid: ${money(S, a.arrearsLocal)} now stands (modelled). Arrears past half its value force a sale.`, 'luxury');
      else if (S.month === 1)
        recordJournal(S, `The ${a.name} costs exactly ${money(S, upkeep)} a month in upkeep for ${tier.upkeepParts} (modelled) and is worth ${money(S, luxuryValueLocal(S, a))}${a.arrearsLocal > 0 ? ` with arrears of ${money(S, a.arrearsLocal)} standing` : ''}.`, 'luxury');
    }

    /* Charter-out income, bounded below upkeep. */
    if (a.charterOut) {
      a.charterMonths = round(num(a.charterMonths)) + 1;
      const income = luxuryCharterIncomeLocal(S, a, idx);
      if (income > 0) {
        walletMove(S, income, `Charter income, ${a.name} (modelled)`, 'luxury');
        a.totalIncomeLocal = round(num(a.totalIncomeLocal)) + income;
      }
    }

    /* Racehorse prize money, skewed. */
    if (a.kind === 'horse' && !a.retired) {
      const prize = luxuryPrizeLocal(S, a, idx);
      if (prize > 0) {
        walletMove(S, prize, `Prize money, ${a.name} (modelled)`, 'luxury');
        a.totalIncomeLocal = round(num(a.totalIncomeLocal)) + prize;
        if (prize >= num(a.baseUpkeepMonthlyLocal) * 2)
          recordJournal(S, `The ${a.name} won ${money(S, prize)} in prize money (modelled). Most months pay nothing; this was a good one.`, 'luxury');
      }
    }

    /* Insurance incident, each January: the deductible is
       yours, the insurer carries the rest, named. */
    if (S.month === 1 && ['yacht', 'jet', 'horse', 'art', 'watch', 'wine'].includes(a.kind)
        && (hashSeed(`${a.id}:lux-incident:${S.year}`) % 100) < 2) {
      const deductible = Math.max(1, round(luxuryValueLocal(S, a) * 0.01));
      const paid = payOrArrears(S, a, deductible,
        `Insurance deductible, ${a.name} (modelled)`);
      recordJournal(S, paid
        ? `Damage to the ${a.name} was repaired under its insurance (modelled): the insurer carried the repair and you paid the deductible of exactly ${money(S, deductible)}.`
        : `Damage to the ${a.name} was repaired under its insurance (modelled), but the deductible of ${money(S, deductible)} could not be paid and went into arrears: ${money(S, a.arrearsLocal)} now stands.`, 'luxury');
    }

    /* A listed sale completes; arrears past half the value
       force one. */
    const value = luxuryValueLocal(S, a);
    if (a.listedAbs != null && a.saleReadyAbs != null && idx >= a.saleReadyAbs) {
      completeSale(S, a, false);
    } else if (value > 0 && num(a.arrearsLocal) >= value * 0.5) {
      completeSale(S, a, true);
    }
  }
}

/* ================= Actions and panel ================= */
export function luxuryAction(S, kind, id, arg) {
  switch (kind) {
    case 'buy': return buyLuxury(S, arg);
    case 'sell': return listLuxuryForSale(S, id);
    case 'cancel-sale': return cancelLuxurySale(S, id);
    case 'charter-out': return setLuxuryCharterOut(S, id, arg === 'on');
    case 'fly': return flyCharterHours(S, id);
    case 'drink': return drinkWine(S, id);
    case 'arrears': return payLuxuryArrears(S, id);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}
export function renderLuxuryHtml(S, esc) {
  if (!S || !adult(S)) return '';
  const lx = ensureLuxury(S);
  const btn = (kind, label, id = '', arg = '') =>
    `<button class="btn btn-sm" data-action="luxury" data-kind="${kind}"${id ? ` data-id="${esc(id)}"` : ''}${arg ? ` data-arg="${arg}"` : ''}>${esc(label)}</button>`;
  const blocks = [];

  if (lx.assets.length) {
    const lines = []; const buttons = [];
    for (const a of lx.assets) {
      const tier = tierOf(a);
      const value = luxuryValueLocal(S, a);
      if (a.kind === 'charter') {
        lines.push(`${a.name} (modelled): ${a.hoursLeft} hour${a.hoursLeft === 1 ? '' : 's'} left, worth ${money(S, value)}, expiring after ${monthsWord(Math.max(0, (a.expiresAbs ?? absIdx(S)) - absIdx(S)))} unused. Each flight uses 5 hours.`);
        if (a.hoursLeft >= 5) buttons.push(btn('fly', `Fly on charter hours, 5 hours (modelled)`, a.id));
        continue;
      }
      lines.push(`The ${a.name} (modelled): worth ${money(S, value)}, upkeep exactly ${money(S, a.upkeepMonthlyLocal)} a month for ${tier.upkeepParts}${a.retired ? ', retired from racing' : ''}${a.charterOut ? ', chartered out when you are not using it, income modelled below upkeep' : ''}${a.listedAbs != null ? `, listed for sale with a buyer modelled in ${monthsWord(Math.max(0, (a.saleReadyAbs ?? absIdx(S)) - absIdx(S)))}` : ''}${a.arrearsLocal > 0 ? `, arrears of ${money(S, a.arrearsLocal)} standing` : ''}. Paid so far: ${money(S, a.totalUpkeepLocal)} upkeep${a.totalIncomeLocal > 0 ? `, ${money(S, a.totalIncomeLocal)} back in ${a.kind === 'horse' ? 'prize money' : 'charter income'}` : ''}. It stands in your net worth and estate by name at ${money(S, luxuryNetLocal(S, a))}.`);
      if (a.listedAbs != null) buttons.push(btn('cancel-sale', `Take the ${a.name} off the market`, a.id));
      else buttons.push(btn('sell', `Sell the ${a.name} · about ${money(S, luxurySaleQuote(S, a).proceedsLocal)} after spread (modelled)`, a.id));
      if (tier.charterCap > 0)
        buttons.push(btn('charter-out',
          a.charterOut ? `Keep the ${a.name} for your own use only` : `Charter out the ${a.name} (modelled, income below upkeep)`,
          a.id, a.charterOut ? 'off' : 'on'));
      if (a.kind === 'wine') buttons.push(btn('drink', `Open the good bottles, about a tenth of the cellar (modelled)`, a.id));
      if (a.arrearsLocal > 0) buttons.push(btn('arrears', `Clear arrears on the ${a.name} · ${money(S, a.arrearsLocal)} (modelled)`, a.id));
    }
    blocks.push(`<div class="ui-mb-2"><strong>What you own</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}<div class="ui-cluster">${buttons.join('')}</div></div>`);
  }

  const kindOrder = ['yacht', 'jet', 'fraction', 'charter', 'horse', 'art', 'watch', 'wine'];
  for (const kind of kindOrder) {
    const lines = []; const buttons = [];
    for (const tier of LUXURY_TIERS.filter(t => t.kind === kind)) {
      const q = luxuryBuyQuote(S, tier.id);
      lines.push(q.ok ? q.line : q.lock);
      if (q.ok) buttons.push(btn('buy', `Buy the ${tier.name} · ${money(S, q.totalLocal)} (modelled)`, '', tier.id));
    }
    blocks.push(`<div class="ui-mb-2"><strong>${esc(LUXURY_KIND_WORD[kind])}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`);
  }

  return `<details class="card card-elevated tap-section" data-panel="fin-luxury"><summary><span>Luxury ownership: yacht, jet, racehorse, art, watches, wine</span><span class="hud-pill mono">Modelled figures</span></summary><p class="muted">Things money can buy that keep billing you: purchase tax named, upkeep locked and charged monthly, resale with a spread and a wait, charter and prize income modelled below upkeep so neither pays for the asset. Cash only; banks do not lend against these here.</p>${blocks.join('')}</details>`;
}
