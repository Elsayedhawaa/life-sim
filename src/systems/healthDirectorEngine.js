import { MODELLED_MARK } from '../data/provenance.js';
import{registerEstateReview}from'./companyEstateReview.js';
import{remapInheritedCompany,buildPlayerEstateRecord}from './companyEstate.js';
export { buildPlayerEstateRecord };
/* ============================================================================
   World Life 2.0 — Medical Care, Mortality, Legacy & Human Story Director
   Zero minor-billing leaks (D1/D11), real extreme-stat crises (D6), accurate
   medical history (D7), Continue-as-Child dynasty, and crisp human writing.
   ========================================================================== */

import { closeBondCount } from './closeBond.js';
import { completedGoalCount } from './goalFacts.js';
import { rand, randInt, pick, chance, clamp } from '../core/rng.js';
import { liquidateFamilyStakeOnDeath } from './familyFortune.js';
import { createNewLifeState, recordJournal, recordJournalCapped, walletMove, moneyEvent, queueScene, computeNetWorthLocal, newCoupleRecord, syncCoupleToLegacy, MONTH_NAMES, nextId, privateHealthCoverActive, netWorthLines } from '../core/schema.js';
import { parentsWording, recordCheckup, normalizeConditions, conditionTreated } from '../core/stateTruth.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import { scalePropertyValue } from './propertyValue.js';
import { eraLocalCost, convertCurrency, goldPricePerGram, priceFactor, liraDenominationFactor } from '../data/economy.js';
import { consultationFeeLocal, publicConsultationFeeLocal } from '../data/consultationFees.js';
import { MEDICAL_CONDITIONS, getHospitalsFor, hospitalNameWithPlace, getSchoolsFor } from '../data/institutions.js';
import { V1_MED_TESTS, V1_MED_MEDICATIONS } from '../data/megaCareerEduMedical.js';
import { buyGold21k, buyBankCertificate } from './economyEngine.js';
import { staffTreatmentEligible } from './careerEducationEngine.js';
import { transferBusinessesOnDeath, deliverInheritedBusinesses, describeBusinessDeathOutcome, convertBusinessFiguresInPlace } from './businessLegacy.js';
import { rememberDeed } from './soulEngine.js';
import { collectExtendedLifeScenes } from './storyLibrary.js';
import { collectDeedCallbacks } from './deedCallbacks.js';
import { collectRandomLifeEvents, pickRandomLifeEvent } from './eventEngine.js';
import {
  agingYearlyDecline, rollMortality,
  assignStage, isSeriousCondition, treatmentCostLocal, treatmentQuoteLine,
  treatmentSuccessProb, oddsInWords, runDiseaseTreatment,
  maybeProgressHypertension, progressUntreatedDiseases,
  dementiaOnsetProb, maybeQueueAgingSign, mortChance, mortPickWeighted,
  onsetWeight
} from './mortalityModel.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { healthCoverShareFor, settleLifeInsuranceAtDeath, settleDeathInServiceAtDeath } from './insuranceCompletion.js';
import { preventionOnsetFactor } from './preventiveHealth.js'; /* Weak27-D */
import { hospitalWishesWords, noteHospitalWishes } from './careFunding.js'; /* Weak31-B: directive/organ-donor record read in hospital */
import { climateMonth } from '../data/seasonCalendar.js';
import { recordConviction } from './jail.js';

/* ============================================================================
   1. HEALTH, HOSPITALS, EXTREME-STAT CRISES & MORTALITY
   ========================================================================== */

/* Batch18: one owner for the visit price, so the Medical button can print
   it and lock when cash is short instead of refusing after the tap. The
   formula is the v670 one below, moved unchanged. */
/* Weak17-C: a chronic condition is managed under a care plan with a
   review date, not managed for ever by one cheap visit. Before this,
   one public checkup (15 EGP in Egypt, free on the NHS) put severe
   depression under a plan for life: no therapy course, no medication,
   no review, no relapse, and a childhood diagnosis stayed parent-
   managed into old age. Now the plan runs a modelled span (severe
   conditions reviewed in 6 months, the rest in 12 — modelled review
   intervals, not sourced clinical guidance), a checkup or a filled
   prescription renews it, and letting it lapse un-manages the
   condition so its yearly weight returns until care resumes: relapse
   by neglect, never a bare random roll. A severe mental condition
   cannot be managed by a general checkup at all; the visit records a
   referral and the treatment course or medication does the work.
   Public treatment of a chronic condition starts after a modelled
   wait (1-3 months by how much the public system carries); private
   starts at once. Old saves: a managed chronic condition with no
   review date gets one from today, never an instant lapse. A minor's
   plan is the parents' and ends at 18. Serious conditions keep their
   own treatment course and are not touched here. */
export const MENTAL_CONDITION_IDS = new Set(['anxiety', 'depression', 'severe_depression', 'panic_disorder', 'bipolar']);
export function conditionCategory(cond) {
  return cond?.category || MEDICAL_CONDITIONS.find(c => c.id === cond?.id)?.category || null;
}
export function carePlanMonths(cond) {
  return (cond?.severity || MEDICAL_CONDITIONS.find(c => c.id === cond?.id)?.severity) === 'severe' ? 6 : 12;
}
export function publicCareWaitMonths(S) {
  const cov = getCountry(S.country)?.healthcare?.publicCoveragePct || 0;
  return cov >= 0.8 ? 3 : cov >= 0.5 ? 2 : 1; /* modelled waiting list */
}
const carePeriodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
export function startChronicCarePlan(S, cond, route = 'checkup') {
  const period = carePeriodOf(S);
  cond.managed = true;
  if (!cond.treatmentStatus || cond.treatmentStatus === 'untreated') cond.treatmentStatus = 'managed';
  cond.lastTreatmentPeriod = period;
  cond.carePlanRoute = route;
  delete cond.carePlanStartsPeriod;
  delete cond.carePlanLapsedPeriod;
  cond.carePlanUntilPeriod = (S.player?.age ?? 18) < 18
    ? period + Math.max(1, (18 - S.player.age) * 12)
    : period + carePlanMonths(cond);
  return cond.carePlanUntilPeriod;
}
export function syncChronicCarePlans(S) {
  const conds = S?.medical?.conditions;
  if (!Array.isArray(conds)) return 0;
  const period = carePeriodOf(S);
  let changed = 0;
  for (const cond of conds) {
    if (!cond || !cond.chronic || isSeriousCondition(cond.id)) continue;
    if (cond.carePlanStartsPeriod != null && period >= cond.carePlanStartsPeriod) {
      startChronicCarePlan(S, cond, cond.carePlanRoute || 'public');
      recordJournalCapped(S, 'careplan_started_' + String(cond.label || cond.id).toLowerCase().replace(/\d+/g,'#'), [`Your ${String(cond.label || cond.id).toLowerCase()} care plan has started after the public wait. It is managed now, with a review due ${medicalPeriodLabel(cond.carePlanUntilPeriod)}.`], 'health', 3);
      changed++;
      continue;
    }
    if (!cond.managed || cond.managedByPrescriptionId) continue;
    if (cond.carePlanUntilPeriod == null) { /* old save: review date from today */
      cond.carePlanUntilPeriod = (S.player?.age ?? 18) < 18
        ? period + Math.max(1, (18 - S.player.age) * 12)
        : period + carePlanMonths(cond);
      continue;
    }
    if (period > cond.carePlanUntilPeriod) {
      cond.managed = false;
      cond.treatmentStatus = 'untreated';
      cond.carePlanLapsedPeriod = period;
      delete cond.carePlanUntilPeriod;
      { const name = String(cond.label || cond.id).toLowerCase();
        recordJournalCapped(S, 'careplan_lapsed_' + name, [
          `Your ${name} care plan lapsed without a review, so it is unmanaged again and its weight is back. A checkup, a filled prescription or a treatment course starts care again.`,
          `The review for your ${name} care plan never happened, so the plan has lapsed and the condition is unmanaged again. A checkup, a filled prescription or a treatment course starts care again.`,
          `Your ${name} care plan ran past its review date and lapsed; it is unmanaged again until a checkup, a filled prescription or a treatment course starts care again.`,
        ], 'health', 3); }
      changed++;
    }
  }
  return changed;
}

export function hospitalVisitCost(S, sector = 'public') {
  if (S.player.age < 18) return 0;
  /* NHS care in the UK is free at the point of use for a resident; a US
     public hospital is not the NHS and bills. One "public" price for
     both countries was wrong in both directions. */
  if (sector === 'public' && S.country === 'gbr' && (S.legal?.citizenships || []).includes('gbr')) return 0;
  const cObj = getCountry(S.country);
  const consultFee = consultationFeeLocal(S.country, S.year);
  const publicFee = publicConsultationFeeLocal(S.country, S.year);
  const baseFee = consultFee != null ? consultFee : eraLocalCost(cObj.healthcare.checkup2026, S.country, S.year);
  const list = sector === 'public'
    ? (publicFee != null ? Math.round(publicFee) : Math.round(baseFee * (1 - cObj.healthcare.publicCoveragePct)))
    : (consultFee != null ? Math.round(baseFee) : Math.round(baseFee * 1.65));
  /* Cover cuts the bill the player actually pays, here as in treatment:
     a private policy leaves about a quarter, employer/public-plan cover
     about 55%. The button quotes this same figure, so the discount is
     visible before the tap, not promised in text and absent at the till. */
  /* Six-lives inversion: cover cut only the private bill, so an insured
     American paid less privately (80) than publicly (240). Cover cuts
     both routes, as treatmentCostQuote already does, so private never
     undercuts public on the same cover. */
  if (privateHealthCoverActive(S)) return Math.round(list * 0.25); /* weak15-B: not in the waiting month */
  /* Weak12-B: the Medical tab said staff treatment cuts your own
     private treatment to about a quarter and the prices already
     include it, but the private checkup button charged a hospital
     doctor the full list fee. Staff cover is private-route only,
     exactly as the copy says; it does not stack with employer cover. */
  if (sector === 'private' && staffTreatmentEligible(S)) return Math.round(list * 0.25);
  if (S.insurance?.employerHealth || (S.medical?.healthInsurance && !S.insurance?.health)) return Math.round(list * 0.55);
  return list;
}

export function visitHospitalCheckup(S, sector = 'public') {
  if(!['public','private'].includes(sector))return {ok:false,msg:'Care type unavailable.'};
  syncChronicCarePlans(S);
  const period=S.year*12+S.month;
  if(S.medical.lastCheckupPeriod===period)return {ok:false,msg:'You already had a checkup this month.'};
  const cObj = getCountry(S.country);
  const hospitals = getHospitalsFor(S.country, S.year, S.city);
  const hosp = hospitals.find(h => h.sector === sector) || hospitals[0] || { name: sector === 'private' ? 'Private hospital' : 'Public hospital', sector }; /* Phase 6: generic, never a future named hospital */
  const hospLabel = hospitalNameWithPlace(hosp, S.city) || hosp.name;

  const isMinor = S.player.age < 18;
  /* v670 - THE CONSULTATION IS PRICED AS A CONSULTATION. This used to charge the price of a full check-up with tests
     (healthcare.checkup2026, 1,800 EGP in Egypt) through the CPI deflator, which made a 1997 private consultation 163
     against a real 10-15, and a 2026 one 2,970 against a real 500-1,000. The tests are their own line items in the
     panel, so the visit that decides whether you need them is now priced from the sourced consultation anchors in
     src/data/consultationFees.js. A country with no anchors keeps the old path exactly. */
  /* v670 - A PUBLIC FEE IS NOT A PERCENTAGE OF A PRIVATE ONE (see hospitalVisitCost). */
  const cost = hospitalVisitCost(S, sector);

  if (!isMinor && sector !== 'public' && S.money.cash < cost) {
    return { ok: false, msg: `Need ${formatMoney(cost, S.country)} for ${hospLabel}.` };
  }
  /* Public care is not turned away for negative cash: the bill is
     recorded and owed. */
  if (cost > 0) {
    walletMove(S, -cost, `Medical consultation at ${hospLabel}`, 'medical');
  }

  /* Weak17-C: a monthly checkup was +11 health and -5 stress every
     month for a consultation fee, a vitals farm. The full lift needs
     a quarter since the last visit; a sooner visit still helps a
     little. Modelled spacing. */
  const gapMonths = S.medical.lastCheckupPeriod != null ? period - S.medical.lastCheckupPeriod : 99;
  const spaced = gapMonths >= 3;
  const heal = spaced ? (sector === 'private' ? 11 : 7) : 2;
  S.player.vitals.health = clamp(S.player.vitals.health + heal);
  S.player.vitals.stress = clamp(S.player.vitals.stress - (spaced ? 5 : 2));

  /* A checkup is also the early-detection record: regular checkups find a
     serious disease at an earlier stage (mortalityModel.assignStage). */
  if (!S.medical) S.medical = {};
  recordCheckup(S, sector);

  /* Manage or cure one active condition. Serious diseases are NEVER cured
     by a routine checkup — they need a real treatment course (Medical tab
     or the diagnosis scene). Only minor, non-chronic conditions can clear.
     A chronic everyday condition (psoriasis and its kind) cannot clear, but
     a paid specialist visit that leaves it reading "Untreated" has taken
     money for nothing: the visit starts the treatment plan and the record
     says Managed. A condition already managed is named as managed, so the
     player is never charged again to be told the same thing twice. */
  let curedLabel = null;
  let managedLabel = null;
  let alreadyManagedLabel = null;
  let referralLabel = null;
  let reviewUntil = null;
  /* A fracture heals in months. One still on the record a year later is
     healed history, not a condition to manage for decades or offer
     repair on. */
  S.medical.conditions = S.medical.conditions.filter(c => !(c.id === 'fracture' && S.year - (c.sinceYear || S.year) >= 1));
  if (S.medical.conditions.length > 0) {
    /* Hypertension is exactly what a checkup measures: it is reviewed
       and put under a plan here, never passed over for a lesser row. */
    const severeMental = c => c.chronic && conditionCategory(c) === 'mental'
      && (c.severity || MEDICAL_CONDITIONS.find(x => x.id === c.id)?.severity) === 'severe';
    const cond = S.medical.conditions.find(c => c.id === 'hypertension' && !c.managed)
      || S.medical.conditions.find(c => !isSeriousCondition(c.id) && !c.managed && !severeMental(c))
      || S.medical.conditions.find(c => !isSeriousCondition(c.id) && !c.managed)
      || S.medical.conditions.find(c => c.id === 'hypertension')
      || S.medical.conditions.find(c => !isSeriousCondition(c.id)) || null;
    if (cond && cond.managed) {
      alreadyManagedLabel = cond.label;
      /* The visit is the review: it extends the plan, it does not sell
         a second treatment. */
      if (cond.chronic && !cond.managedByPrescriptionId) reviewUntil = startChronicCarePlan(S, cond, 'checkup-review');
    }
    else if (cond && cond.chronic && conditionCategory(cond) === 'mental'
        && (cond.severity || MEDICAL_CONDITIONS.find(c => c.id === cond.id)?.severity) === 'severe' && !isMinor) {
      /* Weak17-C: a general checkup does not manage severe depression
         or bipolar disorder. It records the referral; therapy,
         medication or the treatment course does the managing. */
      cond.referralPeriod = period;
      referralLabel = cond.label;
    }
    else if (cond && (cond.chronic || cond.id === 'hypertension')) {
      reviewUntil = startChronicCarePlan(S, cond, 'checkup');
      managedLabel = cond.label;
    } else if (cond && chance(S, sector === 'private' ? 0.85 : 0.62)) {
      curedLabel = cond.label;
      S.medical.conditions = S.medical.conditions.filter(c => c !== cond);
    } else if (cond) {
      /* Paid, seen, not cleared: it is under care now, not untreated. */
      cond.managed = true;
      cond.treatmentStatus = 'managed';
      cond.lastTreatmentPeriod = period;
      managedLabel = cond.label;
    }
  }

  recordJournal(
    S,
    curedLabel
      ? `Treated at ${hosp.name}, fully recovered from ${curedLabel}!`
      : referralLabel
        ? `Seen at ${hosp.name}: ${referralLabel.toLowerCase()} needs specialist care, so the doctor recorded a referral instead of a general plan. It stays unmanaged until therapy, medication or a treatment course starts.`
        : managedLabel
        ? `Seen at ${hosp.name}: ${managedLabel} is now under a treatment plan and managed, not cured. It stays on your record, with a review due ${medicalPeriodLabel(reviewUntil)}; let the review lapse and it is unmanaged again.`
        : alreadyManagedLabel
          ? `Checkup at ${hosp.name}. ${alreadyManagedLabel} is already managed; no second treatment was started or charged.${reviewUntil ? ` The visit counts as its review, next due ${medicalPeriodLabel(reviewUntil)}.` : ''}`
          : `Visited ${hosp.name} for a checkup and treatment plan (+${heal} health).`,
    'health'
  );
  return { ok: true, msg: curedLabel ? `Cured ${curedLabel}!`
    : referralLabel ? `${referralLabel} needs specialist care; a referral is recorded, and it is not managed by this visit.`
    : managedLabel ? `${managedLabel} is now managed under a treatment plan from ${hosp.name}, review due ${medicalPeriodLabel(reviewUntil)}.`
    : alreadyManagedLabel ? `Checkup done. ${alreadyManagedLabel} is already managed.${reviewUntil ? ` Review extended to ${medicalPeriodLabel(reviewUntil)}.` : ''}`
    : `Checkup completed at ${hosp.name}.` };
}


/* A lab result is a record with a due month, not an instant answer: the
   catalogue's waitMonths says how long the lab takes (0 = read on the spot,
   like blood pressure). The Medical tab reads S.medical.pendingResults, and
   the month tick delivers what is due, so the desk and the journal agree. */
export function medicalPeriodLabel(period) {
  /* Weak12-E: a bare pending-result record read "undefined NaN". */
  if (!Number.isFinite(Number(period)) || Number(period) <= 0) return 'date not recorded';
  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${names[(((period - 1) % 12) + 12) % 12]} ${Math.floor((period - 1) / 12)}`;
}
export function deliverPendingMedicalResults(S) {
  const pending = S.medical?.pendingResults || [];
  if (!pending.length) return 0;
  const period = S.year * 12 + S.month;
  const due = pending.filter(r => r.duePeriod <= period);
  if (!due.length) return 0;
  S.medical.pendingResults = pending.filter(r => r.duePeriod > period);
  for (const r of due) {
    const still = (S.medical.conditions || []).filter(c => (r.matchIds || []).includes(c.id));
    for (const c of still) c.lastScreenedPeriod = period;
    recordJournal(S, `${r.label} result is back. ${still.length ? `Matching recorded conditions reviewed: ${still.map(c => c.label || c.id).join(', ')}.` : 'It found no matching recorded condition; that is not a clean bill of health for everything else.'} Screening alone does not treat disease.`, 'health');
  }
  return due.length;
}

/* ============================================================================
   PRESCRIPTIONS ARE RECORDS, AND A LAPSE IS A RECORDED STATE.
   A filled course is one month (monthlyEGP, same-month repeat refused, no
   automatic refill), so the record says so: issuedPeriod, expiryPeriod (the
   first month the course no longer covers), condition ids and labels as
   issued, prescriber only where a record actually carries one (none is
   invented), and status active -> lapsed. The lapse transition is written
   once, by syncPrescriptionLapses on the turn the clock crosses expiry, and
   only that transition writes the journal line — no record, no claim.
   A condition the fill itself flipped to managed carries
   managedByPrescriptionId; the lapse un-manages exactly those, and only
   when no other active prescription still covers the condition. A condition
   managed some other way (specialist course, parents handling a minor's
   care) is never un-managed by a prescription running out.
   Older saves hold only servicePeriods (med_<id> -> last fill period) and
   condition.lastPrescriptionPeriod. Those backfill into records marked
   backfilled: already-expired ones arrive lapsed with no journal line (the
   lapse happened before this record existed, so claiming it now would date
   it wrong) and no provenance guess (who made the condition managed is not
   in the old save, so the backfill does not touch it). The Medical desk
   still shows the lapsed record and offers the refill.
   ========================================================================== */
const rxPeriodOf = (S) => S.year * 12 + S.month;
const rxPeriodLabel = (period) => {
  const p = Number(period);
  if (!Number.isFinite(p) || p <= 0) return '';
  const year = Math.floor((p - 1) / 12);
  return `${MONTH_NAMES[p - year * 12 - 1] || ''} ${year}`.trim();
};
const rxPrescriberName = (raw) => {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (raw && typeof raw.name === 'string' && raw.name.trim()) return raw.name.trim();
  return null;
};

export function ensurePrescriptionRecords(S) {
  if (!S.medical) S.medical = { conditions: [], fertilityScore: 82, healthInsurance: false };
  if (!Array.isArray(S.medical.prescriptions)) S.medical.prescriptions = [];
  const records = S.medical.prescriptions;
  const period = rxPeriodOf(S);
  for (const [key, filled] of Object.entries(S.medical.servicePeriods || {})) {
    if (!key.startsWith('med_')) continue;
    const medId = key.slice(4);
    const issuedPeriod = Number(filled);
    if (!Number.isFinite(issuedPeriod) || issuedPeriod <= 0) continue;
    if (records.some(r => r.medId === medId && Number(r.issuedPeriod) === issuedPeriod)) continue;
    const item = V1_MED_MEDICATIONS.find(x => x.id === medId);
    if (!item) continue;
    const linked = (S.medical.conditions || []).filter(c => Number(c.lastPrescriptionPeriod) === issuedPeriod && (item.treats || []).includes(c.id));
    const expiryPeriod = issuedPeriod + 1;
    records.push({
      id: nextId(S, 'rx'), medId, label: item.label,
      conditionIds: linked.map(c => c.id), conditionLabels: linked.map(c => c.label || c.id),
      issuedPeriod, expiryPeriod,
      status: period >= expiryPeriod ? 'lapsed' : 'active',
      lapsedPeriod: period >= expiryPeriod ? expiryPeriod : null,
      prescriber: rxPrescriberName(S.medical.prescriber),
      backfilled: true
    });
  }
  return records;
}

export function prescriptionStatusAt(record, period) {
  if (!record) return 'lapsed';
  return record.status === 'lapsed' || period >= Number(record.expiryPeriod) ? 'lapsed' : 'active';
}

/* Write every lapse the clock has crossed, once each. Returns the records
   that lapsed in this call; a second call at the same clock writes nothing
   and journals nothing. */
export function syncPrescriptionLapses(S) {
  const records = ensurePrescriptionRecords(S);
  const period = rxPeriodOf(S);
  const lapsedNow = [];
  for (const record of records) {
    if (record.status === 'lapsed' || period < Number(record.expiryPeriod)) continue;
    record.status = 'lapsed';
    record.lapsedPeriod = Number(record.expiryPeriod);
    lapsedNow.push(record);
    let stillNeedsRefill = false;
    for (const cond of S.medical.conditions || []) {
      if (!(record.conditionIds || []).includes(cond.id)) continue;
      stillNeedsRefill = true;
      if (cond.managedByPrescriptionId !== record.id) continue;
      const cover = records.find(r => r !== record && prescriptionStatusAt(r, period) === 'active' && (r.conditionIds || []).includes(cond.id));
      if (cover) { cond.managedByPrescriptionId = cover.id; continue; }
      delete cond.managedByPrescriptionId;
      if (cond.treatmentStatus === 'managed') delete cond.treatmentStatus; /* stamp left by older normalisation; the lapse owns this state */
      if (!['treated', 'partial'].includes(cond.treatmentStatus)) cond.managed = false;
    }
    const forWhat = (record.conditionLabels || []).length ? ` for ${(record.conditionLabels).join(', ')}` : '';
    recordJournal(S, `Your ${record.label} prescription${forWhat} has lapsed: the course filled in ${rxPeriodLabel(record.issuedPeriod)} has run out.${stillNeedsRefill ? ' Refill it from the Medical tab if you still need it.' : ''}`, 'health');
  }
  return lapsedNow;
}

/* The Medical desk rows: the latest record per medicine, lapsed first, with
   the status the clock gives it. Reading the desk backfills an older save's
   records (the same repair the turn would make) but never journals a lapse
   the turn has not written. */
export function prescriptionDeskRows(S) {
  syncChronicCarePlans(S);
  const records = ensurePrescriptionRecords(S);
  const period = rxPeriodOf(S);
  const latest = new Map();
  for (const record of records) {
    const held = latest.get(record.medId);
    if (!held || Number(record.issuedPeriod) >= Number(held.issuedPeriod)) latest.set(record.medId, record);
  }
  return [...latest.values()]
    .map(record => ({
      record,
      status: prescriptionStatusAt(record, period),
      issuedLabel: rxPeriodLabel(record.issuedPeriod),
      expiryLabel: rxPeriodLabel(record.expiryPeriod),
      prescriber: rxPrescriberName(record.prescriber),
      matchingCondition: (S.medical.conditions || []).some(c => (V1_MED_MEDICATIONS.find(x => x.id === record.medId)?.treats || []).includes(c.id))
    }))
    .sort((a, b) => (a.status === b.status ? String(a.record.label).localeCompare(String(b.record.label)) : a.status === 'lapsed' ? -1 : 1));
}

/* Batch12: a screening menu must match the record and the era. The
   catalogue rows carry no first year and only two age floors, so a
   10-year-old was offered semen analysis and a 1970 patient a brain MRI.
   One gate table here; the screen locks with these words and the engine
   refuses with them. First years are when the test reached ordinary
   clinics, not the laboratory: CT mid-1970s, MRI early 1980s, HbA1c
   late 1970s, H. pylori testing after the 1982 discovery, DEXA late
   1980s. Invasive or fertility tests are adult bookings. */
export const MED_TEST_FIRST_YEAR = {
  hba1c: 1978, echo: 1975, ct_chest: 1975, ct_brain: 1975, ct_abdomen: 1975,
  mri_brain: 1983, h_pylori: 1985, dexa: 1987
};
/* Weak17-C: medicines had no era gate at all, so a 1970 patient could
   fill Zoloft (1992) or Januvia (2006). Modelled first years in
   ordinary clinics, by the drug's introduction; old generics
   (levothyroxine, vitamins) carry no gate. */
export const MED_FIRST_YEAR = {
  cataflam: 1973, augmentin: 1981, zitromax: 1991, concor: 1986,
  co_diovan: 1996, crestor: 2003, atorvastatin: 1997, plavix: 1998,
  januvia: 2006, lantus: 2000, novorapid: 1999, zoloft: 1992,
  prozac: 1988, xanax: 1981, depakene: 1967, baraclude: 2005,
  nexium: 2001, ventolin: 1969, tamoxifen: 1978, imatinib: 2001,
  clomid: 1967, timoptic: 1978, derovate: 1973, cabg: 1968,
  angioplasty: 1977
};
export const MED_TEST_MIN_AGE = {
  semen_analysis: 18, hsg: 18, laparoscopy: 18, colonoscopy: 18,
  endoscopy: 18, stress: 18, bone_marrow: 18
};
/* The era half of the lock, on its own: a test that does not exist yet
   carries no price (batch34), while a test that exists but is not for
   this player yet (age floor, sex-specific) keeps its price or its
   Free under 18 label beside the lock reason. */
export function diagnosticEraLock(S, item) {
  const firstYear = item && (MED_TEST_FIRST_YEAR[item.id] ?? MED_FIRST_YEAR[item.id]);
  return firstYear && S.year < firstYear
    ? `Not in ${S.year}: ${item.label} reaches clinics from ${firstYear}` : '';
}
export function diagnosticHidden(S, item) {
  return !!(item && item.forGender && S.player.gender !== item.forGender);
}
export function diagnosticOptions(S, items) {
  return (items || []).filter(item => !diagnosticHidden(S, item));
}
export function diagnosticLock(S, item) {
  if (!item) return 'Medical option unavailable.';
  if (item.forGender && S.player.gender !== item.forGender)
    return item.forGender === 'f' ? 'For women, does not apply to you' : 'For men, does not apply to you';
  const eraLock = diagnosticEraLock(S, item);
  if (eraLock) return eraLock;
  const minAge = Math.max(item.minAge || 0, MED_TEST_MIN_AGE[item.id] || 0);
  if (minAge && S.player.age < minAge)
    return `Starts at age ${minAge}, you are ${S.player.age}`;
  return '';
}

/* Weak12-B: one owner for a test/prescription fee, so the Medical
   list, the prescription desk and the charge can never disagree.
   The catalogue figure is a 2026 EGP anchor scaled to a 2026 local
   fee (unchanged in 2026); earlier years carry that fee back on
   the country's own price index instead of converting at the old
   exchange rate, which left a 1970 Egyptian test at the 8-unit
   floor and a 2026 American blood-pressure check at 8 dollars by
   the same accident. The floor is part of the 2026 fee, so it
   era-scales with it. Modelled fees, not sourced prices. */
export function diagnosticFeeLocal(S, kind, item) {
  if (S.player.age < 18) return 0;
  const egp = (kind === 'test' ? item?.costEGP : item?.monthlyEGP) || 450;
  const fee2026 = Math.max(kind === 'test' ? 8 : 5,
    Math.round(convertCurrency(egp / 50, 'usa', S.country, 2026)));
  const list = Math.max(1, Math.round(fee2026
    * priceFactor(S.country, S.year) * liraDenominationFactor(S.country, S.year)));
  /* Weak20-A: a diagnostic test charged full list beside a policy
     that discounted the checkup that ordered it. Tests now read the
     same cover shares as treatment (private 75%, employer 45%,
     waiting month applies); prescription courses keep their fee.
     This function is the one owner the list and the charge read. */
  if (kind !== 'test') return list;
  const cover = healthCoverShareFor(S, 'diagnostic', staffTreatmentEligible(S));
  return Math.max(1, Math.round(list * (1 - cover.share)));
}

export function runDiagnosticTestOrMed(S, kind, id) {
  if(!['test','med'].includes(kind))return {ok:false,msg:'Medical action unavailable.'};
  const item=(kind==='test'?V1_MED_TESTS:V1_MED_MEDICATIONS).find(x=>x.id===id);
  if(!item)return {ok:false,msg:'Medical option unavailable.'};
  const lock=diagnosticLock(S,item);
  if(lock)return {ok:false,msg:lock+'.'};
  const period=S.year*12+S.month;
  const history=S.medical.servicePeriods||{};
  const key=`${kind}_${id}`;
  const pendingResult=kind==='test'?(S.medical.pendingResults||[]).find(r=>r.id===id):null;
  if(pendingResult)return {ok:false,msg:`${item.label} result is still pending, expected ${medicalPeriodLabel(pendingResult.duePeriod)}.`};
  if(history[key]===period)return {ok:false,msg:'Already completed this month.'};
  const matches=S.medical.conditions.filter(c=>(kind==='test'?item.detects:item.treats||[]).includes(c.id));
  if(kind==='med'&&!matches.length)return {ok:false,msg:'No matching active condition for this prescription.'};
  const cost=diagnosticFeeLocal(S,kind,item);
  if(S.money.cash<cost)return {ok:false,msg:`Need ${formatMoney(cost,S.country)} for ${item.label}.`};
  /* A refill first writes any lapse the clock already crossed, so the old
     course is recorded lapsed before the new one replaces it. This runs
     after every refusal above (a refused action writes nothing) and before
     servicePeriods moves, so the backfill cannot mistake this fill for an
     older save's missing record. */
  let rxRecords=null;
  if(kind==='med'){syncPrescriptionLapses(S);rxRecords=ensurePrescriptionRecords(S);}
  if(cost>0)walletMove(S,-cost,`${kind==='test'?'Diagnostic screening':'Prescription course'}: ${item.label}`,'medical');
  S.medical.servicePeriods={...history,[key]:period};
  if(kind==='test'&&(item.waitMonths||0)>0){
    const duePeriod=period+item.waitMonths;
    S.medical.pendingResults=[...(S.medical.pendingResults||[]),{id,label:item.label,takenPeriod:period,duePeriod,matchIds:matches.map(c=>c.id)}];
    const imaging = /^(ct_|mri_)/.test(id) || /\b(CT|MRI|scan|x-ray|ultrasound)\b/i.test(item.label);
    const biopsy = /biopsy/i.test(item.label) || /biopsy/.test(id);
    const doneWords = imaging ? `${item.label} scan done. The images are with the radiologist`
      : biopsy ? `Biopsy sample taken for ${item.label}. The tissue is with the lab`
      : `Sample taken for ${item.label}. The lab has it`;
    recordJournal(S,`${doneWords}; the result is expected in ${medicalPeriodLabel(duePeriod)}.`,'health');
    return {ok:true,msg:`${imaging ? 'Scan done' : biopsy ? 'Biopsy sample taken' : 'Sample taken'}, result expected ${medicalPeriodLabel(duePeriod)}.`};
  }
  if(kind==='test'){
    for(const c of matches)c.lastScreenedPeriod=period;
    recordJournal(S,`Completed ${item.label} screening. ${matches.length?'Matching recorded conditions reviewed.':'No matching recorded condition.'} Screening alone does not treat disease.`,'health');
  }else{
    const records=rxRecords;
    const record={
      id:nextId(S,'rx'),medId:item.id,label:item.label,
      conditionIds:matches.map(c=>c.id),conditionLabels:matches.map(c=>c.label||c.id),
      issuedPeriod:period,expiryPeriod:period+1,
      status:'active',lapsedPeriod:null,
      prescriber:rxPrescriberName(S.medical.prescriber)
    };
    const previous=[...records].reverse().find(r=>r.medId===item.id&&r.status==='lapsed'&&!r.renewedById);
    if(previous){previous.renewedById=record.id;previous.renewedPeriod=period;}
    records.push(record);
    /* Keep the history bounded; the latest record per medicine (the one the
       desk reads) is never the one dropped. */
    while(records.length>36){const drop=records.findIndex(r=>r!==record&&prescriptionStatusAt(r,period)==='lapsed');if(drop<0)break;records.splice(drop,1);}
    /* Weak17-C: every fill was +5 health, every month, per medicine,
       so two antidepressants for one condition paid twice. The lift
       belongs to a condition coming under management, not to the
       refill; a refill of a plan-managed condition extends its
       review instead. */
    let newlyManaged=false;
    for(const c of matches){
      if(!c.managed){c.managed=true;c.managedByPrescriptionId=record.id;
        /* alternating two medicines as each course lapses must not
           re-pay the lift monthly: once per condition per 6 months */
        if(c.lastRxLiftPeriod==null||period-c.lastRxLiftPeriod>=6){newlyManaged=true;c.lastRxLiftPeriod=period;}
        delete c.carePlanStartsPeriod;delete c.carePlanLapsedPeriod;}
      else if(c.chronic&&!c.managedByPrescriptionId&&c.carePlanUntilPeriod!=null)c.carePlanUntilPeriod=Math.max(c.carePlanUntilPeriod,period+2);
      c.lastPrescriptionPeriod=period;
    }
    if(newlyManaged)S.player.vitals.health=clamp(S.player.vitals.health+5);
    recordJournal(S,`Filled one course of ${item.label} prescription for ${matches.map(c=>c.label||c.id).join(', ')}. It covers ${rxPeriodLabel(period)}; refill due ${rxPeriodLabel(period+1)}. No automatic refill.`,'health');
  }
  return {ok:true,msg:kind==='test'?'Screening done, no treatment effect.':'Prescription course filled for matching conditions.'};
}

/* Weak16-D: the month's sky reaches the body, bounded and by
   mechanism. Heat bites the old and the heart/diabetes conditions,
   dust and smoke bite asthma/COPD, a cold snap bites the old; a
   managed condition is adaptation and takes no health hit. Everyone
   else just has a harder month (stress, capped). No condition is
   created, nobody dies of a weather roll, and the same month ticked
   twice is ticked once. Frequencies are the modelled climate table. */
export function tickClimateHealth(S) {
  const idx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  if (S._climateHealthAt === idx) return null;
  S._climateHealthAt = idx;
  const hazard = climateMonth(S, 'health');
  if (!hazard || !hazard.health || !S.player?.vitals) return null;
  const age = Number(S.player.age) || 0;
  const conds = Array.isArray(S.medical?.conditions) ? S.medical.conditions : [];
  const has = ids => conds.find(c => c && ids.includes(c.id));
  const relevant = hazard.health === 'heat' ? has(['heart_disease', 'heart_attack', 'hypertension', 'type2_diabetes', 'ckd'])
    : hazard.health === 'air' ? has(['asthma', 'copd'])
    : has(['arthritis', 'heart_disease', 'copd']);
  const vulnerable = age >= 65 || !!relevant;
  const adapted = !!(relevant && relevant.managed);
  if (vulnerable && !adapted) {
    S.player.vitals.health = clamp((S.player.vitals.health ?? 70) - 1);
    S.player.vitals.stress = clamp((S.player.vitals.stress || 0) + 2);
    recordJournalCapped(S, 'climate_health', [
      `The ${hazard.label.toLowerCase()} this month was hard on you${relevant ? ` with your ${String(relevant.label || relevant.id).toLowerCase()}` : ' at your age'}. You kept indoors and took it slowly.`,
      `A ${hazard.label.toLowerCase()} month, and your body felt it. Rest, fluids, and no heroics.`
    ], 'health', 3);
  } else if ((S.player.vitals.stress || 0) < 85) {
    S.player.vitals.stress = clamp((S.player.vitals.stress || 0) + 1);
    if (adapted) recordJournalCapped(S, 'climate_health_managed', [
      `The ${hazard.label.toLowerCase()} came, and your managed ${String(relevant.label || relevant.id).toLowerCase()} stayed settled. The routine is doing its work.`
    ], 'health', 3);
  }
  return hazard;
}

export function tickHealthAndMortalityYearly(S) {
  deliverPendingMedicalResults(S);
  syncChronicCarePlans(S); /* lapsed plans un-manage before the yearly weight reads managed */
  const age = S.player.age;
  const cObj = getCountry(S.country);

  /* Aging: yearly health decline from 50, SLOWED by fitness (mortality
     model — a fit person loses health about half as fast as a sedentary
     one). Youth recovery unchanged. */
  agingYearlyDecline(S);

  /* Six-lives D: a condition must not sit unresolved for decades in
     silence. An acute, non-serious condition heals and leaves the
     active record (a fracture in a year, the rest in two). A chronic
     or serious condition left untreated comes back as a follow-up
     decision every three years, naming how long it has waited, until
     it is treated or managed; managed chronic care staying on the
     record is normal and is not chased. */
  if (Array.isArray(S.medical?.conditions)) {
    const healed = S.medical.conditions.filter(c => c && !c.chronic && !isSeriousCondition(c.id)
      && c.sinceYear != null && (S.year - c.sinceYear) >= (c.id === 'fracture' ? 1 : 2));
    if (healed.length) {
      S.medical.conditions = S.medical.conditions.filter(c => !healed.includes(c));
      for (const c of healed) recordJournal(S, `${c.label} has healed and is no longer an active condition.`, 'health');
    }
    if (age >= 18) {
      const overdue = S.medical.conditions.find(c => c && (c.chronic || isSeriousCondition(c.id))
        && !c.managed && c.treatmentStatus !== 'treated' && c.sinceYear != null
        && ((S.year - c.sinceYear) >= 3 || c.carePlanLapsedPeriod != null)
        && (c.lastFollowUpYear == null || (S.year - c.lastFollowUpYear) >= 3));
      if (overdue) {
        const key = 'diagnosis_' + overdue.id + '_' + overdue.sinceYear;
        if (S.medical.diagnosisReplies) delete S.medical.diagnosisReplies[key];
        const scene = buildDiagnosisScene(S, {
          conditionId: overdue.id, sinceYear: overdue.sinceYear, year: S.year, country: S.country,
          text: `Your ${String(overdue.label).toLowerCase()} has been on your record untreated since ${overdue.sinceYear}, ${S.year - overdue.sinceYear} years now. The doctor asks again: start treatment now, or leave it and be asked again in three years.`
        });
        if (scene) {
          scene.key = scene.key + '_followup_' + S.year;
          scene.recurring = true;
          overdue.lastFollowUpYear = S.year;
          queueScene(S, scene, true);
        }
      }
    }
  }

  /* Active medical condition progression — disease death risk now comes
     from the mortality model (stage + treatment status), not a flat rate. */
  for (const cond of S.medical.conditions) {
    const mult = cond.managed ? 0.35 : 1.0;
    S.player.vitals.health = clamp(S.player.vitals.health - Math.round(cond.annualHealthHit * mult));
    /* A chronic condition weighs on mood, but the same unchanged condition
       must not subtract its full hit every year until happiness is 0:
       people adapt to a stable condition, so this drain stops at 20.
       A new diagnosis or a worsening still lands through its own scene. */
    if (S.player.vitals.happiness > 20) {
      S.player.vitals.happiness = Math.max(20, clamp(S.player.vitals.happiness - Math.round(cond.annualHappinessHit * mult)));
    }
  }
  /* Gradual disease progression: unmanaged hypertension slowly becomes
     heart disease over years; untreated cancers advance; dementia stages
     move on; a cancer in remission can come back. */
  maybeProgressHypertension(S);
  progressUntreatedDiseases(S);

  /* Dementia has its own age-based onset roll (research note §5 prevalence
     ladder) — it is NOT part of the general onset pool, whose flat 14%
     would make it far too common at 55. */
  if (age >= 65 && S.medical.conditions.length < 2
    && !S.medical.conditions.some(c => c.id === 'dementia')
    && mortChance(S, dementiaOnsetProb(age), 'dementia-onset')) {
    S.medical.conditions.push({
      id: 'dementia', label: "Alzheimer's Disease", severity: 'severe', chronic: true,
      sinceYear: S.year, managed: false, treatmentStatus: 'untreated', stage: 'early',
      ageAtDiagnosis: age, annualHealthHit: 4, annualHappinessHit: 4, deathRiskPerYear: 0.10
    });
    recordJournal(S, `Doctors confirm early Alzheimer's disease after months of worsening forgetfulness. There is no cure, care can only slow it down.`, 'health');
  }

  /* Chance of new age- and gender-appropriate medical condition (Strict clinical logic!) */
  const CHILD_SAFE_IDS = new Set(['asthma', 'myopia', 'eczema', 'appendicitis', 'fracture', 'type1_diabetes']);
  const OLDER_ONSET_IDS = new Set([
    'heart_disease', 'heart_attack', 'stroke_recovery', 'copd', 'osteoporosis',
    'cataract', 'glaucoma', 'ckd', 'colon_cancer', 'lung_cancer', 'prostate_cancer'
  ]);
  const MID_ADULT_IDS = new Set([
    'hypertension', 'high_cholesterol', 'type2_diabetes', 'kidney_stones',
    'gallstones', 'ulcer', 'gerd', 'arthritis', 'hernia', 'breast_cancer', 'cervical_cancer'
  ]);

  const condProb = age < 16 ? 0.025 : age < 35 ? 0.03 : age < 55 ? 0.065 : 0.12;
  if (S.medical.conditions.length < 2 && mortChance(S, condProb, 'onset')) {
    const pool = MEDICAL_CONDITIONS.filter(m => {
      if (S.medical.conditions.some(ex => ex.id === m.id)) return false;
      /* Dementia has its own age-based onset roll above, not this pool. */
      if (m.id === 'dementia') return false;
      /* Appendicitis is an acute emergency with its own event (ev_health_appendicitis). As a lasting condition at 5% a year it let people die years later of an appendix that would have burst in days. */
      if (m.id === 'appendicitis') return false;
      /* Strict Biological Sex Gating */
      if ((m.category === 'fertility_f' || m.id === 'breast_cancer' || m.id === 'cervical_cancer') && S.player.gender !== 'f') return false;
      if (m.id === 'prostate_cancer' && S.player.gender !== 'm') return false;
      if (m.category === 'fertility_m' && S.player.gender !== 'm') return false;
      if ((m.category === 'fertility_f' || m.category === 'fertility_m') && (age < 20 || age > 48)) return false;

      /* Strict Age-of-Onset Clinical Gating */
      if (age < 16) return CHILD_SAFE_IDS.has(m.id);
      if (m.id === 'congenital_heart' && age > 5) return false;
      if (OLDER_ONSET_IDS.has(m.id) && age < 48) return false;
      if (MID_ADULT_IDS.has(m.id) && age < 28) return false;
      return true;
    });
    /* Weighted pick: rare deadly diseases (cancers) must not dominate new
       diagnoses the way a uniform pick over 49 conditions makes them do. */
    const picked = mortPickWeighted(S, pool, (m) => onsetWeight(m, age) * preventionOnsetFactor(S, m.id), 'onset-pick'); /* Weak27-D: vaccination and long work exposure move the weight */
    if (picked) {
      const entry = {
        id: picked.id,
        label: picked.label,
        severity: picked.severity,
        chronic: picked.chronic,
        sinceYear: S.year,
        managed: false,
        treatmentStatus: 'untreated',
        ageAtDiagnosis: age,
        annualHealthHit: picked.annualHealthHit,
        annualHappinessHit: picked.annualHappinessHit,
        deathRiskPerYear: picked.deathRiskPerYear
      };
      /* Serious diseases are staged at diagnosis (cancers I-IV, weighted
         by recent checkups — regular checkups find it earlier). */
      assignStage(S, entry);
      S.medical.conditions.push(entry);

      /* Invariant D11: Minors NEVER receive adult cash/card/loan billing cards! Parents handle childhood care! */
      if (age < 18) {
        startChronicCarePlan(S, entry, 'parents'); /* the parents' plan ends at 18, not for life */
        recordJournal(S, `Diagnosed with ${picked.label.toLowerCase()}, your parents took you to the clinic and are handling your care.`, 'health');
      } else {
        queueScene(S,buildDiagnosisScene(S,{conditionId:entry.id,sinceYear:entry.sinceYear,year:S.year,country:S.country}));
      }
    }
  }

  /* EXTREME-STAT CONSEQUENCES (Fixes D6 with 5-year cooldown so recovery NEVER spams annually!) */
  if (age >= 18 && (S.player.vitals.happiness <= 10 || S.player.vitals.stress >= 92)) {
    const onBurnoutCd = S.cooldowns['burnout_any'] && S.turn < S.cooldowns['burnout_any'];
    if (!onBurnoutCd) {
      S.cooldowns['burnout_any'] = S.turn + (S.pacing === 'monthly' ? 60 : 5);
      const burnoutStage = (S.sceneCounts?.['burnout_stage_1'] ? 1 : 0) + (S.sceneCounts?.['burnout_stage_2'] ? 1 : 0);
      const stageId = burnoutStage === 0 ? 'burnout_stage_1' : burnoutStage === 1 ? 'burnout_stage_2' : `burnout_decade_${Math.floor(age / 10)}`;
      const stageTitle = burnoutStage === 0
        ? 'Emotional Exhaustion & Burnout Point'
        : burnoutStage === 1
        ? 'Loved Ones Stage a Quiet Intervention'
        : 'Turning Point After Prolonged Strain';

      queueScene(S,buildBurnoutScene(S,{stageId,stageTitle}),true);
    }
    /* No silent rescue on cooldown: this used to reset happiness to at
       least 28 and cut stress 24 with no scene and no journal line, so a
       pinned-low life bounced for no reason the player could see. Recovery
       is the settlement's monthly drift and the next intervention scene;
       both are visible and explained. */
  }

  if (S.player.vitals.health <= 14 && !S.gameOver) {
    if (age < 18) {
      S.player.vitals.health = 55;
      recordJournal(S, `Emergency for children care brought you safely through a frightening health scare.`, 'health');
    } else {
      const admKey = `critical_admission_${S.year}`;
      const queued=queueScene(S,buildCriticalAdmissionScene(S,{key:admKey,year:S.year}),true);
      if (!queued) {
        S.player.vitals.health = 38;
      }
    }
  }

  /* Aging signs as lived events — stairs, gym nudge, memory, knees,
     eyesight, hearing — at most one new sign per year, cooldown-guarded. */
  maybeQueueAgingSign(S, queueScene);

  /* Cause-based mortality (mortality model): SSA life-table baseline by
     country/sex/fitness + disease-specific annual risk by stage and
     treatment status + a small accident baseline. Every death records a
     SPECIFIC cause — never a bare random roll, never the generic
     "following health complications". Mental conditions carry ~0 direct
     death risk, so stress/depression alone can no longer kill at 51. */
  const death = rollMortality(S);
  if (death) {
    triggerPlayerDeath(S, death.cause);
  }
}

export function triggerPlayerDeath(S, causeText = 'peacefully of natural causes') {
  /* Weak14-A: death happens once. A second call overwrote the cause
     of death, journalled a second death and rebuilt the estate record. */
  if (S.gameOver || S.player.alive === false) return;
  S.gameOver = true;
  S.activeScene = null;
  S.sceneQueue = [];
  S.player.alive = false;
  if (S.player.vitals) { S.player.vitals.health = 0; S.player.vitals.happiness = 0; }
  S.player.deathYear = S.year;
  S.player.deathCause = causeText;
  recordJournal(
    S,
    `${S.player.fullName} passed away ${causeText} in ${S.city}, ${getCountry(S.country).name} at age ${S.player.age} (${S.player.birthYear}–${S.year}).`,
    'milestone'
  );
  /* v2.11 W4 — a business never silently vanishes on death: the journal
     says now what will happen to each one (named heir, or sold to the
     estate). The transfer/sale itself happens in continueAsChild. */
  for (const outcome of describeBusinessDeathOutcome(S)) {
    recordJournal(S, outcome.text, 'milestone');
  }
  settleLifeInsuranceAtDeath(S); /* Weak20-A: stamped before the estate freezes, so the record prints the payout */
  settleDeathInServiceAtDeath(S); /* Weak29-C: the employer benefit stamps beside it, same reason */
  buildPlayerEstateRecord(S); /* frozen: the death page and the hand-over read this one record */
}

/* v2.9 — the Legacy Score, callable DURING life (not only at death).
   Same formula as the death summary's score, factored out so the Timeline
   can show it live. buildLegacySummary below calls this — the death
   summary path itself is unchanged. */
export function computeLiveLegacyScore(S) {
  return legacyScoreFor(S, completedGoalCount(S));
}
/* The score for a given number of finished goals: the formula, once. The migration that corrects a wrong done flag asks it for the
   score before and after, so the line it writes is the formula's own number. */
/* The parts add up to the hundred they claim: goals 60, close bonds 10,
   years lived 20, a degree 5, charity in the will 5. They used to add up to
   123, so a 24-year-old with every goal ticked read Legacy 96 of 100 before
   he had lived the life the score is about. Years lived is now a real share
   of the score, so a young life cannot sit near the top. */
export function legacyDebtPenalty(S) {
  let nw = 0; try { nw = computeNetWorthLocal(S); } catch (e) { nw = 0; }
  if (!(nw < 0)) return 0;
  /* Six-lives: legacy 78 with -3.4M net worth. Debt left behind is part
     of the legacy: a negative estate costs up to 30 points, scaled by
     how deep it is against a year's mid salary where that is known. */
  return Math.min(30, 15 + Math.floor(Math.abs(nw) / 250000));
}
/* Weak14-A: the two schooling points are for schooling done. A
   newborn scored them under "some schooling done" before any school.
   One owner, read by the score and by its reasons. */
function legacySchoolingPoints(S) {
  if ((S.education?.degrees || []).length) return 5;
  const stage = S.education?.stage;
  const schooled = ['high', 'completed', 'university', 'graduated_high'].includes(stage)
    || (S.player?.age ?? 0) >= 18;
  return schooled ? 2 : 0;
}
export function legacyScoreFor(S, completedGoals) {
  const closeBonds = closeBondCount(S);
  let nw = 0; try { nw = computeNetWorthLocal(S); } catch (e) { nw = 0; }
  return Math.max(0, Math.min(
    100,
    Math.round(
      completedGoals * 12 +
      Math.min(10, closeBonds * 2) +
      Math.min(20, Math.floor(S.player.age / 4)) +
      legacySchoolingPoints(S) +
      (((S.willPlan?.charityPct || 0) >= 10 && nw > 0) ? 5 : 0)
    ) - legacyDebtPenalty(S)
  ));
}

/* v2.10 — why the Legacy Score stands where it does. The formula itself is
   unchanged; this only names each part of it in plain words, with its
   points, biggest first. A part worth 0 is shown as still open, not hidden,
   so the player can see what would move the score. */
export function legacyScoreReasons(S) {
  const completedGoals = completedGoalCount(S);
  const closeBonds = closeBondCount(S);
  const agePts = Math.min(20, Math.floor((S.player?.age || 0) / 4));
  const degreePts = legacySchoolingPoints(S);
  let nw = 0; try { nw = computeNetWorthLocal(S); } catch (e) { nw = 0; }
  const charityPts = ((S.willPlan?.charityPct || 0) >= 10 && nw > 0) ? 5 : 0;
  const debtPenalty = legacyDebtPenalty(S);
  const reasons = [
    { text: `${completedGoals} of ${(S.goals || []).length} life goals finished`, points: completedGoals * 12, open: completedGoals < (S.goals || []).length },
    { text: `${closeBonds} close ${closeBonds === 1 ? 'bond' : 'bonds'} (people who trust you deeply)`, points: Math.min(10, closeBonds * 2), open: closeBonds < 5 },
    { text: `${S.player?.age || 0} years lived`, points: agePts, open: agePts < 20 },
    { text: (S.education?.degrees || []).length ? 'A degree earned' : degreePts > 0 ? 'No degree yet, some schooling done' : 'No schooling done yet', points: degreePts, open: !(S.education?.degrees || []).length },
    { text: charityPts ? 'Giving 10% or more to charity in your will' : (S.willPlan?.charityPct || 0) >= 10 ? 'Charity in the will pays nothing while the estate is in debt' : 'No charitable gift in your will yet', points: charityPts, open: !charityPts }
  ];
  if (debtPenalty > 0) reasons.push({ text: `Debts left behind: net worth ${formatMoney(Math.round(nw), S.country)}`, points: -debtPenalty, open: true });
  reasons.sort((a, b) => b.points - a.points);
  return reasons;
}

export function buildLegacySummary(S) {
  const record = buildPlayerEstateRecord(S);
  const netWorth = record.netEstate ?? record.gross;
  const livingKids = [...new Set([...(S.relations.childIds || []),
    ...Object.values(S.people || {}).filter(p => p && ((p.parentIds || []).includes('player') || ['child','son','daughter'].includes(p.role))).map(p => p.id)])]
    .map(id => S.people[id]).filter(c => c && c.alive !== false && !c.absent);
  const completedGoals = completedGoalCount(S);

  const score = computeLiveLegacyScore(S);

  return {
    fullName: S.player.fullName,
    lifespan: `${S.player.birthYear} – ${S.year} (Age ${S.player.age})`,
    cause: S.player.deathCause || 'natural causes',
    finalCountry: getCountry(S.country).name,
    citizenships: S.legal.citizenships.map(c => getCountry(c).name),
    netWorthFormatted: formatMoney(netWorth, S.country),
    netWorthRaw: netWorth,
    /* v705 - the last page prints the estate the will system divides: the
       shares, the charity taken off the top, and a column that adds up. */
    estate: record.settlement,
    completedGoals,
    totalGoals: S.goals.length,
    livingChildren: livingKids,
    generation: S.generation || 1,
    score
  };
}


/* Weak24-D: keeping the family home is a choice with a price, not a
   free pass and not a forced sale. The home's equity (value less the
   debt principal on it, the same line the estate record divides) is
   set against the continuing child's cash share: a share that covers
   it leaves the rest in cash, a share that does not leaves a buyout
   owed to the estate for the other heirs' shares. Other heirs,
   charity and tax are untouched, so the estate divides to the same
   total either way (modelled). One quote, read by the death page
   button and charged by the hand-over. */
export function familyHomeKeepQuote(S, childId) {
  const child = S?.people?.[childId];
  const prop = (S?.housing?.properties || []).find(x => x && x.id === S.housing.currentHomeId);
  if (!child || !prop || prop.rentedOut) return null;
  const record = buildPlayerEstateRecord(S);
  if (!record.settlement?.ok) return null;
  const equity = (netWorthLines(S).find(l => l.id === 'home:' + prop.id) || {}).value || 0;
  if (!(equity > 0)) return null;
  const share = ((record.settlement.cashLines || []).find(l => l.id === childId) || { amount: 0 }).amount;
  return {
    propertyId: prop.id, name: prop.name || 'The family home', country: S.country,
    equity, share, cashAfter: Math.max(0, share - equity), buyout: Math.max(0, equity - share),
    instalmentRemaining: Math.max(0, Number(prop.installmentRemaining) || 0),
    modelled: true
  };
}

/* Generational Dynasty Handoff — Continue Playing as Any Living Child! */
export function continueAsChild(S, childId, opts = {}) {
  const child = S.people[childId];
  /* Weak19-B: the death page offers every living child on the record
     (childIds, parentIds, or the child role), but this guard took only
     childIds, so an old-save child whose list entry was lost got a
     button that did nothing. One definition of "your child", both sides. */
  const isRecordedChild = child && ((S.relations.childIds || []).includes(childId)
    || (child.parentIds || []).includes('player') || child.role === 'child');
  if (!S.gameOver || S.player.alive!==false || !isRecordedChild || !child.alive || child.absent || S.legacyContinued) return null;

  /* NOTHING MOVES UNTIL THE SHARES EXIST. The hand-over used to mark the life
     continued and transfer the businesses before it knew whether the estate
     could be divided at all, so a refusal came after the state had already
     moved and could not be retried. The settlement is asked first, and a life
     it cannot settle keeps its businesses, its flags and its death page. */
  const record = buildPlayerEstateRecord(S);
  const gate = record.settlement;
  if (!gate.ok) {
    recordJournal(S, gate.reason, 'money');
    return null;
  }

  /* Weak24-D: the keep-the-family-home choice is priced before
     anything moves, from the same quote the death page printed. A
     keep asked for where no quote stands refuses whole, with the
     death page still retryable. */
  const keepQuote = opts?.keepFamilyHome ? familyHomeKeepQuote(S, childId) : null;
  if (opts?.keepFamilyHome && !keepQuote) {
    recordJournal(S, 'The family home cannot be kept on this record: there is no owned family home with equity in it to set against a share.', 'money');
    return null;
  }

  /* Businesses transfer/sell and the family stake liquidates, but the
     money paid is the frozen record the death page printed. A sale that
     lands above or below the frozen value is journalled as the estate's
     difference, never quietly re-shared. */
  S.legacyContinued=true;
  const bizDeath = transferBusinessesOnDeath(S, childId);
  const stakeCash = liquidateFamilyStakeOnDeath(S);
  const soldActual = (bizDeath.soldToEstate || []).reduce((n, x) => n + (x.amount || 0), 0);
  if (soldActual !== record.soldValue && record.sold.length) {
    recordJournal(S, `The company sale brought ${formatMoney(soldActual, S.country)} against the ${formatMoney(record.soldValue, S.country)} on the estate record; the shares paid are the printed ones.`, 'money');
  }
  if (stakeCash !== record.stakeValue && record.stakeValue > 0) {
    recordJournal(S, `The family stake sale brought ${formatMoney(stakeCash, S.country)} against the ${formatMoney(record.stakeValue, S.country)} on the estate record; the shares paid are the printed ones.`, 'money');
  }
  const livingKids = S.relations.childIds.map(id => S.people[id]).filter(c => c && c.alive);
  /* Named entries from the record, matched to the transferred businesses
     (trust entries carry the trust object the transfer created). */
  const named = record.named.map(x => {
    const transferred = bizDeath.inherited.find(y => y.biz.id === x.biz.id);
    return { biz: transferred?.biz || x.biz, heir: transferred?.heir || x.heir, trust: transferred?.trust || null, value: x.value, charge: x.charge };
  });
  const estate = { gross: record.gross, charity: record.charity, tax: record.tax, named, cashPool: record.distributableCash };
  const grossEstate = record.gross;
  S.estateSettlement={year:S.year,country:S.country,gross:record.gross,charity:record.charity,tax:record.tax,companies:record.companies};
  const settlement = record.settlement;
  const lawName = { faraid: "Sharia Al-Fara'id", england_wales: 'the law of England and Wales', turkey_civil: 'Turkish civil law', will: 'your will' }[settlement.law];
  if (lawName) recordJournal(S, `The estate was divided by ${lawName}.`, 'money');
  const settlementLines = settlement.ok ? settlement.cashLines : [];
  const perChildCashShare = (settlementLines.find(l => l.id === childId) || { amount: 0 }).amount;
  const netWorth = grossEstate;
  /* Weak20-A: a life payout naming the continuing child arrives with
     their estate share; naming anyone else it is credited to that
     person below. With no living beneficiary it already fell into
     the estate cash pool on the record, so it is never paid twice. */
  const lifePay = S.lifeInsurancePayout;
  const childLifeShare = lifePay?.beneficiaryId === childId ? lifePay.amount : 0;
  /* Weak29-C: death in service follows the life payout's road —
     the continuing child if named, else credited to the named
     person below, else already in the estate pool. */
  const disPay = S.deathInServicePayout;
  const childDisShare = disPay?.beneficiaryId === childId ? disPay.amount : 0;
  /* Weak24-D: keeping the home takes its equity out of the cash
     share (the buyout shortfall becomes a loan below); the life
     payout is outside the estate and is not touched. */
  const childEstateCash = keepQuote ? keepQuote.cashAfter : perChildCashShare;
  const childCashInDest = Math.round(convertCurrency(childEstateCash + childLifeShare + childDisShare, S.country, child.residenceCountry, S.year));

  const nextGenHistory = [
    ...(S.dynastyHistory || []),
    {
      generation: S.generation || 1,
      name: S.player.fullName,
      years: `${S.player.birthYear}–${S.year}`,
      country: getCountry(S.country).name,
      /* Weak23-B: the dynasty entry used to print a clamped gross as
         "the estate", so an insolvent life read as a clean 0 with the
         debts nowhere on the record. Cause, debts and the net figure
         ride beside the printed estate now. */
      estate: formatMoney(netWorth, S.country),
      cause: S.player.deathCause || null,
      estateDebts: record.estateDebts || 0,
      netEstate: record.netEstate ?? netWorth
    }
  ];

  const nextS = createNewLifeState({
    seed: S.rngState ^ (child.age * 7919),
    country: child.residenceCountry || S.country,
    /* v721 THE HEIR STAYS WHERE HE LIVED. Children carry no city field, so this passed undefined and
       createNewLifeState's own default picked the city (Mansoura for one seed, Cairo for another) with
       no move recorded. The family home city at the death is the honest fallback. */
    city: child.city || S.city,
    birthYear: child.birthYear,
    gender: child.gender,
    firstName: child.firstName,
    familyName: child.familyName,
    familyTier: netWorth > eraLocalCost(getCountry(S.country).annualSalaryTiers2026.exec * 3, S.country, S.year) ? 'wealthy' : 'middle',
    ambition: S.ambition,
    generation: (S.generation || 1) + 1,
    dynastyHistory: nextGenHistory,
    inheritedCash: childCashInDest
  });

  nextS.year=S.year;nextS.month=S.month;
  /* Weak23-B: the constructor credited the inheritance in the heir's
     birth year at age 0, because the new life starts at birth and the
     hand-over then moves the clock. The ledger is the audited record:
     the money arrived in the death month, at the heir's real age, and
     the entry now says so. Amount and balance are untouched. */
  for (const tx of nextS.ledger || []) {
    if (tx.label === 'Generational family inheritance' && tx.category === 'inheritance') {
      tx.year = S.year; tx.month = S.month; tx.age = child.age;
    }
  }
  // Continue the recorded household, not the constructor's random family.
  const ancestorId=`ancestor_${S.generation||1}_${S.player.birthYear}`;
  const remap=id=>id===childId?'player':id==='player'?ancestorId:id;
  const people={};
  for(const old of Object.values(S.people)){
    if(!old||old.id===childId)continue;
    const person=structuredClone(old);person.id=remap(old.id);
    person.role='acquaintance';person.relationLabel='Family acquaintance';
    if(person.rel){person.rel.promises=[];person.rel.currentWant=null;person.rel.driftState='none';}

    for(const key of ['parentIds','spouseIds','childIds','exSpouseIds'])if(Array.isArray(person[key]))person[key]=person[key].map(remap);
    if(person.spouseId)person.spouseId=remap(person.spouseId);
    if(person.waliId)person.waliId=remap(person.waliId);
    if(person.householdWith)person.householdWith=remap(person.householdWith);
    if(person.partnerRecord?.partnerId)person.partnerRecord={...person.partnerRecord,partnerId:remap(person.partnerRecord.partnerId)};
    if(Array.isArray(person.partnerHistory))person.partnerHistory=person.partnerHistory.map(h=>({...h,partnerId:remap(h.partnerId)}));
    people[person.id]=person;
  }
  nextS.seq=(Number(S.seq)||0)+(Number(nextS.seq)||0)+100;
  /* The person counter carries over above every person id the old life
     and the constructor minted (weak33b): the heir's people keep their
     ids, so the counter may not reissue one. */
  nextS.personSeq=Math.max(Number(S.personSeq)||0,Number(nextS.personSeq)||0,nextS.seq);
  nextS.player.parentIds=(child.parentIds?.length?child.parentIds:['player',...((S.relations.spouseIds||[]).length===1?S.relations.spouseIds:[])]).map(remap);
  people.player=nextS.player;nextS.people=people;
  nextS.relations={fatherId:null,motherId:null,siblingIds:[],partnerId:null,spouseIds:[],exSpouseIds:[],widowedSpouseIds:[],childIds:[],friendIds:[],colleagueIds:[],bossId:null,inLawIds:[],extendedKinIds:[],guardianId:null};
  function kin(id,role,label){const p=people[id];if(p){p.role=role;p.relationLabel=label;}}
  for(const id of nextS.player.parentIds){const p=people[id];if(!p)continue;const key=p.gender==='f'?'motherId':'fatherId';nextS.relations[key]=id;kin(id,p.gender==='f'?'mother':'father',p.gender==='f'?'Mother':'Father');}
  /* Weak23-B: one definition of the heir's siblings and children, from
     every recorded link. A sibling whose childIds entry was lost on an
     old save (parentIds or the child role still names them) was dropped
     to acquaintance, and the heir's own child named only on the heir's
     childIds list was not their child in the new life at all. */
  const oldById=new Map(Object.values(S.people).filter(Boolean).map(o=>[o.id,o]));
  const siblingOldIds=new Set([...(S.relations.childIds||[]),
    ...Object.values(S.people).filter(o=>o&&o.id!==childId&&((o.parentIds||[]).includes('player')||['child','son','daughter'].includes(o.role))).map(o=>o.id)]);
  for(const id of siblingOldIds){if(id===childId)continue;const key=remap(id),p=people[key];if(!p)continue;nextS.relations.siblingIds.push(key);kin(key,'sibling',p.gender==='f'?'Sister':'Brother');}
  const heirChildKeys=new Set((child.childIds||[]).map(remap));
  for(const p of Object.values(people)){
    if(p.id==='player'||!((p.parentIds||[]).includes('player')||heirChildKeys.has(p.id)))continue;
    nextS.relations.childIds.push(p.id);kin(p.id,'child',p.gender==='f'?'Daughter':'Son');
    if(!(p.parentIds||[]).includes('player'))p.parentIds=[...(p.parentIds||[]),'player'];
  }
  /* Weak19-B: the remap used to flatten everyone else to "Family
     acquaintance": the heir's own grandchild, a sister's son, a
     brother-in-law all lost their place in the family. Kinship is read
     off the recorded links instead: a sibling's child is a nephew or
     niece, a child's child is a grandchild, a sibling's or child's
     spouse is an in-law, an uncle or aunt of the old life is a
     great-uncle or great-aunt now. */
  const siblingSet=new Set(nextS.relations.siblingIds),childSet=new Set(nextS.relations.childIds);
  for(const p of Object.values(people)){
    if(p.id==='player'||p.role!=='acquaintance')continue;
    const parents=p.parentIds||[];
    if(parents.some(id=>siblingSet.has(id))){kin(p.id,p.gender==='f'?'niece':'nephew',p.gender==='f'?'Niece':'Nephew');nextS.relations.extendedKinIds.push(p.id);continue;}
    if(parents.some(id=>childSet.has(id))){kin(p.id,'grandchild',p.gender==='f'?'Granddaughter':'Grandson');nextS.relations.extendedKinIds.push(p.id);continue;}
    const spouseOf=(p.spouseIds||[]).find(id=>siblingSet.has(id)||childSet.has(id));
    if(spouseOf){kin(p.id,'in-law',childSet.has(spouseOf)?(p.gender==='f'?'Daughter-in-law':'Son-in-law'):(p.gender==='f'?'Sister-in-law':'Brother-in-law'));nextS.relations.inLawIds.push(p.id);continue;}
  }
  /* Weak23-B: the generations above and beside the dead parent keep
     their places too. The old life's father and mother are the heir's
     grandparents and its siblings are aunts and uncles — both used to
     flatten to "Family acquaintance" and vanish from the family tree,
     which reads grandparents off the dead parent's own parentIds (a
     list a first-generation life never carries, so it is rebuilt here
     from the relations record). The heir's spouse's parents and
     siblings, a divorced heir's ex, and a spouse's child who is not
     the heir's are likewise read off the record, never guessed: an
     unplaced grandchild keeps its recorded label in extended kin
     rather than being assigned a parent the record does not name. */
  const partnerOldIds=[...(child.spouseIds||[]),
    ...(['introduced','engaged','married'].includes(child.partnerRecord?.stage)?[child.partnerRecord.partnerId]:[])].filter(Boolean);
  const exOldIds=new Set([...(child.exSpouseIds||[]),
    ...(child.partnerHistory||[]).filter(h=>['married','divorced'].includes(h.stageReached)||h.reason==='divorce').map(h=>h.partnerId),
    ...(child.partnerRecord?.stage==='divorced'?[child.partnerRecord.partnerId]:[])].filter(id=>id&&!partnerOldIds.includes(id)));
  const spouseParentOldIds=new Set(),spouseSiblingOldIds=new Set(),stepchildOldIds=new Set();
  for(const pid of partnerOldIds){
    const partner=oldById.get(pid);if(!partner)continue;
    for(const id of [...(partner.parentIds||[]),partner.waliId].filter(Boolean))spouseParentOldIds.add(id);
    for(const o of Object.values(S.people)){
      if(!o||o.id===pid||o.id===childId)continue;
      if((partner.parentIds||[]).length&&(o.parentIds||[]).some(id=>partner.parentIds.includes(id)))spouseSiblingOldIds.add(o.id);
      if((partner.childIds||[]).includes(o.id)||(o.parentIds||[]).includes(pid)){
        if(!(o.parentIds||[]).includes(childId)&&o.id!==childId)stepchildOldIds.add(o.id);
      }
    }
  }
  const grandparentOldIds=new Set([S.relations.fatherId,S.relations.motherId,...(S.player.parentIds||[]),
    ...Object.values(S.people).filter(o=>o&&['father','mother'].includes(o.role)).map(o=>o.id)]
    .filter(id=>id&&id!=='player'&&id!==childId&&!nextS.player.parentIds.includes(remap(id))));
  const auntUncleOldIds=new Set([...(S.relations.siblingIds||[]),
    ...Object.values(S.people).filter(o=>o&&['sibling','half_sibling','step_sibling'].includes(o.role)).map(o=>o.id)]
    .filter(id=>id&&id!==childId));
  for(const old of Object.values(S.people)){
    if(!old||old.id===childId||partnerOldIds.includes(old.id))continue;
    const p=people[remap(old.id)];if(!p||p.role!=='acquaintance')continue;
    if(grandparentOldIds.has(old.id)){kin(p.id,old.gender==='f'?'grandmother':'grandfather',old.gender==='f'?'Grandmother':'Grandfather');nextS.relations.extendedKinIds.push(p.id);}
    else if(auntUncleOldIds.has(old.id)){kin(p.id,old.gender==='f'?'aunt':'uncle',old.gender==='f'?'Aunt':'Uncle');nextS.relations.extendedKinIds.push(p.id);}
    else if(old.role==='uncle'||old.role==='aunt'){kin(p.id,old.role==='aunt'?'great_aunt':'great_uncle',old.role==='aunt'?'Great-aunt':'Great-uncle');nextS.relations.extendedKinIds.push(p.id);}
    else if(old.role==='cousin'){kin(p.id,'cousin','Cousin');nextS.relations.extendedKinIds.push(p.id);}
    else if(exOldIds.has(old.id)){kin(p.id,'ex_spouse',old.gender==='f'?'Ex-wife':old.gender==='m'?'Ex-husband':'Ex-spouse');nextS.relations.exSpouseIds.push(p.id);}
    else if(spouseParentOldIds.has(old.id)){kin(p.id,'in-law',old.gender==='f'?'Mother-in-law':'Father-in-law');nextS.relations.inLawIds.push(p.id);}
    else if(spouseSiblingOldIds.has(old.id)){kin(p.id,'in-law',old.gender==='f'?'Sister-in-law':'Brother-in-law');nextS.relations.inLawIds.push(p.id);}
    else if(stepchildOldIds.has(old.id)){kin(p.id,'stepchild',old.gender==='f'?'Stepdaughter':'Stepson');nextS.relations.extendedKinIds.push(p.id);}
    else if((old.role==='spouse'||old.role==='partner')&&!partnerOldIds.includes(old.id)&&!exOldIds.has(old.id)){
      /* The old life's spouse who is not the heir's parent is a step-parent, not a stranger. */
      if(!nextS.player.parentIds.includes(p.id)){kin(p.id,'in-law',p.gender==='f'?'Stepmother':'Stepfather');nextS.relations.inLawIds.push(p.id);}
    }
    else if(['grandfather','grandmother','grandparent'].includes(old.role)){
      /* A grandparent of the old life is a great-grandparent now. */
      kin(p.id,old.gender==='f'?'great_grandmother':'great_grandfather',
        old.gender==='f'?'Great-grandmother':'Great-grandfather');
      nextS.relations.extendedKinIds.push(p.id);
    }
    else if(['grandchild','great_grandchild','great-grandchild','nephew','niece','great_uncle','great_aunt','guardian'].includes(old.role)){
      kin(p.id,old.role,old.relationLabel||'Family');nextS.relations.extendedKinIds.push(p.id);
    }
    else if((old.parentIds||[]).some(id=>auntUncleOldIds.has(id))){
      kin(p.id,'cousin','Cousin');nextS.relations.extendedKinIds.push(p.id);
    }
    else if((old.spouseIds||[]).some(id=>auntUncleOldIds.has(id))){
      kin(p.id,'in-law',old.gender==='f'?'Aunt by marriage':'Uncle by marriage');
      nextS.relations.extendedKinIds.push(p.id);
    }
    else if(['in-law','in_law','extended_kin'].includes(old.role)){
      kin(p.id,'in-law',old.relationLabel||'In-law');nextS.relations.inLawIds.push(p.id);
    }
    else if(['friend','colleague','boss','classmate'].includes(old.role)){
      /* The dead parent's friend is a family friend on record, not
         family and not the heir's friend: the label says which. */
      kin(p.id,old.role,old.role==='friend'?'Family friend':(old.relationLabel||'Acquaintance'));
    }
  }
  /* An aunt's or uncle's spouse is kin by marriage, not a stranger. */
  const auntUncleKeys=new Set([...auntUncleOldIds].map(remap));
  for(const p of Object.values(people)){
    if(p.id==='player'||p.role!=='acquaintance')continue;
    if((p.spouseIds||[]).some(id=>auntUncleKeys.has(id))){
      kin(p.id,'in-law',p.gender==='f'?'Aunt by marriage':'Uncle by marriage');
      nextS.relations.extendedKinIds.push(p.id);
    }
  }
  /* The dead parent's own record stands in the tree: their parents
     above them, their spouse beside them, death year and cause as
     recorded. */
  const ancestor=people[ancestorId];
  if(ancestor){
    const gp=[...grandparentOldIds].map(remap).filter(id=>people[id]);
    if(gp.length)ancestor.parentIds=[...new Set([...(ancestor.parentIds||[]),...gp])];
    const spouseKeys=[...(S.relations.spouseIds||[]),...(S.player.spouseIds||[])].map(remap).filter(id=>people[id]);
    if(spouseKeys.length)ancestor.spouseIds=[...new Set([...(ancestor.spouseIds||[]),...spouseKeys])];
    for(const key of ancestor.spouseIds||[]){
      const sp=people[key];
      if(sp&&!(sp.spouseIds||[]).includes(ancestorId))sp.spouseIds=[...(sp.spouseIds||[]),ancestorId];
    }
  }
  for(const key of ['inLawIds','extendedKinIds','exSpouseIds','siblingIds','childIds'])
    nextS.relations[key]=[...new Set(nextS.relations[key]||[])];
  nextS.marriage.couples=[];nextS.marriage.contracts=[];
  for(const id of child.spouseIds||[]){const key=remap(id),p=people[key];if(!p)continue;kin(key,'spouse',p.gender==='f'?'Wife':'Husband');
    if(p.alive){
      /* Weak23-B: the wedding was not today. The couple record is
         stamped with the recorded marriage year where the child's
         record holds one, and left undated where it does not, instead
         of dating a ten-year marriage to the parent's death month. */
      const marriedYear=Number(child.marriageYear)||Number(child.partnerRecord?.marriedYear)||Number(oldById.get(id)?.marriageYear)||null;
      const couple=newCoupleRecord(nextS,'player',key,{stage:'married',country:nextS.country,undated:true,
        since:marriedYear?{year:marriedYear,month:1}:null});
      if(marriedYear)couple.year=marriedYear;
      nextS.marriage.couples.push(couple);syncCoupleToLegacy(nextS,couple);
      if(child.partnerRecord?.stage==='married')
        nextS.player.partnerRecord={...child.partnerRecord,partnerId:key};
    }
    else nextS.relations.widowedSpouseIds.push(key);
  }
  /* A widowed heir whose spouse list was already cleared keeps the
     widowed record; a divorced heir is divorced, not single again. */
  if(!nextS.relations.spouseIds.length){
    const widowedOldIds=[...(child.partnerRecord?.stage==='widowed'?[child.partnerRecord.partnerId]:[]),
      ...(child.partnerHistory||[]).filter(h=>h.stageReached==='widowed'||h.reason==='widowed').map(h=>h.partnerId)];
    for(const id of widowedOldIds){const key=remap(id);if(people[key]&&!nextS.relations.widowedSpouseIds.includes(key)){kin(key,'spouse',people[key].gender==='f'?'Wife':'Husband');nextS.relations.widowedSpouseIds.push(key);}}
  }
  nextS.relations.widowedSpouseIds=[...new Set(nextS.relations.widowedSpouseIds)];
  nextS.relations.exSpouseIds=nextS.relations.exSpouseIds.filter(id=>!nextS.relations.spouseIds.includes(id)&&!nextS.relations.widowedSpouseIds.includes(id));
  /* One entry per person in the new life's family lists: a list carried
     over with the same id twice would show the same sibling, child or
     spouse as two people. */
  for(const key of ['siblingIds','childIds','spouseIds'])nextS.relations[key]=[...new Set(nextS.relations[key]||[])];
  nextS.player.spouseIds=[...nextS.relations.spouseIds];
  /* A pre-marriage partner on the child's record continues as the new
     player's partner, not as a family acquaintance with the link cut. */
  const childPartnerRec=child.partnerRecord;
  if(!nextS.relations.spouseIds.length&&childPartnerRec&&['introduced','engaged'].includes(childPartnerRec.stage)){
    const key=remap(childPartnerRec.partnerId),p=people[key];
    if(p?.alive){nextS.relations.partnerId=key;kin(key,'partner','Partner');nextS.player.partnerRecord={...childPartnerRec,partnerId:key};}
  }
  /* Ended couples stay in the new player's history; an ex never becomes
     the partner above, which only an introduced/engaged record can do. */
  if(Array.isArray(child.partnerHistory))nextS.player.partnerHistory=child.partnerHistory.map(h=>({...h,partnerId:remap(h.partnerId)}));
  nextS.marriage.status=nextS.relations.spouseIds.length?'married':nextS.relations.partnerId?(childPartnerRec.stage==='engaged'?'engaged':'dating'):nextS.relations.widowedSpouseIds.length?'widowed':nextS.relations.exSpouseIds.length?'divorced':'single';
  nextS.player.maritalStatus=nextS.marriage.status;
  nextS.journal=[];

  /* Fast-set child's current real age, citizenships & status */
  nextS.year = S.year;nextS.month=S.month;
  nextS.player.age = child.age;
  /* v721 A BIRTH YEAR THE RECORD CAN STAND ON. A child with no birthYear left the createNewLifeState
     default in place (1961 for a death in 2061), and the year-in-review walked every year since. */
  nextS.player.birthYear = Number(child.birthYear) || (S.year - (Number(child.age) || 0));
  /* v721 WHERE THIS LIFE STARTS. The heir lived years before the hand-over that this journal never
     recorded, so the year-in-review must not print them as quiet years of this life. */
  nextS.lifeStartYear = S.year;
  nextS.player.birthMonth = child.birthMonth || 1;
  nextS.player.nationality = child.nationality || child.citizenships?.[0] || nextS.country;
  nextS.homeCountry = nextS.player.nationality;
  nextS.money.savings = Math.max(0,Number(child.career?.savingsLocal)||0);
  if(child.estateDebtLocal>0)nextS.money.loans.push({id:`estate_prior_${child.id}`,label:'Prior inherited company estate note',balance:child.estateDebtLocal,monthlyPayment:Math.max(1,Math.ceil(child.estateDebtLocal/24)),annualRate:0,remainingMonths:24,country:nextS.country,purpose:'estate_charge'});
  nextS.player.vitals={...nextS.player.vitals,...child.vitals};
  nextS.player.traits={...child.traits};nextS.player.traitTags=[...(child.traitTags||[])];
  nextS.player.religion=child.religion||nextS.player.religion;
  if(child.appearance)nextS.player.appearance={...child.appearance};
  nextS.education.stage=child.age<6?'infancy':child.age<12?'primary':child.age<15?'middle':child.age<18?'high':'completed';
  nextS.legal.citizenships = [...new Set(child.citizenships?.length?child.citizenships:[child.nationality||S.country])];
  nextS.player.citizenships=[...nextS.legal.citizenships];
  nextS.legal.passports = nextS.legal.citizenships.map(cid => ({
    country: cid,
    issuedYear: S.year,
    expiresYear: S.year + (getCountry(cid).passportValidityYears || 10)
  }));
  /* Weak23-B: residence is not citizenship. The constructor stamped
     "German Citizenship" / "Saudi Citizenship" residency on an heir
     whose only passport was Egyptian, because the new life is built in
     the heir's residence country. A citizen of the residence country
     keeps citizen residency; anyone else holds modelled permanent
     residence — the child's record carries no visa to carry over, and
     no expiry cliff is invented — and the journal labels it modelled. */
  if (nextS.legal.citizenships.includes(nextS.country)) {
    nextS.legal.residency = { kind: 'citizen', country: nextS.country,
      permitName: `${getCountry(nextS.country).adjective} Citizenship`,
      sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null,
      graceMonthsLeft: 0, yearsInCountryLegally: 0, legalMonths: 0, studentMonths: 0, familySponsored: false };
  } else {
    nextS.legal.residency = { kind: 'permanent_resident', country: nextS.country,
      permitName: 'Permanent residence (modelled)',
      sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null,
      graceMonthsLeft: 0, yearsInCountryLegally: 0, legalMonths: 0, studentMonths: 0, familySponsored: false };
    recordJournal(nextS, `${child.firstName} lives in ${getCountry(nextS.country).name} without its citizenship: the passports on record are ${nextS.legal.citizenships.map(c => getCountry(c).name).join(' and ')}. No visa record was carried over, so residence there is treated as permanent residence, modelled — not citizenship.`, 'milestone');
  }
  /* The heir's languages are theirs: the home language of their
     nationality, plus the language of the country they actually live
     in. The constructor gave a Berlin heir German only and took the
     Arabic away. */
  {
    const LANG = { egy: 'Arabic', sau: 'Arabic', uae: 'Arabic', qat: 'Arabic', kwt: 'Arabic', gbr: 'English', usa: 'English', can: 'English', aus: 'English', sgp: 'English', deu: 'German', che: 'German', nld: 'Dutch', fra: 'French', jpn: 'Japanese', ita: 'Italian', bra: 'Portuguese', ind: 'Hindi', swe: 'Swedish', tur: 'Turkish' };
    const langs = [...new Set([LANG[nextS.homeCountry], LANG[nextS.country],
      ...(Array.isArray(child.education?.languages) ? child.education.languages : [])].filter(Boolean))];
    if (langs.length) nextS.education.languages = langs;
  }
  /* The heir's own will, where one is on their record, is theirs; the
     dead parent's will does not become the heir's. */
  if (child.willPlan && typeof child.willPlan === 'object') {
    nextS.willPlan = { charityPct: Math.max(0, Math.min(33, Number(child.willPlan.charityPct) || 0)),
      primaryHeirId: child.willPlan.primaryHeirId ? remap(child.willPlan.primaryHeirId) : null,
      draftedYear: child.willPlan.draftedYear || null };
  }
  if (Array.isArray(child.schoolHistory)) nextS.player.schoolHistory = structuredClone(child.schoolHistory);
  /* Weak23-B: the education fund is the child's own asset, restricted
     to schooling. It used to vanish at the hand-over. It lands in the
     heir's savings, named, at the converted amount — quote is charge. */
  if (Number(child.educationFund?.balance) > 0) {
    const fundLocal = Math.round(convertCurrency(child.educationFund.balance,
      child.educationFund.country || nextS.country, nextS.country, S.year));
    if (fundLocal > 0) {
      nextS.money.savings += fundLocal;
      recordJournal(nextS, `The education fund held for ${child.firstName}, ${formatMoney(fundLocal, nextS.country)}, is ${child.gender === 'f' ? 'hers' : 'his'} and now sits in savings for school and university fees. It was never part of the estate shares.`, 'money');
    }
  }
  /* A school-age heir is at a school. The constructor starts a newborn,
     so a 12-year-old arrived with a stage and no school on record. The
     school is picked from the same catalogue a new life reads, in the
     heir's city where one stands there, labelled modelled. */
  if (child.age >= 6 && child.age < 18) {
    const tierWanted = [...(child.schoolHistory || [])].reverse().find(h => h?.tier)?.tier || 'state';
    const pool = getSchoolsFor(nextS.country, S.year, child.gender) || [];
    const local = pool.filter(s => String(s.city || '').toLowerCase() === String(nextS.city || '').toLowerCase());
    const stagePool = (local.length ? local : pool).filter(s => {
      const n = String(s.name || '');
      return child.age < 12
        ? (/primary|elementary/i.test(n) || !/secondary|high|preparatory|prep\b|institute|college|academy|lyc|gymnasium|universit/i.test(n))
        : !/primary|elementary|universit/i.test(n);
    });
    const school = stagePool.find(s => s.tier === tierWanted) || stagePool[0] || null;
    if (school) {
      nextS.education.schoolId = school.id;
      nextS.education.schoolName = school.name;
      nextS.education.schoolTier = school.tier || tierWanted;
      recordJournal(nextS, `${child.firstName} is at ${school.name} in ${nextS.city} (modelled enrolment carried over; the school record starts here).`, 'milestone');
    }
  }

  if (child.age >= 18) {
    nextS.pacing = 'monthly';
    nextS.education.stage = 'completed';
    /* v721 THE LEAVING SCORE IS THE ONE HE LEFT WITH. This wrote clamp(smarts,65,95), so an heir whose
       record said 65% came out at 92%. The recorded score wins; smarts only fills an empty record. */
    nextS.education.highSchoolScore = Number(child.education?.highSchoolScore) || clamp(child.vitals.smarts, 65, 95);
    nextS.education.degrees=Array.isArray(child.education?.degrees)&&child.education.degrees.length?structuredClone(child.education.degrees):child.education?.degree?[child.education.degree]:[];
    if(child.education?.field)nextS.education.field=child.education.field;
    /* Weak23-B: a course the dead parent was funding does not end with
       the parent. It continues as the heir's own enrolment for the
       months still remaining, at the same monthly tuition the course
       record quotes (annual tuition is twelve times that quote, so
       the monthly charge is the quote), paid by the heir now — the
       education fund above is in savings for exactly these fees. A
       finished course's university name is a name, not an enrolment
       object, and is kept as one. */
    const course = child.parentFundedCourse;
    if (course && !course.completed && Number(course.monthsRemaining) > 0) {
      const MAJOR = { 'BSc Computer Science': 'cs', 'BEng Civil Engineering': 'engineering',
        'MBBS Medicine': 'medicine', 'BCom Accounting': 'accounting', 'BA Law': 'law',
        'BSc Pharmacy': 'pharmacy', 'BEd Education': 'education',
        'BA Business Administration': 'business', 'BSc Nursing': 'nursing', 'BA Architecture': 'architecture' };
      const monthsLeft = Math.min(48, Math.max(1, Math.round(Number(course.monthsRemaining))));
      const elapsed = Math.max(0, 48 - monthsLeft);
      nextS.education.stage = 'university';
      nextS.education.university = {
        id: null, name: course.university || 'University',
        country: course.country || nextS.country,
        majorId: MAJOR[course.degree] || 'general', majorLabel: course.degree || 'General Studies',
        yearInProgram: Math.min(4, Math.floor(elapsed / 12) + 1),
        enrolledMonth: (S.year * 12 + S.month) - elapsed, elapsedMonths: elapsed,
        progressMonth: S.year * 12 + S.month, totalYears: 4,
        annualTuition: Math.round((Number(course.monthlyTuition) || 0) * 12),
        scholarshipPct: 0, fundingSource: 'self', city: nextS.city
      };
      recordJournal(nextS, `The ${course.degree || 'degree'} course${course.university ? ` at ${course.university}` : ''} continues: ${monthsLeft} month${monthsLeft === 1 ? '' : 's'} remain, at ${formatMoney(Math.round(Number(course.monthlyTuition) || 0), course.country || nextS.country)} a month, now paid by ${child.firstName} — the parent who funded it is gone, the enrolment is not.`, 'milestone');
    } else if (child.education?.university && typeof child.education.university === 'object') {
      nextS.education.university = structuredClone(child.education.university);
    } else if (child.education?.university) {
      nextS.education.universityName = child.education.university;
    }
    nextS.money.parentalAllowanceActive = false;
    /* v721 THE JOB THE SHELF PROMISED. The hand-off read the wage only from career.monthlyIncomeNative,
       so an heir whose wage lives on the job record came out unemployed ("Seeking Next Step", "No
       work right now") while the shelf said Operations Coordinator. Either wage field now counts,
       and the wage is copied onto the career so the new life has one. */
    const heirWage = Number(child.career?.monthlyIncomeNative || child.career?.job?.monthlyGross || child.career?.job?.monthlyIncomeLocal || 0);
    if(child.career?.job && heirWage>0){
      nextS.career.employed=true;
      nextS.career.job={...child.career.job,bossId:null};
      nextS.career.monthlyIncomeNative=heirWage;
      /* v721 THE PAYSLIP PRINTS THE WAGE HE HAS. The payslip reads job.monthlyGross; a job record that
         carries only the monthly wage left it to the legal floor for the country and year (8,500 EGP
         for a 9,000 EGP post in Egypt). The wage is the gross when the record names none. */
      if(!(Number(nextS.career.job.monthlyGross) > 0)) nextS.career.job.monthlyGross=heirWage;
    } else if (heirWage > 0 && child.career?.title
      && !/^(seeking work|unemployed|school leaver|university student|secondary student|retired)$/i.test(String(child.career.title).trim())) {
      /* Weak19-B: NPC autonomy writes a title and a wage, no job object,
         so the normal grown child (first job at 22, promotions after)
         arrived in the new life unemployed, "last job: Senior Engineer".
         The job record is built from the title, employer and wage the
         record already holds; no employer is invented where none is named. */
      nextS.career.employed = true;
      nextS.career.job = {
        employer: child.career.employer || null,
        city: child.city || nextS.city,
        title: child.career.title,
        track: child.career.track || null,
        level: Number(child.career.level) || 0,
        monthlyGross: heirWage,
        weeklyHours: 40,
        startYear: S.year, startedAtAbs: S.year * 12 + (S.month || 1),
        payIndexYear: Number(child.career.incomeIndexYear) || S.year,
        monthsInRole: 0, monthsAtFirm: 0, performance: 68,
        workMode: 'normal', bossId: null
      };
      nextS.career.monthlyIncomeNative = heirWage;
    }
  }

  /* Weak19-B housing: a married 38-year-old heir who had left home years
     ago woke up in "parents" housing at no rent, in the very home the
     estate had just sold into cash. An adult who had left, is married,
     or has no living parent rents at the standard modelled rent (the
     quote is the monthly charge, same field). A minor with no living
     parent lives with an adult sibling where one exists.
     Weak23-B: the guardian search stopped at siblings, so an orphan
     with an aunt, uncle or grandparent on record still woke in
     "parents" housing with no guardian and no parent. Kin are asked in
     order — adult sibling, step-parent, aunt or uncle, grandparent,
     other adult extended kin — and where no adult kin is on record the
     home is modelled family care, labelled, never a parentless
     "Family Apartment". A minor (or an adult still at home) with a
     living parent lives in that parent's home: the estate sold the
     family home into cash, so the roof is the living parent's,
     modelled, and the journal says so. */
  {
    const livingParentPerson = [nextS.relations.fatherId, nextS.relations.motherId]
      .map(id => id && nextS.people[id]).find(x => x && x.alive && !x.absent);
    const livingParent = !!livingParentPerson;
    if (child.age >= 18 && (child.leftHome || nextS.relations.spouseIds.length || !livingParent)) {
      const rent = Math.max(1, Math.round(eraLocalCost(getCountry(nextS.country).monthlyBasket2026.rentStandard, nextS.country, S.year)));
      nextS.housing.mode = 'rent';
      nextS.housing.monthlyRent = rent;
      nextS.housing.currentHomeId = null;
      nextS.housing.currentHomeName = `Rented home in ${nextS.city}`;
      recordJournal(nextS, `Home is a rented place in ${nextS.city} at ${formatMoney(rent, nextS.country)} a month, modelled. The family home was sold into the estate; nobody lives there free now.`, 'milestone');
    } else if (child.age < 18 && !livingParent) {
      const adultKin = ids => ids.map(id => nextS.people[id])
        .filter(x => x && x.alive && !x.absent && x.age >= 18 && x.age <= 85)
        .sort((a, b) => b.age - a.age)[0];
      const byRole = roles => Object.values(nextS.people)
        .filter(x => x && roles.includes(x.role)).map(x => x.id);
      const guardian = adultKin(nextS.relations.siblingIds)
        || adultKin(nextS.relations.inLawIds.filter(id => /step/i.test(nextS.people[id]?.relationLabel || '')))
        || adultKin(byRole(['aunt', 'uncle']))
        || adultKin(byRole(['grandmother', 'grandfather', 'grandparent']))
        || adultKin(nextS.relations.extendedKinIds);
      nextS.housing.mode = 'guardian';
      nextS.housing.monthlyRent = 0;
      if (guardian) {
        nextS.relations.guardianId = guardian.id;
        nextS.housing.currentHomeName = `${guardian.firstName}'s home`;
        recordJournal(nextS, `With both parents gone, ${child.firstName} lives with ${guardian.fullName || guardian.firstName}, who is the guardian on record.`, 'milestone');
      } else {
        nextS.relations.guardianId = null;
        nextS.housing.currentHomeName = `Family care in ${nextS.city} (modelled)`;
        recordJournal(nextS, `With both parents gone and no adult kin on record to take ${child.firstName} in, home is family care in ${nextS.city}, modelled. There is no guardian on record and no parent to live with; the estate share is ${child.gender === 'f' ? 'hers' : 'his'}, with no trustee holding it.`, 'milestone');
      }
    } else if (livingParentPerson) {
      nextS.housing.mode = 'parents';
      nextS.housing.monthlyRent = 0;
      nextS.housing.currentHomeName = `${livingParentPerson.firstName}'s home`;
      recordJournal(nextS, `${child.firstName} lives in ${livingParentPerson.fullName || livingParentPerson.firstName}'s home. The family home was sold into the estate; this roof is the living parent's, modelled, and no rent is charged to ${child.firstName}.`, 'milestone');
    }
  }

  /* Weak24-D: the heir's own home and car are theirs, bought from
     their own savings, and they carry into the new life as things,
     not as estate cash. Before this a son with a flat and a car on
     his record woke up renting with neither, and both values simply
     vanished. An estate-flagged home or car is part of the family
     estate, not the heir's own, and does not carry here. Values are
     the recorded prices, converted once, modelled. */
  {
    const ownHome = child.assets?.home && !child.assets.home.estate ? child.assets.home : null;
    const ownCar = child.assets?.car && !child.assets.car.estate ? child.assets.car : null;
    if (ownHome && Number(ownHome.price) > 0) {
      const homeCountry = ownHome.country || nextS.country;
      const label = ownHome.name || `${ownHome.tier ? ownHome.tier + ' ' : ''}${String(ownHome.kind || 'home').replace(/_/g, ' ')}`;
      const name = label.replace(/^./, c => c.toUpperCase());
      const propId = 'prop_own_' + childId;
      if (!nextS.housing.properties.some(x => x.id === propId)) {
        nextS.housing.properties.push({
          id: propId, catalogId: ownHome.id || null, name,
          shape: ownHome.kind || 'apartment', finishing: null, furnishedRooms: {}, upgrades: [],
          country: homeCountry, city: homeCountry === nextS.country ? nextS.city : (ownHome.city || null),
          tier: ownHome.tier || null, rooms: null, areaM2: null, gardenM2: 0, poolM2: 0, terraceM2: 0,
          courtyardM2: 0, parkingM2: 0, footprintM2: 0, plotM2: 0, outdoorAnnualNative: 0,
          unitId: null, styleId: null, hasGarden: false, hasPool: false,
          nativeValue: Math.round(Number(ownHome.price)), fullNativeValue: Math.round(Number(ownHome.price)),
          valueInPlayerMoney: Math.round(convertCurrency(Number(ownHome.price), homeCountry, nextS.country, S.year)),
          valueYear: S.year, purchaseYear: ownHome.year || null, boughtYear: ownHome.year || null,
          nativeMonthlyRent: 0, rentedOut: false, nativeInstallmentRemaining: 0, installmentRemaining: 0,
          nativeMonthlyInstallment: 0, installmentMarkupShare: 0, monthsLeft: 0, missedMonths: 0,
          bankLoan: null, coOwners: [], ownershipSharePct: 100, ownAssetCarried: true
        });
      }
      if (child.age >= 18 && homeCountry === nextS.country && !keepQuote) {
        nextS.housing.mode = 'owned'; nextS.housing.currentHomeId = propId;
        nextS.housing.currentHomeName = name; nextS.housing.monthlyRent = 0;
        recordJournal(nextS, `Home is ${child.firstName}'s own ${label}, worth ${formatMoney(Math.round(convertCurrency(Number(ownHome.price), homeCountry, nextS.country, S.year)), nextS.country)} (modelled). It was bought from ${child.gender === 'f' ? 'her' : 'his'} own savings before the death, so it was never part of the estate shares, and no rent is charged for it.`, 'milestone');
      } else {
        recordJournal(nextS, `${child.firstName}'s own ${label} in ${getCountry(homeCountry).name}, worth ${formatMoney(Math.round(Number(ownHome.price)), homeCountry)} (modelled), carries over as ${child.gender === 'f' ? 'hers' : 'his'}. It was never part of the estate shares.`, 'milestone');
      }
    }
    if (ownCar && Number(ownCar.price) > 0) {
      const carCountry = ownCar.country || nextS.country;
      const carId = 'car_own_' + childId;
      if (!nextS.cars.some(c => c.id === carId)) {
        nextS.cars.push({
          id: carId, catalogId: ownCar.id || null, name: ownCar.name || 'Car',
          tier: null, class: null, body: null, colorHex: '#1D3557', colorName: 'Metallic', trimLabel: null, mods: [],
          boughtYear: ownCar.year || S.year, boughtMonth: S.month, manufYear: ownCar.manufYear || ownCar.year || S.year,
          country: carCountry, valueLocal: Math.round(Number(ownCar.price)), nativeValue: Math.round(Number(ownCar.price)),
          monthlyUpkeep: 0, condition: 80, ownAssetCarried: true
        });
      }
      recordJournal(nextS, `The ${ownCar.name || 'car'} ${child.firstName} already owned, worth ${formatMoney(Math.round(Number(ownCar.price)), carCountry)} (modelled), carries over. It was never part of the estate shares.`, 'milestone');
    }
    if ((child.assets?.home?.estate || child.assets?.car?.estate)) {
      recordJournal(nextS, `A home or car on ${child.firstName}'s record is flagged as part of the family estate, not ${child.gender === 'f' ? 'hers' : 'his'} own, so it does not carry over here; the family estate settlement deals with it.`, 'milestone');
    }
  }

  /* Weak24-D: the kept family home lands as a property, its equity
     already taken out of the cash share above. A buyout shortfall is
     a 0% estate loan over 24 months (modelled), the same shape as a
     named company's estate charge; the other heirs' shares were paid
     in full, so the estate total is unchanged. Any instalment still
     on the home carries with it, named in the quote. */
  if (keepQuote) {
    const src = (S.housing.properties || []).find(x => x.id === keepQuote.propertyId);
    if (src && !nextS.housing.properties.some(x => x.id === src.id)) {
      const prop = structuredClone(src);
      prop.valueInPlayerMoney = Math.round(convertCurrency(Number(prop.nativeValue) || 0, prop.country || S.country, nextS.country, S.year));
      prop.rentedOut = false; prop.coOwners = []; prop.ownershipSharePct = 100;
      prop.inheritedFrom = ancestorId; prop.keptFamilyHome = true;
      nextS.housing.properties.push(prop);
      if ((prop.country || S.country) === nextS.country && child.age >= 18) {
        nextS.housing.mode = 'owned'; nextS.housing.currentHomeId = prop.id;
        nextS.housing.currentHomeName = prop.name || keepQuote.name; nextS.housing.monthlyRent = 0;
      }
    }
    if (keepQuote.buyout > 0) {
      const buyoutDest = Math.round(convertCurrency(keepQuote.buyout, S.country, nextS.country, S.year));
      nextS.money.loans.push({ id: `estate_home_buyout_${S.year}`, label: `Estate buyout: ${keepQuote.name}`, balance: buyoutDest, monthlyPayment: Math.max(1, Math.ceil(buyoutDest / 24)), annualRate: 0, remainingMonths: 24, country: nextS.country, purpose: 'estate_home_buyout' });
    }
    recordJournal(nextS, `You kept ${keepQuote.name}, the family home, instead of its sale price. Its equity of ${formatMoney(keepQuote.equity, S.country)} (modelled) was set against your cash share of ${formatMoney(keepQuote.share, S.country)}: ${keepQuote.cashAfter > 0 ? `${formatMoney(keepQuote.cashAfter, S.country)} of the share still arrives in cash` : 'no cash share remains'}${keepQuote.buyout > 0 ? `, and the ${formatMoney(keepQuote.buyout, S.country)} shortfall is owed to the estate for the other heirs' shares, at 0% over 24 months (modelled)` : ''}. The other heirs, charity and tax are unchanged, so the estate divides to the same total.${keepQuote.instalmentRemaining > 0 ? ` Instalments of ${formatMoney(keepQuote.instalmentRemaining, S.country)} still owing on the home carry with it.` : ''}`, 'inheritance');
  }

  /* v721 A RETIRED HEIR ARRIVES RETIRED. An NPC child who had already stopped work came across with
     career.retired still false, so the header chip read "Seeking Next Step", the pension card offered
     a live Retire button and the job board read as a man still looking for work at 65, 70, 80. The
     fields are the ones retireFromCareer writes, taken from the child's own pension income. */
  const childRetired = !!(child.career?.retired
    || /^retired$/i.test(String(child.career?.title || ''))
    || (Number(child.career?.retiredYear) && !child.career?.job));
  if (childRetired) {
    const pension = Math.max(0, Number(child.career?.monthlyPension || child.career?.statePensionMonthly || child.career?.monthlyIncomeNative || 0));
    nextS.career.employed = false;
    nextS.career.job = null;
    nextS.career.retired = true;
    nextS.career.retirementCountry = child.career?.retirementCountry || child.residenceCountry || S.country;
    nextS.career.monthlyPension = pension;
    nextS.career.statePensionMonthly = Math.max(0, Number(child.career?.statePensionMonthly || pension));
    nextS.career.pensionIndexedYear = Number(child.career?.pensionIndexedYear) || Number(child.career?.retiredYear) || S.year;
    if (Number(child.career?.retiredYear)) nextS.career.retiredYear = Number(child.career.retiredYear);
    recordJournal(nextS, pension > 0
      ? `He was already retired, on a pension of ${formatMoney(pension, nextS.country)} a month, and it carries on.`
      : `He was already retired, and that does not change because the life is now yours.`, 'milestone');
  }

  /* v2.11 W4 — deliver the inherited businesses: one whose heir IS this
     child moves into their career.businesses with a journal line, so the
     heir actually runs it; any other heir is journalled so the child is
     told what happened; estate-sale businesses are journalled too. */
  for(const entry of estate.named)entry.namedGift=entry.biz.heirId===childId||S.willPlan?.primaryHeirId===childId;
  deliverInheritedBusinesses(nextS, bizDeath, childId, S.player.gender);
  for(const b of nextS.career.businesses||[])remapInheritedCompany(b,remap);
  for(const p of Object.values(nextS.people))for(const b of p.ownedBusinesses||[])remapInheritedCompany(b,remap);
  nextS.estateSettlement=structuredClone(S.estateSettlement);
  nextS.companyTrusts=structuredClone(S.companyTrusts||[]);for(const entry of estate.named)if(entry.trust){const t=structuredClone(entry.trust);t.estateDebt=Math.round(convertCurrency(entry.charge,S.country,t.currency,S.year));nextS.companyTrusts.push(t);}for(const t of nextS.companyTrusts){t.trusteeId=remap(t.trusteeId);for(const x of t.beneficiaries)x.personId=remap(x.personId);remapInheritedCompany(t.company,remap);}

  /* The deferred mahr is a debt, paid to her before the shares and marked
     paid, so a second settlement of the same life finds nothing owed. */
  if (settlement.mahr && settlement.mahr.owed > 0) {
    const widow = nextS.people[remap(settlement.mahr.wifeId)];
    if (widow) {
      widow.career ??= {};
      widow.career.savingsLocal = (widow.career.savingsLocal || 0)
        + convertCurrency(settlement.mahr.owed, S.country, widow.residenceCountry || nextS.country, S.year);
    }
    const couple = (S.marriage?.couples || []).find(c => c.id === settlement.mahr.coupleId);
    if (couple) couple.money.mahrDeferredPaid = Math.min(couple.money.mahrDeferred, (couple.money.mahrDeferredPaid || 0) + settlement.mahr.owed);
  }

  /* Each heir's own line, credited once. The continuing child's share arrives
     as inheritedCash on the new life; everyone else is credited in their own
     currency, by the share the settlement gave them and by no other rule. */
  if (lifePay?.beneficiaryId && lifePay.beneficiaryId !== childId) {
    const ben = nextS.people[remap(lifePay.beneficiaryId)];
    if (ben) {
      ben.career ??= {};
      ben.career.savingsLocal = (ben.career.savingsLocal || 0)
        + convertCurrency(lifePay.amount, S.country, ben.residenceCountry || nextS.country, S.year);
      recordJournal(nextS, `Life insurance (modelled) paid ${formatMoney(lifePay.amount, S.country)} to ${lifePay.beneficiaryName}, the named beneficiary, outside the estate shares.`, 'money');
    }
  }
  if (childLifeShare > 0)
    recordJournal(nextS, `Life insurance (modelled) paid ${formatMoney(childLifeShare, S.country)} to you as the named beneficiary, outside the estate shares.`, 'money');
  if (disPay?.beneficiaryId && disPay.beneficiaryId !== childId) {
    const ben = nextS.people[remap(disPay.beneficiaryId)];
    if (ben) {
      ben.career ??= {};
      ben.career.savingsLocal = (ben.career.savingsLocal || 0)
        + convertCurrency(disPay.amount, S.country, ben.residenceCountry || nextS.country, S.year);
      recordJournal(nextS, `Death in service (modelled) paid ${formatMoney(disPay.amount, S.country)} to ${disPay.beneficiaryName}, outside the estate shares.`, 'money');
    }
  }
  if (childDisShare > 0)
    recordJournal(nextS, `Death in service (modelled) paid ${formatMoney(childDisShare, S.country)} to you, outside the estate shares.`, 'money');
  for (const line of settlementLines) {
    if (!line || line.id === childId) continue;
    const owner = nextS.people[remap(line.id)];
    if (!owner) continue;
    owner.career ??= {};
    owner.career.savingsLocal = (owner.career.savingsLocal || 0)
      + convertCurrency(line.amount, S.country, owner.residenceCountry || nextS.country, S.year);
    /* v721 WHO HOLDS A MINOR'S SHARE. The game has no trustee and no guardian model, so the share
       sits in the child's own savings from the day of the death. That is now recorded on the child
       and written down once, instead of being a silent deposit. */
    if ((Number(owner.age) || 0) < 18) {
      owner.career.estateHeldFrom = { fromId: 'player', year: S.year, untilAge: 18 };
      const whose = owner.gender === 'f' ? 'hers' : 'his';
      recordJournal(nextS, `${owner.fullName || owner.firstName}'s share of the estate, ${formatMoney(line.amount, S.country)}, is ${whose} and sits in ${whose === 'hers' ? 'her' : 'his'} own savings. Nobody holds it for ${whose === 'hers' ? 'her' : 'him'}: there is no trustee, so it stays there until ${owner.firstName} is 18.`, 'money');
    }
  }

  for(const entry of estate.named){
    if(entry.trust)continue;
    const charge=Math.round(convertCurrency(entry.charge,S.country,entry.heir.id===childId?nextS.country:entry.heir.residenceCountry||S.country,S.year));
    if(entry.heir.id===childId){registerEstateReview(nextS,entry.biz,entry,{country:S.country,tax:estate.tax,charity:estate.charity,explicit:entry.namedGift,claimantId:livingKids.find(p=>p.id!==childId&&(p.rel?.trust??50)<40)?.id||null});const paid=Math.min(nextS.money.cash,charge);if(paid)walletMove(nextS,-paid,'Inherited company estate charge','inheritance');const left=charge-paid;if(left>0)nextS.money.loans.push({id:`estate_${entry.biz.id}_${S.year}`,label:`Estate charge: ${entry.biz.name}`,balance:left,monthlyPayment:Math.max(1,Math.ceil(left/24)),annualRate:0,remainingMonths:24,country:nextS.country,purpose:'estate_charge',estateCompanyId:entry.biz.id});}
    else{const owner=nextS.people[entry.heir.id];if(owner){owner.career??={};const paid=Math.min(Math.max(0,owner.career.savingsLocal||0),charge);owner.career.savingsLocal=(owner.career.savingsLocal||0)-paid;owner.estateDebtLocal=(owner.estateDebtLocal||0)+charge-paid;}}
  }
  // A minor owns their inherited stake but cannot work it or draw operating profit.
  for(const b of nextS.career.businesses||[])if(child.age<18)b.estateTrust={untilAge:18,paused:true};
  // Existing NPC companies belong to the continuing child too, not to a discarded person record.
  for(const old of child.ownedBusinesses||[]){if(!(nextS.career.businesses||[]).some(b=>b.id===old.id)){const b=structuredClone(old);convertBusinessFiguresInPlace(nextS,b,nextS.country);b.heirId=null;remapInheritedCompany(b,remap);nextS.career.businesses.push(b);}}
  for(const b of nextS.career.businesses){const held=(b.familyCoOwners||[]).filter(c=>c.personId==='player').reduce((n,c)=>n+c.equityPercent,0);b.equityOwned=(b.equityOwned??100)+held;b.familyCoOwners=(b.familyCoOwners||[]).filter(c=>c.personId!=='player');b.staff=(b.staff||[]).filter(e=>e.personId!=='player');if(b.manager?.personId==='player')b.manager=null;if(child.age<18)b.estateTrust={untilAge:18,paused:true};}
  if(nextS.career.businesses.length)nextS.career.business=nextS.career.businesses[0];
  if(child.career?.businessEmployeeId&&nextS.career.businesses.some(b=>b.id===child.career.businessEmployeeId)){nextS.career.employed=false;nextS.career.job=null;}

  for(const biz of nextS.career.businesses||[])if(biz.heirId===childId||biz.heirId==='player')biz.heirId=null;

  /* Prior work and education carry, even when the heir is between jobs:
     a 53-year-old does not start again as a school leaver. */
  if (child.career) {
    if (Array.isArray(child.career.history)) nextS.career.history = structuredClone(child.career.history);
    if (Array.isArray(child.career.jobHistory)) nextS.career.jobHistory = structuredClone(child.career.jobHistory);
    if (Number(child.career.yearsExperience) > 0) nextS.career.yearsExperience = Number(child.career.yearsExperience);
    if (!nextS.career.employed && !childRetired && (child.career.title || child.career.job?.title)) {
      nextS.career.lastJobTitle = child.career.title || child.career.job.title;
      nextS.career.history = nextS.career.history?.length ? nextS.career.history
        : [{ title: nextS.career.lastJobTitle, employer: child.career.employer || child.career.job?.employer || null, untilYear: S.year }];
    }
  }
  /* The previous generations' journals stay readable, labelled.
     Weak23-B: generation 3 used to replace generation 1's journal
     with generation 2's, so the first life vanished from the record
     the moment the dynasty reached its third life. Both ride now,
     newest first, capped at the same 200 entries. */
  nextS.previousGenerationJournal = [
    ...(S.journal || []).map(j => ({ ...j, generation: S.generation || 1, previousGeneration: true, ofName: S.player.fullName })),
    ...(S.previousGenerationJournal || [])
  ].slice(0, 200);
  const saleLines = (record.settlement?.estate?.parts || []).filter(x => /home|car|land|business|company|stake|sale of/i.test(x.label) && x.amount > 0
    && !(keepQuote && x.label === 'the sale of ' + keepQuote.name)); /* Weak24-D: a kept home was not sold */
  for (const x of saleLines) recordJournal(nextS, `From ${S.player.fullName}'s estate: ${x.label} was sold into the estate for ${formatMoney(x.amount, S.country)} before the shares were paid. It does not pass to you as a thing; your share is the cash.`, 'inheritance');
  /* Weak23-B: property and cars were journalled, but investments,
     certificates, gold and collectibles silently became cash. Every
     non-cash asset on the estate record is named at its recorded
     amount, modelled as converted into estate cash before the shares. */
  const convertedLines = (record.settlement?.estate?.parts || [])
    .filter(x => x.amount > 0 && /^(certificates|investments|gold|collectibles|rental contract deposit held|money people owe you|blocked account)/i.test(x.label));
  for (const x of convertedLines) recordJournal(nextS, `From ${S.player.fullName}'s estate: ${x.label} (${formatMoney(x.amount, S.country)}) was converted into estate cash before the shares were paid, modelled. It does not pass to you as a holding; your share is the cash.`, 'inheritance');
  /* Debts are the estate's, paid from it before the shares; a shortfall
     does not become the heir's personal loan. Modelled, not legal
     advice — the amounts are the estate record's own. */
  if ((record.estateDebts || 0) > 0) {
    recordJournal(nextS, record.netEstate > 0
      ? `${S.player.fullName}'s debts of ${formatMoney(record.estateDebts, S.country)} were paid from the estate before the shares were divided, modelled. No part of that debt becomes a loan in your name; a named company's estate charge, where one exists, is the only estate debt that follows its heir.`
      : `${S.player.fullName}'s debts of ${formatMoney(record.estateDebts, S.country)} were larger than the estate, so there was nothing to divide, modelled. The shortfall does not become a loan in your name.`, 'inheritance');
  }
  if (child.age < 18 && childEstateCash > 0) {
    recordJournal(nextS, `Your share of the estate, ${formatMoney(childEstateCash, S.country)}, is in your cash now. Nobody holds it for you: there is no trustee, modelled, so it stays yours until you are 18 and after.`, 'money');
  }
  const prevScore = computeLiveLegacyScore(S);
  const newReasons = legacyScoreReasons(nextS).filter(r => r.points > 0).map(r => `${r.text} (+${r.points})`).join('; ');
  /* Weak23-B: goals and legacy reset truth. The goals list is a fresh
     starter list scored against the record the heir already carries,
     so a married working heir can open at five of five — those goals
     were met before this life began, not finished inside it. The
     ambition is the previous generation's, carried and named; the
     will is the heir's own record or a fresh one, never the parent's. */
  recordJournal(nextS, `Milestones and Legacy: ${S.player.fullName} finished with a Legacy Score of ${prevScore}/100 and ${completedGoalCount(S)} of ${(S.goals || []).length} life goals finished. The score now scores the life you are living, so it starts again from your own record${newReasons ? `: ${newReasons}` : ''}. The goals list is a fresh starter list scored on the record you already carry, so any goal already met was met before this life began. The ambition carried over is the previous generation's (${nextS.ambition}); the will on record is ${child.willPlan ? 'your own, carried over' : 'a fresh one, not your parent\'s'}. The finished life stays in the dynasty history and its journal stays readable as the previous generation.`, 'milestone');
  if (child.age >= 18 && (child.career?.title || nextS.education.degrees.length)) {
    recordJournal(nextS, `You carry your own record with you: ${[child.career?.title ? `work as ${child.career.title}` : '', nextS.education.degrees.length ? `a degree (${nextS.education.degrees.map(d => d.name || d.title || d).join(', ')})` : ''].filter(Boolean).join(' and ')}.`, 'milestone');
  }
  recordJournal(
    nextS,
    `Generation ${nextS.generation} begins: Continuing the ${child.familyName} family legacy as ${child.fullName} (age ${child.age}) in ${nextS.city}, ${getCountry(nextS.country).name} with ${formatMoney(childCashInDest, nextS.country)} inherited.`,
    'milestone'
  );
  return nextS;
}

/* ============================================================================
   2. CURATED, HUMAN-AUTHORED SCENE DIRECTOR (ZERO AI SLOP, COOLDOWN GUARDED)
   ========================================================================== */

export function pickCuratedLifeScene(S, restoreBaseId=null) {
  if (!S || (S.activeScene&&!restoreBaseId)) return null;
  const age = S.player.age;
  const cObj = getCountry(S.country);
  const seen = S.sceneCounts || {};
  const candidates = [];
  let restoreBuilder=null;

  function addOnce(baseId, builder) {
    if(restoreBaseId&&baseId!==restoreBaseId)return;
    if (!restoreBaseId&&(seen[baseId] || 0) >= 1) return;
    const build=() => {
      const buildRng=S.rngState;
      const sc = builder();
      if (sc) {
        sc.baseId = baseId;
        sc.curatedBuildRngState=buildRng;
        sc.maxPerLife = 1;
      }
      return sc;
    };
    build.baseId=baseId;
    if(restoreBaseId)restoreBuilder=build;else candidates.push(build);
  }

  const friend = S.relations.friendIds.map(id => S.people[id]).find(p => p && p.alive);
  const dad = S.relations.fatherId ? S.people[S.relations.fatherId] : null;
  const mom = S.relations.motherId ? S.people[S.relations.motherId] : null;
  const sib = S.relations.siblingIds.map(id => S.people[id]).find(p => p && p.alive);
  const spouse = S.relations.spouseIds.map(id => S.people[id]).find(p => p && p.alive);
  const child = S.relations.childIds.map(id => S.people[id]).find(p => p && p.alive && p.age >= 6 && p.age <= 17 && (p.residenceCountry || S.country) === S.country);

  /* ---- CHILDHOOD SCENES (Ages 7–17 — Zero adult money/debt leaks!) ---- */
  if (age >= 7 && age <= 17) {
    if (friend) {
      addOnce('ch_cheat', () => ({
        key: 'ch_cheat',
        category: 'career',
        speakerId: friend.id,
        title: 'Whispered Answers in the Exam Hall',
        text: `Halfway through a tough math paper at ${S.education.schoolName || 'school'}, ${friend.firstName} taps a shoe twice and gestures helplessly toward question four while the exam watcher turns away.`,
        choices: [
          {
            label: `Angle your sheet slightly to help ${friend.firstName} (Risk getting caught)`,
            effect: (st) => {
              if (chance(st, 0.30)) {
                st.education.academicSkill = clamp(st.education.academicSkill - 4);
                rememberDeed(st, friend, 'supported_crisis', 'Took heat together in an exam.', { affection: 10, trust: 8 });
                recordJournal(st, `The exam watcher caught you signaling ${friend.firstName} and docked your paper, though ${friend.firstName} never forgot your loyalty.`, 'career');
              } else {
                rememberDeed(st, friend, 'supported_crisis', 'Saved them on a brutal math paper.', { affection: 12, trust: 10 });
                recordJournal(st, `You quietly helped ${friend.firstName} scrape through question four without getting caught.`, 'relationship');
              }
            }
          },
          {
            label: 'Keep your eyes on your own paper and tutor them after class',
            effect: (st) => {
              st.education.academicSkill = clamp(st.education.academicSkill + 3);
              friend.rel.respect = clamp(friend.rel.respect + 5);
              recordJournal(st, `You stayed focused during the exam, then spent two hours walking ${friend.firstName} through the equations afterward.`, 'career');
            }
          },
          { label: `Whisper only the method, not the answer (smaller risk)`, effect: (st) => { if (chance(st, 0.15)) { st.education.academicSkill = clamp(st.education.academicSkill - 3); rememberDeed(st, friend, 'supported_crisis', 'Risked a whisper in the exam hall.', { affection: 8, trust: 7 }); recordJournal(st, `The exam watcher heard your whisper to ${friend.firstName} and docked your paper, though ${friend.firstName} never forgot you tried.`, 'career'); } else { st.player.vitals.smarts = clamp(st.player.vitals.smarts + 2); rememberDeed(st, friend, 'supported_crisis', 'Whispered the method, not the answer.', { affection: 9, trust: 8 }); recordJournal(st, `You whispered only the method to ${friend.firstName}, not the answer, and they worked question four out themselves.`, 'relationship'); } st.player.vitals.stress = clamp(st.player.vitals.stress + 3); } },
        ]
      }));

      addOnce('ch_stand_up_bully', () => ({
        key: 'ch_stand_up_bully',
        category: 'relationship',
        speakerId: friend.id,
        title: 'Cornered Behind the School Courtyard',
        text: `Two older students corner ${friend.firstName} after the final bell, mocking their clothes and knocking their schoolbag onto the pavement.`,
        choices: [
          {
            label: `Step right in beside ${friend.firstName} and stand your ground`,
            effect: (st) => {
              st.player.vitals.health = clamp(st.player.vitals.health - 3);
              rememberDeed(st, friend, 'supported_crisis', 'Stood shoulder to shoulder against school bullies.', { affection: 18, trust: 16, respect: 15 });
              recordJournal(st, `You took a bruised lip standing up for ${friend.firstName}, forging a lifelong bond.`, 'relationship');
            }
          },
          {
            label: 'Fetch the duty teacher before fists fly',
            effect: (st) => {
              rememberDeed(st, friend, 'supported_crisis', 'Got help before a courtyard fight.', { affection: 7, trust: 8 });
              recordJournal(st, `You brought the duty teacher over in seconds, breaking up the confrontation cleanly.`, 'relationship');
            }
          },
          { label: `Stand beside ${friend.firstName} and shout for help without swinging`, effect: (st) => { st.player.vitals.health = clamp(st.player.vitals.health - 1); st.player.vitals.stress = clamp(st.player.vitals.stress + 3); rememberDeed(st, friend, 'supported_crisis', 'Stood beside them and shouted for help.', { affection: 12, trust: 12, respect: 10 }); recordJournal(st, `You stood beside ${friend.firstName} and shouted for help until the older students backed off; no fists, and no running either.`, 'relationship'); } },
        ]
      }));
    }

    if (dad && dad.alive) {
      addOnce('ch_holiday_gift', () => {
        const holidayWord = ['egy', 'sau', 'uae'].includes(S.country) ? 'Eid Eidiya' : 'holiday gift';
        const giftPocket = eraLocalCost(cObj.monthlyBasket2026.phoneInternet * 0.8, S.country, S.year);
        return {
          key: 'ch_holiday_gift',
          category: 'life',
          speakerId: dad.id,
          title: 'Crisp Notes on Holiday Morning',
          text: `After family breakfast, ${dad.firstName} presses crisp ${holidayWord} banknotes (${formatMoney(giftPocket, S.country)}) into your palm with a grin: "Spend it wisely, or don’t come crying to me later!"`,
          choices: [
            {
              label: `Tuck ${formatMoney(giftPocket, S.country)} away into your savings tin`,
              effect: (st) => {
                walletMove(st, giftPocket, `Saved ${holidayWord} cash`, 'family');
                rememberDeed(st, dad, 'proud_moment', 'Showed discipline saving holiday money.', { respect: 6 });
                recordJournal(st, `You tucked your ${formatMoney(giftPocket, st.country)} ${holidayWord} straight into savings.`, 'money');
              }
            },
            {
              label: 'Spend it all with friends on games & street treats',
              effect: (st) => {
                st.player.vitals.happiness = clamp(st.player.vitals.happiness + 9);
                if (friend) friend.rel.affection = clamp(friend.rel.affection + 6);
                recordJournal(st, `You spent your entire ${holidayWord} in one glorious afternoon out with friends.`, 'life');
              }
            },
            { label: 'Save half, spend half with friends', effect: (st) => { walletMove(st, Math.round(giftPocket / 2), `Saved half the ${holidayWord} cash`, 'family'); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 5); if (friend) friend.rel.affection = clamp(friend.rel.affection + 4); rememberDeed(st, dad, 'proud_moment', 'Saved half the holiday money, spent half.', { respect: 4 }); recordJournal(st, `You saved half your ${holidayWord} and spent the other half with friends; both halves felt well used.`, 'money'); } },
          ]
        };
      });
    }

    addOnce('ch_window', () => ({
      key: 'ch_window',
      category: 'life',
      title: 'Shattered Glass Downstairs',
      text: `Your afternoon street kickabout goes silent as the ball hooks hard and shatters the ground-floor neighbour’s balcony pane. Everyone scatters except you.`,
      choices: [
        {
          label: 'Ring the neighbour’s bell and own up to it honestly',
          effect: (st) => {
            if (dad && dad.alive) rememberDeed(st, dad, 'proud_moment', 'Owned up honestly to a broken window.', { trust: 10, respect: 8 });
            recordJournal(st, `You rang the bell and admitted breaking the window. You lost weekend privileges, but earned real respect at home.`, 'life');
          }
        },
        {
          label: 'Bolt around the corner with the other kids',
          effect: (st) => {
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3);
            recordJournal(st, `You sprinted two blocks with pounding lungs and avoided the neighbour’s wrath.`, 'life');
          }
        },
        { label: 'Leave a note with your name, tell your parents first', effect: (st) => { st.values.integrity = clamp(st.values.integrity + 5); st.player.vitals.stress = clamp(st.player.vitals.stress + 3); st.player.vitals.happiness = clamp(st.player.vitals.happiness - 1); if (dad && dad.alive) rememberDeed(st, dad, 'proud_moment', 'Left a note and told his parents about the broken window.', { trust: 6, respect: 5 }); recordJournal(st, `You left a note with your name on the neighbour’s door and told your parents before anyone came asking.`, 'life'); } },
      ]
    }));

    if (age >= 13 && mom && mom.alive) {
      addOnce('ch_kitchen_talk', () => {
        const affluent = ['upper_middle', 'wealthy', 'very_wealthy'].includes(S.familyTier);
        return {
          key: 'ch_kitchen_talk',
          category: 'family',
          speakerId: mom.id,
          title: 'Late-Night Tea in the Kitchen',
          text: affluent
            ? `Unable to sleep before midterms, you find ${mom.firstName} awake in the kitchen with a pot of mint tea. She sets a cup in front of you and asks whether you want to follow the family’s established path or carve out a name entirely your own.`
            : `Unable to sleep before midterms, you find ${mom.firstName} awake at the kitchen table sorting household receipts. She pours you mint tea and asks what kind of adult life you actually dream of.`,
          choices: [
            {
              label: affluent
                ? '"I’ll earn my own qualifications from the ground up so nobody says I coasted on our family name"'
                : '"I want to build something lasting so this family never worries about money again"',
              effect: (st) => {
                st.player.vitals.smarts = clamp(st.player.vitals.smarts + 2);
                rememberDeed(st, mom, 'proud_moment', 'Shared mature ambition over late-night tea.', { affection: 10, respect: 8 });
                recordJournal(st, `Over midnight tea with ${mom.firstName}, you resolved to earn real respect through your own discipline.`, 'family');
              }
            },
            {
              label: '"I want to see the world beyond this city and live on my own terms"',
              effect: (st) => {
                st.player.vitals.happiness = clamp(st.player.vitals.happiness + 5);
                rememberDeed(st, mom, 'visited', 'Shared honest dreams of seeing the world.', { affection: 8 });
                recordJournal(st, `${mom.firstName} smiled wistfully over tea as you talked about crossing borders one day.`, 'family');
              }
            },
            { label: '"I do not know yet, and I am tired of pretending I do"', effect: (st) => { st.player.vitals.happiness = clamp(st.player.vitals.happiness + 2); st.player.vitals.stress = clamp(st.player.vitals.stress - 2); rememberDeed(st, mom, 'visited', 'Admitted honestly they did not know yet.', { affection: 9, trust: 8 }); recordJournal(st, `Over late-night tea you told ${mom.firstName} the truth: you did not know yet, and you were tired of pretending you did.`, 'family'); } },
          ]
        };
      });
    }
  }

  /* ---- UNIVERSITY SCENES (Strictly matched to Major & Year in Program!) ---- */
  if (S.education.university) {
    const u = S.education.university;
    const isClinical = ['medicine', 'dentistry', 'nursing', 'pharmacy', 'veterinary', 'physiotherapy'].includes(u.majorId);

    if (!isClinical && u.yearInProgram >= u.totalYears) {
      addOnce('uni_capstone', () => ({
        key: 'uni_capstone',
        category: 'career',
        title: 'Final-Year Graduation Project Defence',
        text: `Two teammates on your final-year ${u.majorLabel} graduation project at ${u.name} vanish the week before defence, leaving half the deliverables unfinished.`,
        choices: [
          {
            label: 'Pull three all-nighters, finish their modules & face the jury defence',
            effect: (st) => {
              st.player.vitals.smarts = clamp(st.player.vitals.smarts + 5);
              st.player.vitals.stress = clamp(st.player.vitals.stress + 12);
              recordJournal(st, `You carried the final-year graduation project on your back and earned distinction from the external jury.`, 'career');
            }
          },
          {
            label: 'Present your documented individual work cleanly so the panel grades each member fairly',
            effect: (st) => {
              st.player.vitals.smarts = clamp(st.player.vitals.smarts + 3);
              recordJournal(st, `You presented your rigorous individual work to the faculty jury and graduated with strong marks.`, 'career');
            }
          },
          { label: 'Tell the supervisor the truth and ask for a fair split of marks', effect: (st) => { st.player.vitals.smarts = clamp(st.player.vitals.smarts + 3); st.player.vitals.stress = clamp(st.player.vitals.stress + 5); st.values.integrity = clamp(st.values.integrity + 4); st.reputation = clamp(st.reputation + 3); recordJournal(st, `You told your supervisor the truth about the vanished teammates and asked for a fair split of marks; the jury graded what each person had actually done.`, 'career'); } },
        ]
      }));
    }

    if (isClinical && u.yearInProgram >= Math.max(3, u.totalYears - 2)) {
      addOnce('uni_clinical_imtiyaz', () => ({
        key: 'uni_clinical_imtiyaz',
        category: 'career',
        title: '3 A.M. Teaching Hospital Ward Rotation',
        text: `During an exhausting night rotation at ${u.name}’s teaching hospital, a patient’s vitals drop subtly before the senior resident notices.`,
        choices: [
          {
            label: 'Flag the chart findings immediately and assist the senior resident calmly',
            effect: (st) => {
              st.player.vitals.smarts = clamp(st.player.vitals.smarts + 5);
              st.player.vitals.stress = clamp(st.player.vitals.stress + 6);
              recordJournal(st, `Your sharp 3 a.m. bedside catch earned commendation from the attending consultant on rounds.`, 'career');
            }
          },
          {
            label: 'Stick strictly to student observation protocol and pace your energy',
            effect: (st) => {
              st.player.vitals.smarts = clamp(st.player.vitals.smarts + 2);
              recordJournal(st, `You logged your clinical rotation hours steadily without overstepping protocol.`, 'career');
            }
          },
          { label: 'Stay past your shift and watch the patient yourself', effect: (st) => { st.player.vitals.smarts = clamp(st.player.vitals.smarts + 4); st.player.vitals.stress = clamp(st.player.vitals.stress + 8); st.player.vitals.health = clamp(st.player.vitals.health - 2); recordJournal(st, `You stayed past your shift watching the patient yourself until the senior resident took over; exhausting, and the right call.`, 'career'); } },
        ]
      }));
    }
  }

  /* ---- ADULTHOOD SCENES (Ages 19+, each fires AT MOST ONCE per lifetime!) ---- */
  if (age >= 19) {
    if (S.career.employed && S.career.job) {
      const boss = S.career.job.bossId ? S.people[S.career.job.bossId] : null;
      if (boss && boss.alive) {
        addOnce('ad_boss_credit', () => ({
          key: 'ad_boss_credit',
          category: 'career',
          speakerId: boss.id,
          title: `Your Work, ${boss.firstName}’s Name on the Slide`,
          text: `In the quarterly review at ${S.career.job.employer}, ${boss.fullName} presents the turnaround plan you stayed late building. Without mentioning your name once to senior leadership.`,
          choices: [
            {
              label: 'Answer the director’s Q&A effortlessly with details only the author knows',
              effect: (st) => {
                if (st.career.job) {
                  st.career.job.performance = clamp(st.career.job.performance + 12);
                  st.career.job.monthlyGross = Math.round(st.career.job.monthlyGross * 1.08);
                }
                boss.rel.respect = clamp(boss.rel.respect + 10);
                recordJournal(st, `You fielded senior leadership’s hardest questions on the spot, winning an immediate 8% merit bump.`, 'career');
              }
            },
            {
              label: `Let ${boss.firstName} shine publicly, then trade the favor privately`,
              effect: (st) => {
                rememberDeed(st, boss, 'supported_crisis', 'Protected their ego in front of leadership.', { trust: 15, affection: 10 });
                if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 7);
                recordJournal(st, `You protected ${boss.firstName}’s ego in the boardroom and earned strong political cover.`, 'career');
              }
            },
            {
              label: `Call ${boss.firstName} out sharply in the room`,
              effect: (st) => {
                boss.rel.resentment = clamp(boss.rel.resentment + 28);
                recordJournal(st, `You called out ${boss.firstName} in front of senior leadership. Nobody forgot the tension.`, 'career');
              }
            }
          ]
        }));
      }

      addOnce('ad_kickback', () => {
        const envelope = Math.round(S.career.job.monthlyGross * 2.2);
        return {
          key: 'ad_kickback',
          category: 'career',
          title: 'An Unmarked Envelope Over Coffee',
          text: `A supplier bidding on a contract at ${S.career.job.employer} slides an envelope (${formatMoney(envelope, S.country)}) across the café table: "Just make sure our bid lands on top."`,
          choices: [
            {
              label: 'Refuse firmly and score every bid strictly on merit',
              effect: (st) => {
                if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 8);
                st.player.vitals.stress = clamp(st.player.vitals.stress - 4);
                recordJournal(st, `You pushed the ${formatMoney(envelope, st.country)} bribe back across the table and kept your reputation spotless.`, 'career');
              }
            },
            {
              label: `Pocket ${formatMoney(envelope, S.country)} quietly (Audit & firing risk!)`,
              effect: (st) => {
                if (chance(st, 0.34)) {
                  const emp = st.career.job?.employer || 'your employer';
                  st.career.employed = false;
                  st.career.job = null;
                  /* Weak23-D: the kickback conviction goes on the same
                     record as a court conviction, with a spent date,
                     instead of a bare flag that barred visas for life. */
                  recordConviction(st, { charge: 'a vendor kickback', crimeId: 'fraud',
                    months: 0, fine: 0, financial: true });
                  st.player.vitals.happiness = clamp(st.player.vitals.happiness - 20);
                  recordJournal(st, `Internal audit uncovered the vendor kickback at ${emp}, terminated for cause with a following the rules record!`, 'career');
                } else {
                  walletMove(st, envelope, 'Undisclosed vendor commission', 'money');
                  st.player.vitals.stress = clamp(st.player.vitals.stress + 10);
                  recordJournal(st, `You pocketed ${formatMoney(envelope, st.country)} off the books, though every audit memo made your stomach drop.`, 'money');
                }
              }
            },
            { label: 'Report the supplier to compliance, envelope unopened', effect: (st) => { if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 6); st.values.integrity = clamp(st.values.integrity + 8); st.reputation = clamp(st.reputation + 6); st.player.vitals.stress = clamp(st.player.vitals.stress + 5); recordJournal(st, `You reported the supplier to compliance with the ${formatMoney(envelope, st.country)} envelope unopened; the contract was scored on merit, and people noticed.`, 'career'); } },
          ]
        };
      });

      addOnce('ad_headhunter_poach', () => {
        const curGross = S.career.job.monthlyGross;
        const rivalGross = Math.round(curGross * 1.24);
        return {
          key: 'ad_headhunter_poach',
          category: 'career',
          title: 'Quiet Rival Poaching Call',
          text: `A rival firm in your city quietly approaches you with a 24% jump (${formatMoney(rivalGross, S.country)}/mo), provided you move before next month’s product launch.`,
          choices: [
            {
              label: `Jump to the rival for ${formatMoney(rivalGross, S.country)}/mo`,
              available: () => !(S.country === 'sau' && S.legal.residency.sponsorArchetype === 'strict'),
              effect: (st) => {
                if (st.career.job) {
                  st.career.job.employer = `${st.city} Premier Group`;
                  st.career.job.monthlyGross = rivalGross;
                }
                recordJournal(st, `Accepted a poaching offer across ${st.city}, lifting your monthly salary to ${formatMoney(rivalGross, st.country)}.`, 'career');
              }
            },
            {
              label: 'Use the offer calmly to negotiate a counter-offer where you are',
              effect: (st) => {
                if (st.career.job) st.career.job.monthlyGross = Math.round(curGross * 1.14);
                recordJournal(st, `You used the rival offer to get a 14% pay rise where you are.`, 'career');
              }
            },
            { label: 'Decline for now, keep the door open for next year', effect: (st) => { if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 3); st.reputation = clamp(st.reputation + 2); st.player.vitals.stress = clamp(st.player.vitals.stress - 2); recordJournal(st, `You declined the rival’s ${formatMoney(rivalGross, st.country)}/mo offer for now and kept the door open for next year.`, 'career'); } },
          ]
        };
      });
    }

    const gPrice = goldPricePerGram(S.country, S.year, 21);
    const tenGramsCost = Math.round(gPrice * 10);
    if (S.money.cash >= tenGramsCost * 1.5) {
      addOnce('ad_gold_hedge', () => ({
        key: 'ad_gold_hedge',
        category: 'money',
        title: 'Everyone Is Talking About Prices & Gold',
        text: `Grocery bills and property prices keep climbing across your city. Over dinner, everyone argues whether leaving cash idle is foolish when 10g of 21K gold costs ${formatMoney(tenGramsCost, S.country)}.`,
        choices: [
          {
            label: `Buy 10g of physical 21K gold bullion (${formatMoney(tenGramsCost, S.country)})`,
            available: () => S.money.cash >= tenGramsCost,
            effect: (st) => { buyGold21k(st, 10); }
          },
          {
            label: `Lock ${formatMoney(tenGramsCost, S.country)} in a 1-Year Bank Certificate`,
            available: () => S.money.cash >= tenGramsCost,
            effect: (st) => { buyBankCertificate(st, tenGramsCost, 1); }
          },
          {
            label: 'Keep your cash liquid for upcoming moves',
            effect: (st) => {
              recordJournal(st, `You kept your cash liquid rather than locking it into gold or certificates.`, 'money');
            }
          }
        ]
      }));
    }

    if (S.housing.mode === 'rent' && S.housing.monthlyRent > 0) {
      addOnce('ad_landlord', () => {
        const curRent = S.housing.monthlyRent;
        const hiked = Math.round(curRent * 1.25);
        const midRent = Math.round(curRent * 1.08);
        return {
          key: 'ad_landlord',
          category: 'money',
          title: 'Landlord Demands a 25% Lease Jump',
          text: `Your landlord insists renewing ${S.housing.currentHomeName} will rise from ${formatMoney(curRent, S.country)} to ${formatMoney(hiked, S.country)}/month.`,
          choices: [
            {
              /* v2.19 W5 — the old label promised the +8% price as the
                 outcome ("Push back ... at +8% (X/mo)"), but the effect
                 only lands it 72% of the time — 28% of the time the
                 landlord holds at +25%. The label now says it is an ask,
                 not a price. */
              label: `Push back with neighbourhood comps, ask for +8% (${formatMoney(midRent, S.country)}/mo), but the landlord may still hold at +25%`,
              effect: (st) => {
                st.housing.monthlyRent = chance(st, 0.72) ? midRent : hiked;
                recordJournal(st, `Negotiated firmly over your lease renewal, settled at ${formatMoney(st.housing.monthlyRent, st.country)}/month.`, 'money');
              }
            },
            {
              label: `Accept ${formatMoney(hiked, S.country)}/mo to avoid moving`,
              effect: (st) => {
                st.housing.monthlyRent = hiked;
                recordJournal(st, `Signed the higher lease at ${formatMoney(hiked, st.country)}/month.`, 'money');
              }
            },
            { label: `Offer a longer lease at ${formatMoney(Math.round(curRent * 1.12), S.country)}/mo so both sides can plan`, effect: (st) => { st.housing.monthlyRent = Math.round(curRent * 1.12); st.player.vitals.stress = clamp(st.player.vitals.stress - 2); recordJournal(st, `You offered a longer lease at ${formatMoney(st.housing.monthlyRent, st.country)}/month; the landlord got certainty, and so did you.`, 'money'); } },
          ]
        };
      });
    }

    /* Expat Life Scenes (Gulf & West!) */
    if (S.country !== S.homeCountry) {
      addOnce('ad_expat_ramadan_holiday', () => {
        const flightBack = Math.round(convertCurrency(620, 'usa', S.country, S.year));
        return {
          key: 'ad_expat_ramadan_holiday',
          category: 'family',
          title: 'The Empty Chair at the Holiday Table',
          text: `A major holiday arrives while you are abroad in ${countryNameInSentence(S.country)}. Back in ${countryNameInSentence(S.homeCountry)}, everyone is crowded around the family table without you.`,
          choices: [
            {
              label: `Book a surprise 5-day flight home (${formatMoney(flightBack, S.country)} ${MODELLED_MARK})`,
              available: () => S.money.cash >= flightBack && S.legal.military.travelPermitted,
              effect: (st) => {
                walletMove(st, -flightBack, `Holiday visit flight to ${countryNameInSentence(st.homeCountry)}`, 'family');
                st.player.vitals.happiness = clamp(st.player.vitals.happiness + 14);
                if (mom && mom.alive) rememberDeed(st, mom, 'visited', 'Surprised the family for the holidays.', { affection: 14 });
                recordJournal(st, `You walked through the front door in ${countryNameInSentence(st.homeCountry)} unannounced. Your family erupted in cheers.`, 'relationship');
              }
            },
            {
              label: 'Host fellow expats at home so nobody eats alone',
              effect: (st) => {
                st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6);
                recordJournal(st, `You cooked a full spread for fellow expats in ${st.city}, turning homesickness into warm camaraderie.`, 'relationship');
              }
            },
            { label: `Send money home for the table (${formatMoney(Math.round(flightBack / 4), S.country)}) and call during the meal`, available: () => S.money.cash >= Math.round(flightBack / 4), effect: (st) => { walletMove(st, -Math.round(flightBack / 4), `Money home for the holiday table in ${countryNameInSentence(st.homeCountry)}`, 'family'); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 4); st.player.vitals.stress = clamp(st.player.vitals.stress + 1); st.values.familyDevotion = clamp(st.values.familyDevotion + 3); recordJournal(st, `You sent money home for the holiday table and called during the meal, present in voice if not in person.`, 'relationship'); } },
          ]
        };
      });
    }

    /* Married & In-Law Scenes */
    if (spouse) {
      addOnce('ad_inlaw_meddling', () => ({
        key: 'ad_inlaw_meddling',
        category: 'family',
        speakerId: spouse.id,
        title: 'Unsolicited Family Opinions',
        text: `After the family lunch, relatives offer pointed opinions on how you and ${spouse.firstName} manage your household budget, furniture, and career priorities.`,
        choices: [
          {
            label: `Draw a polite, united boundary alongside ${spouse.firstName}`,
            effect: (st) => {
              rememberDeed(st, spouse, 'supported_crisis', 'Presented a united front with relatives.', { affection: 10, trust: 12, respect: 8 });
              recordJournal(st, `You and ${spouse.firstName} set a calm, respectful boundary, decisions inside your home belong to the two of you.`, 'relationship');
            }
          },
          {
            label: 'Laugh it off to keep extended family peace',
            effect: (st) => {
              spouse.rel.resentment = clamp(spouse.rel.resentment + 5);
              recordJournal(st, `You smiled through the relatives' unsolicited advice, though ${spouse.firstName} wished you had been firmer.`, 'relationship');
            }
          },
          { label: `Change the subject and take ${spouse.firstName} out for air`, effect: (st) => { rememberDeed(st, spouse, 'supported_crisis', 'Took them out for air instead of a family row.', { affection: 6, trust: 4 }); st.player.vitals.stress = clamp(st.player.vitals.stress - 3); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 2); recordJournal(st, `When the opinions started, you changed the subject and took ${spouse.firstName} out for air; the peace held, and so did the two of you.`, 'relationship'); } },
        ]
      }));
    }

    /* Parenthood Scene */
    if (child) {
      addOnce('ad_child_talent', () => {
        const clubFee = eraLocalCost(cObj.monthlyBasket2026.foodChild * 1.4, S.country, S.year);
        return {
          key: 'ad_child_talent',
          category: 'family',
          speakerId: child.id,
          title: `${child.firstName}’s Spark`,
          text: `Your ${child.relationLabel.toLowerCase()} ${child.firstName} (age ${child.age}) shows real talent at school. Teachers suggest enrolling them in an advanced science & sports club (${formatMoney(clubFee, S.country)}).`,
          choices: [
            {
              label: `Enroll ${child.firstName} and show up at every weekend match (${formatMoney(clubFee, S.country)})`,
              available: () => S.money.cash >= clubFee,
              effect: (st) => {
                walletMove(st, -clubFee, `Youth club & enrichment for ${child.firstName}`, 'family');
                child.vitals.smarts = clamp(child.vitals.smarts + 8);
                rememberDeed(st, child, 'supported_crisis', 'Cheered from the sidelines and backed their talent.', { affection: 14, respect: 10 });
                recordJournal(st, `Backed ${child.firstName}’s talent and cheered from the stands. Their confidence soared.`, 'family');
              }
            },
            {
              label: 'Practice with them in the neighbourhood park yourself, for free',
              effect: (st) => {
                child.vitals.smarts = clamp(child.vitals.smarts + 4);
                rememberDeed(st, child, 'visited', 'Practiced together in the park after work.', { affection: 11 });
                recordJournal(st, `Spent evenings coaching ${child.firstName} yourself in the park.`, 'family');
              }
            },
            { label: `Enroll ${child.firstName} for one term (${formatMoney(Math.round(clubFee / 3), S.country)}) and review it together`, available: () => S.money.cash >= Math.round(clubFee / 3), effect: (st) => { walletMove(st, -Math.round(clubFee / 3), `One term of youth club for ${child.firstName}`, 'family'); rememberDeed(st, child, 'supported_crisis', 'Enrolled them for one term and reviewed it together.', { affection: 8, trust: 6 }); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3); st.player.vitals.stress = clamp(st.player.vitals.stress + 1); recordJournal(st, `You enrolled ${child.firstName} for one term and agreed to review it together; the talent got a chance without the whole year being promised.`, 'family'); } },
          ]
        };
      });
    }

    /* Sibling / Friend Joint Investment Pitch */
    if (sib || friend) {
      const pitcher = sib || friend;
      const stake = eraLocalCost(cObj.monthlyBasket2026.rentStandard * 3, S.country, S.year);
      if (S.money.cash >= stake) {
        addOnce('ad_side_venture', () => ({
          key: 'ad_side_venture',
          category: 'money',
          speakerId: pitcher.id,
          title: `${pitcher.firstName}’s Side-Deal Proposal`,
          text: `${pitcher.fullName} pitches a fast-moving wholesale shipment deal requiring ${formatMoney(stake, S.country)} each: "Six months and we split a 45% profit left."`,
          choices: [
            {
              label: `Put in ${formatMoney(stake, S.country)} with written terms`,
              available: () => S.money.cash >= stake,
              effect: (st) => {
                walletMove(st, -stake, `Joint shipment venture with ${pitcher.firstName}`, 'investment');
                const win = (pitcher.traits.reliability >= 55 && chance(st, 0.68)) || chance(st, 0.42);
                if (win) {
                  const payout = Math.round(stake * 1.44);
                  walletMove(st, payout, `Payout from venture with ${pitcher.firstName}`, 'investment');
                  rememberDeed(st, pitcher, 'proud_moment', 'Split a profitable shipment deal cleanly.', { trust: 12, respect: 10 });
                  recordJournal(st, `The shipment deal with ${pitcher.firstName} cleared customs smoothly, returning ${formatMoney(payout, st.country)}!`, 'money');
                } else {
                  const salvage = Math.round(stake * 0.55);
                  walletMove(st, salvage, `Partial money from selling parts from delayed shipment`, 'investment');
                  recordJournal(st, `Customs delays ate into ${pitcher.firstName}’s shipment deal. You recovered ${formatMoney(salvage, st.country)} of your ${formatMoney(stake, st.country)}.`, 'money');
                }
              }
            },
            {
              label: 'Pass, never mix friendships/family with speculative deals',
              effect: (st) => {
                recordJournal(st, `You passed politely on ${pitcher.firstName}’s wholesale deal, keeping your capital safe.`, 'money');
              }
            },
            { label: `Put in half, ${formatMoney(Math.round(stake / 2), S.country)}, with written terms and a way out`, available: () => S.money.cash >= Math.round(stake / 2), effect: (st) => { const half = Math.round(stake / 2); walletMove(st, -half, `Half stake in shipment venture with ${pitcher.firstName}`, 'investment'); const win = (pitcher.traits.reliability >= 55 && chance(st, 0.68)) || chance(st, 0.42); if (win) { const payout = Math.round(half * 1.44); walletMove(st, payout, `Payout from venture with ${pitcher.firstName}`, 'investment'); recordJournal(st, `Your half stake in ${pitcher.firstName}’s shipment deal cleared customs, returning ${formatMoney(payout, st.country)}.`, 'money'); } else { const salvage = Math.round(half * 0.55); walletMove(st, salvage, 'Partial money from delayed shipment', 'investment'); recordJournal(st, `Customs delays ate into ${pitcher.firstName}’s shipment deal; your half stake recovered ${formatMoney(salvage, st.country)} of ${formatMoney(half, st.country)}.`, 'money'); } rememberDeed(st, pitcher, 'helped_money', 'Put in half the stake with written terms.', { affection: 5, trust: 5 }); } },
          ]
        }));
      }
    }

    /* Off-Plan Compound Delivery Delay -> Legal Penalty or Finishing Credit Chain */
    const offPlanProp = (S.housing.properties || []).find(p => p.bankLoan?.kind === 'developer' && (p.monthsLeft || 0) >= 12); /* a developer delay needs a developer plan, not any mortgage */
    if (offPlanProp) {
      addOnce('ad_offplan_delay', () => {
        const compCredit = Math.max(500, Math.round((offPlanProp.valueInPlayerMoney || 50000) * 0.04));
        return {
          key: 'ad_offplan_delay',
          category: 'money',
          title: 'Your new home is late',
          text: `The builder of ${offPlanProp.name} says the home will be ready 8 months late. Materials from abroad are stuck. Your monthly payments run 8 months longer either way; the contract says the builder owes you for the wait.`,
          choices: [
            {
              label: `Take ${formatMoney(compCredit, S.country)} cash for the wait`,
              effect: (st) => {
                offPlanProp.monthsLeft = (offPlanProp.monthsLeft || 0) + 8;
                walletMove(st, compCredit, `Builder paid for the late home (${offPlanProp.name})`, 'housing');
                recordJournal(st, `${offPlanProp.name} will be ready 8 months late. The builder paid you ${formatMoney(compCredit, st.country)} for the wait.`, 'money');
              }
            },
            {
              label: 'Take the best finish free instead of the cash',
              effect: (st) => {
                offPlanProp.monthsLeft = (offPlanProp.monthsLeft || 0) + 8;
                offPlanProp.finishing = 'super_lux';
                const up = scalePropertyValue(st, offPlanProp, 1.09);
                recordJournal(st, `${offPlanProp.name} will be ready 8 months late. Instead of cash, the builder gave you the best finish free. It is now worth about ${aboutMoney(up.after, st.country)}, up from about ${aboutMoney(up.before, st.country)}.`, 'money');
              }
            },
            { label: `Split it: ${formatMoney(Math.round(compCredit / 2), S.country)} cash, half toward better finishes`, effect: (st) => { walletMove(st, Math.round(compCredit / 2), `Builder part-paid for the late home (${offPlanProp.name})`, 'housing'); const up = scalePropertyValue(st, offPlanProp, 1.045); recordJournal(st, `${offPlanProp.name} will be ready 8 months late; you split the compensation, half cash and half toward better finishes, and the home is now worth about ${aboutMoney(up.after, st.country)}.`, 'money'); } },
          ]
        };
      });
    }

    /* BNPL Installment Stack Warning Chain */
    if ((S.bnplPlans || []).length >= 3) {
      addOnce('ad_bnpl_stack', () => ({
        key: 'ad_bnpl_stack',
        category: 'money',
        title: 'Too many split payments',
        text: 'Three buy-now-pay-later bills land on your phone in one morning. Small monthly payments have added up, and they eat into your pay.',
        choices: [
          {
            label: 'Stop new split payments until these are paid',
            effect: (st) => {
              st.player.vitals.stress = clamp(st.player.vitals.stress - 8);
              adjustCreditScore(st, 10);
              recordJournal(st, 'Stopped new split payments until the old ones are paid off.', 'money');
            }
          },
          {
            label: 'Shrug it off, you only live once',
            effect: (st) => {
              st.player.vitals.stress = clamp(st.player.vitals.stress + 6);
              recordJournal(st, 'Ignored the split-payment bills and kept spending.', 'money');
            }
          },
          { label: 'Pay the smallest one off today and list the rest', effect: (st) => { const smallest = eraLocalCost(cObj.monthlyBasket2026.phoneInternet, st.country, st.year); if (st.money.cash >= smallest) walletMove(st, -smallest, 'Smallest split-payment bill paid off', 'money'); st.skills.financialIq = clamp(st.skills.financialIq + 3); st.player.vitals.stress = clamp(st.player.vitals.stress - 3); recordJournal(st, `Three split-payment bills landed in one morning; you paid the smallest off today and listed the rest with dates.`, 'money'); } },
        ]
      }));
    }

    /* Midlife Perspective (Age 40+) */
    if (age >= 40) {
      addOnce('ad_midlife_perspective', () => ({
        key: 'ad_midlife_perspective',
        category: 'life',
        title: age === 40 ? 'Forty Candles & Looking Back' : 'Looking Back',
        text: `At ${age}, a quiet evening brings the years back. You weigh what deserves the best of your remaining energy.`,
        choices: [
          {
            label: 'Put health, calm and the people you love first',
            effect: (st) => {
              st.player.vitals.health = clamp(st.player.vitals.health + 6);
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 8);
              st.player.vitals.stress = clamp(st.player.vitals.stress - 12);
              recordJournal(st, `At ${age}, you slowed down to protect your health and the people closest to you.`, 'milestone');
            }
          },
          {
            label: 'Work harder and build money to leave behind',
            effect: (st) => {
              st.player.vitals.stress = clamp(st.player.vitals.stress + 4);
              if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 8);
              recordJournal(st, st.career.job ? `At ${age}, you put more of yourself into work and into building something to leave behind. It cost you some rest.` : `At ${age}, you decided to put your energy into building something to leave behind. It cost you some rest.`, 'milestone');
            }
          },
          { label: 'Give one day a week to people, keep building the rest', effect: (st) => { st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6); st.player.vitals.stress = clamp(st.player.vitals.stress - 4); st.player.vitals.health = clamp(st.player.vitals.health + 2); recordJournal(st, `At ${age}, you gave one day a week to the people you love and kept building with the rest; neither half starved.`, 'milestone'); } },
        ]
      }));
    }
  }

  /* Collect 30+ extended psychological, workplace, marriage, expat & elder-life scenes */
  collectExtendedLifeScenes(S, addOnce);
  collectDeedCallbacks(S, addOnce);
  if(restoreBaseId)return restoreBuilder?restoreBuilder():null;

  /* Weak18-B: the 60+ will card is a milestone, not a lottery ticket.
     It used to sit in the random candidate pool, so a 60-year-old
     with no drafted will could wait years while lesser cards won
     the draw. When it is due, it is the card. */
  const willBuilder = candidates.find(b => b.baseId === 'st_sixty_estate_reflection');
  if (willBuilder) return willBuilder();

  /* v2.5: the same roll also draws from the new random-events pool.
     Weighted by pool size, so the total pop-up rate does not change —
     the roll already happened, this only chooses which pool it comes
     from. As the once-per-life curated scenes exhaust, random events
     naturally take over and a life keeps getting scenes past 40. */
  /* Audit E refinement: the will card is a delivery guarantee, not a
     lottery ticket. It sat in this uniform candidate pool behind a
     24%-a-month roll and a random-events pool, so one life got it at 64
     and another never saw it in fifteen years past 60 — and the estate
     then had no plan to read. Eligible (60+, no will drafted, not yet
     presented) means it is the next curated scene, full stop. */
  if (age >= 60 && !S.willPlan?.draftedYear) {
    const willBuilder = candidates.find(b => b.baseId === 'st_sixty_estate_reflection');
    if (willBuilder) return willBuilder();
  }
  const randomPool = collectRandomLifeEvents(S);
  const totalPool = candidates.length + randomPool.length;
  if (!totalPool) return null;
  if (randomPool.length && (!candidates.length || rand(S) < randomPool.length / totalPool)) {
    const randomScene = pickRandomLifeEvent(S);
    if (randomScene) return randomScene;
    if (!candidates.length) return null;
  }

  if (!candidates.length) return null;
  const builder = pick(S, candidates);
  return builder ? builder() : null;
}

export function restoreCuratedLifeScene(S,saved){
 if(!saved?.baseId||saved.eventId)return null;
 const before=S.rngState;
 try{if(saved.curatedBuildRngState!==undefined)S.rngState=saved.curatedBuildRngState;const scene=pickCuratedLifeScene(S,saved.baseId);if(!scene)return null;for(const key of['urgent','createdTurn','createdYear'])if(saved[key]!==undefined)scene[key]=saved[key];return scene;}catch{return null;}finally{S.rngState=before;}
}

export function buildBurnoutScene(S,{stageId,stageTitle,fee:originalFee,country:originalCountry}={}){
 if(!stageId||!stageTitle)return null;
 const fee=originalFee??Math.round(eraLocalCost(getCountry(S.country).healthcare.checkup2026*2,S.country,S.year)),country=originalCountry||S.country;
 /* Help eases, it does not cure: this used to add +34/+38 happiness with a
    floor of 38/42 in one click, so a life at 0 was "fixed" by a card, and
    the free choice said "reset your work pace" even with no job. Now the
    lift is modest, there is no floor, the label names what the player
    actually has, and the rest of the way back is the monthly recovery. */
 const hasJob=!!(S.career?.employed&&S.career?.job);
 return{key:stageId,baseId:stageId,maxPerLife:1,category:'health',title:stageTitle,burnoutSnapshot:{stageId,stageTitle,fee,country},
  /* Six-lives D: the words match the number that triggered the card.
     Low happiness with low stress is not "high strain", and high
     stress with steady happiness is not a collapsed mood. */
  text:(() => { const stress = Math.round(S.player?.vitals?.stress ?? 0), happy = Math.round(S.player?.vitals?.happiness ?? 50);
    const lead = stress >= 92 && happy <= 10 ? `Strain is high and happiness is low (stress ${stress}, happiness ${happy}).`
      : stress >= 92 ? `Strain is high (stress ${stress}, peace of mind ${100 - stress}%), even though happiness is ${happy}.`
      : `Happiness has fallen to ${happy}, even though strain is not high (stress ${stress}, peace of mind ${100 - stress}%).`;
    return lead + (hasJob ? ' Reset your work pace or pay for a talking help session. Either eases things; neither fixes them in a day.' : ' Accept practical support or pay for a talking help session. Either eases things; neither fixes them in a day.'); })(),
  choices:[
   {label:hasJob?'Reset pace · no fee':'Accept practical support · no fee',effect:st=>{if(st.career.job)st.career.job.workMode='normal';st.player.vitals.stress=clamp(st.player.vitals.stress-25);st.player.vitals.happiness=clamp(st.player.vitals.happiness+12);recordJournalCapped(st,'work_pace_reset',['You reset your work pace and accepted practical support.','You slowed your work down and took the help offered.','You eased off at work and let people help.','You cut back your hours for a while and said yes to some help.','You stepped back from the pace you were keeping and took the support.'],'health',3);}},
   {label:'Talking help · '+formatMoney(fee,country),available:()=>S.country===country&&S.money.cash>=fee,effect:st=>{if(st.country!==country||st.money.cash<fee)return;walletMove(st,-fee,'Talking help session','medical');st.health??={};st.health.counselingSessions??=[];st.health.counselingSessions.push({stageId,year:st.year,month:st.month,fee,country});st.player.vitals.stress=clamp(st.player.vitals.stress-30);st.player.vitals.happiness=clamp(st.player.vitals.happiness+16);recordJournalCapped(st,'counseling_session',['You paid for a talking help session. It helps, but it is not a cure.','You booked a talking help session. It eased things without fixing them.','A talking help session took some of the weight off. It is support, not a cure.','You sat through a talking help session and came out a little lighter.'],'health',3);}},
   {label:hasJob?'Drop to a steadier pace at work · no fee':'Rest properly and cut commitments · no fee',effect:st=>{if(st.career.job)st.career.job.workMode='coast';st.player.vitals.stress=clamp(st.player.vitals.stress-18);st.player.vitals.happiness=clamp(st.player.vitals.happiness+8);recordJournalCapped(st,'steadier_pace',['You dropped to a steadier pace. Less is being asked of you, and less is being proved; that is the trade.','You cut commitments and rested properly. It eases things; it does not fix them in a day.','A steadier pace, honestly kept. The strain eased without a fee and without a cure being promised.'],'health',3);}}
  ]};
}
export function restoreBurnoutScene(S,saved){return saved?.burnoutSnapshot?buildBurnoutScene(S,saved.burnoutSnapshot):null;}

export function buildCriticalAdmissionScene(S,snapshot){
 const q={country:S.country,...snapshot};if(q.country!==S.country)return null;
 /* Weak5-B: free aid was the only button on a medical card. Private
    emergency care (modelled at eight checkups, frozen in the
    snapshot so a reload charges the quoted fee) restores more for
    real money; refusing is the patient's right and leaves health
    where it is. Existing conditions are cured by neither. */
 q.privateFee ??= Math.round(eraLocalCost(getCountry(S.country).healthcare.checkup2026*8,S.country,S.year));
 const answered=st=>{st.medical.emergencyAidHistory??=[];return st.medical.emergencyAidHistory.some(r=>r.key===q.key);};
 return{key:q.key,baseId:q.key,maxPerLife:1,category:'health',title:'Emergency Aid ('+q.year+')',criticalAdmissionSnapshot:q,text:`Free emergency aid restores a minimum health level and charges no cash. Private emergency care costs ${formatMoney(q.privateFee,q.country)} and restores more. Refusing aid leaves your health where it is. Existing conditions are not cured either way.${hospitalWishesWords(S)?' '+hospitalWishesWords(S):''}`,choices:[
  {label:'Accept emergency aid · free',effect:st=>{if(answered(st))return;noteHospitalWishes(st);st.medical.emergencyAidHistory.push({key:q.key,year:st.year,month:st.month,cost:0});st.player.vitals.health=Math.max(42,st.player.vitals.health);st.player.vitals.stress=clamp(st.player.vitals.stress-15);recordJournalCapped(st,'emergency_aid',['Received free emergency aid. Existing medical conditions and treatment plans remain.','Emergency aid got you back on your feet. Your conditions and treatment plans are unchanged.','You were treated under emergency aid at no cost. Nothing about your long-term care changed.','A clinic took you in and the aid covered it. Your ongoing conditions are as they were.','Emergency aid paid for your care. The longer-term problems still need their own treatment.'],'health',3);}},
  {label:`Pay for private emergency care · ${formatMoney(q.privateFee,q.country)}`,available:st=>st.country===q.country&&st.money.cash>=q.privateFee,lockReason:'Not enough cash for private emergency care',effect:st=>{if(answered(st)||st.country!==q.country||st.money.cash<q.privateFee)return;noteHospitalWishes(st);st.medical.emergencyAidHistory.push({key:q.key,year:st.year,month:st.month,cost:q.privateFee,private:true});walletMove(st,-q.privateFee,'Private emergency care','medical');st.player.vitals.health=Math.max(58,st.player.vitals.health);st.player.vitals.stress=clamp(st.player.vitals.stress-10);recordJournal(st,`You paid ${formatMoney(q.privateFee,q.country)} for private emergency care. It restored more than the free aid would have, and your existing conditions still need their own treatment.`,'health');}},
  {label:'Refuse aid and rest at home',effect:st=>{if(answered(st))return;noteHospitalWishes(st);st.medical.emergencyAidHistory.push({key:q.key,year:st.year,month:st.month,cost:0,refused:true});st.player.vitals.stress=clamp(st.player.vitals.stress+5);recordJournal(st,'You refused emergency aid and rested at home. Your health stayed where it was, and your conditions still need their own treatment.','health');}}
 ]};
}
export function restoreCriticalAdmissionScene(S,saved){return saved?.criticalAdmissionSnapshot?buildCriticalAdmissionScene(S,saved.criticalAdmissionSnapshot):null;}

export function buildDiagnosisScene(S,snapshot){
 syncChronicCarePlans(S);
 const q={...snapshot},entry=S.medical.conditions.find(c=>c.id===q.conditionId&&c.sinceYear===q.sinceYear),picked=MEDICAL_CONDITIONS.find(c=>c.id===q.conditionId);
 if(!entry||!picked||S.country!==q.country)return null;
 normalizeConditions(S);
 if(conditionTreated(entry))return null; /* treated on the record: no second treatment card, no second charge */
 if(entry.carePlanStartsPeriod!=null&&entry.carePlanStartsPeriod>S.year*12+S.month)return null; /* already on the public list: no second charge for the same plan */
 const hospitals=getHospitalsFor(S.country,S.year,S.city),pub=hospitals.find(h=>h.sector==='public')||hospitals[0]||{name:'Public hospital'},priv=hospitals.find(h=>h.sector==='private')||hospitals.at(-1)||{name:'Private hospital'},serious=isSeriousCondition(entry.id);
 q.costs??={private:treatmentCostLocal(S,entry,'private'),public:treatmentCostLocal(S,entry,'public')};q.hospitals??={private:hospitalNameWithPlace(priv,S.city)||priv.name,public:hospitalNameWithPlace(pub,S.city)||pub.name};
 const key='diagnosis_'+q.conditionId+'_'+q.sinceYear;
 const current=st=>st.country===q.country&&st.medical.conditions.find(c=>c.id===q.conditionId&&c.sinceYear===q.sinceYear);
 const answered=st=>st.medical.diagnosisReplies?.[key];
 const record=st=>{st.medical.diagnosisReplies??={};st.medical.diagnosisReplies[key]=true;};
 const minor=(S.player?.age??18)<18;
 if(minor)q.costs={private:0,public:0};
 const choices=['private','public'].map(care=>({label:minor?((care==='private'?'Private':'Public')+' treatment · covered by ' + parentsWording(S) + ', no bill for you'):((care==='private'?'Private':'Public')+' treatment · '+treatmentQuoteLine(S,entry,care,n=>formatMoney(n,q.country))),available:st=>{const c=current(st);return !!c&&!answered(st)&&!conditionTreated(c)&&c.lastTreatmentPeriod!==st.year*12+st.month&&(care==='public'||st.money.cash>=q.costs[care])&&treatmentCostLocal(st,c,care)===q.costs[care];},lockReason:st=>{const c=current(st);if(!c||answered(st)||conditionTreated(c))return 'This treatment is no longer open on this card. The Medical tab carries the current record.';if(c.lastTreatmentPeriod===st.year*12+st.month)return 'A course is already recorded this month. Look again next month.';if(treatmentCostLocal(st,c,care)!==q.costs[care])return 'Your cover changed since this card was priced, so its figure is stale. Use the Medical tab, where the price is current.';return 'Not enough cash for private treatment. Public treatment is not turned away for cash.';},effect:st=>{const c=current(st);if(!c||answered(st)||conditionTreated(c)||c.lastTreatmentPeriod===st.year*12+st.month||(care!=='public'&&st.money.cash<q.costs[care])||treatmentCostLocal(st,c,care)!==q.costs[care])return;
 if(serious){const r=runDiseaseTreatment(st,c.id,care);if(r.ok)record(st);return;}
 { /* Weak17-on-main: the completed-care line is capped per condition
      like the care-plan lines; the ledger label always records. */
   st.journalCaps ??= {}; const capKey='care_completed_'+String(c.label||c.id).toLowerCase().replace(/\d+/g,'#');
   if ((st.journalCaps[capKey]||0) >= 3) walletMove(st,-q.costs[care],'Treatment: '+c.label+' at '+q.hospitals[care],'medical');
   else { st.journalCaps[capKey]=(st.journalCaps[capKey]||0)+1;
     moneyEvent(st,-q.costs[care],{line:m=>'Completed '+care+' care for '+c.label+': '+m+'.',label:'Treatment: '+c.label+' at '+q.hospitals[care],category:'medical',journalCategory:'health'}); }
 }c.lastTreatmentPeriod=st.year*12+st.month;
 if(c.chronic&&care==='public'&&st.player.age>=18){/* Weak17-C: public chronic care is cheaper and waits; private starts now. Modelled wait, named on the card. */const wait=publicCareWaitMonths(st);c.managed=false;c.treatmentStatus='untreated';c.carePlanRoute='public';c.carePlanStartsPeriod=st.year*12+st.month+wait;recordJournalCapped(st,'careplan_wait_'+String(c.label||c.id).toLowerCase().replace(/\d+/g,'#'),['You are on the public list for '+c.label.toLowerCase()+' care. The plan starts in '+wait+' month'+(wait===1?'':'s')+'; until then it is unmanaged.'],'health',3);}
 else if(c.chronic){c.treatmentStatus='treated';const until=startChronicCarePlan(st,c,care);recordJournalCapped(st,'careplan_treatment_'+String(c.label||c.id).toLowerCase().replace(/\d+/g,'#'),['Treatment for '+c.label.toLowerCase()+' has started. It is managed under a care plan with a review due '+medicalPeriodLabel(until)+'; let the review lapse and it is unmanaged again.'],'health',3);}
 else if(care==='public'){c.managed=true;c.treatmentStatus='treated';}else{st.medical.conditions=st.medical.conditions.filter(x=>x!==c);st.player.vitals.health=clamp(st.player.vitals.health+8);}
 record(st);}}));
 /* Weak-A repetition cap: the same condition can onset more than three
   times in a long life; the journal says it at most three times, in
   rotating words, instead of the identical line every onset. */
 choices.push({label:'Leave it for now',effect:st=>{if(answered(st))return;record(st);const cond=picked.label.toLowerCase();recordJournalCapped(st,'diagnosis_left_'+q.conditionId,['You left the '+cond+' untreated for now. It stays on your medical record.','You decided against treating the '+cond+' this time. It stays on your medical record.','The '+cond+' went untreated again, by your choice. It stays on your medical record.'],'health',3);}});
 return{key:'med_onset_'+entry.id+'_'+q.year,baseId:'Medical What the doctor found: '+picked.label,category:'health',title:'What the doctor found: '+picked.label,diagnosisSnapshot:q,text:minor?('The doctor found '+picked.label.toLowerCase()+(entry.stage?' (stage '+String(entry.stage).replace(/^stage\s+/i,'')+')':'')+'. Treatment is covered for you; no hospital bill is yours to pay while you are under 18.'):(q.text||('The doctor found '+picked.label.toLowerCase()+(entry.stage?' (stage '+String(entry.stage).replace(/^stage\s+/i,'')+')':'')+'. Pay for treatment now, or leave it and use the Medical tab later. Your family and your university do not pay for this.'+(entry.chronic?' Chronic care is a plan with a review date, not a one-time cure: private starts at once, public starts after a wait of '+publicCareWaitMonths(S)+' month'+(publicCareWaitMonths(S)===1?'':'s')+', and a lapsed review leaves it unmanaged again.':'')))+(serious&&hospitalWishesWords(S)?' '+hospitalWishesWords(S):''),choices};
}
export function restoreDiagnosisScene(S,saved){
 if(saved?.diagnosisSnapshot)return buildDiagnosisScene(S,saved.diagnosisSnapshot);
 if(!saved?.key?.startsWith('med_onset_'))return null;
 const entry=S.medical.conditions.find(c=>saved.key==='med_onset_'+c.id+'_'+c.sinceYear);
 return entry?buildDiagnosisScene(S,{conditionId:entry.id,sinceYear:entry.sinceYear,year:entry.sinceYear,country:S.country}):null;
}
