/* Weak34-C — elective health, appearance and medical travel.
   Measured thin before this slice: "cosmetic surgery", "medical
   tourism", "dental implant" and "elective surgery" appeared in no
   src file; laser eye, hair transplant, rhinoplasty, breast
   augmentation and veneers were instant one-click rows in the
   operations list that always succeeded, added a flat looks boost
   once a year, and read no consultation, waiting list, complication,
   recovery wage loss or insurance exclusion at the point of booking.
   Fertility already lives in the clinic card above this one and is
   not duplicated here; this module links to it in words only.

   Everything priced here is MODELLED, labelled modelled wherever it
   is printed, and priced by ONE quote function: the button, the
   refusal and the charge read the same figure, so quote = charge.
   No money printer, by design:
   - Confidence is a capped pool (6 points of looks in a lifetime
     from elective work), each repeat of a kind gains half the last,
     repeats cost 35% more and carry 50% more complication risk, and
     every procedure has a lifetime cap and a six-month cooling-off
     between elective procedures.
   - Treatment abroad is quoted as one exact total (procedure,
     flight, stay, follow-up at home, records translation) beside
     the home total, with the expected complication and revision
     cost at HOME prices added to both sides, so the saving that
     remains after travel and risk is the number printed.
   - Finance is the existing bank personal loan only: no clinic
     credit, no new ledger. The loan lands in cash through
     takePersonalLoan and is repaid by the ordinary loan tick.
   - Elective work is excluded from health cover, said in the quote
     before any money moves. The only cover sold here is a priced
     complication add-on that pays a share of complication or
     revision treatment, capped under the procedure fee. */
import { recordJournal, walletMove } from '../core/schema.js';
import { clamp, chance } from '../core/rng.js';
import { getCountry, formatMoney, countryNameInSentence } from '../data/countries.js';
import { eraUsdCost, convertCurrency, contractRuleFor, computeMonthlyNetPay } from '../data/economy.js';
import { ensurePrevention } from './preventiveHealth.js';
import { takePersonalLoan, personalLoanGates, personalLoanRate, loanMonthlyPayment } from './economyEngine.js';

const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const electivePeriodLabel = p => `${MONTHS[((p - 1) % 12 + 12) % 12]} ${Math.floor((p - 1) / 12)}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pct = r => `${Math.round(r * 1000) / 10}%`;

/* Provider tiers: a cheaper clinic is not the same operation at a
   discount — the modelled complication rate and the waiting list
   move with the price, and the quote prints all three. */
export const ELECTIVE_TIERS = {
  budget: { id: 'budget', label: 'budget clinic', priceMult: 0.7, complicationMult: 1.6, waitMonths: 3 },
  standard: { id: 'standard', label: 'standard clinic', priceMult: 1, complicationMult: 1, waitMonths: 2 },
  premium: { id: 'premium', label: 'premium surgeon', priceMult: 1.6, complicationMult: 0.7, waitMonths: 1 }
};

/* The catalogue. Named procedures only, abstract outcomes, no
   body-image copy: the effect is a bounded confidence/social gain,
   a corrected sense, or a repaired function. First years are when
   each reached ordinary clinics (modelled, aligned with the
   operations list era table where a row already existed). */
export const ELECTIVE_PROCEDURES = [
  { id: 'laser_eye', label: 'Laser eye surgery', kind: 'vision', from: 1991, minAge: 18, maxAge: 60,
    usd: 3500, consultUsd: 150, recoveryDays: 3, complication: 0.02, revision: 0.04, looksGain: 0,
    maxRepeats: 2, sickPayEligible: true,
    effectWords: 'glasses come off and the glasses bill stops' },
  { id: 'dental_implant', label: 'Dental implant (1 tooth)', kind: 'dental', from: 1982, minAge: 18, maxAge: 85,
    usd: 3500, consultUsd: 120, recoveryDays: 5, complication: 0.05, revision: 0.03, looksGain: 1,
    maxRepeats: 4, sickPayEligible: true,
    effectWords: 'the missing tooth is replaced and chewing is easier' },
  { id: 'orthodontics', label: 'Adult orthodontics (braces course)', kind: 'dental', from: 1960, minAge: 18, maxAge: 60,
    usd: 4500, consultUsd: 120, recoveryDays: 2, treatmentMonths: 18, complication: 0.03, revision: 0.05, looksGain: 2,
    maxRepeats: 2, sickPayEligible: true,
    effectWords: 'the teeth finish straighter after the course' },
  { id: 'hair_transplant', label: 'Hair transplant', kind: 'appearance', from: 1995, minAge: 21, maxAge: 70,
    usd: 8000, consultUsd: 150, recoveryDays: 7, complication: 0.04, revision: 0.08, looksGain: 3,
    maxRepeats: 3, sickPayEligible: false,
    effectWords: 'the hairline is fuller and confidence rises a little' },
  { id: 'rhinoplasty', label: 'Rhinoplasty', kind: 'appearance', from: 1960, minAge: 18, maxAge: 70,
    usd: 9000, consultUsd: 200, recoveryDays: 14, complication: 0.06, revision: 0.10, looksGain: 3,
    maxRepeats: 2, sickPayEligible: false,
    effectWords: 'the nose is reshaped and confidence rises a little' },
  { id: 'breast_augmentation', label: 'Breast Augmentation', kind: 'appearance', from: 1963, minAge: 18, maxAge: 65, onlyFor: 'f',
    usd: 8000, consultUsd: 200, recoveryDays: 14, complication: 0.07, revision: 0.12, looksGain: 3,
    maxRepeats: 2, sickPayEligible: false,
    effectWords: 'confidence rises a little' },
  { id: 'liposuction', label: 'Liposuction', kind: 'appearance', from: 1982, minAge: 18, maxAge: 65,
    usd: 6000, consultUsd: 200, recoveryDays: 10, complication: 0.05, revision: 0.08, looksGain: 2,
    maxRepeats: 2, sickPayEligible: false,
    effectWords: 'confidence rises a little' },
  { id: 'facelift', label: 'Facelift', kind: 'appearance', from: 1960, minAge: 40, maxAge: 80,
    usd: 12000, consultUsd: 250, recoveryDays: 21, complication: 0.06, revision: 0.07, looksGain: 3,
    maxRepeats: 2, sickPayEligible: false,
    effectWords: 'confidence rises a little' },
  { id: 'dental_veneers', label: 'Dental veneers', kind: 'appearance', from: 1985, minAge: 18, maxAge: 80,
    usd: 6000, consultUsd: 150, recoveryDays: 3, complication: 0.03, revision: 0.06, looksGain: 2,
    maxRepeats: 3, sickPayEligible: false,
    effectWords: 'the smile looks even and confidence rises a little' },
  { id: 'reconstructive', label: 'Reconstructive surgery', kind: 'reconstructive', from: 1960, minAge: 18, maxAge: 90,
    usd: 10000, consultUsd: 200, recoveryDays: 21, complication: 0.06, revision: 0.08, looksGain: 1,
    maxRepeats: 2, sickPayEligible: true, publicRoute: true,
    effectWords: 'form and function damaged by injury or illness are repaired' }
];
export const electiveProcedure = id => ELECTIVE_PROCEDURES.find(p => p.id === id) || null;

/* Modelled treatment-abroad hubs and the flight that reaches them.
   Mass medical tourism is a 2000+ package market here; before that
   the abroad quote is not offered and says so. */
export const MEDICAL_TRAVEL_FROM = 2000;
export const MEDICAL_TRAVEL_DESTINATIONS = [
  { country: 'tur', flightUsd: 450 }, { country: 'egy', flightUsd: 500 },
  { country: 'ind', flightUsd: 700 }, { country: 'bra', flightUsd: 800 },
  { country: 'sgp', flightUsd: 750 }, { country: 'uae', flightUsd: 550 }
];
export const CONFIDENCE_CAP = 6;
export const ELECTIVE_COOLING_OFF_MONTHS = 6;
export const CONSULTATION_COOLING_OFF_MONTHS = 1;
export const CONSULTATION_VALID_MONTHS = 6;
export const ADDON_RATE = 0.08;          /* of the procedure fee, modelled */
export const ADDON_SHARE = 0.8;          /* of complication/revision treatment */
export const ADDON_CAP_SHARE = 0.6;      /* capped at 60% of the procedure fee */
const REVISION_SHARE = 0.3;              /* of the home procedure fee */
const COMPLICATION_SHARE = 0.4;

/* ------------------------------------------------------------------ *
   State. One record on S.medical.elective; an old save (absent,
   string, array, half-written) heals to the empty record at every
   door that reads it, never inventing a booking or a result. */
export function ensureElective(S) {
  if (!S.medical || typeof S.medical !== 'object') S.medical = { conditions: [] };
  if (!S.medical.elective || typeof S.medical.elective !== 'object' || Array.isArray(S.medical.elective))
    S.medical.elective = {};
  const E = S.medical.elective;
  if (!E.consultations || typeof E.consultations !== 'object' || Array.isArray(E.consultations)) E.consultations = {};
  for (const key of ['bookings', 'history'])
    if (!Array.isArray(E[key])) E[key] = [];
  E.bookings = E.bookings.filter(b => b && typeof b === 'object' && electiveProcedure(b.procId)
    && Number.isFinite(Number(b.duePeriod)) && Number.isFinite(Number(b.total)));
  E.history = E.history.filter(h => h && typeof h === 'object' && electiveProcedure(h.procId)).slice(0, 24);
  if (!E.counts || typeof E.counts !== 'object' || Array.isArray(E.counts)) E.counts = {};
  for (const [k, v] of Object.entries(E.counts))
    E.counts[k] = electiveProcedure(k) ? Math.max(0, Math.min(9, Math.floor(Number(v) || 0))) : 0;
  E.confidenceTotal = Math.max(0, Math.min(CONFIDENCE_CAP, Number(E.confidenceTotal) || 0));
  E.lastProcedurePeriod = Number.isFinite(Number(E.lastProcedurePeriod)) && E.lastProcedurePeriod != null
    ? Number(E.lastProcedurePeriod) : null;
  if (!E.revision || typeof E.revision !== 'object' || !electiveProcedure(E.revision.procId)) E.revision = null;
  return E;
}
const priorCount = (S, procId) => ensureElective(S).counts[procId] || 0;
const kindCount = (S, kind) => ELECTIVE_PROCEDURES.filter(p => p.kind === kind)
  .reduce((n, p) => n + priorCount(S, p.id), 0);

/* Surgeon refusal, read before any money moves for the plain gates
   and again at consultation for the health gates. A refusal names
   the reason in a whole sentence; nothing is charged for a gate
   that was knowable before the consultation. */
export function electiveRefusal(S, proc) {
  const age = Number(S.player?.age) || 0;
  if (age < 18) return `Elective treatment is adult-only, and you are ${age} (modelled).`;
  if (S.year < proc.from)
    return `Not in ${S.year}: ${proc.label.toLowerCase()} reaches ordinary clinics from ${proc.from} (modelled).`;
  if (proc.onlyFor && S.player?.gender !== proc.onlyFor)
    return `${proc.label} is not a procedure offered to you (modelled).`;
  if (age < proc.minAge)
    return `The surgeon refuses ${proc.label.toLowerCase()} under age ${proc.minAge}, and you are ${age}: the result would not hold (modelled).`;
  if (age > proc.maxAge)
    return `The surgeon refuses ${proc.label.toLowerCase()} over age ${proc.maxAge}, and you are ${age}: the risk outweighs the gain (modelled).`;
  if (priorCount(S, proc.id) >= proc.maxRepeats)
    return `The surgeon refuses another ${proc.label.toLowerCase()}: the modelled lifetime limit here is ${plural(proc.maxRepeats, 'procedure')}, and repeat work only adds risk.`;
  const E = ensureElective(S);
  if (E.bookings.length)
    return `One elective booking at a time: your ${electiveProcedure(E.bookings[0].procId).label.toLowerCase()} is already booked for ${electivePeriodLabel(E.bookings[0].duePeriod)} (modelled).`;
  if (E.revision)
    return `A revision of your ${electiveProcedure(E.revision.procId).label.toLowerCase()} is still open; new elective work waits until it is settled (modelled).`;
  if (E.lastProcedurePeriod != null && periodOf(S) - E.lastProcedurePeriod < ELECTIVE_COOLING_OFF_MONTHS) {
    const left = ELECTIVE_COOLING_OFF_MONTHS - (periodOf(S) - E.lastProcedurePeriod);
    return `Cooling-off after your last elective procedure: new elective work opens in ${plural(left, 'month')} (modelled ${ELECTIVE_COOLING_OFF_MONTHS}-month gap, so one result settles before the next is sold).`;
  }
  if (S.medical.surgeryRecoveryUntil > periodOf(S))
    return 'Finish recovery from the previous surgery first (modelled).';
  if (proc.id === 'laser_eye') {
    const P = ensurePrevention(S);
    const needs = S.player?.appearance?.glasses || P.senses.glasses
      || (S.medical.conditions || []).some(c => c.id === 'myopia') || P.senses.vision < 80;
    if (!needs || S.medical.eyesight?.needsGlasses === false && S.medical.eyesight?.laserYear)
      return 'The surgeon refuses laser eye surgery: your sight needs no correction on record, so there is nothing to correct (modelled).';
  }
  if (proc.id === 'dental_implant' && ensurePrevention(S).senses.dental >= 90)
    return 'The dentist refuses an implant: your teeth are sound on record, so there is no gap to fill (modelled).';
  if (proc.id === 'reconstructive' && !reconstructiveBasis(S))
    return 'Reconstructive surgery repairs damage from a recorded injury or illness, and none is on your record (modelled).';
  return '';
}
/* The health gates a consultation exists to find. */
export function electiveHealthRefusal(S, proc) {
  if (S.marriage?.pregnancy)
    return `The surgeon refuses ${proc.label.toLowerCase()} during pregnancy; it waits until after the birth and recovery (modelled).`;
  const health = Number(S.player?.vitals?.health);
  if (Number.isFinite(health) && health < 40)
    return `The surgeon refuses ${proc.label.toLowerCase()}: your health is ${Math.round(health)}/100, and elective work waits until it is stronger (modelled).`;
  const bad = (S.medical.conditions || []).find(c => !c.managed
    && ['severe', 'critical'].includes(c.severity));
  if (bad)
    return `The surgeon refuses ${proc.label.toLowerCase()} while ${String(bad.label || bad.id).toLowerCase()} is unmanaged on your record; treat that first (modelled).`;
  return '';
}
export function reconstructiveBasis(S) {
  const ids = ['fracture', 'head_injury', 'breast_cancer'];
  return (S.medical.conditions || []).some(c => ids.includes(c.id))
    || Number(S.medical.surgeryYears?.mastectomy) > 0;
}
export function publicRouteOffered(S, proc) {
  return !!proc.publicRoute && (getCountry(S.country)?.healthcare?.publicCoveragePct || 0) >= 0.8;
}
const publicSystemName = S => S.country === 'gbr' ? 'The NHS' : 'The public system';

/* Recovery wage truth: planned appearance recovery is leave, not
   sick pay; functional treatment and any complication use the real
   paid-sick-day allowance on the job record, the same record the
   sick-leave button reads. */
function recoveryPay(S, proc, days, complicationDays = 0) {
  const job = S.career?.employed && S.career?.job;
  if (!job || !(Number(job.monthlyGross) > 0))
    return { employed: false, paidDays: 0, unpaidDays: 0, deduction: 0, dailyNet: 0 };
  const dailyNet = Math.round(computeMonthlyNetPay(job.monthlyGross, S.country, S.year).net / 30);
  const allowance = contractRuleFor(S.country).sickDaysPaid || 0;
  const st = job.actionState && typeof job.actionState === 'object' ? job.actionState : {};
  const used = st.sickPaidYear === S.year ? (st.sickPaidDaysUsed || 0) : 0;
  const eligible = (proc.sickPayEligible ? days : 0) + complicationDays;
  const paidDays = Math.min(eligible, Math.max(0, allowance - used));
  const unpaidDays = days + complicationDays - paidDays;
  return { employed: true, paidDays, unpaidDays, deduction: dailyNet * unpaidDays, dailyNet, allowance, used };
}
function recoveryWords(S, proc, pay) {
  const base = `Recovery is ${plural(proc.recoveryDays, 'day')} off work (modelled)`;
  if (!pay.employed) return `${base}; you have no wage to lose.`;
  if (proc.sickPayEligible)
    return `${base}: ${plural(pay.paidDays, 'day')} paid from your sick days and ${plural(pay.unpaidDays, 'day')} unpaid, about ${formatMoney(pay.deduction, S.country)} less pay (modelled).`;
  return `${base}, taken as leave, not sick pay, because the procedure is elective: about ${formatMoney(pay.deduction, S.country)} less pay if the leave is unpaid (modelled). A complication is different: those extra days do use sick pay.`;
}

const ratesFor = (S, proc, tier) => {
  const prior = priorCount(S, proc.id);
  const complication = Math.min(0.35, proc.complication * tier.complicationMult * Math.pow(1.5, prior));
  const revision = Math.min(0.4, proc.revision * Math.pow(1.3, prior));
  return { prior, complication, revision, success: Math.max(0, 1 - complication - revision) };
};
const procedureFee = (S, proc, tier, country) => {
  const prior = priorCount(S, proc.id);
  const usd = proc.usd * tier.priceMult * Math.pow(1.35, prior);
  const local = eraUsdCost(usd, country, S.year);
  return country === S.country ? local
    : Math.round(convertCurrency(local, country, S.country, S.year));
};

/* ONE quote. route: 'home' | 'abroad' (dest) | 'public'.
   The total is the charge; the expected total adds the modelled
   complication and revision cost at home prices to either side. */
export function electiveQuote(S, procId, opts = {}) {
  const proc = electiveProcedure(procId);
  if (!proc) return null;
  const E = ensureElective(S);
  const tier = ELECTIVE_TIERS[opts.tier] || ELECTIVE_TIERS[E.consultations[procId]?.tier] || ELECTIVE_TIERS.standard;
  const route = opts.route || 'home';
  const addon = !!opts.addon && route !== 'public';
  const refusal = electiveRefusal(S, proc);
  const rates = ratesFor(S, proc, tier);
  const homeFee = procedureFee(S, proc, tier, S.country);
  const consultFee = proc.publicRoute && publicRouteOffered(S, proc) ? 0
    : eraUsdCost(proc.consultUsd * tier.priceMult, S.country, S.year);
  const revisionCost = Math.round(homeFee * REVISION_SHARE);
  const complicationCost = Math.round(homeFee * COMPLICATION_SHARE);
  let fee = homeFee, travel = 0, stay = 0, followUp = 0, records = 0, waitMonths = tier.waitMonths, dest = null;
  let routeLock = '';
  if (route === 'abroad') {
    dest = MEDICAL_TRAVEL_DESTINATIONS.find(d => d.country === opts.dest && d.country !== S.country)
      || bestTravelDestination(S, proc, tier);
    if (S.year < MEDICAL_TRAVEL_FROM)
      routeLock = `Treatment abroad as a priced package is a ${MEDICAL_TRAVEL_FROM}+ market here; in ${S.year} no clinic abroad is quoted (modelled).`;
    else if (!dest) routeLock = 'No treatment-abroad destination is quoted from here (modelled).';
    else {
      fee = procedureFee(S, proc, tier, dest.country);
      travel = eraUsdCost(dest.flightUsd, S.country, S.year);
      const nights = Math.max(2, Math.min(10, proc.recoveryDays));
      stay = eraUsdCost(nights * 90, S.country, S.year);
      followUp = eraUsdCost(180, S.country, S.year);
      records = eraUsdCost(60, S.country, S.year);
      waitMonths = 1;
    }
  } else if (route === 'public') {
    if (!publicRouteOffered(S, proc))
      routeLock = proc.publicRoute
        ? `${publicSystemName(S)} does not carry this route here; reconstructive work is private in this country (modelled).`
        : `${publicSystemName(S)} does not pay for elective ${proc.label.toLowerCase()}; the public route is for reconstructive work after injury or illness, not appearance (modelled).`;
    else {
      const coverage = getCountry(S.country).healthcare.publicCoveragePct;
      fee = coverage >= 0.88 ? 0 : Math.round(homeFee * 0.1);
      waitMonths = 12;
    }
  }
  const addonFee = addon ? Math.round(fee * ADDON_RATE) : 0;
  const total = fee + travel + stay + followUp + records + addonFee;
  const addonCap = Math.round(fee * ADDON_CAP_SHARE);
  const ownShare = cost => route === 'public' && !routeLock ? 0
    : addon ? cost - Math.min(addonCap, Math.round(cost * ADDON_SHARE)) : cost;
  const expectedExtra = Math.round(rates.complication * ownShare(complicationCost)
    + rates.revision * ownShare(revisionCost));
  const pay = recoveryPay(S, proc, proc.recoveryDays);
  const consult = E.consultations[procId];
  const consultValid = !!consult && periodOf(S) - consult.period <= CONSULTATION_VALID_MONTHS
    && consult.tier === tier.id;
  const coolingLeft = consult ? Math.max(0, consult.period + CONSULTATION_COOLING_OFF_MONTHS - periodOf(S)) : null;
  const gain = Math.max(0, Math.min(CONFIDENCE_CAP - E.confidenceTotal,
    Math.round(proc.looksGain * Math.pow(0.5, kindCount(S, proc.kind)) * 10) / 10));
  const money = n => formatMoney(n, S.country);
  const where = route === 'abroad' && dest ? `in ${countryNameInSentence(dest.country)}`
    : route === 'public' ? `on the public route` : `at home`;
  const parts = [];
  if (refusal) parts.push(refusal);
  else if (routeLock) parts.push(routeLock);
  else {
    parts.push(total > 0
      ? `${proc.label} ${where} at a ${tier.label} costs ${money(total)} in all (modelled)${rates.prior ? `, ${plural(rates.prior, 'previous procedure')} of this kind included in the price` : ''}.`
      : `${proc.label} ${where} costs nothing (modelled).`);
    if (route === 'abroad' && dest)
      parts.push(`That total is the procedure ${money(fee)}, flight ${money(travel)}, stay ${money(stay)}, follow-up at home ${money(followUp)} and records translation ${money(records)}${addon ? `, plus complication cover ${money(addonFee)}` : ''} (modelled).`);
    else if (addon) parts.push(`That is the procedure ${money(fee)} plus complication cover ${money(addonFee)} (modelled).`);
    if (route === 'public')
      parts.push(`${publicSystemName(S)} carries reconstructive work here, so you pay ${fee ? money(fee) : 'nothing'} and wait ${plural(waitMonths, 'month')} (modelled). Complication treatment on this route is public care, not a bill.`);
    else
      parts.push(`Your health cover does not pay for elective work: the whole ${money(total)} is yours whether or not you hold a policy (modelled exclusion, stated before any money moves).${addon ? ` The complication cover add-on pays ${Math.round(ADDON_SHARE * 100)}% of complication or revision treatment up to ${money(addonCap)} (modelled).` : ` A complication cover add-on would cost ${money(Math.round(fee * ADDON_RATE))} and pay ${Math.round(ADDON_SHARE * 100)}% of complication or revision treatment up to ${money(addonCap)} (modelled).`}`);
    parts.push(`Modelled outcome: ${pct(rates.success)} straightforward, ${pct(rates.complication)} a complication, ${pct(rates.revision)} a revision is needed. A complication is treated at home for about ${money(complicationCost)} and a revision at home for about ${money(revisionCost)} (modelled)${route === 'abroad' ? ', because the clinic abroad does not treat you once you are back' : ''}. Counting that risk, the expected cost of this route is ${money(total + expectedExtra)} (modelled).`);
    parts.push(recoveryWords(S, proc, pay));
    if (proc.treatmentMonths)
      parts.push(`The course itself runs ${plural(proc.treatmentMonths, 'month')} after fitting, and the result lands at the end (modelled).`);
    parts.push(gain > 0
      ? `If it goes well, ${proc.effectWords}: looks +${gain} of a lifetime elective cap of ${CONFIDENCE_CAP} (modelled, so repeat work cannot farm confidence).`
      : `If it goes well, ${proc.effectWords} (modelled).`);
    if (!consultValid)
      parts.push(consultFee > 0
        ? `First a consultation at a ${tier.label} for ${money(consultFee)} (modelled), paid even if the surgeon then refuses on health grounds; booking opens ${plural(CONSULTATION_COOLING_OFF_MONTHS, 'month')} after it, a cooling-off period, and the consultation holds for ${plural(CONSULTATION_VALID_MONTHS, 'month')}.`
        : `First a public consultation at no charge (modelled); booking opens ${plural(CONSULTATION_COOLING_OFF_MONTHS, 'month')} after it, a cooling-off period, and the consultation holds for ${plural(CONSULTATION_VALID_MONTHS, 'month')}.`);
    else if (coolingLeft > 0)
      parts.push(`Your consultation is done; the cooling-off period ends in ${plural(coolingLeft, 'month')}, and booking opens then (modelled).`);
    else
      parts.push(`Your consultation is done and the cooling-off period has passed; booking now puts the procedure in ${electivePeriodLabel(periodOf(S) + waitMonths)} after a ${waitMonths}-month waiting list (modelled), and the ${money(total)} is charged at booking.`);
    if (route === 'abroad' && dest)
      parts.push(`Records and language are a real risk abroad: your notes come home translated for the ${money(records)} above, and a home doctor who cannot read them treats a complication from scratch (modelled).`);
  }
  return { proc, tier, route, dest: dest?.country || null, addon, refusal, routeLock,
    consultFee, consultValid, coolingLeft, fee, travel, stay, followUp, records, addonFee, addonCap,
    total, homeFee, revisionCost, complicationCost, expectedExtra, expectedTotal: total + expectedExtra,
    waitMonths, rates, gain, recoveryPay: pay, words: parts.join(' ') };
}
function bestTravelDestination(S, proc, tier) {
  let best = null;
  for (const d of MEDICAL_TRAVEL_DESTINATIONS) {
    if (d.country === S.country) continue;
    const fee = procedureFee(S, proc, tier, d.country);
    const nights = Math.max(2, Math.min(10, proc.recoveryDays));
    const total = fee + eraUsdCost(d.flightUsd + nights * 90 + 240, S.country, S.year);
    if (!best || total < best.total) best = { ...d, total };
  }
  return best;
}
/* Home against abroad, both exact totals and both expected totals,
   in one sentence the screen and the test read. */
export function electiveComparisonWords(S, procId, tierId) {
  const home = electiveQuote(S, procId, { tier: tierId, route: 'home' });
  if (!home || home.refusal) return home?.words || '';
  if (S.year < MEDICAL_TRAVEL_FROM)
    return `At home the exact total is ${formatMoney(home.total, S.country)} and the expected cost counting complication and revision risk is ${formatMoney(home.expectedTotal, S.country)} (modelled). Treatment abroad as a priced package is a ${MEDICAL_TRAVEL_FROM}+ market here, so no abroad quote is offered in ${S.year} (modelled).`;
  const abroad = electiveQuote(S, procId, { tier: tierId, route: 'abroad' });
  const saving = home.expectedTotal - abroad.expectedTotal;
  return `At home the exact total is ${formatMoney(home.total, S.country)} and the expected cost counting complication and revision risk is ${formatMoney(home.expectedTotal, S.country)} (modelled). In ${countryNameInSentence(abroad.dest)} the exact total is ${formatMoney(abroad.total, S.country)} once flight, stay, follow-up and records are counted, and the expected cost is ${formatMoney(abroad.expectedTotal, S.country)} (modelled), so the expected saving abroad is ${formatMoney(saving, S.country)}${saving <= 0 ? ', which is no saving at all once travel and risk are counted' : ''}.`;
}

/* Finance through the existing bank credit only. The quote reads
   the same gates, rate and payment the loan booking charges. */
export function electiveFinanceQuote(S, procId, opts = {}) {
  const q = electiveQuote(S, procId, opts);
  if (!q) return null;
  const shortfall = Math.max(0, q.total - Math.max(0, Number(S.money?.cash) || 0));
  const gate = personalLoanGates(S);
  const rate = personalLoanRate(S);
  const years = 3;
  const monthly = shortfall > 0 ? loanMonthlyPayment(shortfall, rate, years) : 0;
  const words = shortfall <= 0
    ? `You hold enough cash for the ${formatMoney(q.total, S.country)} total, so no borrowing is needed (modelled).`
    : gate
      ? `Finance is the bank personal loan only, and the bank says no: ${gate} No clinic credit is offered (modelled).`
      : `Finance is the existing bank personal loan only: borrow the ${formatMoney(shortfall, S.country)} shortfall over ${plural(years, 'year')} at ${(rate * 100).toFixed(1)}% and repay ${formatMoney(monthly, S.country)} a month, ${formatMoney(monthly * years * 12, S.country)} in all (modelled). The money lands in cash and the booking is still charged at the quoted total.`;
  return { quote: q, shortfall, gate, rate, years, monthly, words };
}
export function borrowForElective(S, procId, opts = {}) {
  const f = electiveFinanceQuote(S, procId, opts);
  if (!f) return { ok: false, msg: 'Procedure not found.' };
  if (f.shortfall <= 0) return { ok: false, msg: f.words };
  if (f.gate) return { ok: false, msg: f.words };
  const r = takePersonalLoan(S, f.shortfall, f.years);
  if (!r.ok) return { ok: false, msg: r.msg };
  recordJournal(S, `Borrowed ${formatMoney(f.shortfall, S.country)} on the bank personal loan toward ${f.quote.proc.label.toLowerCase()} (modelled finance; the clinic offers no credit of its own).`, 'money');
  return { ok: true, msg: `Borrowed ${formatMoney(f.shortfall, S.country)} at ${(f.rate * 100).toFixed(1)}%, ${formatMoney(f.monthly, S.country)} a month for ${plural(f.years, 'year')} (modelled). Book when the cooling-off period has passed.` };
}

export function consultElective(S, procId, tierId = 'standard') {
  const proc = electiveProcedure(procId);
  if (!proc) return { ok: false, msg: 'Procedure not found.' };
  const E = ensureElective(S);
  const q = electiveQuote(S, procId, { tier: tierId });
  if (q.refusal) return { ok: false, msg: q.refusal };
  if (q.consultValid)
    return { ok: false, msg: `Your ${q.tier.label} consultation for ${proc.label.toLowerCase()} is already done and holds until ${electivePeriodLabel(E.consultations[procId].period + CONSULTATION_VALID_MONTHS)} (modelled).` };
  if (S.money.cash < q.consultFee)
    return { ok: false, msg: `Need ${formatMoney(q.consultFee, S.country)} for the consultation (modelled). ${electiveFinanceQuote(S, procId, { tier: tierId }).words}` };
  walletMove(S, -q.consultFee, `Elective consultation: ${proc.label} (${q.tier.label})`, 'medical');
  const healthRefusal = electiveHealthRefusal(S, proc);
  if (healthRefusal) {
    recordJournal(S, `Consultation for ${proc.label.toLowerCase()} at a ${q.tier.label} (${formatMoney(q.consultFee, S.country)}, modelled). ${healthRefusal}`, 'health');
    return { ok: false, msg: `${healthRefusal} The consultation fee of ${formatMoney(q.consultFee, S.country)} stands (modelled).` };
  }
  E.consultations[procId] = { period: periodOf(S), tier: q.tier.id };
  recordJournal(S, `Consultation for ${proc.label.toLowerCase()} at a ${q.tier.label} (${formatMoney(q.consultFee, S.country)}, modelled): the surgeon agrees to proceed. Booking opens after a ${CONSULTATION_COOLING_OFF_MONTHS}-month cooling-off period, and your health cover does not pay for elective work.`, 'health');
  return { ok: true, msg: `Consultation done for ${formatMoney(q.consultFee, S.country)} (modelled). Booking opens in ${plural(CONSULTATION_COOLING_OFF_MONTHS, 'month')}, after the cooling-off period.` };
}

export function bookElective(S, procId, opts = {}) {
  const proc = electiveProcedure(procId);
  if (!proc) return { ok: false, msg: 'Procedure not found.' };
  const E = ensureElective(S);
  const q = electiveQuote(S, procId, opts);
  if (q.refusal) return { ok: false, msg: q.refusal };
  if (q.routeLock) return { ok: false, msg: q.routeLock };
  const healthRefusal = electiveHealthRefusal(S, proc);
  if (healthRefusal) return { ok: false, msg: healthRefusal };
  if (!q.consultValid)
    return { ok: false, msg: `A consultation at a ${q.tier.label} comes first, for ${formatMoney(q.consultFee, S.country)} (modelled), and booking opens ${plural(CONSULTATION_COOLING_OFF_MONTHS, 'month')} after it.` };
  if (q.coolingLeft > 0)
    return { ok: false, msg: `The cooling-off period after your consultation ends in ${plural(q.coolingLeft, 'month')}; booking opens then, not today (modelled).` };
  if (S.money.cash < q.total)
    return { ok: false, msg: `Need ${formatMoney(q.total, S.country)} for ${proc.label.toLowerCase()} (modelled). ${electiveFinanceQuote(S, procId, opts).words}` };
  walletMove(S, -q.total, `Elective procedure booked: ${proc.label}${q.route === 'abroad' ? ` in ${countryNameInSentence(q.dest)}` : q.route === 'public' ? ' on the public route' : ''}`, 'medical');
  const booking = { procId, tier: q.tier.id, route: q.route, dest: q.dest, addon: q.addon,
    addonCap: q.addonCap, fee: q.fee, total: q.total, gain: q.gain, bookedPeriod: periodOf(S),
    duePeriod: periodOf(S) + q.waitMonths, country: S.country };
  E.bookings.push(booking);
  delete E.consultations[procId];
  recordJournal(S, `Booked ${proc.label.toLowerCase()}${q.route === 'abroad' ? ` in ${countryNameInSentence(q.dest)}` : q.route === 'public' ? ' on the public route' : ''} for ${formatMoney(q.total, S.country)} in all (modelled), procedure in ${electivePeriodLabel(booking.duePeriod)} after a ${q.waitMonths}-month waiting list. Your health cover does not pay for elective work${q.addon ? `; the complication cover add-on is included` : ''}.`, 'health');
  return { ok: true, msg: `Booked ${proc.label.toLowerCase()} for ${formatMoney(q.total, S.country)} in all (modelled). The procedure is in ${electivePeriodLabel(booking.duePeriod)}.` };
}

export function cancelElectiveBooking(S) {
  const E = ensureElective(S);
  const booking = E.bookings[0];
  if (!booking) return { ok: false, msg: 'No elective booking to cancel.' };
  if (periodOf(S) >= booking.duePeriod)
    return { ok: false, msg: 'The procedure month has arrived; the booking can no longer be cancelled (modelled).' };
  const admin = Math.round(booking.total * 0.1);
  const refund = booking.total - admin;
  E.bookings = [];
  walletMove(S, refund, `Elective booking cancelled: ${electiveProcedure(booking.procId).label} refund`, 'medical');
  recordJournal(S, `Cancelled the ${electiveProcedure(booking.procId).label.toLowerCase()} booking: ${formatMoney(refund, S.country)} refunded of the ${formatMoney(booking.total, S.country)} paid, a ${formatMoney(admin, S.country)} administration charge kept (modelled).`, 'health');
  return { ok: true, msg: `Booking cancelled: ${formatMoney(refund, S.country)} refunded, ${formatMoney(admin, S.country)} kept (modelled).` };
}

function applyElectiveEffect(S, proc, share, bookedGain = null) {
  const E = ensureElective(S);
  /* The gain was quoted at booking, before the count moved; a
     booking from an older save without it falls back to the
     diminishing curve at the count before this procedure. */
  const base = Number.isFinite(Number(bookedGain)) && bookedGain != null ? Number(bookedGain)
    : proc.looksGain * Math.pow(0.5, Math.max(0, kindCount(S, proc.kind) - 1));
  const gain = Math.max(0, Math.min(CONFIDENCE_CAP - E.confidenceTotal,
    Math.round(base * share * 10) / 10));
  if (gain > 0 && S.player?.vitals) {
    S.player.vitals.looks = clamp(S.player.vitals.looks + gain);
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 1);
    E.confidenceTotal = Math.round((E.confidenceTotal + gain) * 10) / 10;
  }
  if (proc.id === 'laser_eye') {
    S.medical.eyesight = { ...(S.medical.eyesight || {}), laserYear: S.year, needsGlasses: false };
    if (S.player.appearance) S.player.appearance.glasses = false;
    const P = ensurePrevention(S);
    P.senses.glasses = false;
    P.senses.vision = clamp(Math.max(P.senses.vision, 90), 0, 100);
    S.medical.conditions = (S.medical.conditions || []).filter(c => c.id !== 'myopia');
  }
  if (proc.kind === 'dental') {
    const P = ensurePrevention(S);
    P.senses.dental = clamp(P.senses.dental + (proc.id === 'dental_implant' ? 15 : 10) * share, 0, 100);
  }
  return gain;
}
function chargeRecovery(S, proc, complicationDays) {
  const pay = recoveryPay(S, proc, proc.recoveryDays, complicationDays);
  if (pay.employed) {
    const job = S.career.job;
    if (!job.actionState || typeof job.actionState !== 'object' || Array.isArray(job.actionState))
      job.actionState = { leaveLog: [], lastAskYear: {} };
    if (pay.paidDays > 0) {
      job.actionState.sickPaidYear = S.year;
      job.actionState.sickPaidDaysUsed = (pay.used || 0) + pay.paidDays;
    }
    if (pay.deduction > 0)
      walletMove(S, -pay.deduction, `Unpaid recovery days: ${proc.label}`, 'medical');
  }
  S.medical.surgeryRecoveryUntil = periodOf(S) + Math.ceil((proc.recoveryDays + complicationDays) / 30);
  return pay;
}

/* The recovery tick: a due booking is performed, the outcome is
   rolled on the printed modelled rates, complication treatment is
   charged at home prices (the add-on pays its share first), a
   revision becomes an open record the player books and pays for,
   and an orthodontics course lands its result at the end. */
export function tickElectiveMonthly(S) {
  if (!S?.medical) return;
  const E = ensureElective(S);
  const now = periodOf(S);
  if (E.revision && now > E.revision.expiresPeriod) {
    recordJournal(S, `The revision window for your ${electiveProcedure(E.revision.procId).label.toLowerCase()} closed unused; the result stays as it is (modelled).`, 'health');
    E.revision = null;
  }
  const booking = E.bookings[0];
  if (!booking || now < booking.duePeriod) return;
  const proc = electiveProcedure(booking.procId);
  const tier = ELECTIVE_TIERS[booking.tier] || ELECTIVE_TIERS.standard;
  if (booking.status === 'in_treatment') {
    if (now < booking.completePeriod) return;
    E.bookings = [];
    E.counts[proc.id] = (E.counts[proc.id] || 0) + 1;
    E.lastProcedurePeriod = now;
    const gain = applyElectiveEffect(S, proc, 1, booking.gain);
    E.history.unshift({ procId: proc.id, period: now, outcome: 'success', total: booking.total });
    recordJournal(S, `The ${proc.label.toLowerCase()} course finished: ${proc.effectWords}${gain > 0 ? `, looks +${gain} of the lifetime elective cap of ${CONFIDENCE_CAP}` : ''} (modelled).`, 'health');
    return;
  }
  const rates = ratesFor(S, proc, tier);
  const homeFee = procedureFee(S, proc, tier, S.country);
  const complicationCost = Math.round(homeFee * COMPLICATION_SHARE);
  const revisionCost = Math.round(homeFee * REVISION_SHARE);
  const roll = chance(S, rates.complication) ? 'complication'
    : chance(S, rates.revision / Math.max(0.0001, 1 - rates.complication)) ? 'revision' : 'success';
  E.bookings = [];
  if (proc.treatmentMonths && roll === 'success') {
    E.bookings.push({ ...booking, status: 'in_treatment', completePeriod: now + proc.treatmentMonths });
    const pay = chargeRecovery(S, proc, 0);
    recordJournal(S, `${proc.label} fitted${booking.route === 'abroad' ? ` in ${countryNameInSentence(booking.dest)}` : ''}: the course runs ${plural(proc.treatmentMonths, 'month')} and the result lands at the end (modelled). Recovery is ${plural(proc.recoveryDays, 'day')} off work${pay.deduction ? `, ${formatMoney(pay.deduction, S.country)} less pay` : ''} (modelled).`, 'health');
    return;
  }
  E.counts[proc.id] = (E.counts[proc.id] || 0) + 1;
  E.lastProcedurePeriod = now;
  const where = booking.route === 'abroad' ? ` in ${countryNameInSentence(booking.dest)}` : '';
  if (roll === 'complication') {
    const extraDays = Math.max(3, Math.ceil(proc.recoveryDays / 2));
    const pay = chargeRecovery(S, proc, extraDays);
    let youPay = complicationCost, coverPays = 0;
    if (booking.route === 'public') { youPay = 0; coverPays = complicationCost; }
    else if (booking.addon) {
      coverPays = Math.min(booking.addonCap || 0, Math.round(complicationCost * ADDON_SHARE));
      youPay = complicationCost - coverPays;
    }
    if (youPay > 0) walletMove(S, -youPay, `Complication treatment at home: ${proc.label}`, 'medical');
    if (S.player?.vitals) S.player.vitals.health = clamp(S.player.vitals.health - 5);
    const gain = applyElectiveEffect(S, proc, 0.5, booking.gain);
    E.history.unshift({ procId: proc.id, period: now, outcome: 'complication', total: booking.total, extraCost: youPay });
    recordJournal(S, `${proc.label}${where} had a complication (modelled ${pct(rates.complication)} risk): ${plural(extraDays, 'extra day')} of recovery, treated at home for ${formatMoney(complicationCost, S.country)}${booking.route === 'public' ? ' on public care, no bill to you' : coverPays ? `, the complication cover paid ${formatMoney(coverPays, S.country)} and you paid ${formatMoney(youPay, S.country)}` : `, all of it yours because elective work is excluded from health cover and no add-on was bought`}. ${plural(pay.paidDays, 'day')} of the recovery used sick pay and ${plural(pay.unpaidDays, 'day')} was unpaid${pay.deduction ? `, ${formatMoney(pay.deduction, S.country)} less pay` : ''} (modelled). The result is partial${gain > 0 ? `, looks +${gain}` : ''}.`, 'health');
    return;
  }
  if (roll === 'revision') {
    const pay = chargeRecovery(S, proc, 0);
    let youPay = revisionCost;
    if (booking.route === 'public') youPay = 0;
    else if (booking.addon)
      youPay = revisionCost - Math.min(booking.addonCap || 0, Math.round(revisionCost * ADDON_SHARE));
    E.revision = { procId: proc.id, tier: booking.tier, route: booking.route, dest: booking.dest,
      cost: revisionCost, youPay, gain: booking.gain, earliestPeriod: now + 2, expiresPeriod: now + 14, addon: booking.addon };
    E.history.unshift({ procId: proc.id, period: now, outcome: 'revision', total: booking.total });
    recordJournal(S, `${proc.label}${where} needs a revision (modelled ${pct(rates.revision)} risk): it can be booked from ${electivePeriodLabel(now + 2)} and costs ${formatMoney(youPay, S.country)}${booking.route === 'abroad' ? ' at home prices, because the clinic abroad does not revise you once you are back' : booking.route === 'public' ? ' on the public route' : ''} (modelled). Recovery is ${plural(proc.recoveryDays, 'day')} off work${pay.deduction ? `, ${formatMoney(pay.deduction, S.country)} less pay` : ''} (modelled). The result waits for the revision.`, 'health');
    return;
  }
  const pay = chargeRecovery(S, proc, 0);
  const gain = applyElectiveEffect(S, proc, 1, booking.gain);
  E.history.unshift({ procId: proc.id, period: now, outcome: 'success', total: booking.total });
  recordJournal(S, `${proc.label}${where} went well (modelled): ${proc.effectWords}${gain > 0 ? `, looks +${gain} of the lifetime elective cap of ${CONFIDENCE_CAP}` : ''}. Recovery is ${plural(proc.recoveryDays, 'day')} off work${pay.paidDays ? `, ${plural(pay.paidDays, 'day')} paid from sick days` : ''}${pay.deduction ? `, ${formatMoney(pay.deduction, S.country)} less pay` : ''} (modelled).`, 'health');
}

export function bookElectiveRevision(S) {
  const E = ensureElective(S);
  const rev = E.revision;
  if (!rev) return { ok: false, msg: 'No revision is open.' };
  const proc = electiveProcedure(rev.procId);
  if (periodOf(S) < rev.earliestPeriod)
    return { ok: false, msg: `The revision can be booked from ${electivePeriodLabel(rev.earliestPeriod)}; healing comes first (modelled).` };
  if (S.money.cash < rev.youPay)
    return { ok: false, msg: `Need ${formatMoney(rev.youPay, S.country)} for the revision at home prices (modelled).` };
  if (rev.youPay > 0) walletMove(S, -rev.youPay, `Elective revision at home: ${proc.label}`, 'medical');
  E.revision = null;
  E.lastProcedurePeriod = periodOf(S);
  const gain = applyElectiveEffect(S, proc, 1, rev.gain);
  E.history.unshift({ procId: proc.id, period: periodOf(S), outcome: 'revision_done', total: rev.youPay });
  recordJournal(S, `Revision of your ${proc.label.toLowerCase()} done at home for ${formatMoney(rev.youPay, S.country)}${rev.cost > rev.youPay ? ` of the ${formatMoney(rev.cost, S.country)} home price, the rest covered` : ''} (modelled): ${proc.effectWords}${gain > 0 ? `, looks +${gain}` : ''}.`, 'health');
  return { ok: true, msg: `Revision done for ${formatMoney(rev.youPay, S.country)} (modelled).` };
}

export function electiveAction(S, kind, id, opts = {}) {
  switch (kind) {
    case 'consult': return consultElective(S, id, opts.tier || 'standard');
    case 'book': return bookElective(S, id, opts);
    case 'cancel': return cancelElectiveBooking(S);
    case 'revision': return bookElectiveRevision(S);
    case 'finance': return borrowForElective(S, id, opts);
    default: return { ok: false, msg: 'Elective action unavailable.' };
  }
}

/* ------------------------------------------------------------------ *
   The Medical-tab card. Buttons print the quote that charges. */
export function renderElectiveHtml(S, esc) {
  if ((S.player?.age ?? 0) < 18) return '';
  const E = ensureElective(S);
  const cash = S.money.cash;
  const booking = E.bookings[0];
  const rows = ELECTIVE_PROCEDURES
    .filter(p => !p.onlyFor || p.onlyFor === S.player.gender)
    .map(proc => {
      const consult = E.consultations[proc.id];
      const tierId = consult?.tier || 'standard';
      const home = electiveQuote(S, proc.id, { tier: tierId, route: 'home' });
      const abroad = S.year >= MEDICAL_TRAVEL_FROM && !home.refusal
        ? electiveQuote(S, proc.id, { tier: tierId, route: 'abroad' }) : null;
      const pub = proc.publicRoute && !home.refusal
        ? electiveQuote(S, proc.id, { tier: tierId, route: 'public' }) : null;
      const canBook = home.consultValid && home.coolingLeft === 0 && !home.refusal;
      const btn = (kind, label, disabled, extra = '') =>
        `<button class="btn btn-sm" data-action="elective" data-kind="${kind}" data-id="${proc.id}" ${extra} ${disabled ? 'disabled' : ''}>${label}</button>`;
      const consultBtns = home.refusal ? ''
        : Object.values(ELECTIVE_TIERS).map(t => {
            const q = electiveQuote(S, proc.id, { tier: t.id });
            return btn('consult', `${esc(t.label)} consultation · ${esc(formatMoney(q.consultFee, S.country))}`,
              q.consultValid || cash < q.consultFee, `data-tier="${t.id}"`);
          }).join('');
      const bookBtns = !canBook ? '' : [
        btn('book', `Book at home · ${esc(formatMoney(home.total, S.country))}`, cash < home.total, 'data-route="home"'),
        btn('book', `Book at home with complication cover · ${esc(formatMoney(electiveQuote(S, proc.id, { tier: tierId, route: 'home', addon: true }).total, S.country))}`,
          cash < electiveQuote(S, proc.id, { tier: tierId, route: 'home', addon: true }).total, 'data-route="home" data-addon="1"'),
        abroad ? btn('book', `Book in ${esc(countryNameInSentence(abroad.dest))} · ${esc(formatMoney(abroad.total, S.country))} in all`,
          cash < abroad.total, `data-route="abroad" data-dest="${abroad.dest}"`) : '',
        abroad ? btn('book', `Book abroad with complication cover · ${esc(formatMoney(electiveQuote(S, proc.id, { tier: tierId, route: 'abroad', dest: abroad.dest, addon: true }).total, S.country))}`,
          cash < electiveQuote(S, proc.id, { tier: tierId, route: 'abroad', dest: abroad.dest, addon: true }).total,
          `data-route="abroad" data-dest="${abroad.dest}" data-addon="1"`) : '',
        pub && !pub.routeLock ? btn('book', `Book on the public route · ${pub.total ? esc(formatMoney(pub.total, S.country)) : 'free'}, ${plural(pub.waitMonths, 'month')} wait`,
          cash < pub.total, 'data-route="public"') : ''
      ].join('');
      const finance = canBook && cash < home.total
        ? btn('finance', `Borrow the shortfall (bank loan)`, false, 'data-route="home"') : '';
      return `<details style="margin:6px 0"><summary>${esc(proc.label)}${home.refusal ? '' : ` · ${esc(formatMoney(home.total, S.country))} at home (modelled)`}</summary>
        <div class="muted ui-note-xs">${esc(home.words)}</div>
        ${home.refusal ? '' : `<div class="muted ui-note-xs">${esc(electiveComparisonWords(S, proc.id, tierId))}</div>`}
        ${pub?.routeLock ? `<div class="muted ui-note-xs">${esc(pub.routeLock)}</div>` : ''}
        ${canBook && cash < home.total ? `<div class="muted ui-note-xs">${esc(electiveFinanceQuote(S, proc.id, { tier: tierId }).words)}</div>` : ''}
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${consultBtns}${bookBtns}${finance}</div>
      </details>`;
    }).join('');
  return `<div class="card" style="margin:8px 0"><strong>Elective treatment, appearance and treatment abroad</strong>
    <div class="muted ui-note-xs">Cosmetic surgery, laser eye surgery, dental implants, orthodontics and hair transplants are elective surgery: your health cover does not pay for elective work, and that exclusion is stated in every quote before money moves (modelled). A consultation comes first, then a cooling-off month, then a waiting list. Fertility treatment is in the clinic card above, not repeated here. Every price printed is the price charged.</div>
    ${booking ? `<div class="muted ui-note-xs" style="margin-top:6px">Booked: ${esc(electiveProcedure(booking.procId).label)}${booking.route === 'abroad' ? ` in ${esc(countryNameInSentence(booking.dest))}` : booking.route === 'public' ? ' on the public route' : ''}, ${booking.status === 'in_treatment' ? `course finishes ${esc(electivePeriodLabel(booking.completePeriod))}` : `procedure in ${esc(electivePeriodLabel(booking.duePeriod))}`}, ${esc(formatMoney(booking.total, S.country))} paid in all (modelled). ${booking.status !== 'in_treatment' && periodOf(S) < booking.duePeriod ? `<button class="btn btn-sm" data-action="elective" data-kind="cancel" data-id="">Cancel for a 90% refund</button>` : ''}</div>` : ''}
    ${E.revision ? `<div class="muted ui-note-xs" style="margin-top:6px">A revision of your ${esc(electiveProcedure(E.revision.procId).label.toLowerCase())} is open: ${esc(formatMoney(E.revision.youPay, S.country))} at home prices, bookable from ${esc(electivePeriodLabel(E.revision.earliestPeriod))} (modelled). <button class="btn btn-sm" data-action="elective" data-kind="revision" data-id="" ${periodOf(S) < E.revision.earliestPeriod || cash < E.revision.youPay ? 'disabled' : ''}>Book the revision · ${esc(formatMoney(E.revision.youPay, S.country))}</button></div>` : ''}
    ${rows}
  </div>`;
}
