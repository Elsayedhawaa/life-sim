/* Weak33-C — home retrofit, planning permission, tenancy deposit
 * protection and landlord licensing: ONE owner for fitting
 * insulation, a heat pump, solar battery storage and double
 * glazing; for extending, converting a loft or adding a
 * conservatory with or without permission; for protecting a
 * tenancy deposit in a scheme and having a dispute adjudicated;
 * and for the landlord licence a let home needs in some places.
 * The country table and its honest no-system cases live in
 * data/homeRetrofitData.js.
 *
 * Money rules, the same as every weak slice: quote = charge to
 * the unit, every figure labelled modelled where it is printed,
 * era gates named in the words, and no money printer — a grant
 * pays only a share of the cost, the monthly energy saving is
 * capped under the bill actually recorded (and under what the
 * existing rooftop solar already saves, so the two together
 * never pass the bill), resale uplift is a bounded fraction of
 * the cost, adjudication shares sum exactly to the deposit, and
 * a rent repayment order is capped at a named number of months.
 * Outcomes (a neighbour objection, a refusal, an appeal, an
 * adjudication share, an enforcement visit) use a hash of the
 * record and the date, never the life's seeded stream, so adding
 * this system does not move any other roll in a saved life.
 *
 * Reconciliation, so nothing is charged twice: the deposit
 * itself stays with propertyLandlord (landlord side) and
 * playerTenancy (tenant side) — this file only registers its
 * protection, prices a late-protection penalty, and adjudicates
 * a settlement those files already opened. Building service
 * charges stay with propertyTenure; a licence fee and its safety
 * certificates are the landlord's own. A short-let licence
 * (weak32-A) is a different licence from a landlord licence.
 * The monthly tick runs after the settlement's wallet moves,
 * beside the tenure and home-leisure ticks, and an old save with
 * no records here is charged nothing: the one exception is a
 * let home in a licensing country, which gets a warning and a
 * grace period first, never a surprise charge. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { hashSeed, clamp, nextId } from '../core/rng.js';
import { energyBaseMonthlyLocal } from './utilityBills.js';
import { addPropertyGrowthNative, propertyValueLocal } from './propertyValue.js';
import { flatRoomCounts } from './landSpec.js';
import { payDepositOut } from './propertyLandlord.js';
import {
  HOME_RETROFIT_COUNTRY, RETROFIT_MEASURES, PLANNING_KINDS,
  homeRetrofitProfile, ensureHomeRetrofitRecord
} from '../data/homeRetrofitData.js';

export { HOME_RETROFIT_COUNTRY, RETROFIT_MEASURES, PLANNING_KINDS, ensureHomeRetrofitRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const yearsWord = n => `${n} year${n === 1 ? '' : 's'}`;
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const roomsWord = n => `${n} room${n === 1 ? '' : 's'}`;
const pctWord = p => `${Math.round(p * 100)}%`;
const countryName = S => getCountry(S.country)?.name || S.country;
export const ensureHomeRetrofit = S => ensureHomeRetrofitRecord(S);
const adult = S => (Number(S.player?.age) || 0) >= 18;
/* One month's standard rent in era money: the yardstick every
   price in this file is a multiple of. */
const rentYardstick = S => eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);
const eraRent = (S, mult) => round(rentYardstick(S) * mult);
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
/* Owned homes in the country the player lives in. A flat inside
   a building the player owns whole is a unit record; retrofit and
   planning act on whole homes and on the home lived in. */
export function ownedHomesHere(S) {
  return (S.housing?.properties || []).filter(p => p && typeof p === 'object'
    && (p.country || S.country) === S.country && !p.ruralCabin);
}
export function findOwnedHome(S, propId) {
  const homes = ownedHomesHere(S);
  if (propId) return homes.find(p => p.id === propId) || null;
  return homes.find(p => p.id === S.housing?.currentHomeId) || homes[0] || null;
}
const livedIn = (S, prop) => !!prop && prop.id === S.housing?.currentHomeId;
const letOut = (S, prop) => !!prop && !!prop.rentedOut && !livedIn(S, prop)
  && prop.tenantMode !== 'short_term'
  && !!(prop.landlord?.tenant || prop.rentedOut);

/* ================= Retrofit =================
 * Four measures, each once per home. The grant pays a share of
 * the gross cost where and when one is modelled, more on a low
 * income, capped; the player pays the rest, in cash or on a
 * bank loan booked into the same loans ledger every other loan
 * uses. The saving is a share of the recorded energy bill,
 * capped so retrofit plus existing solar stay under the bill.
 * Payback is named plainly, including when it is long. The
 * energy rating rises by named points; resale uplift is a
 * bounded fraction of the gross cost, under the net cost. */
export function energyScoreOf(prop) {
  const s = Number(prop?.energyScore);
  return Number.isFinite(s) && s > 0 ? clamp(s) : 45;
}
export function energyGradeOf(score) {
  return score >= 85 ? 'A' : score >= 72 ? 'B' : score >= 60 ? 'C'
    : score >= 48 ? 'D' : score >= 36 ? 'E' : score >= 24 ? 'F' : 'G';
}
function monthlyIncomeLocal(S) {
  return round(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal ?? 0);
}
export function retrofitSavingShare(S, prop) {
  const h = ensureHomeRetrofit(S);
  const share = h.retrofits.filter(r => r.propId === prop?.id)
    .reduce((n, r) => n + (RETROFIT_MEASURES[r.measure]?.savePct || 0), 0);
  return Math.min(0.60, share);
}
/* The saving actually paid each month: a share of the recorded
   bill, and never so much that retrofit plus the existing solar
   saving (40% of the bill, weak16) pass 85% of that bill. */
export function retrofitMonthlySavingLocal(S, prop) {
  if (!livedIn(S, prop)) return 0;
  const bill = energyBaseMonthlyLocal(S);
  if (bill <= 0) return 0;
  const solarShare = Array.isArray(prop.upgrades) && prop.upgrades.includes('solar') ? 0.40 : 0;
  const room = Math.max(0, 0.85 - solarShare);
  return Math.min(round(bill * retrofitSavingShare(S, prop)), round(bill * room));
}
export function retrofitQuote(S, measure, propId) {
  const spec = RETROFIT_MEASURES[measure];
  const p = homeRetrofitProfile(S.country).retro;
  if (!spec) return { ok: false, modelled: true, words: 'That measure is not on the card (modelled).' };
  const prop = findOwnedHome(S, propId);
  if (!prop) {
    return { ok: false, modelled: true,
      words: `You own no home in ${countryName(S)} to fit ${spec.label.toLowerCase()} to (modelled). A landlord fits these things, not a tenant.` };
  }
  const h = ensureHomeRetrofit(S);
  if (h.retrofits.some(r => r.propId === prop.id && r.measure === measure)) {
    return { ok: false, modelled: true, prop,
      words: `${prop.name} already has ${spec.label.toLowerCase()} fitted (modelled). Fitting it twice saves nothing more.` };
  }
  if (measure === 'glazing' && S.year < p.glazingFrom) {
    return { ok: false, modelled: true, prop,
      words: `Double glazing is not a normal fitting in ${countryName(S)} in ${S.year} (modelled: it arrives around ${p.glazingFrom}), so there is none to buy.` };
  }
  if (measure === 'battery' && S.year < p.batteryFrom) {
    return { ok: false, modelled: true, prop,
      words: `Home solar battery storage is not sold in ${countryName(S)} in ${S.year} (modelled: it arrives around ${p.batteryFrom}), so there is none to buy.` };
  }
  if (measure === 'battery' && !(Array.isArray(prop.upgrades) && prop.upgrades.includes('solar'))) {
    return { ok: false, modelled: true, prop,
      words: `A solar battery stores what rooftop panels make, and ${prop.name} has no rooftop solar yet (modelled). Fit the panels first; the battery is extra storage on top of them, not a second solar saving.` };
  }
  const premium = measure === 'heatpump' && S.year < p.heatFrom;
  if (measure === 'heatpump' && S.year < p.heatFrom - 30) {
    return { ok: false, modelled: true, prop,
      words: `A heat pump for a home is not a thing you can buy in ${countryName(S)} in ${S.year} (modelled: rare from about ${p.heatFrom - 30}, mainstream from about ${p.heatFrom}).` };
  }
  const grossLocal = eraRent(S, spec.costRent * (premium ? 1.6 : 1));
  const income = monthlyIncomeLocal(S);
  const lowIncome = income < eraRent(S, 1.5);
  const grantShare = p.grantFrom && S.year >= p.grantFrom && !premium
    ? (lowIncome ? p.grantLowPct : p.grantPct) : 0;
  const grantCapLocal = eraRent(S, 3.5);
  const grantLocal = Math.min(round(grossLocal * grantShare), grantCapLocal);
  const netLocal = grossLocal - grantLocal;
  const billLocal = livedIn(S, prop) ? energyBaseMonthlyLocal(S) : 0;
  const solarShare = Array.isArray(prop.upgrades) && prop.upgrades.includes('solar') ? 0.40 : 0;
  const shareAfter = Math.min(0.60, retrofitSavingShare(S, prop) + spec.savePct);
  const savingLocal = billLocal > 0
    ? Math.min(round(billLocal * shareAfter), round(billLocal * Math.max(0, 0.85 - solarShare)))
      - retrofitMonthlySavingLocal(S, prop)
    : 0;
  const paybackYears = savingLocal > 0 ? Math.round((netLocal / (savingLocal * 12)) * 10) / 10 : null;
  const scoreBefore = energyScoreOf(prop);
  const scoreAfter = clamp(scoreBefore + spec.epcPoints);
  const upliftLocal = round(grossLocal * spec.upliftPct);
  const loanMonths = 60;
  const loanRate = 0.06;
  const loanTotalLocal = round(netLocal * (1 + loanRate * (loanMonths / 12) * 0.55));
  const loanMonthlyLocal = Math.ceil(loanTotalLocal / loanMonths);
  const grantWords = grantLocal > 0
    ? `A grant pays ${money(S, grantLocal)} of it (${pctWord(grantShare)} of the cost${lowIncome ? ' on a low income' : ''}, capped at ${money(S, grantCapLocal)}, modelled), so you pay ${money(S, netLocal)}.`
    : premium
      ? `Heat pumps are not mainstream here until about ${p.heatFrom} (modelled), so this early fitting costs 60% more and no grant pays toward it${p.grantFrom && S.year < p.grantFrom ? ` — household support starts around ${p.grantFrom}` : ''}: you pay the whole ${money(S, netLocal)}.`
      : p.grantFrom && S.year < p.grantFrom
        ? `No household grant for this exists in ${countryName(S)} in ${S.year} (modelled: support starts around ${p.grantFrom}), so you pay the whole ${money(S, netLocal)}.`
        : `No grant pays toward it in ${countryName(S)} (modelled), so you pay the whole ${money(S, netLocal)}.`;
  const savingWords = livedIn(S, prop) && savingLocal > 0
    ? `It saves about ${money(S, savingLocal)} a month on your recorded energy bill of ${money(S, billLocal)} (modelled ${pctWord(spec.savePct)} of the bill, capped so all savings together stay under the bill), so the money you pay back takes about ${paybackYears} year${paybackYears === 1 ? '' : 's'} to come back in lower bills.`
    : livedIn(S, prop)
      ? `No energy saving is recorded for it at ${prop.name} yet (modelled: no recorded energy bill to save against in ${S.year}), so there is no payback in lower bills to quote.`
    : `The tenant pays the energy bills at ${prop.name}, so the saving is theirs, not yours (modelled): for you this is rating and resale value only, and there is no payback in bills.`;
  const words = `${spec.label} at ${prop.name} costs ${money(S, grossLocal)} fitted (modelled). ${grantWords} ${savingWords} The energy rating rises from ${energyGradeOf(scoreBefore)} to ${energyGradeOf(scoreAfter)} (modelled, ${spec.epcPoints} points), and resale value rises by about ${money(S, upliftLocal)} (${pctWord(spec.upliftPct)} of the cost, modelled) — less than it costs, so this is for lower bills and a warmer home, not a flip. On a bank loan over ${monthsWord(loanMonths)} it is ${money(S, loanMonthlyLocal)} a month, ${money(S, loanTotalLocal)} in all (modelled).`;
  return { ok: true, measure, prop, grossLocal, grantLocal, grantShare,
    grantCapLocal, netLocal, billLocal, savingLocal, paybackYears,
    scoreBefore, scoreAfter, upliftLocal, premium, lowIncome,
    loanMonths, loanTotalLocal, loanMonthlyLocal, modelled: true, words };
}
export function fitRetrofit(S, measure, propId, payBy = 'cash') {
  const h = ensureHomeRetrofit(S);
  const q = retrofitQuote(S, measure, propId);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const spec = RETROFIT_MEASURES[measure];
  if (payBy === 'loan') {
    const income = monthlyIncomeLocal(S);
    if (income < q.loanMonthlyLocal * 3) {
      return { ok: false, quote: q,
        msg: `The bank will not lend for ${spec.label.toLowerCase()} at ${q.prop.name} (modelled): ${money(S, q.loanMonthlyLocal)} a month needs an income of about ${money(S, q.loanMonthlyLocal * 3)} a month and yours is ${money(S, income)}. Nothing was charged; pay in cash or leave it.` };
    }
    S.money.loans = S.money.loans || [];
    S.money.loans.push({ id: nextId(S, 'loan'), label: `Home retrofit loan: ${spec.label} at ${q.prop.name} (modelled)`,
      balance: q.loanTotalLocal, monthlyPayment: q.loanMonthlyLocal,
      annualRate: 0.06, flatMarkup: q.netLocal > 0 ? q.loanTotalLocal / q.netLocal : 1,
      remainingMonths: q.loanMonths, country: S.country, missedMonths: 0 });
    walletMove(S, q.netLocal, `Bank loan drawn for ${spec.label.toLowerCase()} (modelled)`, 'housing');
  } else if ((Number(S.money.cash) || 0) < q.netLocal) {
    return { ...cashRefusal(S, spec.label, q.netLocal), quote: q };
  }
  walletMove(S, -q.netLocal, `${spec.label} fitted at ${q.prop.name} (modelled${q.grantLocal > 0 ? ', after grant' : ''})`, 'housing');
  const rec = { id: nextId(S, 'retrofit'), propId: q.prop.id, measure,
    fittedYear: S.year, fittedAbs: absIdx(S), grossLocal: q.grossLocal,
    grantLocal: q.grantLocal, netLocal: q.netLocal, upliftLocal: q.upliftLocal,
    totalSavedLocal: 0, modelled: true };
  h.retrofits.push(rec);
  q.prop.energyScore = q.scoreAfter;
  const upliftNative = round(convertCurrency(q.upliftLocal, S.country, q.prop.country || S.country, S.year));
  addPropertyGrowthNative(S, q.prop, upliftNative);
  const msg = `Fitted ${spec.label.toLowerCase()} at ${q.prop.name} for ${money(S, q.netLocal)}${q.grantLocal > 0 ? ` after a ${money(S, q.grantLocal)} grant` : ''} (modelled, ${money(S, q.grossLocal)} gross)${payBy === 'loan' ? `, on a bank loan of ${money(S, q.loanMonthlyLocal)} a month for ${monthsWord(q.loanMonths)}` : ''}. The energy rating is now ${energyGradeOf(q.scoreAfter)} (modelled)${livedIn(S, q.prop) ? ` and about ${money(S, q.savingLocal)} a month comes off the energy bill, capped under the bill itself` : ', and the tenant gets the bill saving'}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: rec };
}
export function retrofitWords(S, rec) {
  const spec = RETROFIT_MEASURES[rec.measure];
  const prop = ownedHomesHere(S).find(p => p.id === rec.propId);
  return `${spec?.label || rec.measure} at ${prop?.name || 'a home you owned'} (modelled): fitted in ${rec.fittedYear} for ${money(S, rec.netLocal)} after grant, ${money(S, rec.totalSavedLocal)} saved on bills so far.`;
}

/* ================= Planning permission =================
 * Extension, loft conversion, conservatory. Where a permitted-
 * development route is modelled, a loft or conservatory takes
 * it: a smaller certificate fee and no refusal. An extension,
 * and everything where no such route exists, is a full
 * application: fee first, neighbours may object, the council
 * may refuse, and an appeal costs more and may still fail.
 * Building then takes months; the added area derives its rooms
 * from the settled size bands (flatRoomCounts), never a typed-in
 * count. Value uplift is a bounded fraction of the build cost.
 * Building with no permission at all saves the fee and the wait
 * and risks enforcement for four years: removal cost, a fine,
 * and the rooms and value taken back. */
export function planningQuote(S, kind, propId, route = 'apply') {
  const spec = PLANNING_KINDS[kind];
  const p = homeRetrofitProfile(S.country).plan;
  if (!spec) return { ok: false, modelled: true, words: 'That building work is not on the card (modelled).' };
  const prop = findOwnedHome(S, propId);
  if (!prop) {
    return { ok: false, modelled: true,
      words: `You own no home in ${countryName(S)} to build a ${spec.label.toLowerCase()} on (modelled).` };
  }
  const h = ensureHomeRetrofit(S);
  const live = h.projects.find(pr => pr.propId === prop.id
    && ['applied', 'refused', 'building'].includes(pr.status));
  if (live) {
    return { ok: false, modelled: true, prop,
      words: `A ${PLANNING_KINDS[live.kind]?.label.toLowerCase() || 'project'} at ${prop.name} is already ${live.status} (modelled). Finish or settle that before starting more building work there.` };
  }
  const areaBefore = Math.max(0, round(prop.areaM2) || 80);
  const addedArea = h.projects.filter(pr => pr.propId === prop.id && pr.status === 'built')
    .reduce((n, pr) => n + num(pr.areaM2), 0);
  if (addedArea + spec.areaM2 > areaBefore * 0.9) {
    return { ok: false, modelled: true, prop,
      words: `${prop.name} has already grown by ${addedArea} m² (modelled). Another ${spec.areaM2} m² ${spec.label.toLowerCase()} would more than nearly double the home, and no permission covers that here.` };
  }
  const pdRoute = p.pd && kind !== 'extension';
  const fullFeeLocal = eraRent(S, p.feeRent);
  const feeLocal = route === 'unpermitted' ? 0 : pdRoute ? round(fullFeeLocal * 0.4) : fullFeeLocal;
  const buildLocal = eraRent(S, spec.costRentPerM2 * spec.areaM2);
  const upliftLocal = round(buildLocal * spec.upliftPct);
  const derivedBefore = flatRoomCounts(areaBefore);
  const derivedAfter = flatRoomCounts(areaBefore + spec.areaM2);
  const addedRooms = Math.max(1, Math.min(2, derivedAfter.rooms - derivedBefore.rooms));
  const addedBedrooms = kind === 'conservatory' ? 0
    : Math.max(0, Math.min(1, derivedAfter.bedrooms - derivedBefore.bedrooms));
  const appealLocal = round(fullFeeLocal * 1.5);
  const routeWords = route === 'unpermitted'
    ? `Building it with no permission saves the ${money(S, pdRoute ? feeLocal : fullFeeLocal)} fee and the wait, and risks enforcement for 4 years (modelled ${p.enforcementPct}% a year): removal at about ${money(S, round(buildLocal * 0.4))}, a fine, and the rooms and value taken back.`
    : pdRoute
      ? `This is permitted development here (modelled): a ${money(S, feeLocal)} certificate fee and no refusal to fear, though the building rules still apply.`
      : `This needs a full application here (modelled): a ${money(S, feeLocal)} fee, neighbours may object (${p.objectionPct}% modelled), refusal runs about ${p.refusalPct}%${p.objectionPct ? ' and more when neighbours object' : ''}, and an appeal costs ${money(S, appealLocal)} and succeeds about 40% of the time (modelled).`;
  const words = `${kind === 'extension' ? 'An' : 'A'} ${spec.label.toLowerCase()} at ${prop.name} adds ${spec.areaM2} m² and ${roomsWord(addedRooms)}${addedBedrooms ? `, ${addedBedrooms} of them a bedroom` : ''} (modelled, rooms derived from the new size). Building costs ${money(S, buildLocal)} and takes ${monthsWord(spec.buildMonths)} (modelled), and resale value rises by about ${money(S, upliftLocal)} (${pctWord(spec.upliftPct)} of the build cost, modelled) — less than it costs. ${routeWords}`;
  return { ok: true, kind, prop, route, pdRoute, feeLocal, fullFeeLocal,
    buildLocal, upliftLocal, appealLocal, areaM2: spec.areaM2,
    addedRooms, addedBedrooms, buildMonths: spec.buildMonths,
    refusalPct: p.refusalPct, objectionPct: p.objectionPct,
    enforcementPct: p.enforcementPct, modelled: true, words };
}
function startBuild(S, rec, q) {
  rec.status = 'building';
  rec.buildEndsAbs = absIdx(S) + q.buildMonths;
  rec.buildLocal = q.buildLocal;
  rec.upliftLocal = q.upliftLocal;
  rec.areaM2 = q.areaM2;
  rec.addedRooms = q.addedRooms;
  rec.addedBedrooms = q.addedBedrooms;
}
export function applyPlanning(S, kind, propId, route = 'apply') {
  const h = ensureHomeRetrofit(S);
  const q = planningQuote(S, kind, propId, route);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  const spec = PLANNING_KINDS[kind];
  const totalLocal = q.feeLocal + q.buildLocal;
  if ((Number(S.money.cash) || 0) < totalLocal) {
    return { ...cashRefusal(S, `The ${spec.label.toLowerCase()} and its fee`, totalLocal), quote: q };
  }
  if (q.feeLocal > 0) {
    walletMove(S, -q.feeLocal, q.pdRoute
      ? `Permitted-development certificate, ${spec.label.toLowerCase()} at ${q.prop.name} (modelled)`
      : `Planning application fee, ${spec.label.toLowerCase()} at ${q.prop.name} (modelled)`, 'housing');
  }
  const rec = { id: nextId(S, 'planning'), propId: q.prop.id, kind,
    route, pdRoute: q.pdRoute, appliedAbs: absIdx(S), feeLocal: q.feeLocal,
    status: 'applied', modelled: true };
  h.projects.push(rec);
  if (route === 'unpermitted') {
    walletMove(S, -q.buildLocal, `${spec.label} building work at ${q.prop.name}, no permission (modelled)`, 'housing');
    startBuild(S, rec, q);
    rec.unpermittedUntilAbs = absIdx(S) + 48;
    const msg = `Builders started the ${spec.label.toLowerCase()} at ${q.prop.name} with no permission at all (modelled): ${money(S, q.buildLocal)} of building work, no fee paid, done in ${monthsWord(q.buildMonths)}. Enforcement can order it removed for 4 years.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q, record: rec };
  }
  if (q.pdRoute) {
    walletMove(S, -q.buildLocal, `${spec.label} building work at ${q.prop.name} (modelled)`, 'housing');
    startBuild(S, rec, q);
    const msg = `Permitted development confirmed for the ${spec.label.toLowerCase()} at ${q.prop.name} (modelled): ${money(S, q.feeLocal)} certificate fee and ${money(S, q.buildLocal)} of building work, done in ${monthsWord(q.buildMonths)}.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q, record: rec };
  }
  const objected = (hashSeed(`${rec.id}:${q.prop.id}:${kind}:planning-objection:${absIdx(S)}`) % 100) < q.objectionPct;
  const refusalPct = q.refusalPct + (objected ? 15 : 0);
  const refused = (hashSeed(`${rec.id}:${q.prop.id}:${kind}:planning-decision:${absIdx(S)}`) % 100) < refusalPct;
  rec.objected = objected;
  if (refused) {
    rec.status = 'refused';
    rec.appealLocal = q.appealLocal;
    rec.buildLocal = q.buildLocal;
    rec.upliftLocal = q.upliftLocal;
    rec.areaM2 = q.areaM2;
    rec.addedRooms = q.addedRooms;
    rec.addedBedrooms = q.addedBedrooms;
    rec.buildMonths = q.buildMonths;
    const msg = `Planning permission for the ${spec.label.toLowerCase()} at ${q.prop.name} was refused (modelled)${objected ? ' after neighbours objected' : ''}. The ${money(S, q.feeLocal)} fee is gone. An appeal costs ${money(S, q.appealLocal)} and succeeds about 40% of the time (modelled), or the idea can be dropped.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q, record: rec, refused: true, objected };
  }
  walletMove(S, -q.buildLocal, `${spec.label} building work at ${q.prop.name} (modelled)`, 'housing');
  startBuild(S, rec, q);
  const msg = `Planning permission granted for the ${spec.label.toLowerCase()} at ${q.prop.name} (modelled)${objected ? ', neighbours objected and were heard first' : ''}: ${money(S, q.feeLocal)} fee and ${money(S, q.buildLocal)} of building work, done in ${monthsWord(q.buildMonths)}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: rec, refused: false, objected };
}
export function appealPlanning(S, projectId) {
  const h = ensureHomeRetrofit(S);
  const rec = h.projects.find(pr => pr.id === projectId);
  if (!rec || rec.status !== 'refused') {
    return { ok: false, msg: 'There is no refused application there to appeal (modelled).' };
  }
  const prop = ownedHomesHere(S).find(p => p.id === rec.propId);
  const spec = PLANNING_KINDS[rec.kind];
  if ((Number(S.money.cash) || 0) < rec.appealLocal + rec.buildLocal) {
    return cashRefusal(S, 'The appeal and the building work', rec.appealLocal + rec.buildLocal);
  }
  walletMove(S, -rec.appealLocal, `Planning appeal, ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} (modelled)`, 'housing');
  const won = (hashSeed(`${rec.id}:${rec.propId}:planning-appeal:${absIdx(S)}`) % 100) < 40;
  if (!won) {
    rec.status = 'appeal-lost';
    const msg = `The planning appeal for the ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} was dismissed (modelled). The ${money(S, rec.appealLocal)} appeal cost is gone and nothing is built.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, record: rec, won: false };
  }
  walletMove(S, -rec.buildLocal, `${spec.label} building work at ${prop?.name || 'your home'} (modelled)`, 'housing');
  rec.status = 'building';
  rec.buildEndsAbs = absIdx(S) + rec.buildMonths;
  const msg = `The planning appeal for the ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} succeeded (modelled): ${money(S, rec.appealLocal)} of appeal cost, then ${money(S, rec.buildLocal)} of building work, done in ${monthsWord(rec.buildMonths)}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, record: rec, won: true };
}
export function dropPlanning(S, projectId) {
  const h = ensureHomeRetrofit(S);
  const rec = h.projects.find(pr => pr.id === projectId);
  if (!rec || rec.status !== 'refused') return { ok: false, msg: 'There is no refused application there to drop (modelled).' };
  rec.status = 'dropped';
  const prop = ownedHomesHere(S).find(p => p.id === rec.propId);
  const msg = `Dropped the refused ${PLANNING_KINDS[rec.kind].label.toLowerCase()} idea at ${prop?.name || 'your home'} (modelled). The ${money(S, rec.feeLocal)} application fee stays spent.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, record: rec };
}
/* Retrospective permission for work built without it: a higher
   fee, and the same refusal risk; granted, the enforcement
   clock stops. */
export function regularisePlanning(S, projectId) {
  const h = ensureHomeRetrofit(S);
  const rec = h.projects.find(pr => pr.id === projectId);
  if (!rec || rec.route !== 'unpermitted' || !['building', 'built'].includes(rec.status)) {
    return { ok: false, msg: 'There is no unpermitted work there to regularise (modelled).' };
  }
  const p = homeRetrofitProfile(S.country).plan;
  const feeLocal = round(eraRent(S, p.feeRent) * 1.5);
  const prop = ownedHomesHere(S).find(x => x.id === rec.propId);
  if ((Number(S.money.cash) || 0) < feeLocal) return cashRefusal(S, 'Retrospective permission', feeLocal);
  walletMove(S, -feeLocal, `Retrospective planning application at ${prop?.name || 'your home'} (modelled)`, 'housing');
  const refused = (hashSeed(`${rec.id}:planning-regularise:${absIdx(S)}`) % 100) < p.refusalPct + 10;
  if (refused) {
    const msg = `Retrospective permission for the ${PLANNING_KINDS[rec.kind].label.toLowerCase()} at ${prop?.name || 'your home'} was refused (modelled). The ${money(S, feeLocal)} fee is gone and enforcement can still order it removed.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, record: rec, refused: true, feeLocal };
  }
  rec.route = 'regularised';
  rec.unpermittedUntilAbs = 0;
  const msg = `Retrospective permission granted for the ${PLANNING_KINDS[rec.kind].label.toLowerCase()} at ${prop?.name || 'your home'} (modelled) for a ${money(S, feeLocal)} fee. The enforcement risk ends.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, record: rec, refused: false, feeLocal };
}
export function planningWords(S, rec) {
  const prop = ownedHomesHere(S).find(p => p.id === rec.propId);
  const spec = PLANNING_KINDS[rec.kind];
  if (rec.status === 'building') {
    const left = Math.max(0, rec.buildEndsAbs - absIdx(S));
    return `The ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} is building (modelled): ${monthsWord(left)} to go${rec.route === 'unpermitted' ? ', with no permission and enforcement risk standing' : ''}.`;
  }
  if (rec.status === 'built') {
    return `The ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} is built (modelled): ${rec.areaM2} m² and ${roomsWord(rec.addedRooms)} added${rec.route === 'unpermitted' ? ', still with no permission and enforcement risk standing' : ''}.`;
  }
  if (rec.status === 'refused') {
    return `The ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} was refused permission (modelled). Appeal for ${money(S, rec.appealLocal)} or drop it.`;
  }
  return `The ${spec.label.toLowerCase()} at ${prop?.name || 'your home'} is ${rec.status} (modelled).`;
}

/* ================= Tenancy deposit protection =================
 * The deposit money itself stays where it always was:
 * propertyLandlord holds a tenant's deposit and opens its
 * settlement, playerTenancy refunds the player's own. This
 * section adds the scheme around it. As landlord: register the
 * deposit where the law requires it, inside the deadline or
 * late with a penalty standing; a pending settlement can go to
 * scheme adjudication instead of keep / return / half, and the
 * shares sum exactly to the deposit. As tenant: see whether
 * your landlord protected yours, claim the late-protection
 * penalty where one is modelled, and have the itemised
 * deductions adjudicated before you move — the cap the scheme
 * sets is the cap closePlayerLease then reads, so the refund
 * itself is still paid once, by the file that always paid it. */
export function depositSchemeFor(S) {
  const d = homeRetrofitProfile(S.country).dep;
  const required = d.schemeFrom > 0 && S.year >= d.schemeFrom;
  return { ...d, required,
    penaltyApplies: d.penaltyMult > 0 && d.penaltyFrom > 0 && S.year >= d.penaltyFrom };
}
export function depositProtectionQuote(S, propId) {
  const prop = findOwnedHome(S, propId);
  const d = depositSchemeFor(S);
  if (!prop) return { ok: false, modelled: true, words: `You own no home in ${countryName(S)} with a tenant deposit to protect (modelled).` };
  const dep = prop.landlord?.deposit;
  if (!dep?.held || !(round(dep.amountLocal) > 0)) {
    return { ok: false, modelled: true, prop,
      words: `No tenant deposit is held at ${prop.name} right now (modelled), so there is nothing to protect.` };
  }
  if (!d.required) {
    return { ok: false, modelled: true, prop,
      words: d.schemeFrom > S.year
        ? `No deposit-protection scheme exists in ${countryName(S)} in ${S.year} (modelled: one arrives around ${d.schemeFrom}). The ${money(S, dep.amountLocal)} deposit at ${prop.name} sits with you, and a dispute is decided on the evidence.`
        : `No deposit-protection scheme is modelled in ${countryName(S)} (modelled). The ${money(S, dep.amountLocal)} deposit at ${prop.name} sits with you, and a dispute is decided on the evidence.` };
  }
  if (dep.protection?.protectedAbs) {
    return { ok: false, modelled: true, prop,
      words: `The ${money(S, dep.amountLocal)} deposit at ${prop.name} is already protected in ${d.scheme} (modelled)${dep.protection.late ? ', registered late, with the penalty risk named when it was registered' : ''}.` };
  }
  const feeLocal = eraRent(S, 0.03);
  const words = `The ${money(S, dep.amountLocal)} tenant deposit at ${prop.name} must sit in ${d.scheme} within ${d.protectDays} days of the tenancy starting (modelled). Registering costs ${money(S, feeLocal)} (modelled scheme fee, your cost, never taken from the deposit)${d.penaltyApplies ? `; registering late can cost a penalty of ${d.penaltyMult} ${d.penaltyMult === 1 ? 'time' : 'times'} the deposit, ${money(S, round(dep.amountLocal * d.penaltyMult))}, paid to the tenant (modelled)` : ''}. The deposit itself does not move: it stays counted as money you owe the tenant.`;
  return { ok: true, prop, feeLocal, depositLocal: round(dep.amountLocal),
    scheme: d.scheme, protectDays: d.protectDays, modelled: true, words };
}
export function protectDeposit(S, propId) {
  const q = depositProtectionQuote(S, propId);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.feeLocal) return { ...cashRefusal(S, 'Registering the deposit', q.feeLocal), quote: q };
  walletMove(S, -q.feeLocal, `Deposit protection registration at ${q.prop.name} (modelled)`, 'housing');
  const dep = q.prop.landlord.deposit;
  const tenant = q.prop.landlord.tenant;
  const startedAbs = round(tenant?.sinceAbs) || round(tenant?.startedAbs) || absIdx(S);
  const late = absIdx(S) - startedAbs > 1;
  const d = depositSchemeFor(S);
  dep.protection = { scheme: d.scheme, protectedAbs: absIdx(S), late, modelled: true };
  const h = ensureHomeRetrofit(S);
  let penaltyLocal = 0;
  if (late && d.penaltyApplies) {
    penaltyLocal = round(dep.amountLocal * d.penaltyMult);
    h.penaltyDueLocal = round(h.penaltyDueLocal) + penaltyLocal;
    dep.protection.penaltyDueLocal = penaltyLocal;
  }
  const msg = `Protected the ${money(S, dep.amountLocal)} tenant deposit at ${q.prop.name} in ${d.scheme} for a ${money(S, q.feeLocal)} fee (modelled).${late ? ` It was registered late${penaltyLocal > 0 ? `, so a penalty of ${money(S, penaltyLocal)} (${d.penaltyMult} ${d.penaltyMult === 1 ? 'time' : 'times'} the deposit, modelled) stands owed to the tenant until it is paid or claimed` : ' (modelled)'}.` : ' It was registered inside the deadline (modelled).'}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, late, penaltyLocal };
}
export function payDepositPenalty(S, propId) {
  const prop = findOwnedHome(S, propId);
  const dep = prop?.landlord?.deposit;
  const due = round(dep?.protection?.penaltyDueLocal);
  if (!prop || due <= 0) return { ok: false, msg: 'No late-protection penalty stands at that home (modelled).' };
  if ((Number(S.money.cash) || 0) < due) return cashRefusal(S, 'The late-protection penalty', due);
  walletMove(S, -due, `Late deposit-protection penalty to the tenant at ${prop.name} (modelled)`, 'housing');
  dep.protection.penaltyDueLocal = 0;
  const h = ensureHomeRetrofit(S);
  h.penaltyDueLocal = Math.max(0, round(h.penaltyDueLocal) - due);
  const msg = `Paid the ${money(S, due)} late deposit-protection penalty to the tenant at ${prop.name} (modelled). The deposit itself still stands protected and owed back at the end of the tenancy.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, penaltyLocal: due };
}
/* Scheme adjudication of a settlement propertyLandlord already
   opened: the scheme allows a share of the claimed deductions
   on the evidence, the rest goes back, and kept plus returned
   is the deposit to the unit. */
export function adjudicateLandlordDeposit(S, propId) {
  const prop = findOwnedHome(S, propId);
  const d = depositSchemeFor(S);
  const L = prop?.landlord;
  const st = L?.depositSettlement;
  if (!prop || !st || st.status !== 'pending') {
    return { ok: false, msg: 'There is no pending deposit settlement at that home to adjudicate (modelled).' };
  }
  if (!d.adjudication) {
    return { ok: false, msg: `No scheme adjudication is modelled in ${countryName(S)} (modelled): the deposit dispute at ${prop.name} is settled by agreement or a court, as before.` };
  }
  const depositLocal = round(st.depositLocal);
  const claimedLocal = Math.min(depositLocal, round(st.totalLocal));
  const allowedPct = 50 + (hashSeed(`${prop.id}:deposit-adjudication:${st.tenantName}`) % 41);
  const keptLocal = round(claimedLocal * allowedPct / 100);
  const returnedLocal = depositLocal - keptLocal;
  if (returnedLocal > 0) {
    payDepositOut(S, returnedLocal, `Deposit returned to ${st.tenantName} after adjudication. ${prop.name}`);
  }
  L.deposit.held = false;
  L.deposit.keptLocal = keptLocal + (round(st.arrearsKeptLocal) || round(L.deposit.arrearsKeptLocal));
  L.deposit.returnedLocal = returnedLocal;
  st.status = 'adjudicated';
  st.keptLocal = keptLocal;
  st.returnedLocal = returnedLocal;
  const items = (st.items || []).map(i => `${String(i.label).toLowerCase()} (${money(S, i.costLocal)})`).join(', ');
  const msg = `Scheme adjudication at ${prop.name} (modelled): deductions claimed were ${items || 'none'}, ${money(S, claimedLocal)} against a ${money(S, depositLocal)} deposit. The scheme allowed ${allowedPct}% of the claim on the evidence, so ${money(S, keptLocal)} is kept and ${money(S, returnedLocal)} goes back to ${st.tenantName} — the two sum to the deposit exactly.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, keptLocal, returnedLocal, depositLocal, allowedPct };
}
/* Tenant side. Whether the landlord protected the player's
   deposit is a hash of the lease, so it is the same answer
   every time it is asked. */
export function tenantDepositStatus(S) {
  const lease = S.housing?.playerLease;
  const d = depositSchemeFor(S);
  if (!lease || lease.status !== 'active') return null;
  const depositLocal = round(lease.deposit);
  if (!d.required && !d.penaltyApplies) {
    return { lease, depositLocal, required: false, protected: false, late: false,
      words: `Your ${money(S, depositLocal)} rental deposit sits with your landlord (modelled): no protection scheme is modelled in ${countryName(S)}, so a dispute is decided on the evidence.` };
  }
  const roll = hashSeed(`${lease.id}:deposit-protection`) % 100;
  const isProtected = d.required && roll < 75;
  const late = d.required && roll >= 75 && roll < 90;
  const penaltyLocal = d.penaltyApplies && !isProtected && !lease.penaltyClaimed
    ? round(depositLocal * d.penaltyMult) : 0;
  const words = isProtected
    ? `Your ${money(S, depositLocal)} rental deposit is protected in ${d.scheme}, registered inside the ${d.protectDays}-day deadline. At the end of the tenancy the deductions are itemised and the scheme adjudicates any dispute.`
    : late
      ? `Your landlord protected your ${money(S, depositLocal)} rental deposit late (modelled: past the ${d.protectDays}-day deadline)${penaltyLocal > 0 ? `. A penalty of ${money(S, penaltyLocal)} (${d.penaltyMult} ${d.penaltyMult === 1 ? 'time' : 'times'} the deposit, modelled) can be claimed from the landlord` : ''}.`
      : `Your landlord never protected your ${money(S, depositLocal)} rental deposit (modelled)${d.required ? `, though ${d.scheme} is required here` : ''}${penaltyLocal > 0 ? `. A penalty of ${money(S, penaltyLocal)} (${d.penaltyMult} ${d.penaltyMult === 1 ? 'time' : 'times'} the deposit, modelled) can be claimed from the landlord` : ''}.`;
  return { lease, depositLocal, required: d.required, protected: isProtected,
    late, penaltyLocal, scheme: d.scheme, words };
}
export function claimTenantDepositPenalty(S) {
  const st = tenantDepositStatus(S);
  if (!st) return { ok: false, msg: 'You have no active rental lease with a deposit (modelled).' };
  if (st.penaltyLocal <= 0) {
    return { ok: false, msg: st.protected
      ? 'Your deposit was protected in time (modelled), so no penalty can be claimed.'
      : 'No late-protection penalty is modelled here (modelled), so there is nothing to claim.' };
  }
  walletMove(S, st.penaltyLocal, 'Late deposit-protection penalty from your landlord (modelled)', 'housing');
  st.lease.penaltyClaimed = true;
  const msg = `Claimed the late deposit-protection penalty from your landlord: ${money(S, st.penaltyLocal)} paid to you (modelled). Your ${money(S, st.depositLocal)} deposit itself still stands to come back at the end of the tenancy, less any itemised deductions.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, penaltyLocal: st.penaltyLocal };
}
/* Itemised end-of-tenancy deductions for the player's own
   lease, read off the same arrears and damage records
   closePlayerLease settles, so the preview and the refund
   cannot disagree. Adjudication caps the damage part; the cap
   is stamped on the lease for closePlayerLease to read. */
export function tenantDeductionsQuote(S) {
  const lease = S.housing?.playerLease;
  if (!lease || lease.status !== 'active') return null;
  const depositLocal = round(lease.deposit);
  const arrearsLocal = Math.min(depositLocal, round(lease.rentArrears));
  const damageItems = (lease.damage || [])
    .filter(x => x.status === 'open' && x.playerCaused && x.recorded)
    .map(x => ({ label: x.label, costLocal: round(x.cost) }));
  const damageTotalLocal = damageItems.reduce((n, i) => n + i.costLocal, 0);
  const cap = Number.isFinite(Number(lease.adjudicatedDamageCapLocal))
    ? round(lease.adjudicatedDamageCapLocal) : null;
  const damageDeductedLocal = Math.min(depositLocal - arrearsLocal,
    cap == null ? damageTotalLocal : Math.min(damageTotalLocal, cap));
  const refundLocal = depositLocal - arrearsLocal - damageDeductedLocal;
  const itemsWords = [
    ...(arrearsLocal > 0 ? [`unpaid rent ${money(S, arrearsLocal)}`] : []),
    ...damageItems.map(i => `${String(i.label).toLowerCase()} ${money(S, i.costLocal)}`)
  ].join(', ') || 'none';
  const words = `End-of-tenancy deductions on your ${money(S, depositLocal)} deposit, itemised (modelled): ${itemsWords}. That is ${money(S, arrearsLocal + damageDeductedLocal)} deducted and ${money(S, refundLocal)} back when you move${cap != null ? ', with the damage part capped by adjudication' : ''}.`;
  return { depositLocal, arrearsLocal, damageItems, damageTotalLocal,
    damageDeductedLocal, refundLocal, cap, words };
}
export function adjudicateTenantDeposit(S) {
  const lease = S.housing?.playerLease;
  const d = depositSchemeFor(S);
  const q = tenantDeductionsQuote(S);
  if (!lease || !q) return { ok: false, msg: 'You have no active rental lease with a deposit (modelled).' };
  if (!d.adjudication) {
    return { ok: false, msg: `No scheme adjudication is modelled in ${countryName(S)} (modelled): a deposit dispute here is settled by agreement or a court.` };
  }
  if (q.damageTotalLocal <= 0) {
    return { ok: false, msg: 'No damage deductions stand against your deposit (modelled), so there is nothing to adjudicate.' };
  }
  if (q.cap != null) return { ok: false, msg: 'Your deposit deductions were already adjudicated (modelled). The cap stands.' };
  const allowedPct = 50 + (hashSeed(`${lease.id}:tenant-deposit-adjudication`) % 41);
  const capLocal = round(q.damageTotalLocal * allowedPct / 100);
  lease.adjudicatedDamageCapLocal = capLocal;
  const after = tenantDeductionsQuote(S);
  const msg = `Scheme adjudication of your deposit deductions (modelled): damage claimed was ${money(S, q.damageTotalLocal)}, the scheme allowed ${allowedPct}% of it on the evidence, so at most ${money(S, capLocal)} comes off for damage when you move. With ${money(S, after.arrearsLocal)} of unpaid rent, ${money(S, after.refundLocal)} of your ${money(S, q.depositLocal)} deposit comes back — deductions and refund sum to the deposit exactly.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, capLocal, allowedPct, refundLocal: after.refundLocal };
}

/* ================= Landlord licensing =================
 * Where a licence is modelled, a let home needs one: fee plus
 * safety certificates, itemised, for a named term. A serious
 * record is refused at the fit-and-proper check before any fee
 * is taken. Letting unlicensed after a warning and a grace
 * period risks a rent repayment order capped at a named number
 * of months where that is modelled, or a fine where it is not.
 * The licence is the landlord's own cost: it is never taken
 * from the tenant's deposit or the building service charge. */
export function licenceQuote(S, propId) {
  const lic = homeRetrofitProfile(S.country).lic;
  const prop = findOwnedHome(S, propId);
  if (!prop) return { ok: false, modelled: true, words: `You own no home in ${countryName(S)} to license (modelled).` };
  if (!lic.from || S.year < lic.from) {
    return { ok: false, modelled: true, prop,
      words: lic.from > S.year
        ? `No landlord licensing exists in ${countryName(S)} in ${S.year} (modelled: it arrives around ${lic.from}), so ${prop.name} needs no licence to let.`
        : `No landlord licensing is modelled in ${countryName(S)} (modelled), so ${prop.name} needs no licence to let.` };
  }
  const h = ensureHomeRetrofit(S);
  const existing = h.licences[prop.id];
  if (existing && existing.expiresAbs > absIdx(S)) {
    return { ok: false, modelled: true, prop,
      words: `${prop.name} is licensed until ${existing.expiresYear} (modelled ${lic.kind}), safety certificates included. Renewal is due then, not now.` };
  }
  const hmo = (round(prop.rooms) >= 5) && S.country === 'gbr';
  const feeLocal = eraRent(S, lic.feeRent * (hmo ? 1.6 : 1));
  const certsLocal = eraRent(S, 0.18);
  const totalLocal = feeLocal + certsLocal;
  const rentLocal = round(prop.nativeMonthlyRent) > 0
    ? round(convertCurrency(prop.nativeMonthlyRent, prop.country || S.country, S.country, S.year))
    : eraRent(S, 1);
  const repaymentCapLocal = lic.repaymentMonths > 0 ? rentLocal * lic.repaymentMonths : 0;
  const words = `Letting ${prop.name} needs a ${hmo ? 'HMO landlord licence (modelled, 5 or more rooms let)' : lic.kind}: ${money(S, feeLocal)} licence fee plus ${money(S, certsLocal)} of safety certificates (gas, electrics and energy rating, modelled), ${money(S, totalLocal)} in all for ${yearsWord(lic.termYears)}. Letting without it${lic.repaymentMonths > 0 ? ` risks a rent repayment order of up to ${monthsWord(lic.repaymentMonths)} of rent, ${money(S, repaymentCapLocal)} at this rent (modelled)` : ` risks a fine of about ${money(S, feeLocal * 2)} (modelled)`}. The licence is your cost as landlord, never the tenant's deposit or the building service charge.`;
  return { ok: true, prop, hmo, feeLocal, certsLocal, totalLocal,
    termYears: lic.termYears, rentLocal, repaymentCapLocal,
    repaymentMonths: lic.repaymentMonths, kind: lic.kind, modelled: true, words };
}
export function applyLicence(S, propId) {
  const q = licenceQuote(S, propId);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if (S.legal?.criminalRecord) {
    const msg = `The licence for ${q.prop.name} was refused at the fit-and-proper check (modelled): a serious record stands against you, so you are not a fit person to hold a landlord licence here. No fee was taken. Letting the home anyway risks ${q.repaymentMonths > 0 ? `a rent repayment order of up to ${money(S, q.repaymentCapLocal)}` : 'a fine'} (modelled).`;
    recordJournal(S, msg, 'housing');
    return { ok: false, msg, quote: q, refused: true };
  }
  if ((Number(S.money.cash) || 0) < q.totalLocal) {
    return { ...cashRefusal(S, 'The landlord licence and certificates', q.totalLocal), quote: q };
  }
  walletMove(S, -q.feeLocal, `Landlord licence fee, ${q.prop.name} (modelled)`, 'housing');
  walletMove(S, -q.certsLocal, `Safety certificates, ${q.prop.name} (modelled)`, 'housing');
  const h = ensureHomeRetrofit(S);
  const rec = { propId: q.prop.id, kind: q.hmo ? 'hmo' : 'selective',
    grantedAbs: absIdx(S), expiresAbs: absIdx(S) + q.termYears * 12,
    expiresYear: S.year + q.termYears, feeLocal: q.feeLocal,
    certsLocal: q.certsLocal, modelled: true };
  h.licences[q.prop.id] = rec;
  const msg = `Licensed ${q.prop.name} to let for ${yearsWord(q.termYears)} (modelled): ${money(S, q.feeLocal)} licence fee plus ${money(S, q.certsLocal)} of safety certificates, ${money(S, q.totalLocal)} in all. Renewal falls due in ${rec.expiresYear}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, record: rec };
}
export function licenceStatus(S, prop) {
  const lic = homeRetrofitProfile(S.country).lic;
  if (!lic.from || S.year < lic.from || !letOut(S, prop)) return null;
  const h = ensureHomeRetrofit(S);
  const rec = h.licences[prop.id];
  if (rec && rec.expiresAbs > absIdx(S)) {
    return { licensed: true, record: rec,
      words: `${prop.name} is licensed to let until ${rec.expiresYear} (modelled).` };
  }
  const q = licenceQuote(S, prop.id);
  return { licensed: false, quote: q,
    words: `${prop.name} is let with no landlord licence standing (modelled). ${q.words}` };
}

/* Monthly tick, after the settlement's wallet moves. Retrofit
   savings on the home lived in (capped under the recorded
   bill), building work finishing, enforcement on unpermitted
   work, a tenant claiming a standing late-protection penalty,
   and landlord-licence warnings with a grace period before any
   repayment order or fine. Deduped by month. An old save with
   none of these records is charged nothing; a let home in a
   licensing country is warned first and given 6 months. */
export function tickHomeRetrofitAfterSettlement(S) {
  if (!S || !adult(S)) return;
  const h = ensureHomeRetrofit(S);
  const idx = absIdx(S);
  if (h.lastTickAbs === idx) return;
  h.lastTickAbs = idx;
  const january = S.month === 1;

  /* Retrofit savings, home by home, only where the player pays
     the bill. January names the year's saving once. */
  for (const prop of ownedHomesHere(S)) {
    const savingLocal = retrofitMonthlySavingLocal(S, prop);
    if (savingLocal <= 0) continue;
    walletMove(S, savingLocal, `Energy saving from retrofit at ${prop.name} (modelled, capped under the bill)`, 'housing');
    for (const rec of h.retrofits.filter(r => r.propId === prop.id)) {
      rec.totalSavedLocal = round(rec.totalSavedLocal) + savingLocal;
      rec.savedThisYearLocal = round(rec.savedThisYearLocal) + savingLocal;
    }
    if (january) {
      const yearSaved = h.retrofits.filter(r => r.propId === prop.id)
        .reduce((n, r) => n + round(r.savedThisYearLocal), 0);
      recordJournal(S, `Retrofit at ${prop.name} saved about ${money(S, savingLocal)} on this month's energy bill (modelled, capped under the bill recorded), ${money(S, yearSaved)} over the last year of bills.`, 'housing');
      for (const rec of h.retrofits.filter(r => r.propId === prop.id)) rec.savedThisYearLocal = 0;
    }
  }

  /* Building work finishing: area and rooms land together, the
     rooms derived from the new size, value up by the bounded
     uplift named in the quote. */
  for (const rec of h.projects) {
    if (rec.status !== 'building' || idx < rec.buildEndsAbs) continue;
    const prop = ownedHomesHere(S).find(p => p.id === rec.propId);
    rec.status = 'built';
    rec.builtAbs = idx;
    if (!prop) continue;
    prop.areaM2 = Math.max(0, round(prop.areaM2) || 80) + rec.areaM2;
    prop.rooms = Math.max(1, round(prop.rooms) || 3) + rec.addedRooms;
    if (rec.addedBedrooms > 0) {
      prop.bedrooms = Math.max(0, round(prop.bedrooms)) + rec.addedBedrooms;
    }
    const upliftNative = round(convertCurrency(rec.upliftLocal, S.country, prop.country || S.country, S.year));
    rec.upliftNative = upliftNative;
    addPropertyGrowthNative(S, prop, upliftNative);
    recordJournal(S, `The ${PLANNING_KINDS[rec.kind].label.toLowerCase()} at ${prop.name} is finished (modelled): ${rec.areaM2} m² and ${roomsWord(rec.addedRooms)} added, so the home is now ${prop.areaM2} m² with ${roomsWord(prop.rooms)}, worth about ${money(S, propertyValueLocal(S, prop))}.${rec.route === 'unpermitted' ? ' It still has no permission, and enforcement can order it removed for 4 years from when work started.' : ''}`, 'housing');
  }

  /* Enforcement on unpermitted work, once a year in January:
     removal cost and a fine, rooms and value taken back. */
  if (january) {
    for (const rec of h.projects) {
      if (rec.route !== 'unpermitted' || rec.status !== 'built') continue;
      if (idx > rec.unpermittedUntilAbs) {
        rec.route = 'time-barred';
        const prop = ownedHomesHere(S).find(p => p.id === rec.propId);
        recordJournal(S, `Four years have passed on the unpermitted ${PLANNING_KINDS[rec.kind].label.toLowerCase()} at ${prop?.name || 'your home'} with no enforcement (modelled). It stands, though a buyer may still ask questions.`, 'housing');
        continue;
      }
      const p = homeRetrofitProfile(S.country).plan;
      if ((hashSeed(`${rec.id}:planning-enforcement:${S.year}`) % 100) >= p.enforcementPct) continue;
      const prop = ownedHomesHere(S).find(x => x.id === rec.propId);
      const removalLocal = round(rec.buildLocal * 0.4);
      const fineLocal = eraRent(S, p.feeRent * 2);
      const totalLocal = removalLocal + fineLocal;
      if ((Number(S.money.cash) || 0) >= totalLocal) {
        walletMove(S, -removalLocal, `Enforcement removal of unpermitted ${PLANNING_KINDS[rec.kind].label.toLowerCase()} (modelled)`, 'housing');
        walletMove(S, -fineLocal, 'Planning enforcement fine (modelled)', 'housing');
      } else {
        h.penaltyDueLocal = round(h.penaltyDueLocal) + totalLocal;
      }
      if (prop) {
        prop.areaM2 = Math.max(0, round(prop.areaM2) - rec.areaM2);
        prop.rooms = Math.max(1, round(prop.rooms) - rec.addedRooms);
        if (rec.addedBedrooms > 0) prop.bedrooms = Math.max(0, round(prop.bedrooms) - rec.addedBedrooms);
        addPropertyGrowthNative(S, prop, -round(rec.upliftNative));
      }
      rec.status = 'removed';
      recordJournal(S, `Planning enforcement caught the unpermitted ${PLANNING_KINDS[rec.kind].label.toLowerCase()} at ${prop?.name || 'your home'} (modelled): it must come down. Removal costs ${money(S, removalLocal)} and the fine is ${money(S, fineLocal)}, ${money(S, totalLocal)} in all${(Number(S.money.cash) || 0) < totalLocal ? ', standing owed until it is paid' : ''}, and the ${rec.areaM2} m² and ${roomsWord(rec.addedRooms)} are taken back.`, 'housing');
    }
  }

  /* A tenant claiming a standing late-protection penalty. */
  if (january) {
    for (const prop of ownedHomesHere(S)) {
      const dep = prop.landlord?.deposit;
      const due = round(dep?.protection?.penaltyDueLocal);
      if (due <= 0) continue;
      if ((hashSeed(`${prop.id}:deposit-penalty-claim:${S.year}`) % 100) >= 50) continue;
      if ((Number(S.money.cash) || 0) >= due) {
        walletMove(S, -due, `Late deposit-protection penalty claimed by the tenant at ${prop.name} (modelled)`, 'housing');
        dep.protection.penaltyDueLocal = 0;
        h.penaltyDueLocal = Math.max(0, round(h.penaltyDueLocal) - due);
        recordJournal(S, `The tenant at ${prop.name} claimed the late deposit-protection penalty: ${money(S, due)} paid (modelled). The deposit itself still stands protected.`, 'housing');
      } else {
        recordJournal(S, `The tenant at ${prop.name} claimed the ${money(S, due)} late deposit-protection penalty (modelled) and you cannot pay it from cash, so it stands owed.`, 'housing');
      }
    }
  }

  /* Landlord licensing: warn, give 6 months, then a bounded
     repayment order or a fine can land in January. A licence
     expiring is named in January too. */
  const lic = homeRetrofitProfile(S.country).lic;
  if (lic.from && S.year >= lic.from) {
    for (const prop of ownedHomesHere(S)) {
      if (!letOut(S, prop)) continue;
      const rec = h.licences[prop.id];
      if (rec && rec.expiresAbs > idx) {
        if (january && rec.expiresAbs - idx <= 12 && rec.expiryWarnedYear !== S.year) {
          rec.expiryWarnedYear = S.year;
          recordJournal(S, `The landlord licence for ${prop.name} runs out in ${rec.expiresYear} (modelled). Renew it from the Real Estate tab before it lapses.`, 'housing');
        }
        continue;
      }
      if (!rec || rec.warnedAbs == null || rec.expiresAbs <= idx) {
        if (!rec?.warnedAbs || (rec.expiresAbs && rec.expiresAbs <= idx && rec.warnedAbs < rec.expiresAbs)) {
          h.licences[prop.id] = { ...(rec || {}), propId: prop.id,
            expiresAbs: rec?.expiresAbs || 0, expiresYear: rec?.expiresYear || 0,
            warnedAbs: idx, modelled: true };
          recordJournal(S, `${prop.name} is let with no landlord licence standing (modelled). You have 6 months to license it from the Real Estate tab before a ${lic.repaymentMonths > 0 ? 'rent repayment order' : 'fine'} can land. Nothing is charged yet.`, 'housing');
          continue;
        }
      }
      const warnedAbs = h.licences[prop.id]?.warnedAbs;
      if (january && warnedAbs != null && idx - warnedAbs >= 6
        && h.licences[prop.id].claimedYear !== S.year) {
        if ((hashSeed(`${prop.id}:licence-claim:${S.year}`) % 100) >= 50) continue;
        h.licences[prop.id].claimedYear = S.year;
        const q = licenceQuote(S, prop.id);
        const monthsUnlicensed = Math.max(1, idx - warnedAbs);
        const amountLocal = lic.repaymentMonths > 0
          ? Math.min(monthsUnlicensed, lic.repaymentMonths) * (q.rentLocal || eraRent(S, 1))
          : q.feeLocal * 2;
        if ((Number(S.money.cash) || 0) >= amountLocal) {
          walletMove(S, -amountLocal, lic.repaymentMonths > 0
            ? `Rent repayment order, unlicensed letting at ${prop.name} (modelled)`
            : `Unlicensed letting fine, ${prop.name} (modelled)`, 'housing');
          recordJournal(S, lic.repaymentMonths > 0
            ? `A rent repayment order landed for letting ${prop.name} unlicensed (modelled): ${monthsWord(Math.min(monthsUnlicensed, lic.repaymentMonths))} of rent repaid to the tenant, ${money(S, amountLocal)} in all, capped at ${monthsWord(lic.repaymentMonths)}. License the home to stop the next one.`
            : `A fine landed for letting ${prop.name} unlicensed (modelled): ${money(S, amountLocal)}. License the home to stop the next one.`, 'housing');
        } else {
          h.penaltyDueLocal = round(h.penaltyDueLocal) + amountLocal;
          recordJournal(S, `A ${lic.repaymentMonths > 0 ? 'rent repayment order' : 'fine'} of ${money(S, amountLocal)} landed for letting ${prop.name} unlicensed (modelled) and you cannot pay it from cash, so it stands owed.`, 'housing');
        }
      }
    }
  }
}

export function homeRetrofitAction(S, kind, id, arg) {
  switch (kind) {
    case 'retro-fit': return fitRetrofit(S, arg, id, 'cash');
    case 'retro-loan': return fitRetrofit(S, arg, id, 'loan');
    case 'plan-apply': return applyPlanning(S, arg, id, 'apply');
    case 'plan-unpermitted': return applyPlanning(S, arg, id, 'unpermitted');
    case 'plan-appeal': return appealPlanning(S, id);
    case 'plan-drop': return dropPlanning(S, id);
    case 'plan-regularise': return regularisePlanning(S, id);
    case 'dep-protect': return protectDeposit(S, id);
    case 'dep-penalty-pay': return payDepositPenalty(S, id);
    case 'dep-adjudicate': return adjudicateLandlordDeposit(S, id);
    case 'dep-claim': return claimTenantDepositPenalty(S);
    case 'dep-tenant-adjudicate': return adjudicateTenantDeposit(S);
    case 'lic-apply': return applyLicence(S, id);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}

/* Real Estate panel: each system with its quote and its buttons,
   reachable whether or not anything is owned yet. Each fact
   once; a country with no system says so in one line. */
export function renderHomeRetrofitHtml(S, esc) {
  if (!S || !adult(S)) return '';
  const h = ensureHomeRetrofit(S);
  const btn = (kind, label, id = '', arg = '') =>
    `<button class="btn btn-sm" data-action="home-retrofit" data-kind="${kind}"${id ? ` data-id="${esc(id)}"` : ''}${arg ? ` data-arg="${arg}"` : ''}>${esc(label)}</button>`;
  const section = (title, lines, buttons) =>
    `<div class="ui-mb-2"><strong>${esc(title)}</strong>${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`;
  const blocks = [];
  const home = findOwnedHome(S);

  /* Retrofit on the home lived in, or the first owned home. */
  {
    const lines = []; const buttons = [];
    for (const rec of h.retrofits) lines.push(retrofitWords(S, rec));
    if (home) {
      lines.push(`Energy rating at ${home.name}: ${energyGradeOf(energyScoreOf(home))} (modelled).`);
      for (const measure of Object.keys(RETROFIT_MEASURES)) {
        const q = retrofitQuote(S, measure, home.id);
        lines.push(q.words);
        if (q.ok) {
          buttons.push(btn('retro-fit', `Fit ${RETROFIT_MEASURES[measure].label.toLowerCase()} · ${money(S, q.netLocal)} (modelled)`, home.id, measure));
          buttons.push(btn('retro-loan', `Fit it on a loan · ${money(S, q.loanMonthlyLocal)} a month (modelled)`, home.id, measure));
        }
      }
    } else {
      lines.push(retrofitQuote(S, 'insulation').words);
    }
    blocks.push(section('Home retrofit: insulation, heat pump, battery, glazing', lines, buttons));
  }

  /* Planning on the same home, plus live projects anywhere. */
  {
    const lines = []; const buttons = [];
    for (const rec of h.projects.filter(pr => ['building', 'built', 'refused'].includes(pr.status))) {
      lines.push(planningWords(S, rec));
      if (rec.status === 'refused') {
        buttons.push(btn('plan-appeal', `Appeal · ${money(S, rec.appealLocal)} (modelled)`, rec.id));
        buttons.push(btn('plan-drop', 'Drop the idea', rec.id));
      }
      if (rec.route === 'unpermitted' && ['building', 'built'].includes(rec.status)) {
        buttons.push(btn('plan-regularise', 'Apply for retrospective permission (modelled)', rec.id));
      }
    }
    if (home) {
      for (const kind of Object.keys(PLANNING_KINDS)) {
        const q = planningQuote(S, kind, home.id, 'apply');
        lines.push(q.words);
        if (q.ok) {
          buttons.push(btn('plan-apply', `${q.pdRoute ? 'Build' : 'Apply and build'}: ${PLANNING_KINDS[kind].label.toLowerCase()} · ${money(S, q.feeLocal + q.buildLocal)} (modelled)`, home.id, kind));
          buttons.push(btn('plan-unpermitted', `Build with no permission · ${money(S, q.buildLocal)} (modelled risk)`, home.id, kind));
        }
      }
    } else {
      lines.push(planningQuote(S, 'extension').words);
    }
    blocks.push(section('Planning permission: extension, loft, conservatory', lines, buttons));
  }

  /* Deposit protection, landlord side and tenant side. */
  {
    const lines = []; const buttons = [];
    let anyLandlord = false;
    for (const prop of ownedHomesHere(S)) {
      const dep = prop.landlord?.deposit;
      if (dep?.held && round(dep.amountLocal) > 0) {
        anyLandlord = true;
        const q = depositProtectionQuote(S, prop.id);
        lines.push(q.words);
        if (q.ok) buttons.push(btn('dep-protect', `Protect the deposit at ${prop.name} · ${money(S, q.feeLocal)} (modelled)`, prop.id));
        if (round(dep.protection?.penaltyDueLocal) > 0) {
          buttons.push(btn('dep-penalty-pay', `Pay the late-protection penalty · ${money(S, dep.protection.penaltyDueLocal)} (modelled)`, prop.id));
        }
      }
      if (prop.landlord?.depositSettlement?.status === 'pending') {
        anyLandlord = true;
        const st = prop.landlord.depositSettlement;
        lines.push(`A deposit settlement at ${prop.name} is pending (modelled): ${money(S, st.totalLocal)} of deductions claimed against a ${money(S, st.depositLocal)} deposit. Scheme adjudication decides the shares, and they sum to the deposit.`);
        buttons.push(btn('dep-adjudicate', `Send it to scheme adjudication · ${prop.name} (modelled)`, prop.id));
      }
    }
    if (!anyLandlord) {
      const d = depositSchemeFor(S);
      lines.push(d.required
        ? `Tenant deposits here must sit in ${d.scheme} (modelled). No tenant deposit is held at your homes right now.`
        : `No deposit-protection scheme is modelled in ${countryName(S)} (modelled): a deposit dispute is decided on the evidence.`);
    }
    const tenant = tenantDepositStatus(S);
    if (tenant) {
      lines.push(tenant.words);
      if (tenant.penaltyLocal > 0) {
        buttons.push(btn('dep-claim', `Claim the late-protection penalty · ${money(S, tenant.penaltyLocal)} (modelled)`));
      }
      const ded = tenantDeductionsQuote(S);
      if (ded && ded.damageTotalLocal > 0) {
        lines.push(ded.words);
        if (ded.cap == null) buttons.push(btn('dep-tenant-adjudicate', 'Have the deductions adjudicated (modelled)'));
      }
    }
    blocks.push(section('Tenancy deposit protection', lines, buttons));
  }

  /* Landlord licensing for let homes. */
  {
    const lines = []; const buttons = [];
    let anyLet = false;
    for (const prop of ownedHomesHere(S)) {
      if (!letOut(S, prop)) continue;
      anyLet = true;
      const st = licenceStatus(S, prop);
      if (st) {
        lines.push(st.words);
        if (!st.licensed && st.quote?.ok) {
          buttons.push(btn('lic-apply', `License ${prop.name} · ${money(S, st.quote.totalLocal)} (modelled)`, prop.id));
        }
      } else {
        lines.push(licenceQuote(S, prop.id).words);
      }
    }
    if (!anyLet) {
      const lic = homeRetrofitProfile(S.country).lic;
      lines.push(lic.from && S.year >= lic.from
        ? `Letting a home here needs a ${lic.kind} (modelled). You let no home here right now.`
        : `No landlord licensing is modelled in ${countryName(S)}${lic.from > S.year ? ` in ${S.year} (modelled: it arrives around ${lic.from})` : ''} (modelled).`);
    }
    blocks.push(section('Landlord licensing', lines, buttons));
  }

  return `<div class="card"><div class="section-head"><h3>Retrofit, planning, deposit protection and landlord licensing</h3><span class="muted">Modelled figures</span></div>${blocks.join('')}</div>`;
}
