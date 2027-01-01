/* Weak27-D — preventive & occupational health.
   Measured on weak26 88719ebd before this slice:
   - Vaccination was one flavour event (ev_health_vaccination): no
     programme, no era, no record, no fee, no protection — a 1970
     patient and a 2025 nurse read the same sticker joke, and hepatitis
     B / cervical cancer / pneumonia onset never read any vaccine.
   - Screening was a pay-per-test menu (era/age gated since batch12)
     with no organised programme: nobody was ever invited for cervical,
     breast or bowel screening at the age their country invites them,
     and attending one could not move a cancer's stage at diagnosis.
   - A job never touched the body: thirty years of construction dust,
     factory noise, night shifts or desk work left the same record as
     thirty years of anything else, and there was no workers'
     compensation claim when the work plausibly caused the condition.
   - Rehab after fracture/stroke/head injury was flavour physio events;
     recovery ran on the calendar alone, paid or not.
   - Dental and hearing ageing did not exist; eyesight was a glasses
     flag and a laser. No dentist, eye test or hearing aid could be
     bought, and poor senses cost nothing.
   - Long-term care was fully self-paid everywhere: no state share
     (German Pflegeversicherung, Japanese kaigo hoken, Dutch/Swedish
     municipal care, UK means test, US Medicaid) and no long-term-care
     insurance policy to buy while young.
   Everything priced here is MODELLED, labelled modelled wherever it is
   printed, and priced by ONE quote function per item: the button, the
   refusal and the charge read the same figure, so quote = charge.
   Programme start years are modelled from when each programme reached
   ordinary clinics in high-coverage countries, delayed by how much of
   care the public system carries (publicCoveragePct). */
import { recordJournal, recordJournalCapped, walletMove, moneyEvent } from '../core/schema.js';
import { clamp } from '../core/rng.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraUsdCost } from '../data/economy.js';
import { healthCoverShareFor } from './insuranceCompletion.js';
import { isInJail } from './jail.js';
import { careFundingLayer, careLayerWords } from './careFunding.js'; /* Weak31-B */

const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const preventionPeriodLabel = p => `${MONTHS[((p - 1) % 12 + 12) % 12]} ${Math.floor((p - 1) / 12)}`;
const coverageOf = S => getCountry(S.country)?.healthcare?.publicCoveragePct || 0;
/* Modelled programme delay: a programme that starts in a high-coverage
   country in year Y reaches a thinner public system later. */
export function programmeDelayYears(S) {
  const c = coverageOf(S);
  return c >= 0.88 ? 0 : c >= 0.8 ? 5 : c >= 0.65 ? 12 : c >= 0.45 ? 20 : 30;
}
/* The public share of a preventive fee: an organised programme in a
   high-coverage country is free at the point of use; a thinner system
   part-pays; a private policy then covers its usual share of the rest. */
function preventiveFee(S, usd, programme) {
  const list = eraUsdCost(usd, S.country, S.year);
  const c = coverageOf(S);
  let share = programme ? (c >= 0.8 ? 1 : c >= 0.65 ? 0.75 : c >= 0.45 ? 0.5 : 0.25)
    : (c >= 0.88 ? 0.5 : c >= 0.65 ? 0.25 : 0);
  /* Medicare is the American programme for the over-65s from 1966:
     preventive care there is not the uninsured price (modelled). */
  if (programme && S.country === 'usa' && (S.player?.age ?? 0) >= 65 && S.year >= 1966)
    share = Math.max(share, 0.9);
  const rest = list * (1 - share);
  const policy = healthCoverShareFor(S, 'diagnostic').share;
  const fee = Math.max(0, Math.round(rest * (1 - policy)));
  return { list, fee, publicShare: share, policyShare: policy };
}
const feeWords = (S, q) => q.fee <= 0 ? 'free'
  : `${formatMoney(q.fee, S.country)}${q.publicShare > 0 ? ` after the public share (modelled)` : q.policyShare > 0 ? ' after your health cover (modelled)' : ' (modelled)'}`;

export function ensurePrevention(S) {
  if (!S.medical || typeof S.medical !== 'object') S.medical = { conditions: [] };
  /* Weak31-E: a string prevention record on an old save is no
     record; it loads as the absent record every reader handles,
     instead of crashing the medical tab on its missing fields. */
  if (!S.medical.prevention || typeof S.medical.prevention !== 'object') {
    const age = Number(S.player?.age) || 0;
    /* Senses on an old save start where age alone puts them, never at
       a young person's 100 and never invented worse than age says. */
    S.medical.prevention = {
      vaccinations: {}, screening: {}, notifiedDue: {},
      exposure: {}, exposureControlUntil: 0, compClaims: {},
      rehab: null, rehabDone: {},
      senses: {
        dental: clamp(100 - Math.max(0, age - 40), 35, 100),
        vision: clamp(100 - Math.max(0, age - 45), 35, 100),
        hearing: clamp(100 - Math.max(0, age - 55), 35, 100),
        glasses: !!S.player?.appearance?.glasses, hearingAid: false,
        lastDentalPeriod: null, lastEyePeriod: null, lastHearingPeriod: null
      },
      ltcPolicy: null, careSupport: null, lastTickPeriod: null
    };
  }
  for (const key of ['vaccinations', 'screening', 'notifiedDue', 'exposure',
    'compClaims', 'rehabDone', 'senses'])
    if (!S.medical.prevention[key] || typeof S.medical.prevention[key] !== 'object')
      S.medical.prevention[key] = {};
  /* Weak34-E: a string senses record repaired to an empty object
     rendered its levels as NaN, and a string rehab record crashed
     the medical tab on its missing course. Senses load at the
     age-alone levels a fresh record starts from, and a rehab
     record naming no known course loads as no course running. */
  const P = S.medical.prevention;
  const age = Number(S.player?.age) || 0;
  for (const [kind, from] of [['dental', 40], ['vision', 45], ['hearing', 55]])
    if (!Number.isFinite(Number(P.senses[kind])))
      P.senses[kind] = clamp(100 - Math.max(0, age - from), 35, 100);
  if (typeof P.senses.glasses !== 'boolean')
    P.senses.glasses = !!S.player?.appearance?.glasses;
  if (typeof P.senses.hearingAid !== 'boolean') P.senses.hearingAid = false;
  if (P.rehab && (typeof P.rehab !== 'object' || !REHAB[P.rehab.condId]))
    P.rehab = null;
  return S.medical.prevention;
}
const adultLock = S => (S.player?.age ?? 0) < 18
  ? 'Your parents handle preventive care while you are under 18.' : '';

/* ------------------------------------------------------------------ *
   Vaccination. Adult programme only; childhood schedules are the
   parents' record and are not billed to a minor here. */
export const VACCINES = [
  { id: 'tetanus', label: 'Tetanus booster', from: 1960, usd: 25, intervalMonths: 120, minAge: 18, programmeAge: 18 },
  { id: 'influenza', label: 'Influenza (flu) vaccine', from: 1968, usd: 30, intervalMonths: 12, minAge: 18, programmeAge: 65, programmeChronic: ['heart_disease', 'heart_attack', 'asthma', 'copd', 'type2_diabetes', 'ckd'] },
  { id: 'pneumococcal', label: 'Pneumococcal vaccine', from: 1983, usd: 90, intervalMonths: 60, minAge: 50, programmeAge: 65 },
  { id: 'shingles', label: 'Shingles vaccine', from: 2006, usd: 180, intervalMonths: 0, minAge: 50, programmeAge: 65 },
  { id: 'hpv', label: 'HPV vaccine course', from: 2006, usd: 450, intervalMonths: 0, minAge: 18, maxAge: 26, programmeAge: 18 },
  { id: 'hepatitis_b', label: 'Hepatitis B vaccine course', from: 1982, usd: 150, intervalMonths: 0, minAge: 18, programmeTracks: ['medicine', 'nursing', 'dentistry', 'pharmacy', 'physiotherapy', 'veterinary'] },
  { id: 'covid', label: 'COVID-19 vaccine', from: 2021, usd: 40, intervalMonths: 12, minAge: 18, programmeAge: 65, programmeChronic: ['heart_disease', 'heart_attack', 'asthma', 'copd', 'type2_diabetes', 'ckd'] }
];
export function vaccineQuote(S, id) {
  const v = VACCINES.find(x => x.id === id);
  if (!v) return null;
  const P = ensurePrevention(S);
  const age = Number(S.player?.age) || 0;
  /* A vaccine reaches private clinics years before a thin public
     programme adopts it; the delay gates the programme, capped at a
     decade for private availability (modelled). */
  const startYear = v.from + (v.id === 'tetanus' || v.id === 'covid' ? 0 : Math.min(10, programmeDelayYears(S)));
  const last = P.vaccinations[id] ?? null;
  const duePeriod = last == null ? periodOf(S)
    : v.intervalMonths ? last + v.intervalMonths : null;
  const due = duePeriod != null && periodOf(S) >= duePeriod;
  const programme = age >= (v.programmeAge ?? 99)
    || (v.programmeChronic || []).some(cid => (S.medical.conditions || []).some(c => c.id === cid))
    || (v.programmeTracks || []).includes(S.career?.job?.track);
  const q = preventiveFee(S, v.usd, programme);
  let lock = adultLock(S);
  if (!lock && S.year < startYear) lock = `Not in ${S.year}: the ${v.label.toLowerCase()} reaches ordinary clinics here from ${startYear} (modelled).`;
  if (!lock && age < v.minAge) lock = `The ${v.label.toLowerCase()} starts at age ${v.minAge}, you are ${age} (modelled).`;
  if (!lock && v.maxAge && age > v.maxAge) lock = `The ${v.label.toLowerCase()} is offered to age ${v.maxAge} here, you are ${age} (modelled).`;
  if (!lock && last != null && !v.intervalMonths) lock = `You already had the ${v.label.toLowerCase()} in ${preventionPeriodLabel(last)}; it is not repeated (modelled).`;
  if (!lock && !due) lock = `Your ${v.label.toLowerCase()} is up to date until ${preventionPeriodLabel(duePeriod)} (modelled interval).`;
  return { ...v, startYear, last, due, duePeriod, programme, ...q, lock,
    words: lock || `${v.label}: ${feeWords(S, q)}${programme ? ', on the public programme for your age or work (modelled)' : ', privately (modelled)'}.` };
}
export function vaccineRows(S) {
  return VACCINES.map(v => vaccineQuote(S, v.id))
    .filter(r => S.year >= r.startYear - 0 && (S.player?.age ?? 0) >= 18);
}
export function getVaccination(S, id) {
  const q = vaccineQuote(S, id);
  if (!q) return { ok: false, msg: 'Vaccine unavailable.' };
  if (q.lock) return { ok: false, msg: q.lock };
  if (isInJail(S)) return { ok: false, msg: 'Vaccination waits until you are out; inside, the prison clinic handles emergencies only (modelled).' };
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for the ${q.label.toLowerCase()} (modelled).` };
  if (q.fee > 0) walletMove(S, -q.fee, `Vaccination: ${q.label}`, 'medical');
  const P = ensurePrevention(S);
  P.vaccinations[id] = periodOf(S);
  recordJournal(S, `You had the ${q.label.toLowerCase()}${q.fee > 0 ? ` for ${formatMoney(q.fee, S.country)} (modelled)` : ' free on the programme (modelled)'}${q.intervalMonths ? `; the next is due in ${preventionPeriodLabel(periodOf(S) + q.intervalMonths)}` : ''}. It is on your record now.`, 'health');
  return { ok: true, msg: `${q.label} done${q.fee > 0 ? `, ${formatMoney(q.fee, S.country)}` : ', free'}.` };
}

/* ------------------------------------------------------------------ *
   Organised screening programmes: invited by age and sex, on an
   interval, free where the public system carries them. Attending is
   what moves a cancer's stage at diagnosis (mortalityModel reads the
   record); screening alone still does not treat disease. */
export const SCREENING = [
  { id: 'cervical', label: 'Cervical screening', from: 1964, usd: 60, intervalMonths: 36, gender: 'f', minAge: 25, maxAge: 64, detects: ['cervical_cancer'] },
  { id: 'breast', label: 'Breast screening (mammogram)', from: 1988, usd: 140, intervalMonths: 24, gender: 'f', minAge: 50, maxAge: 70, detects: ['breast_cancer'] },
  { id: 'bowel', label: 'Bowel screening (FIT kit)', from: 2006, usd: 45, intervalMonths: 24, minAge: 50, maxAge: 74, detects: ['colon_cancer'] },
  { id: 'health_check', label: 'Midlife health check', from: 2009, usd: 90, intervalMonths: 60, minAge: 40, maxAge: 74, detects: ['hypertension', 'type2_diabetes', 'high_cholesterol'] }
];
export function screeningQuote(S, id) {
  const p = SCREENING.find(x => x.id === id);
  if (!p) return null;
  const P = ensurePrevention(S);
  const age = Number(S.player?.age) || 0;
  const startYear = p.from + programmeDelayYears(S);
  const last = P.screening[id] ?? null;
  const duePeriod = last == null ? periodOf(S) : last + p.intervalMonths;
  const due = periodOf(S) >= duePeriod;
  const q = preventiveFee(S, p.usd, true);
  let lock = adultLock(S);
  if (!lock && p.gender && S.player.gender !== p.gender)
    lock = p.gender === 'f' ? `${p.label} is for women, it does not apply to you.` : `${p.label} is for men, it does not apply to you.`;
  if (!lock && S.year < startYear) lock = `Not in ${S.year}: organised ${p.label.toLowerCase()} starts here in ${startYear} (modelled).`;
  if (!lock && age < p.minAge) lock = `${p.label} invitations start at age ${p.minAge}, you are ${age} (modelled).`;
  if (!lock && age > p.maxAge) lock = `${p.label} invitations run to age ${p.maxAge}, you are ${age} (modelled).`;
  if (!lock && !due) lock = `You attended ${p.label.toLowerCase()} in ${preventionPeriodLabel(last)}; the next invitation is due in ${preventionPeriodLabel(duePeriod)} (modelled interval).`;
  return { ...p, startYear, last, due, duePeriod, ...q, lock,
    words: lock || `${p.label}: invited now, ${feeWords(S, q)} (modelled programme).` };
}
export function screeningRows(S) {
  return SCREENING.map(p => screeningQuote(S, p.id))
    .filter(r => (S.player?.age ?? 0) >= 18 && !(r.gender && S.player.gender !== r.gender));
}
export function attendScreening(S, id) {
  const q = screeningQuote(S, id);
  if (!q) return { ok: false, msg: 'Screening programme unavailable.' };
  if (q.lock) return { ok: false, msg: q.lock };
  if (isInJail(S)) return { ok: false, msg: 'Screening invitations wait until you are out (modelled).' };
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for ${q.label.toLowerCase()} (modelled).` };
  if (q.fee > 0) walletMove(S, -q.fee, `Screening: ${q.label}`, 'medical');
  const P = ensurePrevention(S);
  P.screening[id] = periodOf(S);
  const found = (S.medical.conditions || []).filter(c => q.detects.includes(c.id));
  for (const c of found) { c.lastScreenedPeriod = periodOf(S); c.screenDetected = true; }
  recordJournal(S, found.length
    ? `You attended ${q.label.toLowerCase()}${q.fee > 0 ? ` for ${formatMoney(q.fee, S.country)} (modelled)` : ' free on the programme (modelled)'}. It flagged your recorded ${found.map(c => String(c.label || c.id).toLowerCase()).join(', ')} for review; screening alone does not treat disease, the treatment is its own step.`
    : `You attended ${q.label.toLowerCase()}${q.fee > 0 ? ` for ${formatMoney(q.fee, S.country)} (modelled)` : ' free on the programme (modelled)'}. Nothing was flagged this time; the next invitation is due in ${preventionPeriodLabel(periodOf(S) + q.intervalMonths)}.`, 'health');
  return { ok: true, msg: `${q.label} attended${q.fee > 0 ? `, ${formatMoney(q.fee, S.country)}` : ', free'}.` };
}
/* How recently the matching programme was attended, for staging. */
export function screeningRecencyYears(S, condId) {
  const p = SCREENING.find(x => x.detects.includes(condId));
  const last = p && S.medical?.prevention?.screening?.[p.id];
  return last == null ? null : Math.max(0, (periodOf(S) - last) / 12);
}

/* ------------------------------------------------------------------ *
   Occupational exposure: the job reaches the body over years, not in
   one roll. Months accrue while employed; only long accrual (8+ years)
   moves onset weights, and controls requested at work halve the rate.
   A condition the exposure plausibly caused can be claimed against
   the workers' compensation scheme of the country and era. */
export const EXPOSURES = {
  dust: { label: 'dust and fibres', conditions: ['copd', 'asthma'] },
  chemical: { label: 'chemicals and fumes', conditions: ['asthma', 'copd'] },
  noise: { label: 'loud noise', conditions: [] },
  night_shift: { label: 'night shifts', conditions: ['hypertension', 'type2_diabetes'] },
  lifting: { label: 'heavy lifting', conditions: ['arthritis'] },
  sedentary: { label: 'desk work all day', conditions: ['type2_diabetes', 'hypertension', 'high_cholesterol'] },
  infection: { label: 'infection contact', conditions: ['pneumonia', 'hepatitis_b'] }
};
const TRACK_EXPOSURE = {
  civil_eng: ['dust', 'noise', 'lifting'], trades: ['dust', 'noise', 'chemical', 'lifting'],
  engineering: ['noise', 'chemical'], aviation: ['noise', 'night_shift'],
  medicine: ['night_shift', 'infection'], nursing: ['night_shift', 'infection', 'lifting'],
  dentistry: ['infection'], pharmacy: ['infection'], physiotherapy: ['infection', 'lifting'],
  veterinary: ['infection', 'lifting'], teaching: ['infection'],
  hospitality: ['night_shift', 'lifting'], bpo: ['night_shift', 'sedentary'],
  government: ['sedentary'], entry: ['lifting'],
  tech: ['sedentary'], accounting: ['sedentary'], business: ['sedentary'], investment: ['sedentary'],
  marketing: ['sedentary'], sales: ['sedentary'], hr: ['sedentary'], consulting: ['sedentary'],
  product: ['sedentary'], law: ['sedentary'], prosecutor: ['sedentary'], architect: ['sedentary'],
  analytics: ['sedentary'], data_science: ['sedentary'], cybersecurity: ['sedentary'],
  product_design: ['sedentary'], qa_engineering: ['sedentary'], academia: ['sedentary'],
  media: ['sedentary'], psychology: ['sedentary'], surgery: ['night_shift', 'infection'],
  pediatrics: ['infection'], cardiology: ['night_shift', 'infection']
};
export function exposureProfileFor(S) {
  const job = S.career?.employed ? S.career.job : null;
  if (!job) return [];
  const kinds = new Set(TRACK_EXPOSURE[job.track] || []);
  const title = `${job.title || ''} ${job.employer || ''}`.toLowerCase();
  if (/min(e|ing)|quarry|cement|construction|builder|demolition/.test(title)) { kinds.add('dust'); kinds.add('noise'); }
  if (/farm|agricultur|factory|chemical|paint|weld|garage|mechanic/.test(title)) kinds.add('chemical');
  if (/warehouse|delivery|driver|porter|removal/.test(title)) kinds.add('lifting');
  if (/security|police|night|shift/.test(title)) kinds.add('night_shift');
  if (/hospital|clinic|care home|nurs/.test(title)) kinds.add('infection');
  return [...kinds];
}
export function exposureSummary(S) {
  const P = ensurePrevention(S);
  const current = exposureProfileFor(S);
  const rows = Object.entries(P.exposure || {})
    .filter(([, m]) => m > 0)
    .map(([kind, months]) => ({ kind, label: EXPOSURES[kind]?.label || kind, months,
      years: Math.floor(months / 12), current: current.includes(kind) }))
    .sort((a, b) => b.months - a.months);
  return { current, rows, controlled: periodOf(S) < (P.exposureControlUntil || 0) };
}
/* Employer duties are era and country facts: health surveillance and
   protective equipment are a legal duty in high-coverage countries
   from the 1970s, later and thinner elsewhere (modelled). */
export function workplaceCheckQuote(S) {
  const current = exposureProfileFor(S);
  const dutyFrom = 1974 + programmeDelayYears(S);
  const P = ensurePrevention(S);
  let lock = adultLock(S);
  if (!lock && !current.length) lock = 'You are not in a job with a recorded exposure just now.';
  if (!lock && S.year < dutyFrom) lock = `Not in ${S.year}: a legal duty of workplace health surveillance reaches employers here from ${dutyFrom} (modelled); before that, protection is whatever the boss feels like.`;
  if (!lock && periodOf(S) < (P.exposureControlUntil || 0))
    lock = `Your workplace controls are in place until ${preventionPeriodLabel(P.exposureControlUntil)} (modelled).`;
  return { current, dutyFrom, lock, fee: 0,
    words: lock || `Ask for a workplace health check and protective equipment for ${current.map(k => EXPOSURES[k].label).join(', ')}: free, it is the employer's duty here in ${S.year} (modelled). It halves how fast exposure builds for two years.` };
}
export function requestWorkplaceCheck(S) {
  const q = workplaceCheckQuote(S);
  if (q.lock) return { ok: false, msg: q.lock };
  const P = ensurePrevention(S);
  P.exposureControlUntil = periodOf(S) + 24;
  recordJournal(S, `Your employer ran a health check and issued protective equipment for ${q.current.map(k => EXPOSURES[k].label).join(', ')} (modelled duty). Exposure now builds at half rate until ${preventionPeriodLabel(P.exposureControlUntil)}.`, 'health');
  return { ok: true, msg: 'Workplace health check done, controls in place for two years (modelled).' };
}
const COMP_SCHEMES = {
  egy: 'social insurance work-injury cover', gbr: 'Industrial Injuries Disablement Benefit',
  usa: "workers' compensation", deu: 'the Berufsgenossenschaft', fra: 'accident du travail cover',
  jpn: "workers' accident compensation", sau: 'GOSI occupational hazards cover',
  uae: 'employer work-injury liability', ind: "Employees' State Insurance work-injury cover",
  bra: 'INSS work-accident benefit', can: "provincial workers' compensation",
  aus: "workers' compensation", nld: 'employer sickness and disability cover',
  che: 'accident insurance (UVG)', swe: 'work-injury insurance', ita: 'INAIL work-injury cover',
  sgp: 'Work Injury Compensation', tur: 'SGK work-accident cover'
};
export function workersCompQuote(S, condId) {
  const P = ensurePrevention(S);
  const cond = (S.medical.conditions || []).find(c => c.id === condId);
  const kinds = Object.keys(EXPOSURES).filter(k => EXPOSURES[k].conditions.includes(condId));
  const months = Math.max(0, ...kinds.map(k => P.exposure?.[k] || 0));
  const needed = condId === 'hepatitis_b' || condId === 'pneumonia' ? 24 : 96;
  const kind = kinds.find(k => (P.exposure?.[k] || 0) === months);
  const gross = Math.max(0, Number(S.career?.job?.monthlyGross) || 0);
  const amount = Math.round(Math.min(gross * 3, eraUsdCost(9000, S.country, S.year)));
  let lock = adultLock(S);
  if (!lock && !cond) lock = 'That condition is not on your record.';
  if (!lock && !kinds.length) lock = `${cond.label} is not a condition work exposure is recognised for (modelled list).`;
  if (!lock && P.compClaims[condId]) lock = `You already claimed for ${String(cond.label).toLowerCase()} in ${preventionPeriodLabel(P.compClaims[condId])}; one claim per condition (modelled).`;
  if (!lock && months < needed) lock = `A claim needs ${needed / 12} years of recorded ${kinds.map(k => EXPOSURES[k].label).join(' or ')} exposure; your record holds ${Math.floor(months / 12)} year${Math.floor(months / 12) === 1 ? '' : 's'} (modelled threshold).`;
  if (!lock && amount <= 0) lock = 'A claim is read off your current pay, and you have no paid job on record just now (modelled).';
  return { condId, cond, kind, months, needed, amount, scheme: COMP_SCHEMES[S.country] || 'work-injury cover', lock,
    words: lock || `Claim ${formatMoney(amount, S.country)} from ${COMP_SCHEMES[S.country] || 'work-injury cover'} for ${String(cond.label).toLowerCase()} after ${Math.floor(months / 12)} years of ${EXPOSURES[kind].label} (modelled award, three months of pay capped).` };
}
export function claimWorkersComp(S, condId) {
  const q = workersCompQuote(S, condId);
  if (q.lock) return { ok: false, msg: q.lock };
  const P = ensurePrevention(S);
  P.compClaims[condId] = periodOf(S);
  moneyEvent(S, q.amount, { label: `Work-injury claim: ${q.cond.label}`, category: 'medical',
    line: `Your ${q.scheme} claim for ${String(q.cond.label).toLowerCase()} was accepted after ${Math.floor(q.months / 12)} years of ${EXPOSURES[q.kind].label}: ${formatMoney(q.amount, S.country)} paid (modelled award). The condition itself still needs its own treatment.` });
  return { ok: true, msg: `Claim paid: ${formatMoney(q.amount, S.country)} (modelled).` };
}
export function compClaimRows(S) {
  return (S.medical.conditions || []).map(c => workersCompQuote(S, c.id)).filter(r => !r.lock);
}

/* ------------------------------------------------------------------ *
   Rehab after injury: a course over months, not a flavour event.
   The public share follows coverage; completing it is what reduces
   the condition's yearly weight. Stopping unpaid ends the course. */
export const REHAB = {
  fracture: { label: 'Fracture rehabilitation', months: 3, usdMonthly: 220 },
  stroke_recovery: { label: 'Stroke rehabilitation', months: 6, usdMonthly: 320 },
  head_injury: { label: 'Head-injury rehabilitation', months: 4, usdMonthly: 300 },
  heart_attack: { label: 'Cardiac rehabilitation', months: 3, usdMonthly: 260 }
};
export function rehabQuote(S, condId) {
  const spec = REHAB[condId];
  if (!spec) return null;
  const P = ensurePrevention(S);
  const cond = (S.medical.conditions || []).find(c => c.id === condId);
  const q = preventiveFee(S, spec.usdMonthly, true);
  let lock = adultLock(S);
  if (!lock && !cond) lock = 'That injury is not on your record.';
  if (!lock && P.rehab) lock = `You are already on a ${REHAB[P.rehab.condId].label.toLowerCase()} course until ${preventionPeriodLabel(P.rehab.untilPeriod)} (modelled).`;
  if (!lock && P.rehabDone[condId]) lock = `You already completed rehabilitation for this ${String(cond.label).toLowerCase()} (modelled).`;
  return { condId, cond, ...spec, monthly: q.fee, total: q.fee * spec.months, lock,
    words: lock || `${spec.label}: ${spec.months} months at ${q.fee > 0 ? `${formatMoney(q.fee, S.country)} a month` : 'no charge'} (modelled public share), ${formatMoney(q.fee * spec.months, S.country)} in all. Finishing it eases the condition's yearly weight.` };
}
export function rehabRows(S) {
  return Object.keys(REHAB).map(id => rehabQuote(S, id)).filter(r => r && r.cond && !r.lock);
}
export function startRehab(S, condId) {
  const q = rehabQuote(S, condId);
  if (!q) return { ok: false, msg: 'Rehabilitation unavailable for that condition.' };
  if (q.lock) return { ok: false, msg: q.lock };
  if (isInJail(S)) return { ok: false, msg: 'Rehabilitation courses wait until you are out (modelled).' };
  if (S.money.cash < q.monthly) return { ok: false, msg: `Need ${formatMoney(q.monthly, S.country)} for the first month of ${q.label.toLowerCase()} (modelled).` };
  const P = ensurePrevention(S);
  P.rehab = { condId, startedPeriod: periodOf(S), untilPeriod: periodOf(S) + q.months, monthly: q.monthly, months: q.months };
  recordJournal(S, `You started ${q.label.toLowerCase()}: ${q.months} months${q.monthly > 0 ? ` at ${formatMoney(q.monthly, S.country)} a month (modelled)` : ' at no charge (modelled public share)'}, charged monthly. Skipping payment ends the course.`, 'health');
  return { ok: true, msg: `${q.label} started, ${q.months} months (modelled).` };
}

/* ------------------------------------------------------------------ *
   Dental, vision and hearing ageing. Levels fall with age (and with
   noise exposure for hearing, diabetes for eyes and teeth); checkups
   and aids are bought at modelled prices with the public share the
   country carries. A poor unaided sense is a monthly weight, capped
   and journalled yearly, never a death roll. */
export const SENSES = {
  dental: { label: 'Teeth', checkLabel: 'Dentist checkup and clean', checkUsd: 80, aidLabel: 'Dental treatment course', aidUsd: 600, intervalMonths: 12 },
  vision: { label: 'Eyesight', checkLabel: 'Eye test', checkUsd: 60, aidLabel: 'Glasses', aidUsd: 150, intervalMonths: 24 },
  hearing: { label: 'Hearing', checkLabel: 'Hearing test', checkUsd: 70, aidLabel: 'Hearing aid', aidUsd: 1200, intervalMonths: 24 }
};
const senseAided = (P, kind) => kind === 'vision' ? !!P.senses.glasses
  : kind === 'hearing' ? !!P.senses.hearingAid : P.senses.dental >= 60;
export function senseRows(S) {
  const P = ensurePrevention(S);
  return Object.entries(SENSES).map(([kind, spec]) => {
    const level = Math.round(P.senses[kind]);
    const aided = senseAided(P, kind);
    const check = preventiveFee(S, spec.checkUsd, coverageOf(S) >= 0.8);
    const aid = preventiveFee(S, spec.aidUsd, kind === 'hearing' && coverageOf(S) >= 0.85);
    const lastKey = kind === 'dental' ? 'lastDentalPeriod' : kind === 'vision' ? 'lastEyePeriod' : 'lastHearingPeriod';
    const last = P.senses[lastKey];
    const checkDue = last == null || periodOf(S) >= last + spec.intervalMonths;
    return { kind, ...spec, level, aided, checkFee: check.fee, aidFee: aid.fee, checkDue, last,
      state: level >= 75 ? 'good' : level >= 55 ? 'wearing' : level >= 45 ? 'poor' : 'very poor',
      words: `${spec.label}: ${level}/100${aided && kind !== 'dental' ? ', aided' : ''} (modelled ageing).` };
  });
}
export function senseCheckup(S, kind) {
  const spec = SENSES[kind];
  if (!spec) return { ok: false, msg: 'Checkup unavailable.' };
  const lock = adultLock(S);
  if (lock) return { ok: false, msg: lock };
  const row = senseRows(S).find(r => r.kind === kind);
  if (!row.checkDue) return { ok: false, msg: `Your ${spec.checkLabel.toLowerCase()} is up to date until ${preventionPeriodLabel(row.last + spec.intervalMonths)} (modelled interval).` };
  if (S.money.cash < row.checkFee) return { ok: false, msg: `Need ${formatMoney(row.checkFee, S.country)} for the ${spec.checkLabel.toLowerCase()} (modelled).` };
  if (row.checkFee > 0) walletMove(S, -row.checkFee, spec.checkLabel, 'medical');
  const P = ensurePrevention(S);
  const lastKey = kind === 'dental' ? 'lastDentalPeriod' : kind === 'vision' ? 'lastEyePeriod' : 'lastHearingPeriod';
  P.senses[lastKey] = periodOf(S);
  if (kind === 'dental') P.senses.dental = clamp(P.senses.dental + 12, 0, 100);
  recordJournal(S, kind === 'dental'
    ? `Dentist checkup and clean${row.checkFee > 0 ? ` for ${formatMoney(row.checkFee, S.country)} (modelled)` : ' at no charge (modelled)'}: your teeth are ${Math.round(P.senses.dental)}/100 now.`
    : `${spec.checkLabel}${row.checkFee > 0 ? ` for ${formatMoney(row.checkFee, S.country)} (modelled)` : ' at no charge (modelled)'}: your ${spec.label.toLowerCase()} is ${row.level}/100${row.level < 55 && !row.aided ? `; ${spec.aidLabel.toLowerCase()} would help` : ''}.`, 'health');
  return { ok: true, msg: `${spec.checkLabel} done${row.checkFee > 0 ? `, ${formatMoney(row.checkFee, S.country)}` : ', free'}.` };
}
export function buySenseAid(S, kind) {
  const spec = SENSES[kind];
  if (!spec) return { ok: false, msg: 'Aid unavailable.' };
  const lock = adultLock(S);
  if (lock) return { ok: false, msg: lock };
  const P = ensurePrevention(S);
  if (kind === 'vision' && P.senses.glasses) return { ok: false, msg: 'You already wear glasses; a new pair waits until these wear out (modelled).' };
  if (kind === 'hearing' && P.senses.hearingAid) return { ok: false, msg: 'You already have a hearing aid (modelled).' };
  if (kind === 'dental' && P.senses.dental >= 60) return { ok: false, msg: `Your teeth are ${Math.round(P.senses.dental)}/100; a treatment course is for teeth under 60 (modelled).` };
  const row = senseRows(S).find(r => r.kind === kind);
  if (S.money.cash < row.aidFee) return { ok: false, msg: `Need ${formatMoney(row.aidFee, S.country)} for ${spec.aidLabel.toLowerCase()} (modelled).` };
  if (row.aidFee > 0) walletMove(S, -row.aidFee, spec.aidLabel, 'medical');
  if (kind === 'vision') { P.senses.glasses = true; if (S.player.appearance) S.player.appearance.glasses = true; }
  if (kind === 'hearing') P.senses.hearingAid = true;
  if (kind === 'dental') P.senses.dental = clamp(Math.max(P.senses.dental, 85), 0, 100);
  recordJournal(S, kind === 'dental'
    ? `Dental treatment course${row.aidFee > 0 ? ` for ${formatMoney(row.aidFee, S.country)} (modelled)` : ' at no charge (modelled)'}: fillings and repairs done, your teeth are ${Math.round(P.senses.dental)}/100.`
    : `You got ${spec.aidLabel.toLowerCase()}${row.aidFee > 0 ? ` for ${formatMoney(row.aidFee, S.country)} (modelled)` : ' at no charge on the public share (modelled)'}; your ${spec.label.toLowerCase()} is aided now.`, 'health');
  return { ok: true, msg: `${spec.aidLabel} done${row.aidFee > 0 ? `, ${formatMoney(row.aidFee, S.country)}` : ', free'}.` };
}

/* ------------------------------------------------------------------ *
   Long-term-care funding. The care price itself stays with
   oldAgeCareQuote; this owns who pays it: a state share claimed by
   assessment (scheme, era and means by country, modelled), and a
   long-term-care policy bought while young that pays half of what
   the state leaves. Unclaimed and uninsured, the player pays the
   whole quoted price exactly as before. */
const CARE_SCHEMES = {
  deu: { share: 0.45, from: 1995, name: 'Pflegeversicherung (long-term-care insurance)' },
  jpn: { share: 0.7, from: 2000, name: 'kaigo hoken (long-term-care insurance)' },
  nld: { share: 0.75, from: 1968, name: 'municipal long-term care' },
  swe: { share: 0.8, from: 1960, name: 'municipal elderly care' },
  gbr: { share: 0.7, from: 1948, name: 'local-authority care funding', meansTested: true },
  usa: { share: 0.8, from: 1965, name: 'Medicaid long-term care', meansTested: true },
  fra: { share: 0.4, from: 2002, name: 'allocation personnalisée d’autonomie' },
  can: { share: 0.5, from: 1960, name: 'provincial long-term care' },
  aus: { share: 0.55, from: 1997, name: 'Commonwealth aged-care subsidy' },
  che: { share: 0.35, from: 2011, name: 'cantonal care contribution' },
  ita: { share: 0.35, from: 1980, name: 'regional care allowance' },
  sgp: { share: 0.3, from: 2002, name: 'CareShield and means-tested subsidies' },
  egy: { share: 0.05, from: 1960, name: 'state care support (family carries most care)' },
  sau: { share: 0.1, from: 1960, name: 'state care support (family carries most care)' },
  uae: { share: 0.1, from: 1960, name: 'state care support (family carries most care)' },
  ind: { share: 0.05, from: 1960, name: 'state care support (family carries most care)' },
  bra: { share: 0.1, from: 1988, name: 'SUS and social-assistance care support' },
  tur: { share: 0.15, from: 2005, name: 'home-care allowance (evde bakım)' }
};
export function careSupportQuote(S) {
  const scheme = CARE_SCHEMES[S.country]
    || { share: Math.round(coverageOf(S) * 50) / 100, from: 1960, name: 'state care support' };
  const P = ensurePrevention(S);
  const liquid = Math.max(0, Number(S.money?.cash) || 0) + Math.max(0, Number(S.money?.savings) || 0);
  const meansLimit = eraUsdCost(35000, S.country, S.year);
  let share = scheme.share;
  if (S.year < scheme.from) share = 0;
  if (scheme.meansTested && liquid > meansLimit) share = S.country === 'gbr' ? 0.15 : 0;
  let lock = '';
  if (!S.oldAgeCare) lock = 'Arrange care first; state support is assessed against a care arrangement (modelled).';
  else if (P.careSupport) lock = `State care support is already assessed at ${Math.round(P.careSupport.share * 100)}% of the care price (modelled).`;
  else if (share <= 0) lock = S.year < scheme.from
    ? `Not in ${S.year}: ${scheme.name} starts here in ${scheme.from} (modelled); care is family and self-paid before that.`
    : `Your liquid money (${formatMoney(liquid, S.country)}) is above the modelled means limit (${formatMoney(meansLimit, S.country)}), so ${scheme.name} pays nothing here; spend down or self-pay (modelled).`;
  return { ...scheme, share, liquid, meansLimit, lock,
    words: lock || `Claim ${scheme.name}: the state pays ${Math.round(share * 100)}% of the care price (modelled${scheme.meansTested ? ', means-tested' : ''}), assessed once and held while this care runs.` };
}
export function claimCareSupport(S) {
  const q = careSupportQuote(S);
  if (q.lock) return { ok: false, msg: q.lock };
  const P = ensurePrevention(S);
  P.careSupport = { share: q.share, name: q.name, claimedPeriod: periodOf(S) };
  recordJournal(S, `Your care was assessed under ${q.name}: the state pays ${Math.round(q.share * 100)}% of the care price from now on (modelled). Your share is printed on the Medical tab before it is charged.`, 'health');
  return { ok: true, msg: `State pays ${Math.round(q.share * 100)}% of care (modelled).` };
}
export function ltcPolicyQuote(S) {
  const P = ensurePrevention(S);
  const age = Number(S.player?.age) || 0;
  const ageFactor = age < 50 ? 1 : age < 60 ? 1.6 : 2.4;
  const premium = Math.max(1, eraUsdCost(Math.round(90 * ageFactor), S.country, S.year));
  let lock = adultLock(S);
  if (!lock && P.ltcPolicy) lock = `Your long-term-care policy is running at ${formatMoney(P.ltcPolicy.premium, S.country)} a month (modelled).`;
  if (!lock && age < 40) lock = `Long-term-care policies are sold from age 40 here, you are ${age} (modelled).`;
  if (!lock && age >= 70) lock = `Long-term-care policies are not sold at ${age} here; underwriting closes at 70 (modelled).`;
  if (!lock && S.year < 1985) lock = `Not in ${S.year}: long-term-care insurance reaches ordinary buyers here from 1985 (modelled).`;
  return { premium, lock,
    words: lock || `Long-term-care policy: ${formatMoney(premium, S.country)} a month locked at your age (modelled), pays half of whatever care costs the state leaves, for as long as care runs. Two missed premiums lapse it.` };
}
export function buyLtcPolicy(S) {
  const q = ltcPolicyQuote(S);
  if (q.lock) return { ok: false, msg: q.lock };
  if (S.money.cash < q.premium) return { ok: false, msg: `Need ${formatMoney(q.premium, S.country)} for the first premium (modelled).` };
  const P = ensurePrevention(S);
  P.ltcPolicy = { premium: q.premium, sincePeriod: periodOf(S), missed: 0, country: S.country };
  recordJournal(S, `You bought a long-term-care policy at ${formatMoney(q.premium, S.country)} a month (modelled), charged monthly. If care comes, it pays half of what the state leaves.`, 'health');
  return { ok: true, msg: `Policy running, ${formatMoney(q.premium, S.country)} a month (modelled).` };
}
export function cancelLtcPolicy(S) {
  const P = ensurePrevention(S);
  if (!P.ltcPolicy) return { ok: false, msg: 'No long-term-care policy to cancel.' };
  P.ltcPolicy = null;
  recordJournal(S, 'You cancelled your long-term-care policy. Premiums paid stay paid; care from now is state share and your own money (modelled).', 'health');
  return { ok: true, msg: 'Policy cancelled.' };
}
/* Who pays a gross care price this month. The card prints this split
   and the monthly charge reads it, so quote = charge. */
export function careFundingSplit(S, grossMonthly) {
  const gross = Math.max(0, Math.round(Number(grossMonthly) || 0));
  const P = S.medical?.prevention;
  const stateShare = P?.careSupport?.share || 0;
  /* Weak31-B: means test / full funding / family top-up / deferred
     charge layer over this split. The means assessment replaces the
     claimed scheme share (never both), full funding pays the whole
     price, and with none of them arranged the split is exactly the
     weak27-D figure and words. */
  const layer = careFundingLayer(S, gross, { schemeState: Math.round(gross * stateShare), hasPolicy: !!P?.ltcPolicy });
  if (layer.active) return { gross, state: layer.state, policy: layer.policy, family: layer.family,
    deferred: layer.deferred, youPay: layer.youPay, stateShare, chc: layer.chc, means: layer.means,
    words: gross <= 0 ? '' : careLayerWords(S, gross, layer) };
  const state = layer.state, policy = layer.policy, youPay = layer.youPay;
  return { gross, state, policy, family: 0, deferred: 0, youPay, stateShare,
    words: gross <= 0 ? '' : state || policy
      ? `Of the ${formatMoney(gross, S.country)} care price, ${state ? `the state pays ${formatMoney(state, S.country)}` : ''}${state && policy ? ' and ' : ''}${policy ? `your long-term-care policy pays ${formatMoney(policy, S.country)}` : ''}; you pay ${formatMoney(youPay, S.country)} a month (modelled).`
      : `You pay the whole ${formatMoney(gross, S.country)} care price yourself (modelled); no state support is assessed and no long-term-care policy is running.` };
}

/* ------------------------------------------------------------------ *
   What prevention does to onset. Vaccination cuts the weight of the
   disease it prevents; eight-plus years of an exposure raises the
   weight of the conditions that exposure is recognised for. Bounded,
   and read by the one onset pick in healthDirectorEngine. */
export function preventionOnsetFactor(S, condId) {
  const P = S.medical?.prevention;
  if (!P) return 1;
  let f = 1;
  const period = periodOf(S);
  const current = id => P.vaccinations?.[id] != null
    && period - P.vaccinations[id] <= (VACCINES.find(v => v.id === id)?.intervalMonths || 1200);
  if (condId === 'hepatitis_b' && P.vaccinations?.hepatitis_b != null) f *= 0.15;
  if (condId === 'cervical_cancer' && P.vaccinations?.hpv != null) f *= 0.3;
  if (condId === 'pneumonia') {
    if (current('pneumococcal')) f *= 0.5;
    if (current('influenza')) f *= 0.7;
    if (current('covid')) f *= 0.85;
  }
  for (const [kind, spec] of Object.entries(EXPOSURES)) {
    if (!spec.conditions.includes(condId)) continue;
    const months = P.exposure?.[kind] || 0;
    if (months >= 96) f *= Math.min(1.6, 1 + (months - 96) / 240);
  }
  return Math.round(f * 1000) / 1000;
}

/* ------------------------------------------------------------------ *
   The monthly tick: exposure accrues, rehab and the LTC premium are
   charged, senses age each January, due invitations are journalled
   once per cycle. Idempotent within a period. */
export function tickPreventiveMonthly(S) {
  if (!S.player?.alive || S.gameOver) return null;
  const P = ensurePrevention(S);
  const period = periodOf(S);
  if (P.lastTickPeriod === period) return null;
  const first = P.lastTickPeriod == null;
  P.lastTickPeriod = period;
  if ((S.player.age ?? 0) < 18) return null;

  /* Exposure accrues only in the job, halved while controls run. */
  if (!isInJail(S)) {
    const rate = period < (P.exposureControlUntil || 0) ? 0.5 : 1;
    for (const kind of exposureProfileFor(S))
      P.exposure[kind] = Math.round(((P.exposure[kind] || 0) + rate) * 10) / 10;
  }

  /* Rehab course: charged monthly, completion eases the condition. */
  if (P.rehab) {
    const r = P.rehab;
    if (r.monthly > 0 && S.money.cash < r.monthly) {
      recordJournal(S, `The ${REHAB[r.condId].label.toLowerCase()} month (${formatMoney(r.monthly, S.country)}, modelled) could not be paid, so the course ended unfinished.`, 'health');
      P.rehab = null;
    } else {
      if (r.monthly > 0) walletMove(S, -r.monthly, REHAB[r.condId].label, 'medical');
      if (period >= r.untilPeriod) {
        const cond = (S.medical.conditions || []).find(c => c.id === r.condId);
        if (cond) {
          cond.annualHealthHit = Math.max(0, (cond.annualHealthHit || 0) - 1);
          if (r.condId === 'stroke_recovery' || r.condId === 'head_injury') cond.managed = true;
          cond.rehabCompletedPeriod = period;
        }
        P.rehabDone[r.condId] = period;
        S.player.vitals.health = clamp(S.player.vitals.health + 6);
        S.player.vitals.happiness = clamp(S.player.vitals.happiness + 4);
        recordJournal(S, `You finished ${REHAB[r.condId].label.toLowerCase()} (${r.months} months, modelled). ${cond ? `Your ${String(cond.label).toLowerCase()} weighs less each year now.` : 'The injury it was for has healed.'}`, 'health');
        P.rehab = null;
      }
    }
  }

  /* LTC premium: two missed months lapse it, named in the journal. */
  if (P.ltcPolicy) {
    const pol = P.ltcPolicy;
    if (S.money.cash >= pol.premium) {
      walletMove(S, -pol.premium, 'Long-term-care policy premium', 'insurance');
      pol.missed = 0;
    } else if (++pol.missed >= 2) {
      P.ltcPolicy = null;
      recordJournal(S, `Your long-term-care policy lapsed after two missed premiums of ${formatMoney(pol.premium, S.country)} (modelled). Care from now is state share and your own money.`, 'health');
    } else {
      recordJournal(S, `This month's long-term-care premium (${formatMoney(pol.premium, S.country)}, modelled) could not be paid; one more missed month lapses the policy.`, 'health');
    }
  }

  /* Senses age each January; a poor unaided sense weighs monthly. */
  if (S.month === 1 && !first) {
    const age = Number(S.player.age) || 0;
    const diabetes = (S.medical.conditions || []).some(c => c.id === 'type2_diabetes' || c.id === 'type1_diabetes');
    if (age > 40) P.senses.dental = clamp(P.senses.dental - (diabetes ? 2 : 1), 20, 100);
    if (age > 45) P.senses.vision = clamp(P.senses.vision - (diabetes ? 2 : 1), 20, 100);
    if (age > 55) P.senses.hearing = clamp(P.senses.hearing - 1 - Math.min(2, Math.floor((P.exposure.noise || 0) / 120)), 20, 100);
  }
  const poorUnaided = Object.entries(SENSES)
    .filter(([kind]) => P.senses[kind] < 45 && !senseAided(P, kind))
    .map(([kind, spec]) => ({ kind, label: spec.label }));
  if (poorUnaided.length && !isInJail(S)) {
    S.player.vitals.stress = clamp((S.player.vitals.stress || 0) + 1);
    /* Said in January only and capped at three in a life, as the
       header above promises (journalled yearly): monthly at a cap of
       twelve put the same line in the journal twelve times. */
    if (S.month === 1) recordJournalCapped(S, 'senses_poor', [
      `Your ${poorUnaided.map(r => r.label.toLowerCase()).join(' and ')} ${poorUnaided.length > 1 || poorUnaided[0].kind === 'dental' ? 'are' : 'is'} poor and unaided; ordinary days take more out of you. The Medical tab prices the help (modelled).`
    ], 'health', 3);
  }

  /* Due invitations, once per cycle, never a monthly nag. Scanned
     quarterly: an invitation journalled within the quarter it falls
     due is the same invitation, and the probe lives stay fast. */
  if (!isInJail(S) && (S.month % 3 === 1 || first)) {
    for (const row of [...screeningRows(S), ...vaccineRows(S)]) {
      if (row.lock || !row.due) continue;
      const key = row.id + ':' + (row.last ?? 'never'); /* one invitation per cycle: duePeriod moves monthly while unattended, the last attendance does not */
      if (P.notifiedDue[key]) continue;
      P.notifiedDue[key] = period;
      recordJournal(S, row.detects
        ? `Invitation: ${row.label.toLowerCase()} is due, ${row.fee > 0 ? `${formatMoney(row.fee, S.country)}` : 'free'} on the programme (modelled). Book it on the Medical tab.`
        : `Reminder: your ${row.label.toLowerCase()} is due, ${row.fee > 0 ? formatMoney(row.fee, S.country) : 'free'} (modelled). Book it on the Medical tab.`, 'health');
    }
  }
  return P;
}

/* ------------------------------------------------------------------ *
   The Medical-tab card. Buttons print the quote that charges. */
export function renderPreventiveHtml(S, esc) {
  if ((S.player?.age ?? 0) < 18) return '';
  const P = ensurePrevention(S);
  const btn = (kind, id, label, disabled) =>
    `<button class="btn btn-sm" data-action="preventive" data-kind="${kind}" data-id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const vaccines = vaccineRows(S).filter(r => !r.lock || r.due);
  const screening = screeningRows(S);
  const exposure = exposureSummary(S);
  const check = workplaceCheckQuote(S);
  const claims = compClaimRows(S);
  const rehab = rehabRows(S);
  const senses = senseRows(S);
  const support = careSupportQuote(S);
  const policy = ltcPolicyQuote(S);
  const split = S.oldAgeCare?.monthly ? careFundingSplit(S, S.oldAgeCare.monthly) : null;
  const cash = S.money.cash;
  return `<div class="card" style="margin:8px 0"><strong>Prevention, work and senses</strong>
    <div class="muted ui-note-xs">Modelled programmes by country and era, not sourced schedules. Every price printed is the price charged.</div>
    ${vaccines.length ? `<div style="margin-top:8px"><strong>Vaccinations due</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${vaccines.map(r => btn('vaccine', r.id, `${esc(r.label)} · ${r.fee > 0 ? esc(formatMoney(r.fee, S.country)) : 'free'}`, !!r.lock || cash < r.fee)).join('')}</div><div class="muted ui-note-xs">${vaccines.map(r => esc(r.words)).join(' ')}</div></div>` : ''}
    ${screening.length ? `<div style="margin-top:8px"><strong>Screening invitations</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${screening.map(r => btn('screening', r.id, `${esc(r.label)} · ${r.lock ? 'not due' : r.fee > 0 ? esc(formatMoney(r.fee, S.country)) : 'free'}`, !!r.lock || cash < r.fee)).join('')}</div><div class="muted ui-note-xs">${screening.map(r => esc(r.words)).join(' ')}</div></div>` : ''}
    ${exposure.rows.length || exposure.current.length ? `<div style="margin-top:8px"><strong>Work exposure</strong><div class="muted ui-note-xs">${exposure.rows.length ? exposure.rows.map(r => `${esc(r.label)}: ${r.years} year${r.years === 1 ? '' : 's'} recorded${r.current ? ', current job' : ''}`).join('; ') + ' (modelled).' : 'No exposure recorded yet.'} ${esc(check.words)}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${check.lock ? '' : btn('workplace-check', '', 'Workplace health check · free', false)}${claims.map(r => btn('workers-comp', r.condId, `Claim for ${esc(String(r.cond.label).toLowerCase())} · ${esc(formatMoney(r.amount, S.country))}`, false)).join('')}</div>${claims.length ? `<div class="muted ui-note-xs">${claims.map(r => esc(r.words)).join(' ')}</div>` : ''}</div>` : ''}
    ${P.rehab || rehab.length ? `<div style="margin-top:8px"><strong>Rehabilitation</strong><div class="muted ui-note-xs">${P.rehab ? `On a ${esc(REHAB[P.rehab.condId].label.toLowerCase())} course until ${preventionPeriodLabel(P.rehab.untilPeriod)} at ${P.rehab.monthly > 0 ? esc(formatMoney(P.rehab.monthly, S.country)) + ' a month' : 'no charge'} (modelled).` : rehab.map(r => esc(r.words)).join(' ')}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${rehab.map(r => btn('rehab', r.condId, `${esc(r.label)} · ${esc(formatMoney(r.monthly, S.country))}/mo`, cash < r.monthly)).join('')}</div></div>` : ''}
    <div style="margin-top:8px"><strong>Teeth, eyes and hearing</strong><div class="muted ui-note-xs">${senses.map(r => esc(r.words)).join(' ')}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${senses.map(r => `${btn('sense-check', r.kind, `${esc(r.checkLabel)} · ${r.checkDue ? (r.checkFee > 0 ? esc(formatMoney(r.checkFee, S.country)) : 'free') : 'up to date'}`, !r.checkDue || cash < r.checkFee)}${!r.aided || r.kind === 'dental' && r.level < 60 ? btn('sense-aid', r.kind, `${esc(r.aidLabel)} · ${r.aidFee > 0 ? esc(formatMoney(r.aidFee, S.country)) : 'free'}`, cash < r.aidFee || (r.kind === 'dental' && r.level >= 60)) : ''}`).join('')}</div></div>
    <div style="margin-top:8px"><strong>Paying for long-term care</strong><div class="muted ui-note-xs">${split ? esc(split.words) + ' ' : ''}${esc(support.words)} ${P.ltcPolicy ? `Your long-term-care policy runs at ${esc(formatMoney(P.ltcPolicy.premium, S.country))} a month (modelled) and pays half of what the state leaves.` : esc(policy.words)}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${support.lock ? '' : btn('care-support', '', `Claim state care support · ${Math.round(support.share * 100)}%`, false)}${P.ltcPolicy ? btn('ltc-cancel', '', 'Cancel long-term-care policy', false) : policy.lock ? '' : btn('ltc-buy', '', `Long-term-care policy · ${esc(formatMoney(policy.premium, S.country))}/mo`, cash < policy.premium)}</div></div>
  </div>`;
}
export function preventiveAction(S, kind, id) {
  switch (kind) {
    case 'vaccine': return getVaccination(S, id);
    case 'screening': return attendScreening(S, id);
    case 'workplace-check': return requestWorkplaceCheck(S);
    case 'workers-comp': return claimWorkersComp(S, id);
    case 'rehab': return startRehab(S, id);
    case 'sense-check': return senseCheckup(S, id);
    case 'sense-aid': return buySenseAid(S, id);
    case 'care-support': return claimCareSupport(S);
    case 'ltc-buy': return buyLtcPolicy(S);
    case 'ltc-cancel': return cancelLtcPolicy(S);
    default: return { ok: false, msg: 'Preventive action unavailable.' };
  }
}
