/* Weak26-C — consumer rights & scams: ONE owner.
 *
 * Audit (2026-12-23, base weak25 5f8466b4): warranty, chargeback and
 * identity theft existed in ZERO files (the only "cooling-off" in the
 * tree was the personal-loan wait). A fridge, a phone and a new car
 * carried no warranty at all, a faulty purchase had no claim, an
 * online order could not be sent back, a fraudulent card charge had
 * no dispute, and nobody was ever scammed except through a hawala
 * broker or a broker-fraud lawsuit. Buying was final in a way real
 * buying is not.
 *
 * This module owns the record (S.consumer) and every quote, so the
 * button, the charge and the journal cannot disagree: each action
 * charges exactly its quote function. Everything priced here is
 * MODELLED and labelled so on screen: warranty lengths by country
 * and era, the online-shopping start year by country, the cooling-off
 * window, chargeback and recovery shares by country and era, scam
 * odds and loss sizes, and prevention prices. No figure is a statute.
 *
 * No farming: a defect can be claimed once, a refund or a return
 * surrenders the item, a replacement does not restart the warranty,
 * wear (battery, tyres, brakes, scale) is never a defect, a chargeback
 * only exists on a charge flagged as fraud, and recovery pays a share
 * of a real loss once. Nothing here pays out more than was paid in.
 */
import { ensureExtendedState, recordJournal, walletMove, nextId } from '../core/schema.js';
import { clamp, rand } from '../core/rng.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary, eraUsdCost } from '../data/economy.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { isInJail } from './jail.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
export const consumerAbsMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthWords = abs => {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[((abs - 1) % 12 + 12) % 12]} ${Math.floor((abs - 1) / 12)}`;
};

/* ---- Modelled tables (labelled modelled wherever printed) ---- */

/* Warranty months for a new major purchase. The shape is real (the EU
   two-year conformity shape, Egypt's two years on durables, the common
   one-year electronics warranty and three-year car warranty elsewhere,
   shorter cover before modern consumer law); the exact month count
   per country is not a statute. */
export const WARRANTY_MONTHS = {
  deu: { goods: 24, car: 24 }, fra: { goods: 24, car: 24 }, ita: { goods: 24, car: 24 },
  nld: { goods: 24, car: 24 }, swe: { goods: 24, car: 24 }, che: { goods: 24, car: 24 },
  egy: { goods: 24, car: 36 }, gbr: { goods: 12, car: 36 }, usa: { goods: 12, car: 36 },
  can: { goods: 12, car: 36 }, aus: { goods: 12, car: 36 }, jpn: { goods: 12, car: 36 },
  sgp: { goods: 12, car: 36 }, sau: { goods: 12, car: 36 }, uae: { goods: 12, car: 36 },
  bra: { goods: 12, car: 36 }, ind: { goods: 12, car: 24 }, tur: { goods: 24, car: 24 },
};
export const USED_CAR_WARRANTY_MONTHS = 6;
/* Online shopping reaches a country in this modelled year; before it
   there is no cooling-off return because there is no online order. */
export const ONLINE_FROM = {
  usa: 1995, gbr: 1998, deu: 1998, nld: 1998, swe: 1998, can: 1998, fra: 1999,
  aus: 1999, jpn: 1999, ita: 2000, che: 2000, sgp: 2000, bra: 2000, tur: 2003,
  uae: 2005, ind: 2007, sau: 2008, egy: 2012,
};
/* Share of a scam/fraud loss the bank puts back when the player acts
   in time (modelled): stronger consumer-protection banking returns
   more, and earlier eras return less of it. */
export const RECOVERY_SHARE = {
  gbr: 0.85, deu: 0.80, nld: 0.80, swe: 0.80, che: 0.75, fra: 0.75, usa: 0.80,
  can: 0.75, aus: 0.75, jpn: 0.65, sgp: 0.65, ita: 0.65, uae: 0.55, sau: 0.50,
  tur: 0.50, bra: 0.45, ind: 0.45, egy: 0.45,
};
export function recoveryShareFor(country, year) {
  const base = RECOVERY_SHARE[country] ?? 0.55;
  const era = year < 1990 ? 0.6 : year < 2000 ? 0.8 : year < 2010 ? 0.9 : 1;
  return Math.round(base * era * 100) / 100;
}
export const COOLING_OFF_MONTHS = 1;   /* modelled 14 days, at month grain: this month or the next */
export const CHARGEBACK_WINDOW_MONTHS = 2; /* modelled ~60 days to dispute a card charge */

/* Which shop categories are major purchases with a warranty. Furniture,
   fashion and consumables carry none here. */
const APPLIANCE_CATS = new Set(['appliances']);
const ELECTRONICS_CATS = new Set(['phone', 'tablet', 'laptop', 'desktop', 'tv', 'audio', 'electronics', 'watch']);
export function warrantyKindForCategory(category) {
  if (APPLIANCE_CATS.has(category)) return 'appliance';
  if (ELECTRONICS_CATS.has(category)) return 'electronics';
  return null;
}
export function warrantyMonthsFor(S, kind, { used = false } = {}) {
  if (kind === 'car' && used) return S.year < 1990 ? 3 : USED_CAR_WARRANTY_MONTHS;
  const t = WARRANTY_MONTHS[S.country] || { goods: 12, car: 36 };
  let months = kind === 'car' ? t.car : t.goods;
  if (S.year < 1980) months = Math.max(6, Math.round(months / 2));
  return months;
}
export const onlineShoppingFrom = country => ONLINE_FROM[country] ?? 2005;
export const onlineShoppingAvailable = S => S.year >= onlineShoppingFrom(S.country);
/* Delivery on an online order (modelled 2% of the price, at least the
   era value of 5 dollars). The shop button prints price + delivery;
   the charge is the same two figures. */
export function onlineDeliveryQuote(S, priceLocal) {
  return Math.max(round(eraUsdCost(5, S.country, S.year)), round(num(priceLocal) * 0.02));
}

/* ---- The record, old-save safe ---- */
export function ensureConsumer(S) {
  if (!S.consumer || typeof S.consumer !== 'object' || Array.isArray(S.consumer))
    S.consumer = { purchases: [], defects: [], transactions: [], incidents: [], protection: {}, frozenUntilAbs: 0, totalRecoveredLocal: 0, totalLostLocal: 0, lastScamAbs: null };
  const c = S.consumer;
  for (const k of ['purchases', 'defects', 'transactions', 'incidents'])
    if (!Array.isArray(c[k])) c[k] = [];
  c.purchases = c.purchases.filter(p => p && typeof p === 'object' && p.id && p.refId && num(p.priceLocal) > 0).slice(-80);
  c.defects = c.defects.filter(d => d && typeof d === 'object' && d.id && d.purchaseId).slice(-40);
  c.transactions = c.transactions.filter(t => t && typeof t === 'object' && t.id && num(t.amountLocal) > 0).slice(-80);
  c.incidents = c.incidents.filter(i => i && typeof i === 'object' && i.id && i.kind).slice(-40);
  if (!c.protection || typeof c.protection !== 'object' || Array.isArray(c.protection)) c.protection = {};
  c.frozenUntilAbs = round(num(c.frozenUntilAbs));
  c.totalRecoveredLocal = round(num(c.totalRecoveredLocal));
  c.totalLostLocal = round(num(c.totalLostLocal));
  return c;
}
export const accountsFrozen = S => ensureConsumer(S).frozenUntilAbs >= consumerAbsMonth(S);

/* Stamp a major purchase with its warranty. Called by the one shop
   buy core and the one car buy core, so no route in skips the record.
   A purchase below the modelled major-purchase line (the era value of
   100 dollars) is recorded only when it was bought online or on a
   card, because those are the rows a return or a dispute can act on. */
export function registerConsumerPurchase(S, { refId, kind = null, name, priceLocal, channel = 'store', payMethod = 'cash', cardId = null, used = false, deliveryLocal = 0 }) {
  const c = ensureConsumer(S);
  const price = round(num(priceLocal));
  if (!refId || price <= 0) return null;
  const major = !!kind && price >= eraUsdCost(100, S.country, S.year);
  if (!major && channel !== 'online' && payMethod !== 'card') return null;
  const now = consumerAbsMonth(S);
  const months = major ? warrantyMonthsFor(S, kind, { used }) : 0;
  const rec = {
    id: nextId(S, 'pur'), refId, kind: major ? kind : null, name: String(name || 'Purchase'),
    priceLocal: price, country: S.country, boughtAbs: now,
    warrantyMonths: months, warrantyUntilAbs: months ? now + months : 0,
    channel: channel === 'online' ? 'online' : 'store', payMethod, cardId,
    deliveryLocal: round(num(deliveryLocal)), returned: false, claims: 0, lastClaimAbs: null,
  };
  c.purchases.push(rec);
  if (payMethod === 'card')
    c.transactions.push({ id: nextId(S, 'txn'), label: rec.name, amountLocal: price, cardId, abs: now, problem: null, disputed: false, recoveredLocal: 0 });
  return rec;
}
export const consumerPurchaseFor = (S, refId) =>
  ensureConsumer(S).purchases.filter(p => p.refId === refId && !p.returned).at(-1) || null;
function ownedRef(S, rec) {
  if (rec.kind === 'car') return (S.cars || []).find(x => x.id === rec.refId) || null;
  return (S.inventory || []).find(x => x.id === rec.refId) || null;
}

/* ---- Defects and warranty claims ---- */
const FAULTS = {
  car: ['the gearbox started slipping between gears', 'the engine management light came on and the car lost power', 'the air conditioning compressor failed', 'a wheel bearing started to howl'],
  appliance: ['the motor stopped mid-cycle', 'the control board died and the panel went dark', 'the compressor stopped cooling', 'the pump leaked across the floor'],
  electronics: ['the screen went black and would not wake', 'the main board failed and it would not switch on', 'the charging port stopped taking a charge', 'the speaker crackled and then fell silent'],
};
const WEAR_FAULTS = {
  car: ['the tyres wore down to the limit', 'the brake pads wore thin', 'the clutch started to slip from wear'],
  appliance: ['the heating element furred up with scale', 'the door seal perished and started to weep'],
  electronics: ['the battery swelled and held half its charge', 'the buttons wore smooth and stopped clicking'],
};
/* One owner for a fault appearing: the monthly tick rolls it, and the
   record it writes is the only thing a claim can act on. One open
   fault per purchase, and a six-month quiet spell after a claim, so
   a claim cannot be farmed month after month on the same item. */
export function recordDefect(S, purchaseId, { wear = false, fault = null } = {}) {
  const c = ensureConsumer(S);
  const rec = c.purchases.find(p => p.id === purchaseId);
  if (!rec || rec.returned || !rec.kind) return null;
  if (c.defects.some(d => d.purchaseId === rec.id && d.status === 'open')) return null;
  const now = consumerAbsMonth(S);
  if (rec.lastClaimAbs != null && now - rec.lastClaimAbs < 6) return null;
  const list = (wear ? WEAR_FAULTS : FAULTS)[rec.kind] || FAULTS.electronics;
  const d = {
    id: nextId(S, 'def'), purchaseId: rec.id, refId: rec.refId, name: rec.name, kind: rec.kind,
    fault: fault || list[Math.floor(rand(S) * list.length)], wear: !!wear,
    foundAbs: now, status: 'open',
    repairCostLocal: Math.max(round(eraUsdCost(25, S.country, S.year)), round(rec.priceLocal * (rec.kind === 'car' ? 0.08 : 0.30))),
  };
  c.defects.push(d);
  recordJournal(S, wear
    ? `Wear, not a fault: on your ${rec.name}, ${d.fault}. A warranty never covers wear, so a repair would be at your cost, about ${formatMoney(d.repairCostLocal, S.country)} (modelled).`
    : `A fault appeared on your ${rec.name}: ${d.fault}. ${now <= rec.warrantyUntilAbs ? `It is inside its warranty, which runs to ${monthWords(rec.warrantyUntilAbs)} (modelled), so a claim costs you nothing.` : `Its warranty ran out in ${monthWords(rec.warrantyUntilAbs)} (modelled), so a repair would be at your cost, about ${formatMoney(d.repairCostLocal, S.country)}.`}`, 'money');
  return d;
}

export function warrantyClaimQuote(S, defectId, remedy) {
  const c = ensureConsumer(S);
  const d = c.defects.find(x => x.id === defectId) || null;
  const rec = d ? c.purchases.find(p => p.id === d.purchaseId) || null : null;
  const now = consumerAbsMonth(S);
  const q = { ok: false, defect: d, purchase: rec, remedy, chargeLocal: 0, refundLocal: 0, lock: '' };
  if (!d || !rec) q.lock = 'That fault is no longer on record.';
  else if (!['repair', 'replace', 'refund'].includes(remedy)) q.lock = 'Choose repair, replacement or a refund.';
  else if (d.status !== 'open') q.lock = 'That fault was already claimed once. One claim per fault, so nothing more is owed on it.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if (!ownedRef(S, rec)) q.lock = `You no longer own the ${rec.name}, so there is nothing to claim on.`;
  else if (d.wear) q.lock = `Wear is not a defect: ${d.fault}. The warranty does not cover wear, so the seller owes nothing; a repair at your cost is about ${formatMoney(d.repairCostLocal, S.country)} (modelled).`;
  else if (now > rec.warrantyUntilAbs) q.lock = `The warranty on the ${rec.name} ran out in ${monthWords(rec.warrantyUntilAbs)} (modelled). A repair at your cost is about ${formatMoney(d.repairCostLocal, S.country)}.`;
  else if (remedy === 'refund') {
    const early = d.foundAbs - rec.boughtAbs <= 6;
    const repeat = rec.claims >= 1;
    const carLoan = rec.kind === 'car' && (S.money?.loans || []).some(l => l.carId === rec.refId && num(l.balance) > 0);
    if (carLoan) q.lock = 'The bank lent on this car and holds the title until the last payment, so it cannot simply be handed back for a refund. Repair or replacement under warranty is still free.';
    else if (!early && !repeat) q.lock = `A refund is for a fault in the first 6 months or a second fault after a claim (modelled). This fault came later and is the first, so the seller repairs or replaces it free instead.`;
    else q.refundLocal = rec.kind === 'car'
      ? Math.max(0, rec.priceLocal - round(rec.priceLocal * 0.01 * Math.max(0, now - rec.boughtAbs)))
      : rec.priceLocal;
  }
  q.ok = !q.lock;
  return q;
}

export function claimWarranty(S, defectId, remedy) {
  ensureExtendedState(S);
  const q = warrantyClaimQuote(S, defectId, remedy);
  if (!q.ok) return { ok: false, msg: q.lock };
  const { defect: d, purchase: rec } = q;
  const item = ownedRef(S, rec);
  d.status = 'claimed'; d.remedy = remedy;
  rec.claims += 1; rec.lastClaimAbs = consumerAbsMonth(S);
  if (remedy === 'repair' || remedy === 'replace') {
    if (rec.kind === 'car') item.condition = clamp(Math.max(num(item.condition), remedy === 'replace' ? 100 : 92), 20, 100);
    else { item.repairedYear = S.year; item.repairedMonth = S.month; if (remedy === 'replace') item.valueLocal = Math.round(rec.priceLocal * 0.6); }
    const msg = remedy === 'repair'
      ? `Repaired free under warranty: your ${rec.name} is fixed (${d.fault}). The warranty still runs to ${monthWords(rec.warrantyUntilAbs)} (modelled); a repair does not extend it.`
      : `Replaced free under warranty: a new ${rec.name} stands in place of the faulty one (${d.fault}). The warranty still runs to ${monthWords(rec.warrantyUntilAbs)} (modelled); a replacement does not restart it.`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg };
  }
  /* Refund: the item goes back, the money comes back — never both. */
  if (rec.kind === 'car') S.cars = (S.cars || []).filter(x => x.id !== rec.refId);
  else S.inventory = (S.inventory || []).filter(x => x.id !== rec.refId);
  rec.returned = true;
  let toCard = 0;
  if (rec.payMethod === 'card' && rec.cardId) {
    const card = (S.creditCards || []).find(x => x.id === rec.cardId);
    if (card) { toCard = Math.min(round(num(card.balance)), q.refundLocal); card.balance = round(num(card.balance) - toCard); }
  }
  const toCash = q.refundLocal - toCard;
  if (toCash > 0) walletMove(S, toCash, `Warranty refund: ${rec.name}`, 'bank');
  const msg = `Refunded under warranty: you handed back the ${rec.name} (${d.fault}) and got ${formatMoney(q.refundLocal, S.country)} back${toCard ? `, ${formatMoney(toCard, S.country)} of it off your card balance` : ''}${rec.kind === 'car' && q.refundLocal < rec.priceLocal ? ', less a modelled 1% a month for the use you had of it' : ''}. The car or item is gone; keeping both was never on offer.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* A repair you pay for yourself: wear, or a fault after the warranty.
   Quote equals charge, and the fault closes once. */
export function paidRepairQuote(S, defectId) {
  const c = ensureConsumer(S);
  const d = c.defects.find(x => x.id === defectId) || null;
  const rec = d ? c.purchases.find(p => p.id === d.purchaseId) || null : null;
  const q = { ok: false, defect: d, purchase: rec, chargeLocal: d ? d.repairCostLocal : 0, lock: '' };
  if (!d || !rec) q.lock = 'That fault is no longer on record.';
  else if (d.status !== 'open') q.lock = 'That fault was already dealt with once.';
  else if (!d.wear && consumerAbsMonth(S) <= rec.warrantyUntilAbs) q.lock = 'This fault is inside its warranty, so claiming is free. Paying for the repair yourself would waste money.';
  else if (num(S.money?.cash) < q.chargeLocal) q.lock = `A repair at about ${formatMoney(q.chargeLocal, S.country)} (modelled) needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function payForRepair(S, defectId) {
  ensureExtendedState(S);
  const q = paidRepairQuote(S, defectId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const { defect: d, purchase: rec } = q;
  walletMove(S, -q.chargeLocal, `Repair: ${rec.name}`, 'lifestyle');
  d.status = 'paid'; rec.lastClaimAbs = consumerAbsMonth(S);
  const item = ownedRef(S, rec);
  if (item && rec.kind === 'car') item.condition = clamp(Math.max(num(item.condition), 85), 20, 100);
  else if (item) { item.repairedYear = S.year; item.repairedMonth = S.month; }
  const msg = `Repaired at your cost: ${formatMoney(q.chargeLocal, S.country)} (modelled) fixed your ${rec.name} (${d.fault}). ${d.wear ? 'Wear was never the seller\u2019s bill.' : 'The warranty had run out, so the bill was yours.'}`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ---- Cooling-off returns for online orders ---- */
export function coolingOffReturnQuote(S, purchaseId) {
  const c = ensureConsumer(S);
  const rec = c.purchases.find(p => p.id === purchaseId) || null;
  const now = consumerAbsMonth(S);
  const shipping = rec ? Math.max(round(eraUsdCost(5, S.country, S.year)), round(rec.priceLocal * 0.03)) : 0;
  const q = { ok: false, purchase: rec, chargeLocal: 0, refundLocal: rec ? Math.max(0, rec.priceLocal - shipping) : 0, shippingLocal: shipping, lock: '' };
  if (!rec) q.lock = 'That purchase is no longer on record.';
  else if (rec.returned) q.lock = 'That purchase was already sent back once.';
  else if (rec.channel !== 'online') q.lock = `The ${rec.name} was bought in a shop, not online, so there is no cooling-off return on it (modelled). A fault inside its warranty is claimed instead.`;
  else if (!ownedRef(S, rec)) q.lock = `You no longer own the ${rec.name}, so there is nothing to send back.`;
  else if (now - rec.boughtAbs > COOLING_OFF_MONTHS) q.lock = `The cooling-off window on the ${rec.name} has closed (modelled 14 days from delivery). It can still be claimed on if it develops a fault inside its warranty.`;
  q.ok = !q.lock;
  return q;
}
export function returnOnlinePurchase(S, purchaseId) {
  ensureExtendedState(S);
  const q = coolingOffReturnQuote(S, purchaseId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rec = q.purchase;
  S.inventory = (S.inventory || []).filter(x => x.id !== rec.refId);
  rec.returned = true;
  let toCard = 0;
  if (rec.payMethod === 'card' && rec.cardId) {
    const card = (S.creditCards || []).find(x => x.id === rec.cardId);
    if (card) { toCard = Math.min(round(num(card.balance)), q.refundLocal); card.balance = round(num(card.balance) - toCard); }
  }
  const toCash = q.refundLocal - toCard;
  if (toCash > 0) walletMove(S, toCash, `Cooling-off return: ${rec.name}`, 'bank');
  const msg = `Sent back inside the cooling-off window: the ${rec.name} went back and ${formatMoney(q.refundLocal, S.country)} came back to you${toCard ? `, ${formatMoney(toCard, S.country)} of it off your card balance` : ''}, after ${formatMoney(q.shippingLocal, S.country)} return postage (modelled). The item is gone.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ---- Scams, card fraud, identity theft ---- */
export const SCAM_KINDS = {
  transfer_scam: { label: 'A convincing caller talked you into sending money to a "safe account"', from: 1970 },
  advance_fee: { label: 'An advance-fee pitch took a "release fee" and vanished', from: 1960 },
  card_fraud: { label: 'A charge you never made appeared on your card', from: 1980 },
  identity_theft: { label: 'Someone used your identity to open credit in your name', from: 1990 },
};
/* One owner for a scam landing: the monthly tick rolls it, the loss
   moves here, and the incident record is what freeze, chargeback and
   recovery act on. Card fraud lands on the card balance and carries a
   dispute; a transfer scam is cash gone; identity theft is cash gone
   plus a credit-score hit that recovery partly repairs. */
export function recordScamIncident(S, kind, amountLocal) {
  const c = ensureConsumer(S);
  const spec = SCAM_KINDS[kind];
  const amount = round(num(amountLocal));
  if (!spec || amount <= 0) return null;
  const now = consumerAbsMonth(S);
  const inc = { id: nextId(S, 'scam'), kind, amountLocal: amount, country: S.country, abs: now, status: 'open', frozenAbs: null, recoveredLocal: 0, transactionId: null };
  if (kind === 'card_fraud') {
    const card = (S.creditCards || [])[0] || null;
    if (card) card.balance = round(num(card.balance) + amount);
    else walletMove(S, -amount, 'Fraudulent charge', 'bank');
    const txn = { id: nextId(S, 'txn'), label: 'Charge you never made', amountLocal: amount, cardId: card?.id || null, abs: now, problem: 'fraud', disputed: false, recoveredLocal: 0, incidentId: inc.id };
    c.transactions.push(txn); inc.transactionId = txn.id;
  } else {
    walletMove(S, -amount, kind === 'identity_theft' ? 'Credit opened in your name, bills landing on you' : 'Money sent to a scammer', 'bank');
  }
  if (kind === 'identity_theft') adjustCreditScore(S, -45);
  c.incidents.push(inc);
  c.totalLostLocal += amount;
  c.lastScamAbs = now;
  const share = Math.round(recoveryShareFor(S.country, S.year) * 100);
  /* Journal repeat cap: the same scam shape is written at most three
     times in one life; later incidents still move money and stay on
     the incident record freeze/chargeback/recovery act on. */
  const priorSameKind = c.incidents.filter(x => x.kind === kind).length - 1;
  if (priorSameKind < 3) recordJournal(S, `${spec.label}: ${formatMoney(amount, S.country)} is gone${kind === 'identity_theft' ? ' and your credit score took the hit for debts that are not yours' : ''}. Acting now matters: freezing your accounts and asking the bank to recover it gets back about ${share}% here in this era (modelled), and less the longer it sits.`, 'money');
  return inc;
}

/* Freeze: free to ask, costly to live with — cards stop working for
   two months while new ones are issued (modelled), and a prompt
   freeze lifts the recovery share. */
export function freezeQuote(S) {
  const c = ensureConsumer(S);
  const now = consumerAbsMonth(S);
  const q = { ok: false, chargeLocal: 0, untilAbs: now + 2, lock: '' };
  if (S.gameOver) q.lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) q.lock = 'Bank accounts of your own open at 18.';
  else if (c.frozenUntilAbs >= now) q.lock = `Your accounts are already frozen until ${monthWords(c.frozenUntilAbs)} (modelled). Cards stay blocked until then.`;
  q.ok = !q.lock;
  return q;
}
export function freezeAccounts(S) {
  ensureExtendedState(S);
  const q = freezeQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureConsumer(S);
  c.frozenUntilAbs = q.untilAbs;
  for (const inc of c.incidents) if (inc.status === 'open' && inc.frozenAbs == null) inc.frozenAbs = consumerAbsMonth(S);
  const msg = `Accounts frozen until ${monthWords(q.untilAbs)} (modelled): your cards will not work while new ones are issued, and no new credit can be opened in your name. It costs nothing to freeze; the cost is two months without a working card.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* Chargeback: dispute a fraudulent card charge inside its window.
   A charge you actually made has no dispute on it — that is the
   whole guard against disputing your own shopping. */
export function chargebackQuote(S, transactionId) {
  const c = ensureConsumer(S);
  const t = c.transactions.find(x => x.id === transactionId) || null;
  const now = consumerAbsMonth(S);
  const share = recoveryShareFor(S.country, S.year);
  const q = { ok: false, transaction: t, chargeLocal: 0, recoveredLocal: t ? round(t.amountLocal * share) : 0, share, lock: '' };
  if (!t) q.lock = 'That charge is no longer on record.';
  else if (t.problem !== 'fraud') q.lock = `The ${formatMoney(t.amountLocal, S.country)} charge for ${t.label} is one you made yourself, so there is no chargeback on it. A chargeback is for fraud, not for shopping you regret.`;
  else if (t.disputed) q.lock = 'That charge was already disputed once. One dispute per charge.';
  else if (t.incidentId && c.incidents.find(i => i.id === t.incidentId)?.redressFiled) q.lock = 'That loss is already claimed on the complaints road (firm first, then the ombudsman, modelled). The same money is never recovered twice, so no chargeback runs beside it.';
  else if (now - t.abs > CHARGEBACK_WINDOW_MONTHS) q.lock = `The dispute window on that charge closed ${CHARGEBACK_WINDOW_MONTHS} months after it landed (modelled). The bank will not reopen it now.`;
  q.ok = !q.lock;
  return q;
}
export function disputeCardCharge(S, transactionId) {
  ensureExtendedState(S);
  const q = chargebackQuote(S, transactionId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureConsumer(S);
  const t = q.transaction;
  t.disputed = true; t.recoveredLocal = q.recoveredLocal;
  const card = (S.creditCards || []).find(x => x.id === t.cardId);
  let toCash = q.recoveredLocal;
  if (card) {
    const off = Math.min(round(num(card.balance)), q.recoveredLocal);
    card.balance = round(num(card.balance) - off); toCash -= off;
  }
  if (toCash > 0) walletMove(S, toCash, 'Chargeback: fraudulent charge reversed', 'bank');
  c.totalRecoveredLocal += q.recoveredLocal;
  const inc = c.incidents.find(i => i.id === t.incidentId);
  if (inc && inc.status === 'open') { inc.status = 'recovered'; inc.recoveredLocal = q.recoveredLocal; }
  const msg = `Chargeback won: the bank reversed ${formatMoney(q.recoveredLocal, S.country)} of the ${formatMoney(t.amountLocal, S.country)} fraudulent charge (about ${Math.round(q.share * 100)}% here in this era, modelled). The rest is gone; the card itself stays frozen until new plastic arrives if you froze it.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* Bank recovery for a scam or identity theft that is not a card
   charge: a share back, a small paperwork cost, once per incident.
   Acting within a month of freezing lifts the share; leaving it
   over six months halves it. Identity theft resolved repairs most
   of the credit hit, never all of it. */
export function recoveryQuote(S, incidentId) {
  const c = ensureConsumer(S);
  const inc = c.incidents.find(i => i.id === incidentId) || null;
  const now = consumerAbsMonth(S);
  let share = recoveryShareFor(S.country, S.year);
  if (inc && inc.frozenAbs != null && inc.frozenAbs - inc.abs <= 1) share = Math.min(0.95, share + 0.10);
  if (inc && now - inc.abs > 6) share = Math.round(share / 2 * 100) / 100;
  const fee = round(eraUsdCost(15, S.country, S.year));
  const q = { ok: false, incident: inc, chargeLocal: fee, recoveredLocal: inc ? round(inc.amountLocal * share) : 0, share, lock: '' };
  if (!inc) q.lock = 'That incident is no longer on record.';
  else if (inc.redressFiled) q.lock = 'That loss is already claimed on the complaints road (firm first, then the ombudsman, modelled). The same money is never recovered twice, so bank recovery does not run beside it.';
  else if (inc.status !== 'open') q.lock = 'That incident was already settled once. The bank does not pay twice on one loss.';
  else if (inc.kind === 'card_fraud') q.lock = 'A fraudulent card charge is recovered by disputing the charge itself, not through this route.';
  else if (num(S.money?.cash) < fee) q.lock = `The paperwork costs about ${formatMoney(fee, S.country)} (modelled) and needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function recoverFromScam(S, incidentId) {
  ensureExtendedState(S);
  const q = recoveryQuote(S, incidentId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureConsumer(S);
  const inc = q.incident;
  walletMove(S, -q.chargeLocal, 'Bank recovery paperwork', 'bank');
  walletMove(S, q.recoveredLocal, 'Bank recovery: scam loss partly returned', 'bank');
  inc.status = 'recovered'; inc.recoveredLocal = q.recoveredLocal;
  c.totalRecoveredLocal += q.recoveredLocal;
  let creditNote = '';
  if (inc.kind === 'identity_theft') { adjustCreditScore(S, 30); creditNote = ' Your credit record was corrected and most of the score hit came back, not all of it: the record of the dispute stays.'; }
  const msg = `The bank recovered ${formatMoney(q.recoveredLocal, S.country)} of the ${formatMoney(inc.amountLocal, S.country)} you lost (about ${Math.round(q.share * 100)}% here in this era, modelled), after ${formatMoney(q.chargeLocal, S.country)} of paperwork. The rest is gone for good.${creditNote}`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* ---- Prevention, priced ---- */
export const PROTECTION = [
  { id: 'shredder', label: 'Shredder and locked paper file', from: 1960, monthlyUsd: 0, oneOffUsd: 40, riskCut: 0.20, note: 'Statements and letters stop being an identity kit for bin-divers.' },
  { id: 'password_manager', label: 'Password manager', from: 2005, monthlyUsd: 4, oneOffUsd: 0, riskCut: 0.35, note: 'One strong password per site, so one leak opens nothing else.' },
  { id: 'credit_monitoring', label: 'Credit monitoring and alerts', from: 2008, monthlyUsd: 12, oneOffUsd: 0, riskCut: 0.40, note: 'New credit in your name pings you the same week, not at the first bill.' },
];
export const protectionSpec = id => PROTECTION.find(p => p.id === id) || null;
export function protectionQuote(S, id) {
  const c = ensureConsumer(S);
  const spec = protectionSpec(id);
  const q = { ok: false, spec, chargeLocal: 0, monthlyLocal: 0, lock: '' };
  if (!spec) q.lock = 'Choose a protection first.';
  else {
    q.monthlyLocal = spec.monthlyUsd ? Math.max(1, round(eraUsdCost(spec.monthlyUsd, S.country, S.year))) : 0;
    q.chargeLocal = spec.oneOffUsd ? round(eraUsdCost(spec.oneOffUsd, S.country, S.year)) : q.monthlyLocal;
    if (S.gameOver) q.lock = 'This life is over.';
    else if ((S.player?.age ?? 0) < 18) q.lock = 'Protection of your own accounts opens at 18.';
    else if (S.year < spec.from) q.lock = `${spec.label} does not exist yet in ${S.year} (modelled from ${spec.from}).`;
    else if (c.protection[id]) q.lock = `${spec.label} is already in place. Paying twice buys nothing.`;
    else if (num(S.money?.cash) < q.chargeLocal) q.lock = `${spec.label} costs ${formatMoney(q.chargeLocal, S.country)}${q.monthlyLocal ? ' a month' : ''} (modelled) and needs that much cash. You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  }
  q.ok = !q.lock;
  return q;
}
export function buyProtection(S, id) {
  ensureExtendedState(S);
  const q = protectionQuote(S, id);
  if (!q.ok) return { ok: false, msg: q.lock };
  const c = ensureConsumer(S);
  walletMove(S, -q.chargeLocal, `Protection: ${q.spec.label}`, 'bank');
  c.protection[id] = { sinceAbs: consumerAbsMonth(S), monthlyLocal: q.monthlyLocal };
  const msg = q.monthlyLocal
    ? `${q.spec.label} is on for ${formatMoney(q.monthlyLocal, S.country)} a month (modelled), charged monthly until you cannot pay it. ${q.spec.note} Scam and identity-theft odds fall by about ${Math.round(q.spec.riskCut * 100)}% while it runs (modelled).`
    : `${q.spec.label} bought for ${formatMoney(q.chargeLocal, S.country)} (modelled), once. ${q.spec.note} Identity-theft odds fall by about ${Math.round(q.spec.riskCut * 100)}% (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function protectionRiskFactor(S) {
  const c = ensureConsumer(S);
  let f = 1;
  for (const spec of PROTECTION) if (c.protection[spec.id]) f *= (1 - spec.riskCut);
  return Math.round(f * 1000) / 1000;
}

/* ---- Monthly tick: subscriptions, faults, scams ---- */
export function scamMonthlyChance(S) {
  const era = S.year < 1980 ? 0.0015 : S.year < 1990 ? 0.0025 : S.year < 2000 ? 0.0035
    : S.year < 2010 ? 0.006 : S.year < 2020 ? 0.009 : 0.011;
  const ageFactor = (S.player?.age ?? 0) >= 65 ? 1.4 : 1;
  return era * ageFactor * protectionRiskFactor(S);
}
export function tickConsumerMonthly(S) {
  if (!S || S.gameOver || (S.player?.age ?? 0) < 18 || isInJail(S)) return;
  const c = ensureConsumer(S);
  const now = consumerAbsMonth(S);
  /* Standing protection is charged monthly; unpaid, it lapses rather
     than quietly running up a debt nobody agreed to. */
  for (const spec of PROTECTION) {
    const held = c.protection[spec.id];
    if (!held || !held.monthlyLocal || held.sinceAbs >= now) continue;
    if (num(S.money?.cash) >= held.monthlyLocal) walletMove(S, -held.monthlyLocal, `Protection: ${spec.label}`, 'bank');
    else {
      delete c.protection[spec.id];
      recordJournal(S, `${spec.label} lapsed: the ${formatMoney(held.monthlyLocal, S.country)} monthly charge (modelled) could not be paid, so the cover stopped. Your scam odds are back up.`, 'money');
    }
  }
  /* Faults on major purchases still owned. One roll per purchase,
     capped, so a garage of cars is not a fault a month. */
  let rolled = 0;
  for (const rec of c.purchases) {
    if (!rec.kind || rec.returned || rolled >= 6) continue;
    if (!ownedRef(S, rec)) continue;
    const ageMonths = now - rec.boughtAbs;
    if (ageMonths < 1) continue;
    if (c.defects.some(d => d.purchaseId === rec.id && d.status === 'open')) continue;
    rolled += 1;
    const inWarranty = now <= rec.warrantyUntilAbs;
    const defectChance = inWarranty ? (rec.kind === 'car' ? 0.006 : 0.008) : 0.004;
    const wearChance = ageMonths > 24 ? 0.005 : 0.001;
    const roll = rand(S);
    if (roll < defectChance) recordDefect(S, rec.id, { wear: false });
    else if (roll < defectChance + wearChance) recordDefect(S, rec.id, { wear: true });
  }
  /* Scams: one roll a month, a quiet spell after one lands, and a
     loss sized to the life — never more than a share of what is
     liquid, so a scam wounds rather than ends a life by itself. */
  if (c.lastScamAbs != null && now - c.lastScamAbs < 12) return;
  if (rand(S) >= scamMonthlyChance(S)) return;
  const kinds = Object.keys(SCAM_KINDS).filter(k => S.year >= SCAM_KINDS[k].from
    && (k !== 'card_fraud' || (S.creditCards || []).length > 0)
    && (k !== 'identity_theft' || (S.creditCards || []).length > 0 || (S.money?.loans || []).length > 0));
  if (!kinds.length) return;
  const kind = kinds[Math.floor(rand(S) * kinds.length)];
  const entryMonthly = eraSalary(getCountry(S.country).annualSalaryTiers2026.entry, S.country, S.year) / 12;
  const liquid = num(S.money?.cash) + num(S.money?.savings);
  const amount = round(Math.min(entryMonthly * (0.5 + rand(S) * 2.5), Math.max(eraUsdCost(20, S.country, S.year), liquid * 0.30)));
  if (amount > 0) recordScamIncident(S, kind, amount);
}

export function consumerSummary(S) {
  const c = ensureConsumer(S);
  const now = consumerAbsMonth(S);
  return {
    warranties: c.purchases.filter(p => p.kind && !p.returned && ownedRef(S, p)).map(p => ({
      ...p, monthsLeft: Math.max(0, p.warrantyUntilAbs - now), untilWords: monthWords(p.warrantyUntilAbs),
      inWarranty: now <= p.warrantyUntilAbs,
    })),
    openDefects: c.defects.filter(d => d.status === 'open'),
    returnable: c.purchases.filter(p => p.channel === 'online' && !p.returned),
    fraudCharges: c.transactions.filter(t => t.problem === 'fraud' && !t.disputed),
    openIncidents: c.incidents.filter(i => i.status === 'open'),
    protection: c.protection, frozenUntilAbs: c.frozenUntilAbs,
    frozen: c.frozenUntilAbs >= now, frozenUntilWords: monthWords(c.frozenUntilAbs),
    totalLostLocal: c.totalLostLocal, totalRecoveredLocal: c.totalRecoveredLocal,
    recoveryShare: recoveryShareFor(S.country, S.year),
    onlineFrom: onlineShoppingFrom(S.country), onlineAvailable: onlineShoppingAvailable(S),
  };
}
