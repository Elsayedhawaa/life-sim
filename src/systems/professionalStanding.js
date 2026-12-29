/* Weak26-B — professional licence standing & malpractice: ONE owner.
 *
 * Audit (2026-12-23, base 5f8466b4): "malpractice" appeared in 0 files.
 * Professional licences were 12 rows (professionalLicences.js) with a
 * renewal fee and a year-granularity lapse that blocked promotion and
 * overtime, but: no CPD, no grace period, no suspension of practice
 * (a lapsed doctor kept full clinical pay), no revalidation, no
 * indemnity insurance or premium, no negligence claim, no struck-off
 * or reinstatement, and every fee was self-paid in cash even where a
 * public employer carries it. Teacher, nurse, dentist, pharmacist,
 * architect, vet and psychologist had no standing record at all.
 *
 * This module owns S.professionalStanding and every quote, so the
 * button, the charge and the journal cannot disagree: each action
 * charges exactly its quote function. All figures are MODELLED and
 * labelled so on screen: renewal cycles, CPD hours, fees, premiums,
 * excesses, claim rates and settlements are shaped like the real
 * systems (annual GMC retention with five-year revalidation, US state
 * boards, Egyptian syndicate dues, Saudi SCFHS/SCE, employer indemnity
 * in public hospitals and schools) but are not official quotes.
 *
 * The existing licence rows stay the entry gate (sit the exam, hold
 * the licence); this record is what happens after: keep it current,
 * keep learning, carry cover, answer for mistakes. Renewing here also
 * stamps S.credentials.licenceRenewals for held licences in the same
 * field, so the Education tab and this card can never disagree.
 */
import { ensureExtendedState, recordJournal, walletMove } from '../core/schema.js';
import { rand, clamp } from '../core/rng.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraSalary, eraUsdCost } from '../data/economy.js';
import { adjustReputation } from './civicLife.js';
import { licenceById } from './professionalLicences.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
export const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const monthWords = abs => {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[((abs - 1) % 12 + 12) % 12]} ${Math.floor((abs - 1) / 12)}`;
};

/* One row per regulated profession. Tracks map the job the player
   actually holds onto the profession whose regulator can strike them
   off; degrees let a qualified-but-between-jobs professional keep a
   record (and a reinstatement path) without a current post. */
export const PROFESSIONS = {
  doctor: {
    label: 'doctor', client: 'patient', claimWord: 'medical negligence',
    tracks: ['medicine', 'surgery', 'pediatrics', 'cardiology', 'radiology_imaging', 'cardiology_surg', 'sports_medicine'],
    degrees: ['medicine'], cycleYears: 1, cpdHours: 50, cpdFrom: 1995,
    renewalFeeUsd: 450, revalidationYears: 5, revalidationFeeUsd: 300,
    premiumPctSalary: 0.045, premiumMinUsd: 1200, excessUsd: 2500,
    claimChanceYear: 0.055, settlementMonths: [6, 36],
    regulators: { gbr: 'the General Medical Council', egy: 'the Egyptian Medical Syndicate', sau: 'the Saudi Commission for Health Specialties', uae: 'the health authority that licensed you', usa: 'your state medical board', deu: 'the Ärztekammer', can: 'your provincial college of physicians', aus: 'the Medical Board of Australia' },
    genericRegulator: 'the medical regulator',
  },
  dentist: {
    label: 'dentist', client: 'patient', claimWord: 'dental negligence',
    tracks: ['dentistry'], degrees: ['dentistry'], cycleYears: 1, cpdHours: 25, cpdFrom: 2000,
    renewalFeeUsd: 350, revalidationYears: 5, revalidationFeeUsd: 200,
    premiumPctSalary: 0.02, premiumMinUsd: 600, excessUsd: 1000,
    claimChanceYear: 0.03, settlementMonths: [3, 18],
    regulators: { gbr: 'the General Dental Council', egy: 'the Egyptian Dental Syndicate', usa: 'your state dental board' },
    genericRegulator: 'the dental regulator',
  },
  nurse: {
    label: 'nurse', client: 'patient', claimWord: 'nursing negligence',
    tracks: ['nursing'], degrees: ['nursing'], cycleYears: 3, cpdHours: 35, cpdFrom: 2005,
    renewalFeeUsd: 120, revalidationYears: 3, revalidationFeeUsd: 80,
    premiumPctSalary: 0.006, premiumMinUsd: 150, excessUsd: 500,
    claimChanceYear: 0.015, settlementMonths: [2, 12],
    regulators: { gbr: 'the Nursing and Midwifery Council', usa: 'your state board of nursing', sau: 'the Saudi Commission for Health Specialties' },
    genericRegulator: 'the nursing regulator',
  },
  pharmacist: {
    label: 'pharmacist', client: 'patient', claimWord: 'dispensing negligence',
    tracks: ['pharmacy', 'pharma'], degrees: ['pharmacy'], cycleYears: 1, cpdHours: 20, cpdFrom: 2005,
    renewalFeeUsd: 200, revalidationYears: 5, revalidationFeeUsd: 120,
    premiumPctSalary: 0.008, premiumMinUsd: 250, excessUsd: 750,
    claimChanceYear: 0.018, settlementMonths: [2, 15],
    regulators: { gbr: 'the General Pharmaceutical Council', egy: 'the Egyptian Pharmacists Syndicate', usa: 'your state board of pharmacy' },
    genericRegulator: 'the pharmacy regulator',
  },
  lawyer: {
    label: 'lawyer', client: 'client', claimWord: 'professional negligence',
    tracks: ['law', 'prosecutor', 'international_arb'], degrees: ['law'], cycleYears: 1, cpdHours: 16, cpdFrom: 1990,
    renewalFeeUsd: 400, revalidationYears: 0, revalidationFeeUsd: 0,
    premiumPctSalary: 0.025, premiumMinUsd: 800, excessUsd: 2000,
    claimChanceYear: 0.04, settlementMonths: [4, 30],
    regulators: { gbr: 'the Solicitors Regulation Authority', egy: 'the Egyptian Bar Association', usa: 'your state bar', deu: 'the Rechtsanwaltskammer' },
    genericRegulator: 'the bar regulator',
  },
  engineer: {
    label: 'engineer', client: 'client', claimWord: 'engineering negligence',
    tracks: ['engineering', 'civil_eng', 'petroleum_energy', 'renewable_solar'], degrees: ['engineering'],
    cycleYears: 3, cpdHours: 90, cpdFrom: 2000,
    renewalFeeUsd: 300, revalidationYears: 0, revalidationFeeUsd: 0,
    premiumPctSalary: 0.015, premiumMinUsd: 500, excessUsd: 2500,
    claimChanceYear: 0.025, settlementMonths: [4, 30],
    regulators: { sau: 'the Saudi Council of Engineers', gbr: 'the Engineering Council', egy: 'the Egyptian Engineers Syndicate', usa: 'your state licensing board' },
    genericRegulator: 'the engineering regulator',
  },
  architect: {
    label: 'architect', client: 'client', claimWord: 'design negligence',
    tracks: ['architect'], degrees: ['architecture'], cycleYears: 1, cpdHours: 35, cpdFrom: 2000,
    renewalFeeUsd: 350, revalidationYears: 0, revalidationFeeUsd: 0,
    premiumPctSalary: 0.02, premiumMinUsd: 700, excessUsd: 2500,
    claimChanceYear: 0.03, settlementMonths: [4, 30],
    regulators: { gbr: 'the Architects Registration Board', usa: 'your state board of architecture', egy: 'the Egyptian Engineers Syndicate' },
    genericRegulator: 'the architects regulator',
  },
  accountant: {
    label: 'accountant', client: 'client', claimWord: 'audit and tax negligence',
    tracks: ['accounting'], degrees: ['business'], cycleYears: 1, cpdHours: 40, cpdFrom: 1995,
    renewalFeeUsd: 300, revalidationYears: 0, revalidationFeeUsd: 0,
    premiumPctSalary: 0.012, premiumMinUsd: 400, excessUsd: 1500,
    claimChanceYear: 0.028, settlementMonths: [3, 24],
    regulators: { gbr: 'your accountancy institute', usa: 'your state board of accountancy', egy: 'the Egyptian Society of Accountants and Auditors' },
    genericRegulator: 'the accountancy regulator',
  },
  teacher: {
    label: 'teacher', client: 'pupil', claimWord: 'professional negligence',
    tracks: ['teaching'], degrees: ['education'], cycleYears: 5, cpdHours: 100, cpdFrom: 2010,
    renewalFeeUsd: 80, revalidationYears: 5, revalidationFeeUsd: 60,
    premiumPctSalary: 0.003, premiumMinUsd: 100, excessUsd: 500,
    claimChanceYear: 0.008, settlementMonths: [1, 8],
    regulators: { gbr: 'the Teaching Regulation Agency', usa: 'your state teaching board', egy: 'the teachers syndicate' },
    genericRegulator: 'the teaching regulator',
  },
  vet: {
    label: 'vet', client: 'client', claimWord: 'veterinary negligence',
    tracks: ['veterinary'], degrees: ['veterinary'], cycleYears: 1, cpdHours: 35, cpdFrom: 2005,
    renewalFeeUsd: 300, revalidationYears: 0, revalidationFeeUsd: 0,
    premiumPctSalary: 0.012, premiumMinUsd: 400, excessUsd: 1000,
    claimChanceYear: 0.03, settlementMonths: [2, 12],
    regulators: { gbr: 'the Royal College of Veterinary Surgeons', usa: 'your state veterinary board' },
    genericRegulator: 'the veterinary regulator',
  },
  psychologist: {
    label: 'psychologist', client: 'patient', claimWord: 'clinical negligence',
    tracks: ['psychology', 'physiotherapy'], degrees: ['psychology', 'physiotherapy'],
    cycleYears: 2, cpdHours: 40, cpdFrom: 2005,
    renewalFeeUsd: 250, revalidationYears: 0, revalidationFeeUsd: 0,
    premiumPctSalary: 0.01, premiumMinUsd: 350, excessUsd: 1000,
    claimChanceYear: 0.02, settlementMonths: [2, 15],
    regulators: { gbr: 'the Health and Care Professions Council', usa: 'your state licensing board' },
    genericRegulator: 'the health professions regulator',
  },
};
export const professionOf = id => PROFESSIONS[id] || null;

/* Modelled country shape: how litigious claims are, how large
   settlements run, and whether indemnity cover is compulsory in
   practice. The USA sues more and settles larger; Egypt and the Gulf
   settle smaller and syndicate dues are cheap. Labelled modelled. */
export const COUNTRY_STANDING = {
  usa: { claimMult: 2.2, settleMult: 2.0, feeMult: 1.2, coverRequiredFrom: 1975 },
  gbr: { claimMult: 1.2, settleMult: 1.1, feeMult: 1.0, coverRequiredFrom: 1989 },
  deu: { claimMult: 0.9, settleMult: 0.9, feeMult: 0.9, coverRequiredFrom: 1990 },
  can: { claimMult: 1.0, settleMult: 1.0, feeMult: 0.9, coverRequiredFrom: 1985 },
  aus: { claimMult: 1.1, settleMult: 1.0, feeMult: 0.9, coverRequiredFrom: 1990 },
  fra: { claimMult: 0.9, settleMult: 0.9, feeMult: 0.9, coverRequiredFrom: 2002 },
  nld: { claimMult: 0.8, settleMult: 0.8, feeMult: 0.9, coverRequiredFrom: 1995 },
  che: { claimMult: 0.8, settleMult: 1.0, feeMult: 1.1, coverRequiredFrom: 1995 },
  swe: { claimMult: 0.5, settleMult: 0.6, feeMult: 0.8, coverRequiredFrom: 1997 },
  jpn: { claimMult: 0.6, settleMult: 0.8, feeMult: 0.9, coverRequiredFrom: 2000 },
  ita: { claimMult: 1.0, settleMult: 0.8, feeMult: 0.8, coverRequiredFrom: 2017 },
  sgp: { claimMult: 0.8, settleMult: 0.9, feeMult: 0.9, coverRequiredFrom: 2000 },
  bra: { claimMult: 1.0, settleMult: 0.6, feeMult: 0.6, coverRequiredFrom: 2005 },
  ind: { claimMult: 0.7, settleMult: 0.4, feeMult: 0.4, coverRequiredFrom: 2010 },
  tur: { claimMult: 0.8, settleMult: 0.5, feeMult: 0.5, coverRequiredFrom: 2010 },
  egy: { claimMult: 0.5, settleMult: 0.35, feeMult: 0.25, coverRequiredFrom: 2015 },
  sau: { claimMult: 0.6, settleMult: 0.7, feeMult: 0.8, coverRequiredFrom: 2005 },
  uae: { claimMult: 0.6, settleMult: 0.8, feeMult: 0.9, coverRequiredFrom: 2016 },
};
const countryShape = S => COUNTRY_STANDING[S.country] || { claimMult: 1, settleMult: 1, feeMult: 1, coverRequiredFrom: 2000 };

export const GRACE_MONTHS = 3;

/* Which profession is this life answerable as right now? The job
   first (a doctor working as a teacher answers as a teacher), then a
   held licence's field, then the degree. Null for unregulated work. */
export function professionForLife(S) {
  const track = S.career?.job?.track;
  if (track) {
    for (const [id, p] of Object.entries(PROFESSIONS))
      if (p.tracks.includes(track)) return id;
  }
  for (const licId of S.credentials?.licenses || []) {
    const lic = licenceById(licId);
    if (!lic?.reqDegree) continue;
    for (const [id, p] of Object.entries(PROFESSIONS))
      if (p.degrees.includes(lic.reqDegree) && id !== 'accountant') return id;
  }
  for (const deg of S.education?.degrees || []) {
    for (const [id, p] of Object.entries(PROFESSIONS))
      if (p.degrees.includes(deg) && !['accountant'].includes(id)) return id;
  }
  return null;
}

function freshRecord(S, profId) {
  const p = PROFESSIONS[profId];
  const now = absMonth(S);
  /* An old save arrives mid-career: the licence they already hold is
     current for a full cycle from here, never lapsed on load, and no
     claim or strike is invented. A held licence renewal record with
     a real date is honoured instead. */
  let validUntilAbs = now + p.cycleYears * 12;
  for (const licId of S.credentials?.licenses || []) {
    const lic = licenceById(licId);
    const rec = S.credentials?.licenceRenewals?.[licId];
    if (lic && p.degrees.includes(lic.reqDegree) && rec?.validUntilYear)
      validUntilAbs = Math.max(validUntilAbs, rec.validUntilYear * 12 + 12);
  }
  return {
    profession: profId, country: S.country,
    validUntilAbs, cpdHours: 0, cpdCycleStartAbs: now,
    revalidationDueAbs: p.revalidationYears ? now + p.revalidationYears * 12 : null,
    insuranceUntilAbs: null, insurancePayer: null, premiumLoadingPct: 0,
    claims: [], strikes: 0, suspendedUntilAbs: null, struckUntilAbs: null,
    probationUntilAbs: null, lastRenewalAbs: null, lastCpdAbs: null,
    notedStatus: 'current', employerPaidTotal: 0, selfPaidTotal: 0,
  };
}

/* Old-save repair: a malformed record is rebuilt as the shell above;
   a recorded claim list and strikes are kept, never invented. */
export function ensureProfessionalStanding(S) {
  if (!S.professionalStanding || typeof S.professionalStanding !== 'object' || Array.isArray(S.professionalStanding))
    S.professionalStanding = { byProfession: {} };
  const root = S.professionalStanding;
  if (!root.byProfession || typeof root.byProfession !== 'object') root.byProfession = {};
  for (const [id, rec] of Object.entries(root.byProfession)) {
    if (!PROFESSIONS[id] || !rec || typeof rec !== 'object') { delete root.byProfession[id]; continue; }
    rec.cpdHours = round(num(rec.cpdHours));
    rec.strikes = round(num(rec.strikes));
    rec.premiumLoadingPct = round(num(rec.premiumLoadingPct));
    if (!Array.isArray(rec.claims)) rec.claims = [];
    rec.claims = rec.claims.filter(c => c && typeof c === 'object' && num(c.settlementLocal) >= 0).slice(-40);
    if (!Number.isFinite(rec.validUntilAbs)) rec.validUntilAbs = absMonth(S) + PROFESSIONS[id].cycleYears * 12;
  }
  const profId = professionForLife(S);
  if (profId && !root.byProfession[profId])
    root.byProfession[profId] = freshRecord(S, profId);
  return root;
}

export function standingRecord(S, profId = professionForLife(S)) {
  if (!profId) return null;
  return ensureProfessionalStanding(S).byProfession[profId] || null;
}

/* Derived status, one place: current, grace (lapsed but inside the
   modelled three months, may practise, may not be promoted),
   suspended (past grace or a hearing suspension: may not practise),
   struck_off (removed from the register until the date shown). */
export function standingStatus(S, profId = professionForLife(S)) {
  const rec = standingRecord(S, profId);
  if (!rec) return null;
  const p = PROFESSIONS[profId];
  const now = absMonth(S);
  let status = 'current';
  if (rec.struckUntilAbs && rec.struckUntilAbs > now) status = 'struck_off';
  else if (rec.suspendedUntilAbs && rec.suspendedUntilAbs > now) status = 'suspended';
  else if (now > rec.validUntilAbs + GRACE_MONTHS) status = 'suspended';
  else if (now > rec.validUntilAbs) status = 'grace';
  const cpdRequired = S.year >= p.cpdFrom ? p.cpdHours : 0;
  return {
    profession: profId, label: p.label, status,
    regulator: p.regulators[S.country] || p.genericRegulator,
    validUntilAbs: rec.validUntilAbs, validUntilWords: monthWords(rec.validUntilAbs),
    graceEndsWords: monthWords(rec.validUntilAbs + GRACE_MONTHS),
    monthsLeft: rec.validUntilAbs - now,
    cpdHours: rec.cpdHours, cpdRequired,
    cpdShort: Math.max(0, cpdRequired - rec.cpdHours),
    cpdFrom: p.cpdFrom, cycleYears: p.cycleYears,
    revalidationDue: !!(rec.revalidationDueAbs && rec.revalidationDueAbs <= rec.validUntilAbs + GRACE_MONTHS),
    revalidationDueWords: rec.revalidationDueAbs ? monthWords(rec.revalidationDueAbs) : null,
    insured: !!(rec.insuranceUntilAbs && rec.insuranceUntilAbs >= now),
    insuranceUntilWords: rec.insuranceUntilAbs ? monthWords(rec.insuranceUntilAbs) : null,
    coverRequired: S.year >= countryShape(S).coverRequiredFrom,
    coverRequiredFrom: countryShape(S).coverRequiredFrom,
    strikes: rec.strikes, claimsCount: rec.claims.length,
    struckUntilWords: rec.struckUntilAbs ? monthWords(rec.struckUntilAbs) : null,
    probation: !!(rec.probationUntilAbs && rec.probationUntilAbs > now),
    canPractise: status === 'current' || status === 'grace',
    canPromote: status === 'current',
  };
}

/* Who pays: a public employer (hospital, school, ministry, court)
   carries indemnity and usually the renewal; a private firm shares;
   your own practice pays its own. Modelled, named on the quote. */
export function payerSplit(S, kind) {
  const job = S.career?.job;
  if (!job || !S.career?.employed) return { employerShare: 0, why: 'you are not in a post, so this is yours to pay' };
  const name = `${job.employer || ''} ${job.title || ''}`.toLowerCase();
  const pub = /hospital|nhs|ministry|school|university|court|government|public|municipal|army|police/.test(name);
  if (kind === 'insurance')
    return pub
      ? { employerShare: 1, why: `${job.employer} carries indemnity cover for its staff (modelled)` }
      : { employerShare: 0.5, why: `${job.employer} pays half the premium (modelled)` };
  return pub
    ? { employerShare: 0.5, why: `${job.employer} pays half the renewal fee (modelled)` }
    : { employerShare: 0, why: 'the renewal fee is yours (modelled)' };
}

function annualGrossLocal(S) {
  const job = S.career?.job;
  if (job?.monthlyGross) return job.monthlyGross * 12;
  return eraSalary(getCountry(S.country).annualSalaryTiers2026.mid, S.country, S.year);
}
const feeLocal = (S, usd) => Math.max(1, round(eraUsdCost(usd * countryShape(S).feeMult, S.country, S.year)));

/* ---- CPD ---- */
export const CPD_COURSES = [
  { id: 'course', label: 'CPD course day', hours: 10, feeUsd: 250 },
  { id: 'conference', label: 'Professional conference', hours: 25, feeUsd: 900 },
];
export function cpdQuote(S, courseId) {
  const st = standingStatus(S);
  const course = CPD_COURSES.find(c => c.id === courseId);
  const q = { ok: false, course, fee: course ? feeLocal(S, course.feeUsd) : 0, lock: '', status: st };
  if (!st) q.lock = 'Your work has no professional licence to keep up.';
  else if (!course) q.lock = 'Choose a course first.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if (st.status === 'struck_off') q.lock = `You are struck off until ${st.struckUntilWords}. CPD counts again when you apply to be restored.`;
  else if (st.cpdRequired === 0) q.lock = `Formal CPD is not required here in ${S.year} (modelled: it starts in ${st.cpdFrom}). Your renewal needs the fee only.`;
  else if (standingRecord(S).lastCpdAbs === absMonth(S)) q.lock = 'One CPD course a month. The next one is next month.';
  else if (num(S.money?.cash) < q.fee)
    q.lock = `The course costs ${formatMoney(q.fee, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function doCpd(S, courseId) {
  ensureExtendedState(S);
  const q = cpdQuote(S, courseId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rec = standingRecord(S);
  walletMove(S, -q.fee, `${q.course.label}: ${q.course.hours} CPD hours (modelled fee)`, 'career');
  rec.cpdHours += q.course.hours;
  rec.lastCpdAbs = absMonth(S);
  rec.selfPaidTotal = round(num(rec.selfPaidTotal) + q.fee);
  const st = standingStatus(S);
  recordJournal(S, `Did a ${q.course.label.toLowerCase()} for ${q.course.hours} CPD hours (${formatMoney(q.fee, S.country)}, modelled). That is ${rec.cpdHours} of the ${st.cpdRequired} hours ${st.regulator} wants this cycle.`, 'career');
  return { ok: true, msg: `${q.course.hours} CPD hours done. ${rec.cpdHours} of ${st.cpdRequired} hours this cycle.` };
}

/* ---- Renewal & revalidation ---- */
export function renewalQuote(S) {
  const st = standingStatus(S);
  const rec = st ? standingRecord(S) : null;
  const p = st ? PROFESSIONS[st.profession] : null;
  const base = p ? feeLocal(S, p.renewalFeeUsd) : 0;
  const late = st && (st.status === 'grace' || st.status === 'suspended') ? round(base * 0.5) : 0;
  const reval = st?.revalidationDue && p.revalidationFeeUsd ? feeLocal(S, p.revalidationFeeUsd) : 0;
  const total = base + late + reval;
  const split = payerSplit(S, 'renewal');
  const employerPays = round(total * split.employerShare);
  const q = {
    ok: false, status: st, base, late, revalidation: reval, total,
    employerPays, selfPays: total - employerPays, splitWhy: split.why,
    newValidUntilWords: rec ? monthWords(Math.max(rec.validUntilAbs, absMonth(S)) + p.cycleYears * 12) : null,
    lock: '',
  };
  if (!st) q.lock = 'Your work has no professional licence to renew.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if (st.status === 'struck_off' || rec?.struckUntilAbs) q.lock = `You were struck off${st.status === 'struck_off' ? ` until ${st.struckUntilWords}` : ''}. Renewal is closed; restoration is the road back.`;
  else if (st.monthsLeft > 6) q.lock = `Your licence is current until ${st.validUntilWords}. Renewal opens six months before that (modelled).`;
  else if (st.cpdShort > 0)
    q.lock = `Renewal needs ${st.cpdRequired} CPD hours this cycle (modelled) and you have ${st.cpdHours}. Do ${st.cpdShort} more hours first.`;
  else if (num(S.money?.cash) < q.selfPays)
    q.lock = `Your share is ${formatMoney(q.selfPays, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function renewLicence(S) {
  ensureExtendedState(S);
  const q = renewalQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const st = q.status;
  const rec = standingRecord(S);
  const p = PROFESSIONS[st.profession];
  if (q.selfPays > 0)
    walletMove(S, -q.selfPays, `${p.label} licence renewal with ${st.regulator} (modelled fee)`, 'career');
  rec.employerPaidTotal = round(num(rec.employerPaidTotal) + q.employerPays);
  rec.selfPaidTotal = round(num(rec.selfPaidTotal) + q.selfPays);
  const wasSuspended = st.status === 'suspended';
  rec.validUntilAbs = Math.max(rec.validUntilAbs, absMonth(S)) + p.cycleYears * 12;
  rec.cpdHours = 0;
  rec.cpdCycleStartAbs = absMonth(S);
  rec.lastRenewalAbs = absMonth(S);
  rec.suspendedUntilAbs = null;
  rec.notedStatus = 'current';
  if (q.revalidation > 0 && p.revalidationYears)
    rec.revalidationDueAbs = absMonth(S) + p.revalidationYears * 12;
  /* Stamp the held licence rows in this field, so every screen that
     reads licenceRenewals agrees with this record. */
  if (S.credentials?.licenses) {
    if (!S.credentials.licenceRenewals) S.credentials.licenceRenewals = {};
    for (const licId of S.credentials.licenses) {
      const lic = licenceById(licId);
      if (lic && p.degrees.includes(lic.reqDegree))
        S.credentials.licenceRenewals[licId] = { lastRenewedYear: S.year, validUntilYear: Math.floor((rec.validUntilAbs - 1) / 12) };
    }
  }
  const parts = [`${formatMoney(q.base, S.country)} renewal`];
  if (q.late) parts.push(`${formatMoney(q.late, S.country)} late fee`);
  if (q.revalidation) parts.push(`${formatMoney(q.revalidation, S.country)} revalidation`);
  const payerNote = q.employerPays > 0
    ? ` ${S.career.job.employer} paid ${formatMoney(q.employerPays, S.country)} of it; you paid ${formatMoney(q.selfPays, S.country)} (modelled).`
    : ` You paid the whole ${formatMoney(q.selfPays, S.country)} (modelled).`;
  recordJournal(S, `${wasSuspended ? 'Restored and renewed' : 'Renewed'} your ${p.label} licence with ${st.regulator}: ${parts.join(', ')}.${payerNote} Current until ${monthWords(rec.validUntilAbs)}; CPD starts again from zero.`, 'career');
  return { ok: true, msg: `Licence renewed until ${monthWords(rec.validUntilAbs)}. You paid ${formatMoney(q.selfPays, S.country)} of ${formatMoney(q.total, S.country)} (modelled).` };
}

/* ---- Malpractice / indemnity insurance ---- */
export function insuranceQuote(S) {
  const st = standingStatus(S);
  const rec = st ? standingRecord(S) : null;
  const p = st ? PROFESSIONS[st.profession] : null;
  let premium = 0;
  if (p) {
    premium = Math.max(round(annualGrossLocal(S) * p.premiumPctSalary), feeLocal(S, p.premiumMinUsd));
    if (rec?.premiumLoadingPct) premium = round(premium * (1 + rec.premiumLoadingPct / 100));
    if (st.probation) premium = round(premium * 1.5);
  }
  const split = payerSplit(S, 'insurance');
  const employerPays = round(premium * split.employerShare);
  const q = {
    ok: false, status: st, premium, employerPays, selfPays: premium - employerPays,
    splitWhy: split.why, excess: p ? feeLocal(S, p.excessUsd) : 0,
    loadingPct: rec?.premiumLoadingPct || 0, lock: '',
  };
  if (!st) q.lock = 'Your work carries no malpractice cover to buy.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if (st.status === 'struck_off' || rec?.struckUntilAbs) q.lock = `You were struck off${st.status === 'struck_off' ? ` until ${st.struckUntilWords}` : ''}. Cover waits until you are restored.`;
  else if (num(S.money?.cash) < q.selfPays)
    q.lock = `Your share of the premium is ${formatMoney(q.selfPays, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function buyMalpracticeCover(S) {
  ensureExtendedState(S);
  const q = insuranceQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rec = standingRecord(S);
  const p = PROFESSIONS[q.status.profession];
  if (q.selfPays > 0)
    walletMove(S, -q.selfPays, `${p.label} malpractice insurance premium, your share (modelled)`, 'career');
  rec.employerPaidTotal = round(num(rec.employerPaidTotal) + q.employerPays);
  rec.selfPaidTotal = round(num(rec.selfPaidTotal) + q.selfPays);
  rec.insuranceUntilAbs = Math.max(rec.insuranceUntilAbs || 0, absMonth(S)) + 12;
  rec.insurancePayer = q.employerPays >= q.premium ? 'employer' : q.employerPays > 0 ? 'shared' : 'self';
  const payerNote = q.employerPays > 0
    ? ` ${S.career.job.employer} paid ${formatMoney(q.employerPays, S.country)}; you paid ${formatMoney(q.selfPays, S.country)} (modelled).`
    : ` You paid the whole premium (modelled).`;
  recordJournal(S, `Malpractice cover renewed for a year: ${formatMoney(q.premium, S.country)} premium, ${formatMoney(q.excess, S.country)} excess on any claim.${payerNote} Covered until ${monthWords(rec.insuranceUntilAbs)}.`, 'career');
  return { ok: true, msg: `Covered until ${monthWords(rec.insuranceUntilAbs)}. Premium ${formatMoney(q.premium, S.country)}, you paid ${formatMoney(q.selfPays, S.country)} (modelled).` };
}

/* ---- Negligence claim ---- */
/* One claim, settled whole: demand, excess, who paid what, the record
   and the regulator's answer. The monthly tick rolls whether one
   arrives; this function is what happens when it does, so a test can
   drive the same road the tick drives. */
export function recordNegligenceClaim(S, { severity = 'moderate', settlementLocal = null } = {}) {
  const st = standingStatus(S);
  if (!st) return { ok: false, msg: 'No regulated profession, no claim.' };
  const rec = standingRecord(S);
  const p = PROFESSIONS[st.profession];
  const shape = countryShape(S);
  const sevMult = { minor: 0.35, moderate: 1, severe: 2.6 }[severity] || 1;
  const [lo, hi] = p.settlementMonths;
  const months = settlementLocal != null ? null
    : (lo + rand(S) * (hi - lo)) * shape.settleMult * sevMult;
  const settlement = settlementLocal != null ? round(settlementLocal)
    : Math.max(1, round((annualGrossLocal(S) / 12) * months));
  const excess = feeLocal(S, p.excessUsd);
  const insured = st.insured;
  const playerPays = insured ? Math.min(excess, settlement) : settlement;
  const insurerPays = settlement - playerPays;
  if (playerPays > 0)
    walletMove(S, -playerPays, insured
      ? `${p.claimWord} claim excess (modelled)`
      : `${p.claimWord} claim settlement, uninsured (modelled)`, 'career');
  rec.claims.push({
    abs: absMonth(S), year: S.year, month: S.month, severity,
    settlementLocal: settlement, playerPaidLocal: playerPays,
    insurerPaidLocal: insurerPays, insured, country: S.country,
  });
  /* The regulator's answer: an insured mistake is a record and a
     dearer premium; an uninsured or repeated one is a strike, and
     three strikes (or one severe uninsured claim) is struck off. */
  let outcome = 'recorded';
  if (!insured || severity === 'severe') { rec.strikes += 1; outcome = 'strike'; }
  rec.premiumLoadingPct = Math.min(150, (rec.premiumLoadingPct || 0) + (insured ? 25 : 50));
  adjustReputation(S, severity === 'severe' ? -6 : severity === 'moderate' ? -3 : -1);
  if (S.player?.vitals) S.player.vitals.stress = clamp((S.player.vitals.stress ?? 50) + (severity === 'severe' ? 12 : 6));
  let struck = false;
  if (rec.strikes >= 3 || (severity === 'severe' && !insured)) {
    rec.struckUntilAbs = absMonth(S) + 24;
    rec.insuranceUntilAbs = null;
    struck = true;
    outcome = 'struck_off';
  } else if (severity === 'severe' && insured) {
    rec.suspendedUntilAbs = absMonth(S) + 3;
    outcome = 'suspended';
  }
  const coverNote = insured
    ? `Your insurer paid ${formatMoney(insurerPays, S.country)} and you paid the ${formatMoney(playerPays, S.country)} excess (modelled). Next premium carries a ${rec.premiumLoadingPct}% loading.`
    : `You had no cover, so the whole ${formatMoney(settlement, S.country)} came out of your own money (modelled).`;
  const regulatorNote = struck
    ? ` ${cap(st.regulator)} struck you off the register for two years, until ${monthWords(rec.struckUntilAbs)}. You may not practise as a ${p.label} until you are restored.`
    : outcome === 'suspended'
      ? ` ${cap(st.regulator)} suspended you for three months while it reviews the case. You may not practise until ${monthWords(rec.suspendedUntilAbs)}.`
      : outcome === 'strike'
        ? ` ${cap(st.regulator)} put a strike on your record (${rec.strikes} of 3; three means struck off).`
        : ` ${cap(st.regulator)} recorded it and closed the file.`;
  recordJournal(S, `A ${p.client} brought a ${p.claimWord} claim against you. It settled for ${formatMoney(settlement, S.country)}. ${coverNote}${regulatorNote}`, 'career');
  return {
    ok: true, severity, settlement, playerPays, insurerPays, insured, outcome, struck,
    msg: `Claim settled for ${formatMoney(settlement, S.country)}. You paid ${formatMoney(playerPays, S.country)}${insured ? ' excess' : ', uninsured'} (modelled).${regulatorNote}`,
  };
}

/* ---- Struck off & reinstatement ---- */
export function reinstatementQuote(S) {
  const st = standingStatus(S);
  const rec = st ? standingRecord(S) : null;
  const p = st ? PROFESSIONS[st.profession] : null;
  const fee = p ? feeLocal(S, p.renewalFeeUsd * 4) : 0;
  const q = { ok: false, status: st, fee, lock: '' };
  if (!st) q.lock = 'Your work has no register to be restored to.';
  else if (st.status !== 'struck_off' && !(rec?.struckUntilAbs && rec.struckUntilAbs <= absMonth(S)))
    q.lock = 'You are not struck off. There is nothing to restore.';
  else if (st.status === 'struck_off')
    q.lock = `Struck off until ${st.struckUntilWords} (modelled two years). Restoration opens after that.`;
  else if (st.cpdShort > 0)
    q.lock = `Restoration needs a full CPD cycle first: ${st.cpdRequired} hours (modelled), you have ${st.cpdHours}.`;
  else if (num(S.money?.cash) < fee)
    q.lock = `The restoration hearing and fee cost ${formatMoney(fee, S.country)} (modelled). You hold ${formatMoney(round(num(S.money?.cash)), S.country)}.`;
  q.ok = !q.lock;
  return q;
}
export function applyReinstatement(S) {
  ensureExtendedState(S);
  const q = reinstatementQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const rec = standingRecord(S);
  const p = PROFESSIONS[q.status.profession];
  walletMove(S, -q.fee, `Restoration to the ${p.label} register, hearing and fee (modelled)`, 'career');
  rec.selfPaidTotal = round(num(rec.selfPaidTotal) + q.fee);
  rec.struckUntilAbs = null;
  rec.suspendedUntilAbs = null;
  rec.strikes = 1; /* the record is not wiped; one strike stays */
  rec.validUntilAbs = absMonth(S) + p.cycleYears * 12;
  rec.cpdHours = 0;
  rec.cpdCycleStartAbs = absMonth(S);
  rec.probationUntilAbs = absMonth(S) + 12;
  rec.notedStatus = 'current';
  recordJournal(S, `${cap(q.status.regulator)} restored you to the ${p.label} register after a hearing (${formatMoney(q.fee, S.country)}, modelled). Licence current until ${monthWords(rec.validUntilAbs)}, on probation for a year: cover costs half as much again and one strike stays on your record.`, 'career');
  return { ok: true, msg: `Restored to the ${p.label} register until ${monthWords(rec.validUntilAbs)}, on a year's probation (modelled).` };
}

/* What the payslip and the promotion gate read. Suspended means
   non-practising duties at half base pay (the pilot ground-duty
   shape); struck off means no practising pay at all. Grace still
   practises at full pay but cannot be promoted. */
export function practiceStatus(S) {
  const st = standingStatus(S);
  if (!st || !S.career?.job) return { status: st?.status || null, payFraction: 1, canPractise: true, canPromote: true, summary: st };
  const payFraction = st.status === 'struck_off' ? 0 : st.status === 'suspended' ? 0.5 : 1;
  return { status: st.status, payFraction, canPractise: st.canPractise, canPromote: st.canPromote, summary: st };
}

export function standingSummary(S) {
  const st = standingStatus(S);
  if (!st) return null;
  const rec = standingRecord(S);
  return {
    ...st,
    renewal: renewalQuote(S), insurance: insuranceQuote(S),
    reinstatement: reinstatementQuote(S),
    cpdCourses: CPD_COURSES.map(c => cpdQuote(S, c.id)),
    claims: [...rec.claims].slice(-5).reverse(),
    employerPaidTotal: round(num(rec.employerPaidTotal)),
    selfPaidTotal: round(num(rec.selfPaidTotal)),
  };
}

/* Monthly: warn once at each status change, roll the claim risk for
   someone actually practising, and let premium loadings decay. A
   suspended or struck-off professional takes no new claim risk —
   they are not practising — and an uninsured one in a country where
   cover is compulsory is warned, not silently fined. */
export function tickProfessionalStandingMonthly(S) {
  const st = standingStatus(S);
  if (!st || S.gameOver || (S.player?.age ?? 0) < 18) return null;
  const rec = standingRecord(S);
  const p = PROFESSIONS[st.profession];
  if (rec.notedStatus !== st.status) {
    const prev = rec.notedStatus;
    rec.notedStatus = st.status;
    if (st.status === 'grace')
      recordJournal(S, `Your ${p.label} licence lapsed at the end of ${st.validUntilWords}. You are in the ${GRACE_MONTHS}-month grace period (modelled): you may still practise, but promotion is blocked and ${st.regulator} suspends you after ${st.graceEndsWords} if you have not renewed.`, 'career');
    else if (st.status === 'suspended' && prev !== 'struck_off')
      recordJournal(S, `${cap(st.regulator)} suspended your ${p.label} licence: the renewal and CPD were not done in time. You may not practise until you renew; your employer can only give you non-practising work at half base pay (modelled).`, 'career');
    else if (st.status === 'current' && (prev === 'grace' || prev === 'suspended'))
      recordJournal(S, `Your ${p.label} licence is current again. You may practise and be promoted.`, 'career');
  }
  if (S.month === 1 && rec.premiumLoadingPct > 0)
    rec.premiumLoadingPct = Math.max(0, rec.premiumLoadingPct - 25);
  const practising = S.career?.employed && S.career?.job
    && p.tracks.includes(S.career.job.track) && st.canPractise;
  if (!practising) return null;
  if (st.coverRequired && !st.insured && rec.coverWarnedYear !== S.year) {
    rec.coverWarnedYear = S.year;
    recordJournal(S, `You are practising as a ${p.label} with no malpractice cover. Cover has been compulsory here since ${st.coverRequiredFrom} (modelled): one claim would come out of your own money, and ${st.regulator} treats uninsured practice seriously.`, 'career');
  }
  const performance = Number(S.career.job.performance ?? 70);
  const perfMult = performance < 50 ? 1.8 : performance < 65 ? 1.3 : performance >= 85 ? 0.7 : 1;
  const overtimeMult = S.career.job.workMode === 'overtime' ? 1.25 : 1;
  const chance = (p.claimChanceYear / 12) * countryShape(S).claimMult * perfMult * overtimeMult;
  if (rand(S) >= chance) return null;
  const roll = rand(S);
  const severity = roll < 0.55 ? 'minor' : roll < 0.9 ? 'moderate' : 'severe';
  return recordNegligenceClaim(S, { severity });
}
