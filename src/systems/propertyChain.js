/* Weak36-D — property purchase chain, defects and first-home
 * schemes: ONE owner.
 *
 * Before (measured on weak35 85d8a362, grep-verified):
 * "chain collapse", "gazump", "exchange deposit",
 * "subsidence", "flood risk", "right to buy", "shared
 * equity", "first-time buyer", "help to buy", "self-build"
 * and "probate sale" in zero files; buying a home was one
 * instant tap with no offer, survey, exchange, chain, defect
 * or first-home help behind it.
 *
 * Now, extending the existing owners and duplicating none:
 *  - listings in your own country (foreign buying stays the
 *    catalogue route): a normal sale with a chain behind it,
 *    a probate sale (discount, grant wait, empty-house
 *    defects), and an auction lot (hammer, buyer's premium,
 *    completion deadline, bridging where cash falls short).
 *  - offer -> survey -> exchange -> completion. The deposit
 *    at exchange is exact; before exchange in a non-binding
 *    country a higher offer can gazump you and you can
 *    gazunder, in a binding country neither can; a chain can
 *    collapse before exchange and the costs lost are named
 *    (survey and abortive legal fees, never the deposit,
 *    which is only paid at exchange and then binds you:
 *    walking away after exchange forfeits it exactly). A
 *    fall-through home is relisted with the fall-through
 *    named and a modelled price cut.
 *  - survey levels 1/2/3 where the era has them, finding
 *    subsidence, flood risk, unsafe cladding / fire-safety
 *    (EWS1-style), listed building, conservation area and
 *    unadopted road: price chip negotiation, mortgage
 *    retention or refusal, insurance loading through the one
 *    premium owner, remediation quote = charge, and honest
 *    disclosure chipping any resale while a defect stands.
 *  - self-build: plot plus staged drawdown (foundation,
 *    walls, roof, fit-out), each stage quoted, overrun
 *    bounded and named, interest on drawn money, closing
 *    costs once at the end. Egypt / Gulf off-plan developer
 *    plans already stand and are not duplicated.
 *  - first-home help where and when it was real (modelled
 *    table in propertyChainData): deposit-bonus account /
 *    flat grant, shared-equity loan with interest steps and
 *    staircasing repayments, right to buy for social tenants
 *    with resale clawback years, discount-market sale with
 *    the resale cap. Shared OWNERSHIP already stands in
 *    housingDistress and is pointed to, not rebuilt.
 *
 * Money rules: quote = charge to the unit; completion goes
 * through finalizePropertyPurchase so stamp duty and legal
 * fees inside closing costs are charged once (the chain
 * legal fee is credited back at completion); the deed value
 * is the price actually agreed, so a chip, a probate
 * discount or an auction bargain cannot be flipped at the
 * catalogue price; remediation costs at least the chip it
 * removes; schemes are once-ever, first-home only, and
 * cannot be stacked into a loop. Outcomes are hashed from
 * the record and the date, never the life's seeded stream.
 * Every figure is labelled modelled where printed. */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { eraLocalCost, eraLocalHouseCost, eraLocalRentCost } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import { getHousingFor } from '../data/institutions.js';
import { shapeForKind } from '../data/propertyShape.js';
import {
  CHAIN_COUNTRY, CHAIN_DEFECTS, DEFECT_CHIP_CAP, chainProfile,
  openDefects, defectChipPct, defectInsuranceLoad, equityRepayLocal,
  rtbClawbackLocal, discountResaleFactor, ensurePropertyChainRecord
} from '../data/propertyChainData.js';
import {
  finalizePropertyPurchase, closingCostsQuote, bankLoanApproval,
  propertyOwnershipBlock
} from './economyEngine.js';
import { mortgageRateFor, monthlyMortgagePayment } from './worldEvents.js';

export { CHAIN_COUNTRY, CHAIN_DEFECTS, ensurePropertyChainRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const pctWord = p => `${Math.round(p * 1000) / 10}%`;
export const ensurePropertyChain = S => { ensureExtendedState(S); return ensurePropertyChainRecord(S); };
const roll01 = key => (hashSeed(key) % 10000) / 10000;
const adult = S => (Number(S.player?.age) || 0) >= 18;
export function isFirstHomeBuyer(S) {
  const r = ensurePropertyChain(S);
  return !(S.housing?.properties || []).length && !r.everOwned;
}
function cashRefusal(S, what, costLocal) {
  return { ok: false, msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
function history(S, entry) {
  const r = ensurePropertyChain(S);
  r.history.push({ abs: absIdx(S), ...entry });
  if (r.history.length > 40) r.history = r.history.slice(-40);
}

/* ---------- listings ---------- */
function catalogueRows(S) {
  return getHousingFor(S.country, S.year).filter(h => !h.offPlanAvailable);
}
function listingFrom(S, item, kind, salt) {
  const baseNative = round(eraLocalHouseCost(item.price2026, S.country, S.year));
  const profile = chainProfile(S.country);
  const key = `${S.seed}|chain|${S.country}|${item.id}|${kind}|${salt}`;
  const chainLinks = kind === 'probate' ? Math.floor(roll01(key + '|links') * 2)
    : kind === 'auction' ? 0 : Math.floor(roll01(key + '|links') * 5);
  const askingNative = kind === 'probate' ? round(baseNative * 0.92)
    : kind === 'auction' ? round(baseNative * 0.85) : baseNative;
  const fall = ensurePropertyChain(S).fallThroughs.find(f => f.catalogId === item.id && f.kind === kind);
  return {
    id: `${kind}:${item.id}:${salt}`, catalogId: item.id, kind,
    name: item.name, city: item.city, district: item.district || null,
    tier: item.tier, rooms: item.rooms, areaM2: item.areaM2,
    shape: shapeForKind(item.kind) || 'apartment', itemKind: item.kind,
    leaseYearsRemaining: item.leaseYearsRemaining || null,
    baseNative, askingNative: fall ? round(askingNative * 0.98) : askingNative,
    nativeMonthlyRent: round(eraLocalRentCost(item.monthlyRent2026 || 0, S.country, S.year)),
    chainLinks, salt,
    probateMonths: kind === 'probate'
      ? profile.probateMonths[0] + Math.floor(roll01(key + '|probate')
        * (profile.probateMonths[1] - profile.probateMonths[0] + 1)) : 0,
    reserveNative: kind === 'auction'
      ? round(askingNative * (0.92 + roll01(key + '|reserve') * 0.13)) : 0,
    fallThrough: !!fall,
    words: kind === 'probate'
      ? `Probate sale (modelled): the estate is selling, asking ${pctWord(0.08)} under the modelled market figure, but exchange waits for the grant of probate, about ${profile.probateMonths[0]}-${profile.probateMonths[1]} months, and an empty house hides defects more often.`
      : kind === 'auction'
        ? `Auction lot (modelled): guide price ${money(S, askingNative)}, buyer's premium ${pctWord(profile.auctionPremiumPct)} on the hammer, 10% deposit on the day and completion within one month or the deposit is lost.`
        : `Chain sale (modelled): ${chainLinks === 0 ? 'no chain above the seller' : `${chainLinks} ${chainLinks === 1 ? 'home' : 'homes'} in the chain above the seller`}. ${profile.formWords[0].toUpperCase()}${profile.formWords.slice(1)}.`
  };
}
/* This month's listings rotate through the catalogue, hashed
   by month so the screen and the action read the same homes.
   A deal already running keeps its own listing snapshot. */
export function chainListings(S) {
  ensurePropertyChain(S);
  const rows = catalogueRows(S);
  if (!rows.length) return [];
  const salt = absIdx(S);
  const pick = (offset, kind) => listingFrom(S,
    rows[(hashSeed(`${S.seed}|chainlist|${S.country}|${salt}|${offset}`) % rows.length)], kind, salt);
  const out = [pick(0, 'chain'), pick(1, 'probate'), pick(2, 'auction'), pick(3, 'chain')];
  const seen = new Set();
  return out.filter(l => !seen.has(l.id) && seen.add(l.id));
}
export function findListing(S, listingId) {
  const deal = ensurePropertyChain(S).deal;
  if (deal && deal.listing.id === listingId) return deal.listing;
  return chainListings(S).find(l => l.id === listingId) || null;
}
/* Defects a home carries, hashed from the listing so a survey
   next month finds the same cracks. Probate and auction homes
   carry them more often; that is why they are cheaper. */
export function listingDefects(S, listing) {
  const shape = listing.shape;
  const chance = listing.kind === 'probate' ? 0.30 : listing.kind === 'auction' ? 0.28 : 0.16;
  const out = [];
  for (const [id, d] of Object.entries(CHAIN_DEFECTS)) {
    if (d.countries && !d.countries.includes(S.country)) continue;
    if (d.shapes && !d.shapes.includes(shape)) continue;
    if (id === 'cladding' && S.year < 2017) continue; /* modelled: the fire-safety wall check is a modern lender demand */
    if (roll01(`${S.seed}|defect|${listing.id}|${id}`) < chance * (id === 'cladding' ? 0.7 : 1))
      out.push({ id, label: d.label, chipPct: d.chipPct, fixPct: d.fixPct,
        insuranceLoad: d.insuranceLoad, mortgage: d.mortgage, words: d.words, fixedAbs: 0 });
  }
  return out.slice(0, 3);
}
function defectTotals(defects) {
  const chipPct = Math.min(DEFECT_CHIP_CAP,
    Math.round(defects.reduce((n, d) => n + d.chipPct, 0) * 10000) / 10000);
  return { chipPct,
    refuse: defects.some(d => d.mortgage === 'refuse'),
    retentionPct: Math.min(0.10, defects.filter(d => d.mortgage === 'retention')
      .reduce((n, d) => n + d.fixPct, 0)) };
}

/* ---------- schemes: eligibility ---------- */
function schemeWindow(scheme, year) {
  return !!scheme && year >= scheme.from && year <= scheme.to;
}
export function schemeStatus(S) {
  const r = ensurePropertyChain(S);
  const p = chainProfile(S.country);
  const first = isFirstHomeBuyer(S);
  const incomeLocal = round(num(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal));
  const row = (scheme, usedKey, extra = {}) => {
    if (!scheme) return { stands: false, words: p.schemeWords };
    const inWindow = schemeWindow(scheme, S.year);
    return { stands: inWindow && first && !r.schemesUsed[usedKey] && extra.ok !== false,
      scheme, inWindow, first, used: !!r.schemesUsed[usedKey],
      words: !inWindow
        ? `${scheme.name} does not stand in ${S.year}; it runs ${scheme.from}-${scheme.to > 2100 - 1 ? 'on' : scheme.to} (modelled).`
        : !first ? `${scheme.name} is for first-home buyers only, and you have owned a home (modelled).`
        : r.schemesUsed[usedKey] ? `${scheme.name} is once in a life, and you have used it (modelled).`
        : extra.words || `${scheme.name} stands for you (modelled).` };
  };
  return {
    profile: p, first, incomeLocal,
    isa: row(p.isa, 'isa'),
    equity: row(p.equity, 'equity'),
    rtb: row(p.rtb, 'rtb'),
    discount: row(p.discount, 'discount', p.discount ? {
      ok: incomeLocal * 12 <= eraLocalCost(p.discount.incomeCap2026, S.country, S.year),
      words: incomeLocal * 12 <= eraLocalCost(p.discount.incomeCap2026, S.country, S.year)
        ? `${p.discount.name} stands for you: ${pctWord(p.discount.pct)} off, and the home resells at the same discount for good (modelled).`
        : `${p.discount.name} is capped at an income of about ${money(S, eraLocalCost(p.discount.incomeCap2026, S.country, S.year))} a year, and yours is above it (modelled).`
    } : {})
  };
}

/* ---------- deposit-bonus account ---------- */
export function isaQuote(S) {
  const r = ensurePropertyChain(S);
  const st = schemeStatus(S).isa;
  const isa = r.isa;
  if (!chainProfile(S.country).isa)
    return { ok: false, words: chainProfile(S.country).schemeWords };
  const scheme = chainProfile(S.country).isa;
  if (scheme.flat2026)
    return { ok: st.stands, flat: true, scheme,
      grantLocal: round(eraLocalCost(scheme.flat2026, S.country, S.year)),
      words: st.stands
        ? `${scheme.name}: ${money(S, eraLocalCost(scheme.flat2026, S.country, S.year))} grant toward your first home at completion, once in a life (modelled). Tick it on the offer.`
        : st.words };
  const capYearLocal = round(eraLocalCost(scheme.capYear2026, S.country, S.year));
  const balance = round(isa?.balanceLocal);
  const bonus = Math.min(round(balance * scheme.bonusPct),
    round(capYearLocal * scheme.bonusPct) * Math.max(1, round(isa?.yearsSaved) || 1));
  return { ok: st.stands || !!isa, flat: false, scheme, capYearLocal, balanceLocal: balance,
    bonusLocal: isa ? bonus : 0, open: !!isa,
    words: isa
      ? `${scheme.name}: ${money(S, balance)} saved, bonus ${money(S, bonus)} at completion of a first home (modelled ${pctWord(scheme.bonusPct)} on savings, capped per year). Taking the money out for anything else charges ${pctWord(scheme.withdrawChargePct)} of what you take (modelled).`
      : st.stands
        ? `Open a ${scheme.name}: save up to ${money(S, capYearLocal)} a year and the state adds ${pctWord(scheme.bonusPct)} toward a first home (modelled). Money taken out for anything else is charged ${pctWord(scheme.withdrawChargePct)} (modelled).`
        : st.words };
}
export function openIsa(S) {
  const q = isaQuote(S);
  if (q.flat || q.open || !q.ok) return { ok: false, msg: q.words };
  const r = ensurePropertyChain(S);
  r.isa = { balanceLocal: 0, savedThisYearLocal: 0, year: S.year, yearsSaved: 1, openedAbs: absIdx(S) };
  const msg = `You opened a ${q.scheme.name}. Save into it and the modelled bonus lands at completion of your first home.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0 };
}
export function saveIsa(S, amountLocal) {
  const r = ensurePropertyChain(S);
  const q = isaQuote(S);
  if (!r.isa) return { ok: false, msg: q.words };
  if (r.isa.year !== S.year) {
    r.isa.year = S.year; r.isa.savedThisYearLocal = 0; r.isa.yearsSaved += 1;
  }
  const room = Math.max(0, q.capYearLocal - round(r.isa.savedThisYearLocal));
  const amount = Math.min(room, round(amountLocal));
  if (amount <= 0)
    return { ok: false, msg: `The modelled yearly cap is ${money(S, q.capYearLocal)} and you have saved ${money(S, r.isa.savedThisYearLocal)} this year. Nothing was charged.` };
  if (S.money.cash < amount) return cashRefusal(S, 'Saving that much', amount);
  walletMove(S, -amount, `Saved into ${q.scheme.name}`, 'housing');
  r.isa.balanceLocal += amount; r.isa.savedThisYearLocal += amount;
  const msg = `You saved ${money(S, amount)} into the deposit account; ${money(S, r.isa.balanceLocal)} stands there, with a modelled bonus of ${money(S, isaQuote(S).bonusLocal)} at completion of a first home.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: amount };
}
export function withdrawIsa(S) {
  const r = ensurePropertyChain(S);
  const q = isaQuote(S);
  if (!r.isa || r.isa.balanceLocal <= 0) return { ok: false, msg: 'No deposit-account savings stand to withdraw.' };
  const charge = round(r.isa.balanceLocal * (q.scheme.withdrawChargePct || 0));
  const back = r.isa.balanceLocal - charge;
  walletMove(S, back, `Deposit account withdrawn${charge ? ` less the modelled ${pctWord(q.scheme.withdrawChargePct)} charge` : ''}`, 'housing');
  r.isa = null;
  const msg = `You withdrew the deposit account: ${money(S, back)} back in cash${charge ? ` after the modelled ${money(S, charge)} charge for not buying a first home with it` : ''}. The bonus is gone.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: charge, refundedLocal: back };
}

/* ---------- the deal: offer -> survey -> exchange -> completion ---------- */
function dealLock(S, listing) {
  if (!adult(S)) return 'Buying a home in your own name opens at 18 (modelled). Nothing is charged.';
  const block = propertyOwnershipBlock(S, S.country, null);
  if (block) return block;
  if (!listing) return 'That home is not on this month\'s list. Nothing is charged.';
  return null;
}
export function offerQuote(S, listingId, offerPct = 100, opts = {}) {
  const listing = findListing(S, listingId);
  const lock = dealLock(S, listing);
  const p = chainProfile(S.country);
  const st = schemeStatus(S);
  const pct = Math.max(80, Math.min(115, round(offerPct) || 100));
  const discountPct = opts.discount && st.discount.stands ? p.discount.pct : 0;
  const priceNative = listing ? round(listing.askingNative * pct / 100 * (1 - discountPct)) : 0;
  const closing = listing ? closingCostsQuote(S, priceNative, S.country) : null;
  const legalFeeLocal = closing ? closing.legalNative : 0;
  const equityLocal = opts.equity && st.equity.stands
    && priceNative <= eraLocalCost(p.equity.priceCap2026, S.country, S.year)
    ? round(priceNative * p.equity.pct) : 0;
  const isaQ = isaQuote(S);
  const grantLocal = opts.isa && isaQ.flat && isaQ.ok ? isaQ.grantLocal : 0;
  return { ok: !lock, lock, listing, offerPct: pct, priceNative, closing,
    legalFeeLocal, equityLocal, grantLocal, discountPct,
    depositLocal: round(priceNative * p.depositPct), profile: p,
    words: lock || `Offer ${money(S, priceNative)} (${pct}% of asking${discountPct ? `, after the ${pctWord(discountPct)} discount-market cut` : ''}) for ${listing.name}. `
      + `${listing.words} Legal work starts now: ${money(S, legalFeeLocal)} abortive legal fee (modelled, the conveyancing part of closing costs, credited back at completion so it is never charged twice; lost if the deal falls through). `
      + `Deposit at exchange: ${money(S, round(priceNative * p.depositPct))} (${pctWord(p.depositPct)} of the price, modelled). Closing costs at completion about ${money(S, closing.native)} (${closing.words}).`
      + `${equityLocal ? ` Shared-equity loan ${money(S, equityLocal)} (${pctWord(p.equity.pct)} of the price) cuts the cash you need; you repay that share of the value when you sell or staircase, with interest after ${p.equity.interestFreeYears > 90 ? 'no interest at all' : `${p.equity.interestFreeYears} interest-free years`} (modelled).` : ''}`
      + `${grantLocal ? ` First-home grant ${money(S, grantLocal)} lands at completion (modelled).` : ''}` };
}
export function makeOffer(S, listingId, offerPct = 100, opts = {}) {
  const r = ensurePropertyChain(S);
  if (r.deal) return { ok: false, msg: `A deal on ${r.deal.listing.name} is already running. Finish it or walk away first. Nothing was charged.` };
  if (opts.equity && opts.discount)
    return { ok: false, msg: 'A shared-equity loan and a discount-market sale cannot be stacked on one home (modelled). Nothing was charged.' };
  const q = offerQuote(S, listingId, offerPct, opts);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (q.listing.kind === 'auction')
    return { ok: false, msg: 'That home is an auction lot: bid on it instead of making an offer. Nothing was charged.' };
  if (opts.equity && !q.equityLocal)
    return { ok: false, msg: schemeStatus(S).equity.words + ' Nothing was charged.' };
  if (opts.discount && !q.discountPct)
    return { ok: false, msg: schemeStatus(S).discount.words + ' Nothing was charged.' };
  if (S.money.cash < q.legalFeeLocal) return cashRefusal(S, 'Starting the legal work', q.legalFeeLocal);
  /* Acceptance is hashed from the home and the offer, so the
     same offer on the same home answers the same way. */
  const acceptChance = q.offerPct >= 100 ? 1 : q.offerPct >= 97 ? 0.75 : q.offerPct >= 94 ? 0.45 : 0.15;
  const roll = roll01(`${S.seed}|offer|${q.listing.id}|${q.offerPct}|${absIdx(S)}`);
  if (roll >= acceptChance) {
    const counterNative = round((q.priceNative + q.listing.askingNative) / 2);
    const msg = `The seller turned down ${money(S, q.priceNative)} for ${q.listing.name} and counters at ${money(S, counterNative)} (modelled). No legal work started and nothing was charged.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, accepted: false, counterNative, msg, chargedLocal: 0 };
  }
  walletMove(S, -q.legalFeeLocal, `Legal work started: ${q.listing.name} (abortive fee, credited at completion)`, 'housing');
  r.deal = {
    id: nextId(S, 'deal'), listing: q.listing, stage: 'offered',
    priceNative: q.priceNative, offerPct: q.offerPct,
    finance: opts.finance === 'mortgage' ? 'mortgage' : 'cash',
    equityLocal: q.equityLocal, grantLocal: q.grantLocal, discountPct: q.discountPct,
    useIsa: !!opts.isa, legalFeeLocal: q.legalFeeLocal, surveyFeeLocal: 0,
    depositPaidLocal: 0, defectsKnown: null, chipped: false, gazundered: false,
    gazump: null, startedAbs: absIdx(S), lastTickAbs: absIdx(S),
    probateReadyAbs: q.listing.kind === 'probate' ? absIdx(S) + q.listing.probateMonths : 0,
    auctionDeadlineAbs: 0, bridgingLoanId: null, modelled: true
  };
  const msg = `Offer accepted: ${money(S, q.priceNative)} for ${q.listing.name} (modelled). ${q.listing.kind === 'probate' ? `Exchange waits for the grant of probate, about ${monthsWord(q.listing.probateMonths)}. ` : ''}Legal fee ${money(S, q.legalFeeLocal)} paid, credited at completion and lost if the deal falls through. ${chainProfile(S.country).form === 'nonbinding' || chainProfile(S.country).gazump ? 'Nothing binds either side yet.' : 'The signed contract binds both sides (modelled).'}`;
  recordJournal(S, msg, 'housing');
  history(S, { kind: 'offer', name: q.listing.name, priceNative: q.priceNative });
  return { ok: true, accepted: true, msg, chargedLocal: q.legalFeeLocal, deal: r.deal };
}

/* Survey levels: 1 valuation, 2 homebuyer, 3 full structural.
   Level 1 finds only the big visible risks, level 2 most,
   level 3 all of them. Fees are era-scaled modelled money. */
export const SURVEY_LEVELS = {
  1: { label: 'level 1 valuation survey', fee2026: 300, finds: ['cladding', 'flood'] },
  2: { label: 'level 2 homebuyer survey', fee2026: 600, finds: ['cladding', 'flood', 'subsidence', 'listed', 'conservation'] },
  3: { label: 'level 3 full structural survey', fee2026: 1200, finds: null }
};
export function surveyQuote(S, level = 2) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  const p = chainProfile(S.country);
  const lvl = SURVEY_LEVELS[level] ? round(level) : 2;
  const feeLocal = round(eraLocalCost(SURVEY_LEVELS[lvl].fee2026
    * (getCountry(S.country)?.monthlyBasket2026?.rentModest || 1000) / 1000, S.country, S.year));
  const eraLock = lvl === 2 && S.year < p.surveyLevelsFrom
    ? `The three-level survey ladder is modelled from ${p.surveyLevelsFrom} here; in ${S.year} it is a valuation or a full survey.` : null;
  return { ok: !!deal && deal.stage === 'offered' && !eraLock, deal, level: lvl, feeLocal,
    words: !deal ? 'No deal is running to survey.'
      : deal.stage !== 'offered' ? 'The survey happens before exchange; this deal has passed that stage.'
      : eraLock || `${SURVEY_LEVELS[lvl].label} on ${deal.listing.name}: ${money(S, feeLocal)} (modelled), paid whether or not you buy. ${lvl === 1 ? 'It values the home and flags only the big visible risks.' : lvl === 2 ? 'It reports on condition and most defects.' : 'It opens up the structure and finds everything modelled here.'}` };
}
export function orderSurvey(S, level = 2) {
  const q = surveyQuote(S, level);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.money.cash < q.feeLocal) return cashRefusal(S, 'The survey', q.feeLocal);
  walletMove(S, -q.feeLocal, `${SURVEY_LEVELS[q.level].label}: ${q.deal.listing.name}`, 'housing');
  q.deal.surveyFeeLocal += q.feeLocal;
  const all = listingDefects(S, q.deal.listing);
  const finds = SURVEY_LEVELS[q.level].finds;
  q.deal.defectsKnown = finds ? all.filter(d => finds.includes(d.id)) : all;
  const t = defectTotals(q.deal.defectsKnown);
  const msg = q.deal.defectsKnown.length
    ? `The ${SURVEY_LEVELS[q.level].label} on ${q.deal.listing.name} found: ${q.deal.defectsKnown.map(d => d.label).join('; ')} (modelled). Together buyers chip about ${pctWord(t.chipPct)} off for that; putting it right costs more than the chip. ${t.refuse ? 'A lender refuses a mortgage until the fire-safety wall is fixed: cash only, or walk away losing the fees paid.' : t.retentionPct ? `A lender holds back about ${pctWord(t.retentionPct)} of the price until the work is done.` : ''} You can ask for the price chip, proceed, or walk away losing ${money(S, q.deal.legalFeeLocal + q.deal.surveyFeeLocal)} of fees.`
    : `The ${SURVEY_LEVELS[q.level].label} on ${q.deal.listing.name} found no modelled defect. The ${money(S, q.feeLocal)} fee is spent either way.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.feeLocal, defects: q.deal.defectsKnown };
}
export function renegotiateChip(S) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  if (!deal || deal.stage !== 'offered' || !deal.defectsKnown?.length)
    return { ok: false, msg: 'No surveyed defect stands to chip the price for. Nothing was charged.' };
  if (deal.chipped) return { ok: false, msg: 'The price was already chipped for these defects once (modelled). Nothing was charged.' };
  const t = defectTotals(deal.defectsKnown);
  const chipLocal = round(deal.priceNative * t.chipPct);
  const roll = roll01(`${S.seed}|chip|${deal.id}|${absIdx(S)}`);
  deal.chipped = true;
  if (roll < 0.25) {
    const msg = `The seller refused the ${money(S, chipLocal)} defect chip on ${deal.listing.name} (modelled). The price stands at ${money(S, deal.priceNative)}; proceed or walk away losing ${money(S, deal.legalFeeLocal + deal.surveyFeeLocal)} of fees.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, accepted: false, msg, chargedLocal: 0, chipLocal };
  }
  deal.priceNative -= chipLocal;
  if (deal.equityLocal) deal.equityLocal = round(deal.priceNative * chainProfile(S.country).equity.pct);
  const msg = `The seller accepted a ${money(S, chipLocal)} chip (${pctWord(t.chipPct)}, modelled) for the surveyed defects. The price is now ${money(S, deal.priceNative)}; the defects, the insurance loading and any lender retention still stand until fixed.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, accepted: true, msg, chargedLocal: 0, chipLocal };
}
/* Gazundering: lowering your offer before the binding step,
   where the form allows it. The seller can refuse and the
   deal can die; the fees are already spent. */
export function gazunder(S) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  const p = chainProfile(S.country);
  if (!deal || deal.stage !== 'offered') return { ok: false, msg: 'No running offer stands to lower.' };
  if (!p.gazump)
    return { ok: false, msg: `Gazundering does not stand here: ${p.formWords}. The signed price is the price (modelled). Nothing was charged.` };
  if (deal.gazundered) return { ok: false, msg: 'You already lowered this offer once (modelled). Nothing was charged.' };
  deal.gazundered = true;
  const cutLocal = round(deal.priceNative * 0.03);
  const roll = roll01(`${S.seed}|gazunder|${deal.id}|${absIdx(S)}`);
  if (roll < 0.45) {
    const lost = deal.legalFeeLocal + deal.surveyFeeLocal;
    endDeal(S, 'gazunder-refused');
    const msg = `You tried to gazunder ${deal.listing.name} by ${money(S, cutLocal)} and the seller walked away (modelled). The deal is dead and the ${money(S, lost)} of legal and survey fees is lost. The home is relisted.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, accepted: false, msg, chargedLocal: 0, lostLocal: lost };
  }
  deal.priceNative -= cutLocal;
  const msg = `The seller swallowed a gazunder of ${money(S, cutLocal)} (3%, modelled) rather than lose the sale. The price is now ${money(S, deal.priceNative)}; nothing binds either side until exchange.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, accepted: true, msg, chargedLocal: 0, cutLocal };
}
function endDeal(S, why) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  if (!deal) return null;
  r.fallThroughs = r.fallThroughs.filter(f => f.catalogId !== deal.listing.catalogId);
  r.fallThroughs.push({ catalogId: deal.listing.catalogId, kind: deal.listing.kind, abs: absIdx(S), why });
  history(S, { kind: why, name: deal.listing.name, priceNative: deal.priceNative,
    lostLocal: deal.legalFeeLocal + deal.surveyFeeLocal });
  r.deal = null;
  return deal;
}
export function walkAway(S) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  if (!deal) return { ok: false, msg: 'No deal is running.' };
  if (deal.stage === 'exchanged' || deal.stage === 'auctionWon') {
    const forfeit = deal.depositPaidLocal;
    const lost = deal.legalFeeLocal + deal.surveyFeeLocal + forfeit;
    const name = deal.listing.name;
    endDeal(S, 'deposit-forfeited');
    const msg = `You walked away after ${deal.stage === 'auctionWon' ? 'the hammer fell' : 'exchange'} on ${name}: the ${money(S, forfeit)} deposit is forfeited to the seller (modelled), and the ${money(S, lost - forfeit)} of fees is lost with it, ${money(S, lost)} in all. The home is relisted.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, chargedLocal: 0, lostLocal: lost, forfeitedLocal: forfeit };
  }
  const lost = deal.legalFeeLocal + deal.surveyFeeLocal;
  const name = deal.listing.name;
  endDeal(S, 'walked-away');
  const msg = `You walked away from ${name} before exchange. The ${money(S, lost)} of legal and survey fees is lost; no deposit was paid, so none is forfeited (modelled). The home is relisted.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0, lostLocal: lost };
}
export function matchGazump(S) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  if (!deal?.gazump) return { ok: false, msg: 'No higher offer stands against you.' };
  const rise = deal.gazump.riseLocal;
  deal.priceNative += rise;
  deal.gazump = null;
  const msg = `You matched the higher offer on ${deal.listing.name}: the price is now ${money(S, deal.priceNative)} (modelled). Nothing binds either side until exchange, so it can happen again.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0, riseLocal: rise };
}

function financePlan(S, deal, priceNative) {
  /* The money at completion, one quote every route reads.
     Cash: price less deposit, equity loan, grant and deposit
     account. Mortgage: 20% down (deposit counts toward it),
     lender retention held back on top, principal is the rest.
     Closing costs come from closingCostsQuote and are charged
     by finalizePropertyPurchase; the chain legal fee is
     credited back, so legal fees land once. */
  const closing = closingCostsQuote(S, priceNative, S.country);
  const legalCreditLocal = Math.min(deal.legalFeeLocal, closing.legalNative);
  const defects = deal.defectsKnown ?? listingDefects(S, deal.listing);
  const t = defectTotals(defects);
  const retentionLocal = deal.finance === 'mortgage' ? round(priceNative * t.retentionPct) : 0;
  let downLocal, principalLocal = 0, monthlyLocal = 0, rate = null, approval = null;
  if (deal.finance === 'mortgage') {
    downLocal = round(priceNative * 0.20) + retentionLocal;
    principalLocal = Math.max(0, priceNative - round(priceNative * 0.20)
      - deal.equityLocal - deal.grantLocal - retentionLocal);
    rate = mortgageRateFor(S, S.country);
    monthlyLocal = principalLocal > 0 ? monthlyMortgagePayment(principalLocal, 15, rate) : 0;
    approval = bankLoanApproval(S, { monthlyLocal, amountLocal: principalLocal });
  } else {
    downLocal = priceNative - deal.equityLocal - deal.grantLocal;
  }
  /* The deposit counts toward the down payment / price
     whether it is already paid (after exchange) or due at
     exchange (quoted before it), so the completion figure
     never asks for the deposit twice. */
  const depositCountedLocal = deal.depositPaidLocal > 0 ? deal.depositPaidLocal
    : round(priceNative * chainProfile(S.country).depositPct);
  /* Deposit-account money only lands up to the cash actually
     needed; the rest stays saved, bonus in proportion. */
  const isaQ = isaQuote(S);
  let isaUseLocal = 0, isaBonusLocal = 0;
  if (deal.useIsa && !isaQ.flat && isaQ.open && isaQ.balanceLocal > 0) {
    const needLocal = Math.max(0, downLocal - depositCountedLocal)
      + closing.native - legalCreditLocal;
    const share = Math.min(1, needLocal / Math.max(1, isaQ.balanceLocal + isaQ.bonusLocal));
    isaUseLocal = round(isaQ.balanceLocal * share);
    isaBonusLocal = round(isaQ.bonusLocal * share);
  }
  const cashAtCompletionLocal = Math.max(0, downLocal - depositCountedLocal
    - isaUseLocal - isaBonusLocal) + closing.native - legalCreditLocal;
  return { closing, legalCreditLocal, isaUseLocal, isaBonusLocal, retentionLocal,
    downLocal, principalLocal, monthlyLocal, rate, approval, cashAtCompletionLocal,
    defects, defectTotals: t };
}
export function exchangeQuote(S) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  const p = chainProfile(S.country);
  if (!deal) return { ok: false, words: 'No deal is running.' };
  if (deal.stage !== 'offered') return { ok: false, words: 'This deal has already exchanged.' };
  if (deal.gazump)
    return { ok: false, words: `A higher offer stands on ${deal.listing.name}: match it or walk away before exchange (modelled).` };
  if (deal.probateReadyAbs && absIdx(S) < deal.probateReadyAbs)
    return { ok: false, words: `Probate has not been granted on ${deal.listing.name} yet: about ${monthsWord(deal.probateReadyAbs - absIdx(S))} to wait (modelled). Exchange cannot happen before the grant.` };
  const plan = financePlan(S, deal, deal.priceNative);
  const depositLocal = round(deal.priceNative * p.depositPct);
  const refuse = deal.finance === 'mortgage' && plan.defectTotals.refuse;
  return { ok: !refuse, deal, depositLocal, plan,
    words: refuse
      ? `The lender refuses a mortgage on ${deal.listing.name} until the fire-safety wall is fixed (modelled EWS1-style). Switch to cash, or walk away losing ${money(S, deal.legalFeeLocal + deal.surveyFeeLocal)} of fees. No deposit was paid.`
      : `Exchange on ${deal.listing.name}: deposit ${money(S, depositLocal)} (${pctWord(p.depositPct)} of ${money(S, deal.priceNative)}, modelled) paid now and binding both sides. Completion next month needs ${money(S, plan.cashAtCompletionLocal)} more in cash (${deal.finance === 'mortgage' ? `${money(S, plan.downLocal)} down including ${money(S, plan.retentionLocal)} lender retention, mortgage ${money(S, plan.principalLocal)} at ${(plan.rate * 100).toFixed(1)}%/yr, about ${money(S, plan.monthlyLocal)}/mo` : 'cash price'} plus closing costs ${money(S, plan.closing.native)}, ${plan.closing.words}, less the ${money(S, plan.legalCreditLocal)} legal fee credited back). Walking away after exchange forfeits the deposit.` };
}
export function exchange(S) {
  const q = exchangeQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.money.cash < q.depositLocal) return cashRefusal(S, 'The exchange deposit', q.depositLocal);
  if (q.deal.finance === 'mortgage' && q.plan.approval && !q.plan.approval.ok)
    return { ok: false, msg: q.plan.approval.msg + ' No deposit was paid.' };
  if (q.depositLocal > 0)
    walletMove(S, -q.depositLocal, `Exchange deposit: ${q.deal.listing.name}`, 'housing');
  q.deal.depositPaidLocal = q.depositLocal;
  q.deal.stage = 'exchanged';
  q.deal.exchangeAbs = absIdx(S);
  const msg = `Contracts exchanged on ${q.deal.listing.name}: ${money(S, q.depositLocal)} deposit paid (modelled). Both sides are bound now; completion is next month and needs ${money(S, q.plan.cashAtCompletionLocal)} more in cash.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.depositLocal };
}
export function setDealFinance(S, finance) {
  const deal = ensurePropertyChain(S).deal;
  if (!deal || deal.stage !== 'offered') return { ok: false, msg: 'Finance is chosen before exchange.' };
  deal.finance = finance === 'mortgage' ? 'mortgage' : 'cash';
  const msg = deal.finance === 'mortgage'
    ? `Finance on ${deal.listing.name} is now a mortgage: 20% down, the deposit counts toward it (modelled).`
    : `Finance on ${deal.listing.name} is now cash (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0 };
}
function stampBoughtHome(S, prop, deal, plan) {
  const r = ensurePropertyChain(S);
  prop.defects = (deal.defectsKnown ?? listingDefects(S, deal.listing))
    .map(d => ({ id: d.id, label: d.label, knownAbs: deal.defectsKnown ? absIdx(S) : 0, fixedAbs: 0 }));
  prop.purchaseChain = { kind: deal.listing.kind, priceNative: deal.priceNative,
    depositLocal: deal.depositPaidLocal, legalFeeLocal: deal.legalFeeLocal,
    surveyFeeLocal: deal.surveyFeeLocal, retentionLocal: plan.retentionLocal,
    retentionReleased: false, modelled: true };
  if (deal.equityLocal > 0) {
    const p = chainProfile(S.country);
    prop.sharedEquity = { pctLeft: Math.round(deal.equityLocal / deal.priceNative * 10000) / 10000,
      originalLocal: deal.equityLocal, boughtAbs: absIdx(S),
      interestFreeYears: p.equity.interestFreeYears, rateAfter: p.equity.rateAfter,
      name: p.equity.name, interestPaidLocal: 0, modelled: true };
    r.schemesUsed.equity = absIdx(S);
  }
  if (deal.grantLocal > 0) r.schemesUsed.isa = absIdx(S);
  if (deal.discountPct > 0) {
    prop.discountMarketPct = deal.discountPct;
    r.schemesUsed.discount = absIdx(S);
  }
  r.everOwned = true;
}
function settleIsaAtCompletion(S, deal, plan) {
  const r = ensurePropertyChain(S);
  if (plan.isaUseLocal > 0 || plan.isaBonusLocal > 0) {
    walletMove(S, plan.isaUseLocal + plan.isaBonusLocal,
      `Deposit account and modelled bonus toward ${deal.listing.name}`, 'housing');
    if (r.isa) {
      r.isa.balanceLocal = Math.max(0, round(r.isa.balanceLocal) - plan.isaUseLocal);
      if (r.isa.balanceLocal <= 0) r.isa = null;
    }
    r.schemesUsed.isa = absIdx(S);
  }
}
export function completeDeal(S) {
  const r = ensurePropertyChain(S);
  const deal = r.deal;
  if (!deal || !['exchanged', 'auctionWon'].includes(deal.stage))
    return { ok: false, msg: 'Completion comes after exchange (or the auction hammer).' };
  if (deal.stage === 'exchanged' && absIdx(S) <= (deal.exchangeAbs || 0))
    return { ok: false, msg: `Completion on ${deal.listing.name} is next month (modelled). Nothing was charged.` };
  const plan = financePlan(S, deal, deal.priceNative);
  if (S.money.cash + plan.isaUseLocal + plan.isaBonusLocal < plan.cashAtCompletionLocal)
    return { ok: false, msg: `Completion needs ${money(S, plan.cashAtCompletionLocal)} in cash and you hold ${money(S, S.money.cash)}. ${deal.stage === 'auctionWon' ? 'Take bridging finance or the deposit is lost at the deadline.' : 'The deposit stands paid; walking away forfeits it.'} Nothing was charged.` };
  settleIsaAtCompletion(S, deal, plan);
  /* The legal-fee credit lands before the deed core's cash
     gate, so a buyer with exactly the quoted cash completes;
     it is taken back if completion refuses. */
  if (plan.legalCreditLocal > 0)
    walletMove(S, plan.legalCreditLocal,
      `Chain legal fee credited at completion: ${deal.listing.name} (charged once, inside closing costs)`, 'housing');
  const downAtFinalize = Math.max(0, plan.downLocal - deal.depositPaidLocal
    - plan.isaUseLocal - plan.isaBonusLocal);
  const mortgagePlan = deal.finance === 'mortgage' && plan.principalLocal > 0 ? {
    months: 180, nativeRemaining: plan.monthlyLocal * 180,
    nativeMonthlyInst: plan.monthlyLocal, planKind: `15-year mortgage at ${(plan.rate * 100).toFixed(1)}%/yr`,
    annualRate: plan.rate, approval: plan.approval, bankKind: 'mortgage', lender: 'Bank',
    markupShare: Math.min(0.9, Math.max(0,
      (plan.monthlyLocal * 180 - plan.principalLocal) / (plan.monthlyLocal * 180)))
  } : null;
  const res = finalizePropertyPurchase(S, {
    catalogId: deal.listing.catalogId, name: deal.listing.name, country: S.country,
    city: deal.listing.city, district: deal.listing.district, tier: deal.listing.tier,
    rooms: deal.listing.rooms, shape: deal.listing.shape, areaM2: deal.listing.areaM2,
    nativeValue: deal.priceNative, nativeMonthlyRent: deal.listing.nativeMonthlyRent,
    leaseYearsRemaining: deal.listing.leaseYearsRemaining,
    downInPlayerLocal: downAtFinalize, happinessBoost: 6
  }, mortgagePlan, { moveIn: true });
  if (!res.ok) {
    if (plan.legalCreditLocal > 0)
      walletMove(S, -plan.legalCreditLocal,
        `Chain legal fee credit reversed: ${deal.listing.name} did not complete`, 'housing');
    return res;
  }
  stampBoughtHome(S, res.prop, deal, plan);
  const name = deal.listing.name;
  const defects = openDefects(res.prop);
  history(S, { kind: 'completed', name, priceNative: deal.priceNative });
  r.deal = null;
  const msg = `Completed on ${name} for ${money(S, deal.priceNative)} (modelled): deposit, ${deal.finance === 'mortgage' ? 'mortgage' : 'cash'}, closing costs ${money(S, plan.closing.native)} charged once with the ${money(S, plan.legalCreditLocal)} legal fee credited back${deal.equityLocal ? `, shared-equity loan ${money(S, deal.equityLocal)} standing against the home` : ''}${deal.grantLocal ? `, first-home grant ${money(S, deal.grantLocal)} inside the price` : ''}. ${defects.length ? `Defects standing and disclosed: ${defects.map(d => CHAIN_DEFECTS[d.id].label).join('; ')}. Insurance is loaded ${pctWord(defectInsuranceLoad(res.prop))} while they stand, and a resale is chipped ${pctWord(defectChipPct(res.prop))} until they are fixed.` : 'No modelled defect stands on the home.'}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, prop: res.prop, chargedLocal: plan.cashAtCompletionLocal };
}

/* ---------- auction and bridging ---------- */
export function auctionQuote(S, listingId, bidPct = 100) {
  const listing = findListing(S, listingId);
  const lock = dealLock(S, listing);
  const p = chainProfile(S.country);
  const pct = Math.max(80, Math.min(130, round(bidPct) || 100));
  const bidNative = listing ? round(listing.askingNative * pct / 100) : 0;
  const premiumLocal = round(bidNative * p.auctionPremiumPct);
  const legalPackLocal = round(eraLocalCost(500
    * (getCountry(S.country)?.monthlyBasket2026?.rentModest || 1000) / 1000, S.country, S.year));
  return { ok: !lock && listing?.kind === 'auction', lock, listing, bidPct: pct, bidNative,
    premiumLocal, legalPackLocal, depositLocal: round(bidNative * 0.10),
    words: lock || (listing?.kind !== 'auction' ? 'That home is not an auction lot.'
      : `Bid up to ${money(S, bidNative)} (${pct}% of guide) on ${listing.name} (modelled). If the hammer falls to you: buyer's premium ${money(S, premiumLocal)} (${pctWord(p.auctionPremiumPct)}), legal pack ${money(S, legalPackLocal)} (credited against closing legal fees at completion, charged once), 10% deposit ${money(S, round(bidNative * 0.10))} on the day, and completion within one month or the deposit is lost. Auction homes carry defects more often and a mortgage may refuse them; bridging finance is the usual fallback, at a price.`) };
}
export function auctionBid(S, listingId, bidPct = 100, opts = {}) {
  const r = ensurePropertyChain(S);
  if (r.deal) return { ok: false, msg: `A deal on ${r.deal.listing.name} is already running. Nothing was charged.` };
  const q = auctionQuote(S, listingId, bidPct);
  if (!q.ok) return { ok: false, msg: q.words };
  if (q.bidNative < q.listing.reserveNative) {
    const msg = `Your ${money(S, q.bidNative)} bid on ${q.listing.name} did not reach the reserve and the lot was withdrawn (modelled). Nothing was charged.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, won: false, msg, chargedLocal: 0 };
  }
  const hammerNative = Math.max(q.listing.reserveNative, round(q.bidNative * 0.98));
  const premiumLocal = round(hammerNative * chainProfile(S.country).auctionPremiumPct);
  const depositLocal = round(hammerNative * 0.10);
  const dueNow = depositLocal + premiumLocal + q.legalPackLocal;
  if (S.money.cash < dueNow) return cashRefusal(S, 'The auction deposit, premium and legal pack', dueNow);
  walletMove(S, -dueNow, `Auction hammer on ${q.listing.name}: deposit, buyer's premium and legal pack`, 'housing');
  r.deal = {
    id: nextId(S, 'deal'), listing: q.listing, stage: 'auctionWon',
    priceNative: hammerNative, offerPct: q.bidPct,
    finance: opts.finance === 'mortgage' ? 'mortgage' : 'cash',
    equityLocal: 0, grantLocal: 0, discountPct: 0, useIsa: false,
    legalFeeLocal: q.legalPackLocal, surveyFeeLocal: 0,
    depositPaidLocal: depositLocal, defectsKnown: null, chipped: false,
    gazundered: false, gazump: null, startedAbs: absIdx(S), lastTickAbs: absIdx(S),
    probateReadyAbs: 0, auctionDeadlineAbs: absIdx(S) + 1, bridgingLoanId: null,
    premiumLocal, modelled: true
  };
  const msg = `The hammer fell to you on ${q.listing.name} at ${money(S, hammerNative)} (modelled). Paid now: ${money(S, depositLocal)} deposit, ${money(S, premiumLocal)} buyer's premium and ${money(S, q.legalPackLocal)} legal pack, ${money(S, dueNow)} in all. Complete within one month: ${money(S, hammerNative - depositLocal)} of price plus closing costs, or the deposit is lost.`;
  recordJournal(S, msg, 'housing');
  history(S, { kind: 'auction-won', name: q.listing.name, priceNative: hammerNative });
  return { ok: true, won: true, msg, chargedLocal: dueNow, hammerNative, deal: r.deal };
}
export function bridgingQuote(S) {
  const deal = ensurePropertyChain(S).deal;
  if (!deal || deal.stage !== 'auctionWon')
    return { ok: false, words: 'Bridging finance stands against an auction completion deadline.' };
  const plan = financePlan(S, deal, deal.priceNative);
  const shortfall = Math.max(0, plan.cashAtCompletionLocal - S.money.cash);
  const amountLocal = Math.min(round(deal.priceNative * 0.70),
    Math.max(shortfall, round(deal.priceNative * 0.30)));
  const feeLocal = round(amountLocal * 0.02);
  const annualRate = 0.12;
  const monthlyLocal = round((amountLocal + feeLocal) * annualRate / 12)
    + round((amountLocal + feeLocal) / 12);
  return { ok: !deal.bridgingLoanId, deal, amountLocal, feeLocal, annualRate, monthlyLocal,
    words: deal.bridgingLoanId ? 'Bridging finance already stands on this deal.'
      : `Bridging loan ${money(S, amountLocal)} toward completing ${deal.listing.name} (modelled): ${money(S, feeLocal)} arrangement fee inside the balance, ${(annualRate * 100).toFixed(0)}%/yr, about ${money(S, monthlyLocal)}/mo over 12 months, repayable early at the balance. It is short, expensive money to beat the auction deadline; a normal mortgage or cash is cheaper.` };
}
export function takeBridging(S) {
  const q = bridgingQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  const loan = { id: nextId(S, 'bridge'), label: `Bridging loan: ${q.deal.listing.name}`,
    balance: q.amountLocal + q.feeLocal, monthlyPayment: q.monthlyLocal,
    annualRate: q.annualRate, remainingMonths: 12, country: S.country,
    missedMonths: 0, purpose: 'bridging' };
  S.money.loans.push(loan);
  q.deal.bridgingLoanId = loan.id;
  walletMove(S, q.amountLocal, `Bridging loan drawn: ${q.deal.listing.name}`, 'housing');
  const msg = `Bridging loan drawn: ${money(S, q.amountLocal)} in cash toward ${q.deal.listing.name}, balance ${money(S, loan.balance)} with the modelled fee inside it, about ${money(S, q.monthlyLocal)}/mo. Repay it as soon as a cheaper mortgage or cash allows.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: 0, loan };
}
export function repayBridging(S) {
  const deal = ensurePropertyChain(S).deal;
  const loan = (S.money.loans || []).find(l => l.purpose === 'bridging'
    && (!deal?.bridgingLoanId || l.id === deal.bridgingLoanId));
  if (!loan) return { ok: false, msg: 'No bridging loan stands.' };
  if (S.money.cash < loan.balance) return cashRefusal(S, 'Repaying the bridging loan', loan.balance);
  walletMove(S, -loan.balance, `Bridging loan repaid: ${loan.label}`, 'housing');
  const paid = loan.balance;
  S.money.loans = S.money.loans.filter(l => l.id !== loan.id);
  if (deal?.bridgingLoanId === loan.id) deal.bridgingLoanId = null;
  const msg = `Bridging loan repaid in full: ${money(S, paid)} (modelled balance, fee included). The expensive money is gone.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: paid };
}

/* ---------- monthly tick: collapse, gazump, deadlines, interest ---------- */
export function chainCollapseChance(deal) {
  if (!deal || deal.stage !== 'offered') return 0;
  return Math.min(0.18, 0.02 + 0.03 * (deal.listing.chainLinks || 0));
}
export function tickPropertyChainAfterSettlement(S) {
  const r = ensurePropertyChain(S);
  const now = absIdx(S);
  /* Shared-equity interest steps: nothing inside the
     interest-free years, then the modelled rate on the
     original loan, rising half a percent of itself a year.
     Charged exact; if cash cannot cover it, it capitalises
     onto the interest record and is named, never vanished. */
  for (const prop of S.housing?.properties || []) {
    const e = prop.sharedEquity;
    if (!e || !(Number(e.pctLeft) > 0) || !(Number(e.rateAfter) > 0)) continue;
    const years = Math.floor((now - (Number(e.boughtAbs) || now)) / 12);
    if (years < (Number(e.interestFreeYears) || 0)) continue;
    const rate = Number(e.rateAfter) * Math.pow(1.005, years - Number(e.interestFreeYears));
    const interestLocal = Math.max(1, round(Number(e.originalLocal) * rate / 12));
    if (S.money.cash >= interestLocal) {
      walletMove(S, -interestLocal, `Shared-equity loan interest: ${prop.name}`, 'housing');
      e.interestPaidLocal = round(e.interestPaidLocal) + interestLocal;
    } else {
      e.interestOwedLocal = round(e.interestOwedLocal) + interestLocal;
      recordJournal(S, `Shared-equity interest of ${money(S, interestLocal)} on ${prop.name} could not be paid and stands owed on the loan (modelled).`, 'housing');
    }
  }
  /* Self-build drawn-money interest, same honesty. */
  const sb = r.selfBuild;
  if (sb && sb.drawnLocal > 0 && sb.stageIndex < sb.stages.length) {
    const interestLocal = Math.max(1, round(sb.drawnLocal * sb.annualRate / 12));
    if (S.money.cash >= interestLocal) {
      walletMove(S, -interestLocal, 'Self-build drawdown interest', 'housing');
      sb.interestPaidLocal += interestLocal;
    } else {
      sb.drawnLocal += interestLocal;
      recordJournal(S, `Self-build interest of ${money(S, interestLocal)} capitalised onto the drawn balance (modelled); the debt grew instead of vanishing.`, 'housing');
    }
    if (sb.stageReadyAbs && now >= sb.stageReadyAbs) sb.stageReady = true;
  }
  const deal = r.deal;
  if (!deal || deal.lastTickAbs >= now) return;
  deal.lastTickAbs = now;
  if (deal.stage === 'auctionWon' && now > deal.auctionDeadlineAbs) {
    const lost = deal.depositPaidLocal + deal.legalFeeLocal + (deal.premiumLocal || 0);
    const name = deal.listing.name;
    endDeal(S, 'auction-deadline-missed');
    recordJournal(S, `The auction completion deadline on ${name} passed: the ${money(S, lost)} of deposit, premium and legal pack is lost (modelled) and the lot is relisted.`, 'housing');
    return;
  }
  if (deal.stage !== 'offered') return;
  const p = chainProfile(S.country);
  /* Gazumping only where the form allows it, only before
     exchange, and less likely at or above asking. */
  if (p.gazump && !deal.gazump) {
    const chance = deal.offerPct >= 103 ? 0 : deal.offerPct >= 100 ? 0.05 : 0.12;
    if (roll01(`${S.seed}|gazump|${deal.id}|${now}`) < chance) {
      deal.gazump = { riseLocal: round(deal.priceNative * 0.03), abs: now };
      recordJournal(S, `Gazumped on ${deal.listing.name}: a higher offer stands and the seller will take it unless you match ${money(S, deal.gazump.riseLocal)} more (modelled). Nothing binds either side until exchange; walking away loses the ${money(S, deal.legalFeeLocal + deal.surveyFeeLocal)} of fees.`, 'housing');
      return;
    }
  }
  /* Chain collapse: bounded, deposit never at risk before
     exchange, costs lost named. */
  if (roll01(`${S.seed}|collapse|${deal.id}|${now}`) < chainCollapseChance(deal)) {
    const lost = deal.legalFeeLocal + deal.surveyFeeLocal;
    const name = deal.listing.name;
    const links = deal.listing.chainLinks;
    endDeal(S, 'chain-collapsed');
    recordJournal(S, `The chain collapsed above ${name} (${links} ${links === 1 ? 'home' : 'homes'} in the chain, modelled): the seller cannot move, the deal is dead, and the ${money(S, lost)} of legal and survey fees is lost. No deposit had been paid, so none is forfeited. The home is relisted with the fall-through named.`, 'housing');
  }
}

/* ---------- defects on an owned home: disclosure and remediation ---------- */
export function disclosureWords(S, prop) {
  const defects = openDefects(prop);
  if (!defects.length) return `No modelled defect stands disclosed on ${prop.name}.`;
  return `Disclosed on ${prop.name}: ${defects.map(d => CHAIN_DEFECTS[d.id].label).join('; ')} (modelled). Buyers chip about ${pctWord(defectChipPct(prop))} off the price while they stand, insurance is loaded ${pctWord(defectInsuranceLoad(prop))}, and hiding them is not an option the game offers.`;
}
export function remediateQuote(S, propId, defectId) {
  const prop = (S.housing?.properties || []).find(x => x.id === propId);
  const defect = prop ? openDefects(prop).find(d => d.id === defectId) : null;
  if (!prop || !defect) return { ok: false, words: 'That defect does not stand open on a home you own.' };
  const d = CHAIN_DEFECTS[defectId];
  const baseLocal = round(Number(prop.purchaseChain?.priceNative) || Number(prop.nativeValue) || 0);
  const costLocal = Math.max(1, round(baseLocal * d.fixPct));
  const retentionReleaseLocal = openDefects(prop).length === 1
    && prop.purchaseChain?.retentionLocal > 0 && !prop.purchaseChain.retentionReleased
    ? prop.purchaseChain.retentionLocal : 0;
  return { ok: true, prop, defect, costLocal, retentionReleaseLocal,
    words: `Fix ${d.label} on ${prop.name}: ${money(S, costLocal)} (${pctWord(d.fixPct)} of the price paid, modelled). ${d.words}${retentionReleaseLocal ? ` The lender then releases the ${money(S, retentionReleaseLocal)} retention it held back.` : ''} The home's value does not jump: the chip you bought at is spent on the fix, and resale and insurance stop being loaded.` };
}
export function remediate(S, propId, defectId) {
  const q = remediateQuote(S, propId, defectId);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.money.cash < q.costLocal) return cashRefusal(S, 'The remediation', q.costLocal);
  walletMove(S, -q.costLocal, `Remediation: ${CHAIN_DEFECTS[defectId].label} on ${q.prop.name}`, 'housing');
  const rec = q.prop.defects.find(d => d.id === defectId && !d.fixedAbs);
  rec.fixedAbs = absIdx(S); rec.fixCostLocal = q.costLocal;
  if (q.retentionReleaseLocal > 0) {
    walletMove(S, q.retentionReleaseLocal, `Lender retention released: ${q.prop.name}`, 'housing');
    q.prop.purchaseChain.retentionReleased = true;
  }
  const msg = `Fixed ${CHAIN_DEFECTS[defectId].label} on ${q.prop.name} for ${money(S, q.costLocal)} (modelled)${q.retentionReleaseLocal ? `, and the lender released its ${money(S, q.retentionReleaseLocal)} retention` : ''}. ${disclosureWords(S, q.prop)}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.costLocal - q.retentionReleaseLocal };
}

/* ---------- shared-equity staircasing ---------- */
export function equityStaircaseQuote(S, propId, tranchePct = 10) {
  const prop = (S.housing?.properties || []).find(x => x.id === propId);
  const e = prop?.sharedEquity;
  if (!prop || !e || !(Number(e.pctLeft) > 0))
    return { ok: false, words: 'No shared-equity loan stands on that home.' };
  const tranche = Math.min(Number(e.pctLeft), Math.max(0.01, (round(tranchePct) || 10) / 100));
  const valueLocal = round(Number(prop.valueInPlayerMoney) || 0);
  const priceLocal = round(valueLocal * tranche);
  const feeLocal = round(eraLocalCost(250
    * (getCountry(S.country)?.monthlyBasket2026?.rentModest || 1000) / 1000, S.country, S.year));
  return { ok: true, prop, tranche, priceLocal, feeLocal, totalLocal: priceLocal + feeLocal,
    pctLeftAfter: Math.round((Number(e.pctLeft) - tranche) * 10000) / 10000,
    words: `Staircase the shared-equity loan on ${prop.name}: repay ${pctWord(tranche)} of today's value, ${money(S, priceLocal)}, plus ${money(S, feeLocal)} modelled valuation and admin fees, ${money(S, priceLocal + feeLocal)} in all. ${pctWord(Math.round((Number(e.pctLeft) - tranche) * 10000) / 10000)} of the value stays owed to the scheme and is repaid at sale. This is a loan share, not shared ownership: no rent is paid on it, interest only after the free years (modelled).` };
}
export function payEquityTranche(S, propId, tranchePct = 10) {
  const q = equityStaircaseQuote(S, propId, tranchePct);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.money.cash < q.totalLocal) return cashRefusal(S, 'The equity tranche', q.totalLocal);
  walletMove(S, -q.totalLocal, `Shared-equity tranche repaid: ${q.prop.name}`, 'housing');
  q.prop.sharedEquity.pctLeft = q.pctLeftAfter;
  const msg = `You repaid a ${pctWord(q.tranche)} shared-equity tranche on ${q.prop.name} for ${money(S, q.totalLocal)} in all (modelled fees included). ${q.pctLeftAfter > 0 ? `${pctWord(q.pctLeftAfter)} of the value is still owed at sale.` : 'The equity loan is cleared; the whole value is yours.'}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.totalLocal };
}

/* ---------- right to buy ---------- */
export function rightToBuyQuote(S) {
  const st = schemeStatus(S).rtb;
  const p = chainProfile(S.country);
  const lease = S.housing?.playerLease;
  if (!p.rtb) return { ok: false, words: chainProfile(S.country).schemeWords };
  if (!st.inWindow || !st.first || st.used) return { ok: false, words: st.words };
  if (!lease?.social || lease.status !== 'active')
    return { ok: false, words: `${p.rtb.name} is for social tenants buying the home they rent (modelled). You do not hold a social tenancy; the social housing queue stands elsewhere in the game.` };
  const years = Math.floor((absIdx(S) - (Number(lease.startedAt) || absIdx(S))) / 12);
  if (years < p.rtb.minYears)
    return { ok: false, words: `${p.rtb.name} needs ${p.rtb.minYears} years as a social tenant (modelled); you have ${years}.` };
  const allRows = catalogueRows(S);
  const rows = allRows.filter(h => h.tier === 'modest').length
    ? allRows.filter(h => h.tier === 'modest') : allRows;
  const item = rows.length ? rows[hashSeed(`${S.seed}|rtb|${S.country}`) % rows.length] : null;
  if (!item) return { ok: false, words: 'No home stands to buy here.' };
  const marketNative = round(eraLocalHouseCost(item.price2026, S.country, S.year));
  const discountPct = Math.min(p.rtb.capPct, p.rtb.basePct + p.rtb.perYearPct * Math.max(0, years - p.rtb.minYears));
  const discountLocal = Math.min(round(marketNative * discountPct),
    round(eraLocalCost(p.rtb.capMoney2026, S.country, S.year)));
  const priceNative = marketNative - discountLocal;
  const closing = closingCostsQuote(S, marketNative, S.country); /* the deed core charges closing on the market value */
  return { ok: true, item, years, marketNative, discountPct, discountLocal, priceNative,
    closing, totalLocal: priceNative + closing.native,
    words: `${p.rtb.name}: buy your social home (${item.name}, modelled market value ${money(S, marketNative)}) after ${years} years as a tenant. Discount ${money(S, discountLocal)} (${pctWord(discountPct)}, capped, modelled), price ${money(S, priceNative)} plus closing costs ${money(S, closing.native)} (${closing.words}), ${money(S, priceNative + closing.native)} in all. Sell inside ${p.rtb.clawbackYears} years and the discount is repaid on a falling scale, all of it in year one; after that it is yours (modelled). Once in a life.` };
}
export function buyRightToBuy(S) {
  const q = rightToBuyQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.money.cash < q.totalLocal) return cashRefusal(S, 'Buying your social home', q.totalLocal);
  const res = finalizePropertyPurchase(S, {
    catalogId: q.item.id, name: q.item.name, country: S.country, city: q.item.city,
    district: q.item.district || null, tier: q.item.tier, rooms: q.item.rooms,
    shape: shapeForKind(q.item.kind) || 'apartment', areaM2: q.item.areaM2,
    nativeValue: q.marketNative,
    nativeMonthlyRent: round(eraLocalRentCost(q.item.monthlyRent2026 || 0, S.country, S.year)),
    leaseYearsRemaining: q.item.leaseYearsRemaining || null,
    downInPlayerLocal: q.priceNative, happinessBoost: 6
  }, null, { moveIn: true });
  if (!res.ok) return res;
  const p = chainProfile(S.country);
  res.prop.rightToBuy = { discountLocal: q.discountLocal, boughtAbs: absIdx(S),
    clawbackYears: p.rtb.clawbackYears, modelled: true };
  res.prop.defects = [];
  const r = ensurePropertyChain(S);
  r.schemesUsed.rtb = absIdx(S); r.everOwned = true;
  const msg = `You bought your social home under ${p.rtb.name} for ${money(S, q.priceNative)} plus ${money(S, q.closing.native)} closing costs (modelled), a ${money(S, q.discountLocal)} discount. Sell inside ${p.rtb.clawbackYears} years and the discount is repaid on the falling scale; the tenancy and its rent end.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, prop: res.prop, chargedLocal: q.totalLocal };
}

/* ---------- self-build: plot plus staged drawdown ---------- */
export const SELF_BUILD_STAGES = [
  { id: 'foundation', label: 'foundations and groundworks', share: 0.15 },
  { id: 'walls', label: 'walls and structure', share: 0.25 },
  { id: 'roof', label: 'roof and windows', share: 0.20 },
  { id: 'fitout', label: 'fit-out and services', share: 0.10 }
]; /* plot is the other 30% */
export function selfBuildQuote(S) {
  const r = ensurePropertyChain(S);
  const p = chainProfile(S.country);
  const lock = dealLock(S, { id: 'selfbuild' });
  if (lock) return { ok: false, words: lock };
  if (!p.selfBuild)
    return { ok: false, words: `Self-build plots are not modelled in ${getCountry(S.country)?.name || S.country}; homes here come from developers and the state (modelled).` };
  if (r.selfBuild) return { ok: false, words: 'A self-build is already running.' };
  const houseRows = catalogueRows(S)
    .filter(h => ['house', 'villa', 'townhouse', 'duplex'].includes(shapeForKind(h.kind) || ''));
  const modest = houseRows.filter(h => h.tier === 'modest');
  const rows = (modest.length ? modest : houseRows.length ? houseRows : catalogueRows(S))
    .slice().sort((a, b) => a.price2026 - b.price2026);
  const item = rows[0];
  if (!item) return { ok: false, words: 'No comparable home stands here to price a build against.' };
  const totalNative = round(eraLocalHouseCost(item.price2026, S.country, S.year));
  const plotLocal = round(totalNative * 0.30);
  const stages = SELF_BUILD_STAGES.map(st => ({ ...st, costLocal: round(totalNative * st.share) }));
  const buildLocal = stages.reduce((n, st) => n + st.costLocal, 0);
  const rate = mortgageRateFor(S, S.country) + 0.01;
  return { ok: true, item, totalNative, plotLocal, stages, buildLocal, rate,
    words: `Self-build (modelled): plot ${money(S, plotLocal)} now, then staged drawdown — ${stages.map(st => `${st.label} ${money(S, st.costLocal)}`).join(', ')} — against a comparable finished home at ${money(S, totalNative)}. The lender releases 80% of each stage after it is built; you fund 20% plus overruns, which are bounded at 12% of a stage and named when they land. Interest at ${(rate * 100).toFixed(1)}%/yr on drawn money, closing costs once at the end on the whole cost. It is not cheaper than buying: it is the home you chose, paid for in stages with rent running meanwhile.` };
}
export function startSelfBuild(S) {
  const q = selfBuildQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  const approval = bankLoanApproval(S, {
    monthlyLocal: monthlyMortgagePayment(round(q.buildLocal * 0.8), 15, q.rate),
    amountLocal: round(q.buildLocal * 0.8) });
  if (!approval.ok) return { ok: false, msg: approval.msg + ' The plot was not bought.' };
  if (S.money.cash < q.plotLocal) return cashRefusal(S, 'The self-build plot', q.plotLocal);
  walletMove(S, -q.plotLocal, 'Self-build plot bought (closing costs once, at the end)', 'housing');
  const r = ensurePropertyChain(S);
  r.selfBuild = { itemId: q.item.id, name: `Self-built home, ${q.item.city}`,
    city: q.item.city, district: q.item.district || null, tier: q.item.tier,
    rooms: q.item.rooms, areaM2: q.item.areaM2, shape: shapeForKind(q.item.kind) || 'house',
    nativeMonthlyRent: round(eraLocalRentCost(q.item.monthlyRent2026 || 0, S.country, S.year)),
    plotLocal: q.plotLocal, stages: q.stages, stageIndex: 0,
    stageReady: true, stageReadyAbs: absIdx(S), drawnLocal: 0,
    equityPaidLocal: q.plotLocal, overrunLocal: 0, interestPaidLocal: 0,
    annualRate: q.rate, startedAbs: absIdx(S), modelled: true };
  const msg = `Self-build started: plot bought for ${money(S, q.plotLocal)} (modelled, closing costs once at the end). First stage, ${q.stages[0].label}, is quoted at ${money(S, q.stages[0].costLocal)}; the lender releases 80% after each stage.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, chargedLocal: q.plotLocal };
}
export function selfBuildStageQuote(S) {
  const sb = ensurePropertyChain(S).selfBuild;
  if (!sb) return { ok: false, words: 'No self-build is running.' };
  const stage = sb.stages[sb.stageIndex];
  if (!stage) return { ok: false, words: 'Every self-build stage is built.' };
  const overrunLocal = round(stage.costLocal
    * roll01(`${S.seed}|selfbuild|${sb.startedAbs}|${stage.id}`) * 0.12);
  const totalLocal = stage.costLocal + overrunLocal;
  const drawLocal = round(totalLocal * 0.80);
  return { ok: sb.stageReady, sb, stage, overrunLocal, totalLocal, drawLocal,
    equityLocal: totalLocal - drawLocal,
    words: !sb.stageReady
      ? `The ${stage.label} stage is still being built; about ${monthsWord(Math.max(1, sb.stageReadyAbs - absIdx(S)))} to go (modelled).`
      : `${stage.label}: quoted ${money(S, stage.costLocal)}${overrunLocal ? ` plus a bounded overrun of ${money(S, overrunLocal)}` : ', no overrun'}, ${money(S, totalLocal)} in all (modelled). The lender draws ${money(S, drawLocal)} (80%) and you pay ${money(S, totalLocal - drawLocal)} from cash. Interest runs on drawn money at ${(sb.annualRate * 100).toFixed(1)}%/yr.` };
}
export function paySelfBuildStage(S) {
  const q = selfBuildStageQuote(S);
  if (!q.ok) return { ok: false, msg: q.words };
  if (S.money.cash < q.equityLocal) return cashRefusal(S, 'Your share of this stage', q.equityLocal);
  walletMove(S, -q.equityLocal, `Self-build stage: ${q.stage.label} (your 20% share)`, 'housing');
  const sb = q.sb;
  sb.drawnLocal += q.drawLocal;
  sb.equityPaidLocal += q.equityLocal;
  sb.overrunLocal += q.overrunLocal;
  sb.stageIndex += 1;
  sb.stageReady = false;
  sb.stageReadyAbs = absIdx(S) + 2;
  if (sb.stageIndex < sb.stages.length) {
    const msg = `${q.stage.label} built for ${money(S, q.totalLocal)} in all (modelled${q.overrunLocal ? `, overrun ${money(S, q.overrunLocal)} inside it` : ''}): ${money(S, q.drawLocal)} drawn, ${money(S, q.equityLocal)} from your cash. Drawn balance ${money(S, sb.drawnLocal)}. Next stage, ${sb.stages[sb.stageIndex].label}, is ready in about 2 months.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, chargedLocal: q.equityLocal };
  }
  /* Final stage: the deed lands, closing costs once on the
     whole cost, drawn money becomes the mortgage. */
  const totalCostNative = sb.plotLocal + sb.stages.reduce((n, st) => n + st.costLocal, 0) + sb.overrunLocal;
  const closing = closingCostsQuote(S, totalCostNative, S.country);
  if (S.money.cash < closing.native) {
    sb.stageIndex -= 1; sb.stageReady = true;
    sb.drawnLocal -= q.drawLocal; sb.equityPaidLocal -= q.equityLocal; sb.overrunLocal -= q.overrunLocal;
    walletMove(S, q.equityLocal, 'Self-build final stage refunded: closing costs not covered', 'housing');
    return { ok: false, msg: `Finishing the self-build needs ${money(S, closing.native)} of closing costs in cash and you hold ${money(S, S.money.cash)}. Nothing was charged for the final stage.` };
  }
  const monthlyLocal = monthlyMortgagePayment(sb.drawnLocal, 15, sb.annualRate);
  const res = finalizePropertyPurchase(S, {
    catalogId: sb.itemId, name: sb.name, country: S.country, city: sb.city,
    district: sb.district, tier: sb.tier, rooms: sb.rooms, shape: sb.shape,
    areaM2: sb.areaM2, nativeValue: totalCostNative,
    nativeMonthlyRent: sb.nativeMonthlyRent, downInPlayerLocal: 0, happinessBoost: 8
  }, { months: 180, nativeRemaining: monthlyLocal * 180, nativeMonthlyInst: monthlyLocal,
    planKind: `15-year self-build mortgage at ${(sb.annualRate * 100).toFixed(1)}%/yr`,
    annualRate: sb.annualRate, bankKind: 'mortgage', lender: 'Bank',
    markupShare: Math.min(0.9, Math.max(0, (monthlyLocal * 180 - sb.drawnLocal) / (monthlyLocal * 180))) },
  { moveIn: true });
  if (!res.ok) return res;
  res.prop.defects = [];
  res.prop.purchaseChain = { kind: 'self-build', priceNative: totalCostNative,
    plotLocal: sb.plotLocal, overrunLocal: sb.overrunLocal,
    interestPaidLocal: sb.interestPaidLocal, modelled: true };
  const r = ensurePropertyChain(S);
  r.selfBuild = null; r.everOwned = true;
  history(S, { kind: 'self-build-completed', name: sb.name, priceNative: totalCostNative });
  const msg = `Self-build finished: ${sb.name} cost ${money(S, totalCostNative)} in all (plot, stages${sb.overrunLocal ? ` and ${money(S, sb.overrunLocal)} of bounded overruns` : ''}, modelled), closing costs ${money(S, closing.native)} charged once, and the drawn ${money(S, sb.drawnLocal)} is now a 15-year mortgage at about ${money(S, monthlyLocal)}/mo. The deed value is what it cost, not a catalogue price.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, prop: res.prop, chargedLocal: q.equityLocal + closing.native };
}

/* ---------- action dispatch and screen ---------- */
export function propertyChainAction(S, kind, id, arg) {
  ensurePropertyChain(S);
  const [a, b] = String(arg || '').split('|');
  switch (kind) {
    case 'offer': return makeOffer(S, id, Number(a) || 100,
      { finance: b === 'mortgage' ? 'mortgage' : 'cash' });
    case 'offer-equity': return makeOffer(S, id, 100, { finance: 'mortgage', equity: true, isa: true });
    case 'offer-discount': return makeOffer(S, id, 100, { finance: 'cash', discount: true, isa: true });
    case 'offer-isa': return makeOffer(S, id, 100, { finance: 'cash', isa: true });
    case 'survey': return orderSurvey(S, Number(a) || 2);
    case 'chip': return renegotiateChip(S);
    case 'gazunder': return gazunder(S);
    case 'match-gazump': return matchGazump(S);
    case 'walk-away': return walkAway(S);
    case 'exchange': return exchange(S);
    case 'complete': return completeDeal(S);
    case 'finance': return setDealFinance(S, a);
    case 'auction-bid': return auctionBid(S, id, Number(a) || 100);
    case 'bridging': return takeBridging(S);
    case 'repay-bridging': return repayBridging(S);
    case 'isa-open': return openIsa(S);
    case 'isa-save': return saveIsa(S, Number(a) || 0);
    case 'isa-withdraw': return withdrawIsa(S);
    case 'remediate': return remediate(S, id, a);
    case 'equity-tranche': return payEquityTranche(S, id, Number(a) || 10);
    case 'right-to-buy': return buyRightToBuy(S);
    case 'self-build-start': return startSelfBuild(S);
    case 'self-build-stage': return paySelfBuildStage(S);
    default: return { ok: false, msg: 'Unknown property chain action.' };
  }
}
export function renderPropertyChainHtml(S, esc) {
  if (!adult(S)) return '';
  const r = ensurePropertyChain(S);
  const p = chainProfile(S.country);
  const st = schemeStatus(S);
  const btn = (kind, id, arg, label, disabled = false) =>
    `<button class="btn btn-sm" data-action="property-chain" data-kind="${kind}" data-id="${esc(id || '')}" data-arg="${esc(arg || '')}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
  const parts = [];
  parts.push(`<p class="muted">Buying through the chain (modelled): ${esc(p.formWords)}. Deposit at exchange ${pctWord(p.depositPct)} of the price. ${esc(p.schemeWords)} Shared ownership (buy a share, rent the rest) stands in the housing section, not here; a shared-equity loan below is a different thing.</p>`);
  const deal = r.deal;
  if (deal) {
    const ex = deal.stage === 'offered' ? exchangeQuote(S) : null;
    parts.push(`<div><strong>${esc(deal.listing.name)}</strong> — ${esc(deal.stage)} at ${money(S, deal.priceNative)} (${esc(deal.finance)}, modelled). Fees spent: legal ${money(S, deal.legalFeeLocal)}, survey ${money(S, deal.surveyFeeLocal)}${deal.depositPaidLocal ? `, deposit paid ${money(S, deal.depositPaidLocal)}` : ''}.</div>`);
    if (deal.gazump) parts.push(`<p class="muted">Gazumped: match ${money(S, deal.gazump.riseLocal)} more or walk away losing the fees (modelled).</p><div>${btn('match-gazump', '', '', `Match the higher offer · +${money(S, deal.gazump.riseLocal)}`)} ${btn('walk-away', '', '', 'Walk away, lose the fees')}</div>`);
    else if (deal.stage === 'offered') {
      parts.push(`<div>${[1, 2, 3].map(l => btn('survey', '', String(l), `Survey level ${l} · ${money(S, surveyQuote(S, l).feeLocal)}`)).join(' ')}</div>`);
      if (deal.defectsKnown?.length)
        parts.push(`<p class="muted">Survey found: ${esc(deal.defectsKnown.map(d => d.label).join('; '))} (modelled).</p><div>${btn('chip', '', '', 'Ask for the defect price chip')}</div>`);
      parts.push(`<div>${btn('finance', '', deal.finance === 'mortgage' ? 'cash' : 'mortgage', deal.finance === 'mortgage' ? 'Switch to cash' : 'Switch to mortgage')} ${p.gazump ? btn('gazunder', '', '', 'Gazunder 3% (risky)') : ''} ${btn('exchange', '', '', `Exchange · deposit ${money(S, ex?.depositLocal || 0)}`, !ex?.ok)} ${btn('walk-away', '', '', 'Walk away, lose the fees')}</div>`);
      if (ex && !ex.ok) parts.push(`<p class="muted">${esc(ex.words)}</p>`);
    } else if (deal.stage === 'exchanged') {
      parts.push(`<div>${btn('complete', '', '', 'Complete the purchase')} ${btn('walk-away', '', '', 'Walk away, forfeit the deposit')}</div>`);
    } else if (deal.stage === 'auctionWon') {
      const bq = bridgingQuote(S);
      parts.push(`<p class="muted">Auction completion deadline: ${monthsWord(Math.max(0, deal.auctionDeadlineAbs - absIdx(S)))} left (modelled).</p><div>${btn('complete', '', '', 'Complete the auction purchase')} ${bq.ok ? btn('bridging', '', '', `Bridging loan · ${money(S, bq.amountLocal)}`) : ''} ${btn('walk-away', '', '', 'Walk away, forfeit the deposit')}</div>`);
    }
  } else {
    for (const l of chainListings(S)) {
      parts.push(`<div><strong>${esc(l.name)}</strong>, ${esc(l.city)} — ${l.kind === 'auction' ? 'guide' : 'asking'} ${money(S, l.askingNative)} (modelled)${l.fallThrough ? ', relisted after a fall-through, price cut 2%' : ''}.<br><span class="muted">${esc(l.words)}</span><br>`);
      if (l.kind === 'auction') {
        parts.push(`${[95, 100, 110].map(pct => btn('auction-bid', l.id, String(pct), `Bid ${pct}% of guide`)).join(' ')}</div>`);
      } else {
        parts.push(`${btn('offer', l.id, '97|cash', 'Offer 97% cash')} ${btn('offer', l.id, '100|cash', 'Offer asking, cash')} ${btn('offer', l.id, '100|mortgage', 'Offer asking, mortgage')}`
          + `${st.equity.stands ? ' ' + btn('offer-equity', l.id, '', 'Offer with shared-equity loan') : ''}`
          + `${st.discount.stands ? ' ' + btn('offer-discount', l.id, '', 'Offer at discount-market price') : ''}`
          + `${st.isa.stands ? ' ' + btn('offer-isa', l.id, '', 'Offer using first-home help') : ''}</div>`);
      }
    }
  }
  const isaQ = isaQuote(S);
  parts.push(`<p class="muted">${esc(isaQ.words)}</p>`);
  if (!isaQ.flat && !isaQ.open && isaQ.ok) parts.push(`<div>${btn('isa-open', '', '', 'Open the deposit-bonus account')}</div>`);
  if (isaQ.open) parts.push(`<div>${btn('isa-save', '', String(Math.max(1, Math.round(isaQ.capYearLocal / 4))), `Save ${money(S, Math.max(1, Math.round(isaQ.capYearLocal / 4)))}`)} ${btn('isa-withdraw', '', '', 'Withdraw (charge applies)')}</div>`);
  const rtbQ = rightToBuyQuote(S);
  parts.push(`<p class="muted">${esc(rtbQ.words)}</p>`);
  if (rtbQ.ok) parts.push(`<div>${btn('right-to-buy', '', '', `Buy your social home · ${money(S, rtbQ.totalLocal)} in all`)}</div>`);
  if (r.selfBuild) {
    const sq = selfBuildStageQuote(S);
    parts.push(`<p class="muted">Self-build running: drawn ${money(S, r.selfBuild.drawnLocal)}, overruns so far ${money(S, r.selfBuild.overrunLocal)} (modelled). ${esc(sq.words)}</p><div>${btn('self-build-stage', '', '', `Build: ${esc(sq.stage?.label || 'next stage')}`, !sq.ok)}</div>`);
  } else {
    const sbQ = selfBuildQuote(S);
    parts.push(`<p class="muted">${esc(sbQ.words)}</p>`);
    if (sbQ.ok) parts.push(`<div>${btn('self-build-start', '', '', `Start self-build · plot ${money(S, sbQ.plotLocal)}`)}</div>`);
  }
  for (const prop of S.housing?.properties || []) {
    const defects = openDefects(prop);
    if (defects.length) {
      parts.push(`<p class="muted">${esc(disclosureWords(S, prop))}</p><div>${defects.map(d => btn('remediate', prop.id, d.id, `Fix ${CHAIN_DEFECTS[d.id].label.split(' (')[0]} · ${money(S, remediateQuote(S, prop.id, d.id).costLocal)}`)).join(' ')}</div>`);
    }
    if (prop.sharedEquity?.pctLeft > 0) {
      const eq = equityStaircaseQuote(S, prop.id);
      parts.push(`<p class="muted">${esc(eq.words)}</p><div>${btn('equity-tranche', prop.id, '10', `Repay 10% equity tranche · ${money(S, eq.totalLocal)}`)}</div>`);
    }
    if (prop.rightToBuy) {
      const claw = rtbClawbackLocal(prop, absIdx(S));
      parts.push(`<p class="muted">Right-to-buy discount ${money(S, prop.rightToBuy.discountLocal)}: selling now repays ${money(S, claw)} of it on the falling scale (modelled).</p>`);
    }
    if (prop.discountMarketPct > 0)
      parts.push(`<p class="muted">Discount-market home: it resells at the same ${pctWord(prop.discountMarketPct)} discount for good (modelled).</p>`);
  }
  if ((S.money.loans || []).some(l => l.purpose === 'bridging'))
    parts.push(`<div>${btn('repay-bridging', '', '', 'Repay the bridging loan in full')}</div>`);
  return `<div class="card"><div class="section-head"><h3>Buying a home: chain, survey, defects and first-home help</h3></div>${parts.join('')}</div>`;
}
export { defectChipPct, defectInsuranceLoad, equityRepayLocal, rtbClawbackLocal, discountResaleFactor };
