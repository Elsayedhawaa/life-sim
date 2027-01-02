/* Weak26-D — funeral and advance wishes: ONE owner.
 *
 * Audit (2026-12-23, base weak25 5f8466b4): cremation, organ donor,
 * advance directive, living will and prepaid funeral matched ZERO
 * files in src and tests. A parent's funeral share existed in the
 * bereavement scene, but the player could record no wishes of their
 * own, prepay nothing, buy no grave plot, register as a donor, name
 * nobody to speak for their care, and no funeral cost was ever
 * charged to the player's own estate.
 *
 * This module owns the record (S.funeralWishes) and every quote, so
 * the button, the charge and the estate record cannot disagree:
 * each action charges exactly its quote function, and the estate
 * settlement (companyEstate) deducts funeralEstateQuote's due once.
 * Everything priced or ruled here is MODELLED and labelled so on
 * screen: burial/cremation availability by country, religion and
 * era, funeral and grave-plot prices, the prepaid plan's locked
 * share and cancellation refund, the directive recording fee, and
 * bereavement-leave days. The tone stays plain and respectful; this
 * is paperwork done kindly and early, never a scare screen.
 *
 * A funeral charge reaches the estate only when the player recorded
 * wishes or holds a prepaid plan: with neither, the family arranges
 * and pays outside the estate record, exactly as before this slice,
 * so no existing estate figure moves for a life that never opened
 * this card.
 */
import { ensureExtendedState, recordJournal, walletMove } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraLocalCost } from '../data/economy.js';
import { deathAdminRules } from '../data/deathAdminData.js'; /* Weak37-D: plot lease term */

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);

export const FUNERAL_KINDS = [
  { id: 'burial', label: 'Burial' },
  { id: 'cremation', label: 'Cremation' },
];
export const FUNERAL_TIERS = [
  { id: 'simple', label: 'Simple', mult: 0.6 },
  { id: 'standard', label: 'Standard', mult: 1 },
  { id: 'grand', label: 'Grand', mult: 1.8 },
];
export const funeralTier = id => FUNERAL_TIERS.find(t => t.id === id) || FUNERAL_TIERS[1];

/* Modelled cremation availability: where crematoria serve residents
   and from when. Egypt, Saudi Arabia, the UAE and Turkey are
   modelled as burial-only for residents (no crematorium service to
   buy); India and Japan cremate as the usual custom. The years are
   the modelled arrival of a service an ordinary family could use,
   not a statute. */
export const CREMATION_FROM = {
  egy: null, sau: null, uae: null, tur: null,
  gbr: 1902, usa: 1960, deu: 1960, can: 1960, aus: 1960, nld: 1960,
  fra: 1963, ita: 1965, sgp: 1960, bra: 1975, ind: 1960, che: 1960,
  swe: 1960, jpn: 1960,
};
/* Faiths modelled as burial-only: cremation is not recorded for a
   Muslim or Jewish player, with the reason said plainly. */
const BURIAL_ONLY_FAITHS = ['muslim', 'jewish'];

export function cremationAvailability(S, religion = S?.player?.religion) {
  const from = CREMATION_FROM[S.country];
  if (from == null)
    return { ok: false, lock: `Cremation is not offered in ${countryNameInSentence(S.country)} (modelled): there is no crematorium service here for residents to buy, so burial is the choice recorded.` };
  if ((S.year || 0) < from)
    return { ok: false, lock: `Cremation is not offered in ${countryNameInSentence(S.country)} in ${S.year} (modelled): a service an ordinary family could use arrives around ${from}, so burial is the choice for this era.` };
  if (BURIAL_ONLY_FAITHS.includes(String(religion || '').toLowerCase()))
    return { ok: false, lock: `Cremation is not recorded for a ${String(religion).toLowerCase()} funeral (modelled): burial is the custom of your faith, and the record keeps to it.` };
  return { ok: true, lock: '' };
}

/* Modelled bereavement-leave days for a spouse or parent, paid by
   the employer where the shape is real (Saudi/UAE statutory days,
   France's statutory days) and employer custom elsewhere. */
export const BEREAVEMENT_LEAVE_DAYS = {
  egy: 3, sau: 5, uae: 5, gbr: 5, usa: 3, deu: 2, can: 3, aus: 2,
  nld: 4, fra: 3, jpn: 5, ita: 3, sgp: 3, bra: 2, ind: 3, che: 3,
  swe: 3, tur: 3,
};

export const CARE_WISHES = [
  { id: 'full', label: 'Full treatment', text: 'try every treatment that could help me recover' },
  { id: 'comfort', label: 'Comfort first', text: 'keep me comfortable and free of pain above all' },
  { id: 'no_life_support', label: 'No life support without hope of recovery', text: 'do not keep me on life support if there is no real hope I recover' },
];
export const careWish = id => CARE_WISHES.find(c => c.id === id) || null;

/* Old-save repair: a save from before this slice has no record; a
   malformed one is restored to the empty shell. Nothing is
   invented: no wish, plan, plot, donor card or directive appears
   that was never recorded, and settled/arranged stamps are kept so
   nothing can be charged twice after a reload. */
export function ensureFuneralWishes(S) {
  if (!S.funeralWishes || typeof S.funeralWishes !== 'object' || Array.isArray(S.funeralWishes))
    S.funeralWishes = { wish: null, plan: null, gravePlot: null, organDonor: null, directive: null, arrangements: {}, leaveClaims: {}, settled: null };
  const w = S.funeralWishes;
  if (w.wish != null && (!w.wish || typeof w.wish !== 'object' || !FUNERAL_KINDS.some(k => k.id === w.wish.kind))) w.wish = null;
  if (w.plan != null) {
    const p = w.plan;
    if (!p || typeof p !== 'object' || !FUNERAL_KINDS.some(k => k.id === p.kind) || !(num(p.lockedTotalLocal) > 0)) w.plan = null;
    else {
      p.paidLocal = Math.min(round(num(p.paidLocal)), round(num(p.planPriceLocal)) || round(num(p.paidLocal)));
      p.missed = round(num(p.missed));
      p.active = p.active !== false;
    }
  }
  if (w.gravePlot != null && (!w.gravePlot || typeof w.gravePlot !== 'object' || !(num(w.gravePlot.priceLocal) > 0))) w.gravePlot = null;
  if (w.organDonor != null && (!w.organDonor || typeof w.organDonor !== 'object')) w.organDonor = null;
  if (w.directive != null && (!w.directive || typeof w.directive !== 'object' || !careWish(w.directive.careWishId))) w.directive = null;
  if (!w.arrangements || typeof w.arrangements !== 'object' || Array.isArray(w.arrangements)) w.arrangements = {};
  if (!w.leaveClaims || typeof w.leaveClaims !== 'object' || Array.isArray(w.leaveClaims)) w.leaveClaims = {};
  if (w.settled != null && (typeof w.settled !== 'object' || Array.isArray(w.settled))) w.settled = null;
  return w;
}

function adultLock(S, what) {
  if (S.gameOver) return 'This life is over.';
  if ((S.player?.age ?? 0) < 18) return `${what} opens at 18.`;
  return '';
}

/* ---- Funeral price: one quote for button, plan and estate ---- */
/* Burial is priced at 2.4 months of standard rent, the same
   modelled funeral budget the parent's-funeral scene already uses;
   cremation is modelled at 65% of burial (no plot to buy), a grave
   plot already owned takes its share off a burial. */
export function funeralQuote(S, kind, tierId = 'standard', opts = {}) {
  const w = ensureFuneralWishes(S);
  const country = opts.country || S.country;
  const year = opts.year ?? S.year;
  const tier = funeralTier(tierId);
  const base2026 = getCountry(country).monthlyBasket2026.rentStandard * 2.4;
  let total = round(eraLocalCost(base2026, country, year) * tier.mult);
  if (kind === 'cremation') total = round(total * 0.65);
  let plotSaving = 0;
  if (kind === 'burial' && w.gravePlot && w.gravePlot.country === country && !opts.ignorePlot) {
    plotSaving = Math.min(round(total * 0.35), round(num(w.gravePlot.priceLocal)));
    total -= plotSaving;
  }
  const avail = kind === 'cremation' ? cremationAvailability({ ...S, country, year }, opts.religion) : { ok: true, lock: '' };
  return { ok: avail.ok && FUNERAL_KINDS.some(k => k.id === kind), lock: avail.lock, kind, tier: tier.id, tierLabel: tier.label, total, plotSaving, country, year };
}

export function recordFuneralWish(S, kind, tierId = 'standard') {
  ensureExtendedState(S);
  const lock = adultLock(S, 'Recording funeral wishes');
  if (lock) return { ok: false, msg: lock };
  const q = funeralQuote(S, kind, tierId);
  if (!q.ok) return { ok: false, msg: q.lock || 'Choose burial or cremation first.' };
  const w = ensureFuneralWishes(S);
  w.wish = { kind, tier: q.tier, country: S.country, year: S.year, month: S.month };
  const msg = `Your wishes are recorded: a ${q.tierLabel.toLowerCase()} ${kind} in ${countryNameInSentence(S.country)}, about ${formatMoney(q.total, S.country)} at today's modelled prices. Recording wishes is free, and you can change them any time.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Prepaid funeral plan ---- */
/* The plan price is today's funeral quote. 80% of it (the funeral
   director's own costs, modelled) is price-locked: that share never
   rises, however prices move. The rest (fees and disbursements) is
   settled at the price of the day. Instalments run monthly; three
   missed payments cancel the plan with 90% of what was paid back
   (modelled), the same refund as cancelling yourself. */
export const PLAN_LOCKED_SHARE = 0.8;
export const PLAN_CANCEL_REFUND_SHARE = 0.9;
export const PLAN_TERMS_MONTHS = [12, 36, 60];

export function prepaidPlanQuote(S, kind, tierId = 'standard', months = 36) {
  const w = ensureFuneralWishes(S);
  const fq = funeralQuote(S, kind, tierId);
  const term = PLAN_TERMS_MONTHS.includes(months) ? months : 36;
  const planPrice = fq.total;
  const instalment = Math.ceil(planPrice / term);
  const q = { ok: false, kind, tier: fq.tier, months: term, planPrice, instalment, firstCharge: instalment, lockedShare: PLAN_LOCKED_SHARE, lockedAmount: round(planPrice * PLAN_LOCKED_SHARE), lock: '' };
  const lock = adultLock(S, 'A prepaid funeral plan');
  if (lock) q.lock = lock;
  else if (!fq.ok) q.lock = fq.lock;
  else if (w.plan?.active) q.lock = 'You already hold a prepaid funeral plan. Cancel it before taking another.';
  else if (num(S.money?.cash) < instalment)
    q.lock = `The first instalment is ${formatMoney(instalment, S.country)}. You hold ${formatMoney(round(num(S.money?.cash)), S.country)} in cash.`;
  q.ok = !q.lock;
  return q;
}

export function buyPrepaidFuneralPlan(S, kind, tierId = 'standard', months = 36) {
  ensureExtendedState(S);
  const q = prepaidPlanQuote(S, kind, tierId, months);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  walletMove(S, -q.firstCharge, `Prepaid funeral plan, first instalment (${q.kind})`, 'family');
  w.plan = {
    kind, tier: q.tier, country: S.country, lockedTotalLocal: q.planPrice, planPriceLocal: q.planPrice,
    lockedShare: PLAN_LOCKED_SHARE, months: q.months, instalmentLocal: q.instalment,
    paidLocal: q.firstCharge, missed: 0, active: true, startedYear: S.year, startedMonth: S.month,
    lastPaidAbs: absMonth(S),
  };
  if (!w.wish) w.wish = { kind, tier: q.tier, country: S.country, year: S.year, month: S.month };
  const msg = `Prepaid funeral plan started: a ${funeralTier(q.tier).label.toLowerCase()} ${kind} at today's modelled price of ${formatMoney(q.planPrice, S.country)}, paid over ${q.months} months at ${formatMoney(q.instalment, S.country)} a month. ${formatMoney(q.lockedAmount, S.country)} of it (80%, modelled) is price-locked and will never rise; the rest is settled at the price of the day. Cancelling returns 90% of what you paid (modelled).`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

export function cancelPrepaidPlanQuote(S) {
  const w = ensureFuneralWishes(S);
  const p = w.plan;
  const refund = p?.active ? round(num(p.paidLocal) * PLAN_CANCEL_REFUND_SHARE) : 0;
  return { ok: !!p?.active, refund, paid: round(num(p?.paidLocal)), kept: round(num(p?.paidLocal)) - refund, lock: p?.active ? '' : 'There is no active prepaid funeral plan to cancel.' };
}

export function cancelPrepaidFuneralPlan(S) {
  ensureExtendedState(S);
  const q = cancelPrepaidPlanQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  if (q.refund > 0) walletMove(S, q.refund, 'Prepaid funeral plan cancelled, refund', 'family');
  w.plan = null;
  const msg = `Prepaid funeral plan cancelled. ${formatMoney(q.refund, S.country)} of the ${formatMoney(q.paid, S.country)} paid came back; ${formatMoney(q.kept, S.country)} was kept as the modelled cancellation charge. Your recorded wishes stay as they are.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Grave plot and upkeep ---- */
export function gravePlotQuote(S, double = false) {
  const w = ensureFuneralWishes(S);
  const base2026 = getCountry(S.country).monthlyBasket2026.rentStandard * 1.5 * (double ? 1.7 : 1);
  const price = round(eraLocalCost(base2026, S.country, S.year));
  const upkeepYearly = round(price * 0.02);
  const q = { ok: false, price, upkeepYearly, double: !!double, lock: '' };
  const lock = adultLock(S, 'Buying a grave plot');
  if (lock) q.lock = lock;
  else if (w.gravePlot) q.lock = 'You already own a grave plot. One plot is what the record holds.';
  else if (num(S.money?.cash) < price)
    q.lock = `A grave plot here is ${formatMoney(price, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)} in cash.`;
  q.ok = !q.lock;
  return q;
}

export function buyGravePlot(S, double = false) {
  ensureExtendedState(S);
  const q = gravePlotQuote(S, double);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  walletMove(S, -q.price, `Grave plot${q.double ? ' (double)' : ''}`, 'family');
  const leaseYears = deathAdminRules(S.country)?.plotLeaseYears ?? null;
  w.gravePlot = { country: S.country, priceLocal: q.price, upkeepYearlyLocal: q.upkeepYearly, double: q.double, boughtYear: S.year, lastUpkeepYear: S.year, leaseYears, leaseExpiresYear: leaseYears ? S.year + leaseYears : null };
  const msg = `Grave plot bought for ${formatMoney(q.price, S.country)} (modelled)${q.double ? ', a double plot with room for your spouse beside you' : ''}. Upkeep is about ${formatMoney(q.upkeepYearly, S.country)} a year (modelled), charged each December, and owning the plot takes its share off a burial's cost.${leaseYears ? ` The plot is leased for ${leaseYears} years, to ${S.year + leaseYears} (modelled), then renewed or given up.` : ' The plot is held without a term to renew (modelled).'}`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Organ donor registration ---- */
export function registerOrganDonor(S) {
  ensureExtendedState(S);
  const lock = adultLock(S, 'Organ donor registration');
  if (lock) return { ok: false, msg: lock };
  const w = ensureFuneralWishes(S);
  if (w.organDonor?.registered) return { ok: false, msg: 'You are already registered as an organ donor. The record already holds it.' };
  w.organDonor = { registered: true, year: S.year, month: S.month, familyTold: false };
  const msg = 'Registered as an organ donor. It is free, it is recorded, and you can withdraw any time. Tell your family: in practice they are asked, and knowing your wish makes a hard day easier for them.';
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}

export function tellFamilyOrganDonor(S) {
  ensureExtendedState(S);
  const w = ensureFuneralWishes(S);
  if (!w.organDonor?.registered) return { ok: false, msg: 'Register as an organ donor first, then tell your family.' };
  if (w.organDonor.familyTold) return { ok: false, msg: 'Your family already knows you are registered as an organ donor.' };
  w.organDonor.familyTold = true;
  const msg = 'You told your family you are registered as an organ donor, so nobody has to guess on the day. It cost nothing and it is recorded.';
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

export function withdrawOrganDonor(S) {
  ensureExtendedState(S);
  const w = ensureFuneralWishes(S);
  if (!w.organDonor?.registered) return { ok: false, msg: 'You are not registered as an organ donor, so there is nothing to withdraw.' };
  w.organDonor = null;
  const msg = 'Organ donor registration withdrawn. The record no longer holds it, and withdrawing was free.';
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}

/* ---- Advance directive / living will ---- */
export function directiveNamedPerson(S) {
  const rel = S.relations || {};
  const ids = [...(rel.spouseIds || []), rel.partnerId, rel.fatherId, rel.motherId, ...(rel.childIds || [])].filter(Boolean);
  for (const id of ids) {
    const p = S.people?.[id];
    if (p?.alive && (p.age ?? 0) >= 18) return p;
  }
  return null;
}

export function advanceDirectiveQuote(S, careWishId) {
  const wish = careWish(careWishId);
  const named = directiveNamedPerson(S);
  const fee = round(eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 0.5, S.country, S.year));
  const q = { ok: false, fee, wish, named, lock: '' };
  const lock = adultLock(S, 'An advance directive');
  if (lock) q.lock = lock;
  else if (!wish) q.lock = 'Choose the care wish first.';
  else if (!named) q.lock = 'An advance directive names a person to speak for you. No living adult spouse, parent or child is on your record to name.';
  else if (num(S.money?.cash) < fee)
    q.lock = `Recording the directive costs ${formatMoney(fee, S.country)} (modelled paperwork). You hold ${formatMoney(round(num(S.money?.cash)), S.country)} in cash.`;
  q.ok = !q.lock;
  return q;
}

export function recordAdvanceDirective(S, careWishId) {
  ensureExtendedState(S);
  const q = advanceDirectiveQuote(S, careWishId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  walletMove(S, -q.fee, 'Advance directive recorded', 'health');
  const namedName = q.named.fullName || q.named.firstName;
  w.directive = { careWishId, namedPersonId: q.named.id, namedName, country: S.country, year: S.year, month: S.month, feeLocal: q.fee };
  const msg = `Advance directive recorded for ${formatMoney(q.fee, S.country)} (modelled paperwork): if you cannot speak for yourself, ${q.wish.text}. ${namedName} is named to speak for you, and the record holds it where your family can find it.`;
  recordJournal(S, msg, 'health');
  return { ok: true, msg };
}

/* ---- Arranging a spouse's or parent's funeral ---- */
export function arrangeFuneralQuote(S, personId, kind, tierId = 'standard') {
  const w = ensureFuneralWishes(S);
  const p = S.people?.[personId];
  const rel = S.relations || {};
  const isSpouse = (rel.spouseIds || []).includes(personId) || (rel.widowedSpouseIds || []).includes(personId) || rel.partnerId === personId;
  const isParent = rel.fatherId === personId || rel.motherId === personId;
  const fq = funeralQuote(S, kind, tierId, { religion: p?.religion || p?.faith });
  const q = { ok: false, person: p || null, kind, tier: fq.tier, total: fq.total, relation: isSpouse ? 'spouse' : isParent ? 'parent' : null, lock: '' };
  const lock = adultLock(S, 'Arranging a funeral');
  if (lock) q.lock = lock;
  else if (!p) q.lock = 'That person is not on your record.';
  else if (!q.relation) q.lock = 'Funeral arrangements here are for a spouse or a parent.';
  else if (p.alive) q.lock = `${p.firstName || 'They'} is still living. There is no funeral to arrange.`;
  else if (w.arrangements[personId]) q.lock = `You already arranged ${p.firstName || 'their'} funeral. It is paid and recorded, and it is not charged twice.`;
  /* Weak37-D: a coroner-style referral holds the body until release;
     the funeral cannot precede it. Read from the death-admin record
     directly, so no case opened means no new lock for old saves. */
  else if (S.deathAdmin?.cases?.[personId]?.referral
    && (Number(S.year) || 0) * 12 + (Number(S.month) || 1) < S.deathAdmin.cases[personId].referral.releaseAbs)
    q.lock = `The funeral cannot be held yet: ${S.deathAdmin.cases[personId].referral.name} still holds the body for examination (modelled), and the funeral follows the release, about a month after the death.`;
  else if (!fq.ok) q.lock = fq.lock;
  else if (num(S.money?.cash) < fq.total)
    q.lock = `A ${fq.tierLabel.toLowerCase()} ${kind} here is ${formatMoney(fq.total, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)} in cash.`;
  q.ok = !q.lock;
  return q;
}

export function arrangeFuneralFor(S, personId, kind, tierId = 'standard') {
  ensureExtendedState(S);
  const q = arrangeFuneralQuote(S, personId, kind, tierId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  const name = q.person.fullName || q.person.firstName;
  walletMove(S, -q.total, `Funeral arranged for ${name} (${kind})`, 'family');
  w.arrangements[personId] = { kind, tier: q.tier, totalLocal: q.total, country: S.country, year: S.year, month: S.month, relation: q.relation };
  const msg = `You arranged a ${funeralTier(q.tier).label.toLowerCase()} ${kind} for ${name}, ${formatMoney(q.total, S.country)} at modelled prices, paid in full. It is recorded, and it will not be charged again.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Bereavement leave ---- */
export function bereavementLeaveQuote(S, personId) {
  const w = ensureFuneralWishes(S);
  const p = S.people?.[personId];
  const days = BEREAVEMENT_LEAVE_DAYS[S.country] ?? 3;
  const employed = !!(S.career?.employed && S.career?.job);
  const q = { ok: false, days, paid: employed, person: p || null, lock: '' };
  if (S.gameOver) q.lock = 'This life is over.';
  else if (!p) q.lock = 'That person is not on your record.';
  else if (p.alive) q.lock = 'Bereavement leave follows a death in the family.';
  else if (w.leaveClaims[personId]) q.lock = `Bereavement leave for ${p.firstName || 'them'} was already taken and recorded. It is not granted twice for one death.`;
  q.ok = !q.lock;
  return q;
}

export function claimBereavementLeave(S, personId) {
  ensureExtendedState(S);
  const q = bereavementLeaveQuote(S, personId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const w = ensureFuneralWishes(S);
  const name = q.person.fullName || q.person.firstName;
  w.leaveClaims[personId] = { days: q.days, paid: q.paid, year: S.year, month: S.month };
  if (S.player?.vitals) S.player.vitals.stress = Math.max(0, (S.player.vitals.stress || 0) - 4);
  const msg = q.paid
    ? `You took ${q.days} day${q.days === 1 ? '' : 's'} of paid bereavement leave after ${name} died (modelled for ${countryNameInSentence(S.country)}). Your pay continued, and the time was yours to grieve and to be with family.`
    : `You took ${q.days} day${q.days === 1 ? '' : 's'} away after ${name} died (modelled for ${countryNameInSentence(S.country)}). With no employer, the days were unpaid, but the time was yours to grieve and to be with family.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- The estate charge: quote once, charged once ---- */
/* Due = today's funeral price for the recorded wish, less what the
   prepaid plan covers. Coverage is the locked share of the locked
   price, scaled by how much of the plan was actually paid, so a
   half-paid plan covers half its locked share and no more. */
export function funeralEstateQuote(S) {
  const w = ensureFuneralWishes(S);
  const wish = w.wish || (w.plan ? { kind: w.plan.kind, tier: w.plan.tier } : null);
  if (!wish) return { applies: false, kind: null, tier: null, total: 0, covered: 0, due: 0, settled: w.settled };
  const fq = funeralQuote(S, wish.kind, wish.tier);
  let covered = 0;
  if (w.plan?.active && num(w.plan.planPriceLocal) > 0) {
    const paidShare = Math.min(1, num(w.plan.paidLocal) / num(w.plan.planPriceLocal));
    covered = round(num(w.plan.lockedTotalLocal) * (w.plan.lockedShare ?? PLAN_LOCKED_SHARE) * paidShare);
  }
  const due = Math.max(0, fq.total - covered);
  return { applies: true, kind: wish.kind, tier: wish.tier, total: fq.total, covered, due, plotSaving: fq.plotSaving, settled: w.settled };
}

/* Called by the estate settlement at death: stamps the charge so a
   rebuilt or reloaded record reads the same figure and never
   charges twice. While the player lives it only quotes. */
export function settleFuneralAtDeath(S) {
  const w = ensureFuneralWishes(S);
  if (w.settled) return { ...w.settled, applies: true };
  const q = funeralEstateQuote(S);
  if (!q.applies) return q;
  if (S.gameOver || S.player?.alive === false) {
    w.settled = { kind: q.kind, tier: q.tier, total: q.total, covered: q.covered, due: q.due, year: S.year, month: S.month, country: S.country };
    recordJournal(S, q.covered > 0
      ? `The funeral you chose, a ${funeralTier(q.tier).label.toLowerCase()} ${q.kind}, cost ${formatMoney(q.total, S.country)} at modelled prices. Your prepaid plan covered ${formatMoney(q.covered, S.country)} of it, and ${formatMoney(q.due, S.country)} was charged to the estate, once.`
      : `The funeral you chose, a ${funeralTier(q.tier).label.toLowerCase()} ${q.kind}, cost ${formatMoney(q.total, S.country)} at modelled prices, charged to the estate, once.`, 'family');
    return { ...w.settled, applies: true };
  }
  return q;
}

/* ---- Monthly tick: plan instalments, grave upkeep ---- */
export function tickFuneralWishesMonthly(S) {
  if (S.gameOver || (S.player?.age ?? 0) < 18) return;
  const w = ensureFuneralWishes(S);
  const now = absMonth(S);
  const p = w.plan;
  if (p?.active && num(p.paidLocal) < num(p.planPriceLocal) && (p.lastPaidAbs ?? 0) < now) {
    const due = Math.min(round(num(p.instalmentLocal)), round(num(p.planPriceLocal) - num(p.paidLocal)));
    if (due > 0 && num(S.money?.cash) >= due) {
      walletMove(S, -due, `Prepaid funeral plan instalment (${p.kind})`, 'family');
      p.paidLocal = round(num(p.paidLocal) + due);
      p.lastPaidAbs = now;
      p.missed = 0;
      if (p.paidLocal >= num(p.planPriceLocal))
        recordJournal(S, `Your prepaid funeral plan is paid in full: ${formatMoney(p.paidLocal, S.country)} paid, and the locked share of the price will never rise.`, 'family');
    } else if (due > 0) {
      p.missed = round(num(p.missed)) + 1;
      p.lastPaidAbs = now;
      if (p.missed >= 3) {
        const refund = round(num(p.paidLocal) * PLAN_CANCEL_REFUND_SHARE);
        if (refund > 0) walletMove(S, refund, 'Prepaid funeral plan cancelled after missed payments, refund', 'family');
        recordJournal(S, `Three prepaid funeral plan payments were missed, so the plan was cancelled (modelled). ${formatMoney(refund, S.country)} of what you paid came back. Your recorded wishes stay as they are.`, 'family');
        w.plan = null;
      } else {
        recordJournal(S, `A prepaid funeral plan instalment of ${formatMoney(due, S.country)} could not be paid from cash in hand. ${p.missed} missed; three missed payments cancel the plan with 90% of what you paid back (modelled).`, 'family');
      }
    }
  }
  const plot = w.gravePlot;
  if (plot && S.month === 12 && (plot.lastUpkeepYear ?? 0) < S.year) {
    plot.lastUpkeepYear = S.year;
    const upkeep = round(num(plot.upkeepYearlyLocal));
    if (upkeep > 0) {
      walletMove(S, -upkeep, 'Grave plot upkeep', 'family');
      recordJournal(S, `Grave plot upkeep of ${formatMoney(upkeep, S.country)} was paid for the year (modelled), so the plot stays kept and recorded in your name.`, 'family');
    }
  }
}

export function funeralWishesSummary(S) {
  const w = ensureFuneralWishes(S);
  const estate = funeralEstateQuote(S);
  return {
    wish: w.wish, plan: w.plan, gravePlot: w.gravePlot,
    organDonor: w.organDonor, directive: w.directive,
    arrangements: w.arrangements, leaveClaims: w.leaveClaims,
    settled: w.settled, estate,
    cremation: cremationAvailability(S),
    leaveDays: BEREAVEMENT_LEAVE_DAYS[S.country] ?? 3,
  };
}
