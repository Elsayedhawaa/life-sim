/* Weak20 slice C (2026-12-22): trades/apprenticeships and postgraduate
   progression. Audit before this slice: "vocational" was a major no
   university offered (uniSupportsMajor excludes it), so there was no
   player apprenticeship at all — only a family-company apprentice flag
   and a story card — and a master's/doctorate was pure elapsed time
   (monthsLeft-- then the award and pay boost, coasting or not).
   This module is the one owner for both routes' quotes, standing
   reviews and milestones, so the Education screen, the enrol/start
   actions, the monthly tick and the job gate cannot disagree.
   Every fee, wage and duration below is a modelled estimate priced
   off the country's own entry wage in the save's year; route names
   are the real system names, era-gated where the name is young. */
import { clamp, hashSeed } from '../core/rng.js';
import { apprenticeshipSystemFor } from '../data/adultLearningData.js'; /* Weak35-D */
import { recordJournal, walletMove, ensureExtendedState } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraSalary, convertCurrency } from '../data/economy.js';
import { registerCertificate } from './professionalLicences.js';
import { careerHours } from './careerSchedule.js';
import { chargeFamilyEducation } from './educationFunding.js';
import { refreshStudentLoanPayment } from './studentLoanRepayment.js';

/* ------------------------------------------------------------------ */
/* Trades catalogue                                                    */
/* ------------------------------------------------------------------ */
/* years: the long-country duration; a country route may shorten or
   lengthen it by a year (clamped 2-5). availableFrom is the era gate:
   no solar installer in 1970, no IT support technician in 1965. */
export const TRADES = [
  { id: 'electrician', label: 'Electrician', years: 4, availableFrom: 1960 },
  { id: 'plumber', label: 'Plumber', years: 4, availableFrom: 1960 },
  { id: 'carpenter', label: 'Carpenter', years: 3, availableFrom: 1960 },
  { id: 'welder', label: 'Welder', years: 3, availableFrom: 1960 },
  { id: 'auto_mechanic', label: 'Motor vehicle mechanic', years: 3, availableFrom: 1960 },
  { id: 'hvac', label: 'Heating and refrigeration mechanic', years: 3, availableFrom: 1960 },
  { id: 'chef', label: 'Chef', years: 3, availableFrom: 1960 },
  { id: 'hairdresser', label: 'Hairdresser', years: 2, availableFrom: 1960 },
  { id: 'it_support', label: 'IT support technician', years: 2, availableFrom: 1990 },
  { id: 'solar_installer', label: 'Solar installer', years: 2, availableFrom: 2005 },
];
export const tradeById = id => TRADES.find(t => t.id === id) || null;

/* Era names: the modern label never appears before it exists. */
export function tradeLabelFor(trade, year) {
  if (!trade) return '';
  if (trade.id === 'hvac' && year >= 1985) return 'HVAC technician';
  if (trade.id === 'auto_mechanic' && year >= 2012) return 'Motor vehicle and EV mechanic';
  return trade.label;
}

/* Country routes: the real training system, how its duration sits
   against the catalogue, the upfront fee as months of the entry wage
   (employer/state-funded dual systems are cheap for the apprentice;
   a private workshop place in Egypt or India is not), and the
   apprentice wage as a share of a qualified technician's wage in the
   first and final year. All figures modelled. */
const ROUTES = {
  deu: { name: 'Dual Ausbildung (company and Berufsschule)', cert: 'Gesellenbrief (IHK/HWK certificate)', yearsDelta: -1, feeMonths: 0.2, wageStart: 0.35, wageEnd: 0.55 },
  che: { name: 'Berufslehre with a federal certificate (EFZ)', cert: 'Federal VET Diploma (EFZ)', yearsDelta: 0, feeMonths: 0.2, wageStart: 0.30, wageEnd: 0.55 },
  aut: null,
  gbr: { name: 'Apprenticeship with an approved training provider', cert: 'Apprenticeship completion certificate', yearsDelta: -1, feeMonths: 0.3, wageStart: 0.45, wageEnd: 0.75 },
  usa: { name: 'Registered apprenticeship (employer and classroom hours)', cert: 'Journeyworker certificate', yearsDelta: 0, feeMonths: 0.8, wageStart: 0.50, wageEnd: 0.85 },
  can: { name: 'Provincial apprenticeship toward Red Seal', cert: 'Certificate of Qualification (Red Seal)', yearsDelta: 0, feeMonths: 0.6, wageStart: 0.45, wageEnd: 0.80 },
  aus: { name: 'Apprenticeship with TAFE training', cert: 'Certificate III trade qualification', yearsDelta: 0, feeMonths: 0.5, wageStart: 0.45, wageEnd: 0.80 },
  nld: { name: 'BBL work-based learning (MBO)', cert: 'MBO diploma', yearsDelta: -1, feeMonths: 0.3, wageStart: 0.40, wageEnd: 0.65 },
  fra: { name: 'Apprentissage (CFA and employer)', cert: 'CAP/BP trade certificate', yearsDelta: -1, feeMonths: 0.2, wageStart: 0.35, wageEnd: 0.60 },
  ita: { name: 'Apprendistato professionalizzante', cert: 'Qualifica professionale', yearsDelta: -1, feeMonths: 0.3, wageStart: 0.50, wageEnd: 0.80 },
  swe: { name: 'Gymnasial yrkesutbildning with workplace learning', cert: 'Yrkesexamen (vocational diploma)', yearsDelta: -1, feeMonths: 0.1, wageStart: 0.40, wageEnd: 0.65 },
  sgp: { name: 'ITE traineeship (earn and learn)', cert: 'Nitec/Higher Nitec certificate', yearsDelta: -1, feeMonths: 0.5, wageStart: 0.45, wageEnd: 0.70 },
  jpn: { name: 'Technical training at a vocational school and employer', cert: 'Trade skill test certificate', yearsDelta: -1, feeMonths: 1.2, wageStart: 0.50, wageEnd: 0.75 },
  egy: { name: 'Technical training (tadreeb mehani) with a master workshop', cert: 'Vocational training certificate', yearsDelta: -1, feeMonths: 1.5, wageStart: 0.30, wageEnd: 0.55 },
  sau: { name: 'TVTC technical college and employer training', cert: 'TVTC diploma', yearsDelta: -1, feeMonths: 0.4, wageStart: 0.40, wageEnd: 0.65 },
  uae: { name: 'Applied technical training with an employer', cert: 'Applied technology diploma', yearsDelta: -1, feeMonths: 1.0, wageStart: 0.40, wageEnd: 0.65 },
  ind: { name: 'ITI course and apprenticeship under the Apprentices Act', cert: 'National Trade Certificate', yearsDelta: -1, feeMonths: 0.8, wageStart: 0.35, wageEnd: 0.60 },
  bra: { name: 'SENAI/SENAC apprenticeship (jovem aprendiz)', cert: 'SENAI/SENAC trade certificate', yearsDelta: -1, feeMonths: 0.3, wageStart: 0.40, wageEnd: 0.65 },
  tur: { name: 'Mesleki eğitim (vocational school and workplace)', cert: 'Ustalık belgesi (mastery certificate)', yearsDelta: -1, feeMonths: 0.4, wageStart: 0.35, wageEnd: 0.60 },
};
delete ROUTES.aut;

/* Era route names: a 1975 British apprentice is not on a 2017
   standards apprenticeship, and a 1965 German one predates the
   1969 Vocational Training Act (BBiG) that formalised the dual
   system. Modelled labels on real anchors. */
export function tradeRouteFor(country, year) {
  const base = ROUTES[country] || ROUTES.egy;
  let name = base.name;
  if (country === 'gbr') {
    if (year < 1983) name = 'Traditional time-served apprenticeship with day release';
    else if (year < 1994) name = 'Youth Training Scheme place with a training provider';
    else if (year < 2017) name = 'Modern Apprenticeship (NVQ and key skills)';
  } else if (country === 'deu' && year < 1969) {
    name = 'Lehre with a master craftsman and Berufsschule';
  } else if (country === 'egy' && year < 1980) {
    name = 'Workshop apprenticeship under a master craftsman (usta)';
  } else if (country === 'aus' && year < 1992) {
    name = 'Apprenticeship with technical college training';
  }
  return { ...base, name };
}

function entryMonthly(S) {
  const c = getCountry(S.country);
  return eraSalary((c.annualSalaryTiers2026.entry || 0) / 12, S.country, S.year);
}
/* A qualified technician's monthly wage here: entry wage on the
   trades track's own pay line (0.78) at the technician rung (1.15),
   the same multipliers the job board prices that rung with. */
export function journeymanMonthly(S) {
  return Math.round(entryMonthly(S) * 0.78 * 1.15);
}

export function ensureTrades(S) {
  if (!S.trades || typeof S.trades !== 'object' || Array.isArray(S.trades))
    S.trades = { active: null, completed: [], history: [] };
  if (!Array.isArray(S.trades.completed)) S.trades.completed = [];
  if (!Array.isArray(S.trades.history)) S.trades.history = [];
  const a = S.trades.active;
  if (a && (typeof a !== 'object' || !tradeById(a.tradeId)
      || !Number.isFinite(Number(a.totalMonths)))) S.trades.active = null;
  /* Weak35-D old-save repair: an apprenticeship started before this
     slice gains the system facts its country and year carry, with no
     money moved and no month invented. */
  const live = S.trades.active;
  if (live) {
    const sys = apprenticeshipSystemFor(live.country || S.country, S.year);
    if (!Number.isFinite(Number(live.dayReleaseDays))) live.dayReleaseDays = sys.dayReleaseDays;
    if (!live.studyPlace) live.studyPlace = sys.studyPlace;
    if (!Number.isFinite(Number(live.employerEndPct))) live.employerEndPct = sys.employerEndPct;
    if (live.transferProtected == null) live.transferProtected = sys.transferProtected;
    if (!Array.isArray(live.milestones)) live.milestones = [];
    if (!Number.isFinite(Number(live.elapsedMonths))) live.elapsedMonths = 0;
  }
  return S.trades;
}

export function tradeCertificateHeld(S, tradeId = null) {
  const done = ensureTrades(S).completed;
  return tradeId ? done.some(c => c.tradeId === tradeId) : done.length > 0;
}

/* Weak35-D: time already served when an employer ended a place is
   not thrown away. Restarting the same trade within 24 months
   resumes with that credit (capped a year short of qualifying, so
   the final year and exam are always served) at half the fee. */
export function apprenticeshipCreditMonths(S, tradeId) {
  ensureTrades(S);
  const ended = [...S.trades.history].reverse()
    .find(h => h.tradeId === tradeId && h.kind === 'employer_ended');
  if (!ended || (S.year * 12 + S.month) - ended.monthIndex > 24) return 0;
  return Math.max(0, Math.min(Number(ended.creditMonths) || 0, 36));
}

const dayWord = d => d === 1 ? '1 day' : d === 1.5 ? '1.5 days' : 'half a day';

/* One quote owner: the fee on the button is the fee charged, the
   wage by year is the wage paid, the resit fee is the repeat fee.
   Weak35-D adds the system truth beside the fee line (the fee line
   itself is unchanged): day release inside the week, the levy or
   its honest absence, the mature apprentice's lower wage, what
   happens if the employer ends the place, and what dropping out
   costs — all modelled, all stated before starting. */
export function apprenticeshipQuote(S, tradeId) {
  const trade = tradeById(tradeId);
  if (!trade) return null;
  const route = tradeRouteFor(S.country, S.year);
  const sys = apprenticeshipSystemFor(S.country, S.year);
  const years = Math.max(2, Math.min(5, trade.years + route.yearsDelta));
  const totalMonths = years * 12;
  const creditMonths = Math.min(apprenticeshipCreditMonths(S, tradeId), totalMonths - 12);
  const journeyman = journeymanMonthly(S);
  const wageByYear = Array.from({ length: years }, (_, i) => {
    const share = years === 1 ? route.wageEnd
      : route.wageStart + (route.wageEnd - route.wageStart) * (i / (years - 1));
    return Math.round(journeyman * share);
  });
  const fullFee = Math.round(entryMonthly(S) * route.feeMonths);
  const fee = creditMonths > 0 ? Math.round(fullFee / 2) : fullFee;
  const resitFee = Math.round(fullFee / 2);
  const label = tradeLabelFor(trade, S.year);
  const mature = (Number(S.player?.age) || 0) >= 25;
  const startWage = wageByYear[Math.min(Math.floor(creditMonths / 12), years - 1)];
  const dayReleaseLine = sys.dayReleaseDays > 0
    ? `Day release: ${dayWord(sys.dayReleaseDays)} a week at ${sys.studyPlace}, inside your 40-hour apprentice week, not on top of it (modelled).`
    : `No regular day release is modelled here: the teaching sits inside the workshop week (modelled).`;
  const employerEndLine = sys.transferProtected
    ? `If your training employer folds (about ${sys.employerEndPct} in 100 each year, modelled), the system finds you another training employer and your time served stands.`
    : `If your training employer ends the place (about ${sys.employerEndPct} in 100 each year, modelled), the apprenticeship ends with no certificate and fees already paid are not refunded; restarting the same trade within 24 months resumes with your time served as credit at half the fee.`;
  const matureLine = mature
    ? `At ${S.player.age} you train as a mature apprentice (modelled): the wage is the same apprentice wage a school-leaver gets, ${formatMoney(startWage, S.country)} a month to start, well under a qualified ${label.toLowerCase()}'s ${formatMoney(journeyman, S.country)} — the lower wage for ${years} years is the real price of retraining.`
    : '';
  const creditLine = creditMonths > 0
    ? `Your earlier place in this trade ended through the employer, so ${creditMonths} months served count as credit (modelled): you resume in year ${Math.floor(creditMonths / 12) + 1} at ${formatMoney(startWage, S.country)} a month and the fee is halved to exactly ${formatMoney(fee, S.country)}.`
    : '';
  const dropoutLine = `Leaving before the final exam means no certificate, fees already paid are not refunded, and no provider takes you back for this trade for 6 months (modelled). The certificate, not the time served, is what opens master-technician posts; finishing guarantees no promotion, it makes you eligible to apply.`;
  return {
    tradeId, label, routeName: route.name, certLabel: route.cert,
    years, totalMonths, fee, fullFee, resitFee, journeyman,
    wageByYear, availableFrom: trade.availableFrom,
    system: sys, dayReleaseDays: sys.dayReleaseDays, studyPlace: sys.studyPlace,
    employerEndPct: sys.employerEndPct, transferProtected: sys.transferProtected,
    mature, creditMonths, startWage,
    dayReleaseLine, employerEndLine, matureLine, creditLine, dropoutLine,
    detailLine: [sys.systemWords, sys.levyWords, dayReleaseLine, employerEndLine, matureLine, creditLine, dropoutLine]
      .filter(Boolean).join(' '),
    feeLine: `${label} apprenticeship · ${route.name} · ${years} years · ${formatMoney(fee, S.country)} upfront (modelled) · wage ${formatMoney(wageByYear[0], S.country)} a month in year 1 rising to ${formatMoney(wageByYear[years - 1], S.country)} in year ${years}, then ${route.cert}`,
  };
}

export function apprenticeshipLock(S, tradeId) {
  const trade = tradeById(tradeId);
  if (!trade) return 'That trade does not exist here.';
  ensureTrades(S);
  if (S.year < trade.availableFrom)
    return `${trade.label} training does not exist in ${S.year}; it opens in ${trade.availableFrom}.`;
  if (S.player.age < 16) return 'Apprenticeships open at 16.';
  if (S.player.age >= 65) return 'Training providers do not take new apprentices at 65 or over (modelled).';
  if (!['graduated_high', 'completed'].includes(S.education.stage) && S.player.age < 18)
    return 'Finish secondary school first; an apprenticeship is full-time work and training.';
  if (S.education.university) return 'Finish or leave university first; an apprenticeship is full-time.';
  if (S.postgrad?.active) return 'Finish your current study after your first degree first.';
  if (S.trades.active) return `You are already training as a ${tradeLabelFor(tradeById(S.trades.active.tradeId), S.year).toLowerCase()}. One apprenticeship at a time.`;
  if (tradeCertificateHeld(S, tradeId))
    return `You already hold the ${tradeRouteFor(S.country, S.year).cert} as ${/^[aeiou]/i.test(trade.label) ? 'an' : 'a'} ${tradeLabelFor(trade, S.year).toLowerCase()}. A second certificate in the same trade adds nothing.`;
  const dismissed = [...S.trades.history].reverse()
    .find(h => h.tradeId === tradeId && h.kind === 'dismissed');
  if (dismissed && (S.year * 12 + S.month) - dismissed.monthIndex < 12)
    return `A training provider will not take you back for ${tradeLabelFor(trade, S.year).toLowerCase()} training within a year of a dismissal (modelled).`;
  /* Weak35-D: dropping out rests the same trade for 6 months, and a
     part-time degree beside a full-time apprenticeship is more week
     than there is. */
  const dropped = [...S.trades.history].reverse()
    .find(h => h.tradeId === tradeId && h.kind === 'dropped_out');
  if (dropped && (S.year * 12 + S.month) - dropped.monthIndex < 6)
    return `You left ${tradeLabelFor(trade, S.year).toLowerCase()} training ${((S.year * 12 + S.month) - dropped.monthIndex)} month${((S.year * 12 + S.month) - dropped.monthIndex) === 1 ? '' : 's'} ago; no provider takes you back for this trade for 6 months after dropping out (modelled).`;
  if (S.adultLearning?.active?.kind === 'degree')
    return 'Finish or leave your part-time degree first; an apprenticeship is full-time work and training, and the two together are more week than there is (modelled).';
  if (S.career?.employed && S.career.job)
    return 'Leave your current job first; the apprenticeship is your full-time work.';
  if (S.legal?.military?.status === 'active_duty')
    return 'Finish active military service first.';
  /* Same residency rule the job board uses: a student visa is
     part-time only and a grace period needs a sponsor job, so
     neither carries a full-time apprenticeship. */
  const res = S.legal?.residency?.kind;
  if (!['citizen', 'permanent_resident', 'work_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'protection'].includes(res))
    return 'No permission to work full-time in this country, so no apprenticeship place.';
  return '';
}

export function startApprenticeship(S, tradeId) {
  ensureExtendedState(S);
  ensureTrades(S);
  const lock = apprenticeshipLock(S, tradeId);
  if (lock) return { ok: false, msg: lock };
  const quote = apprenticeshipQuote(S, tradeId);
  if (S.money.cash < quote.fee)
    return { ok: false, msg: `Need ${formatMoney(quote.fee, S.country)} upfront for the ${quote.label.toLowerCase()} apprenticeship (modelled fee).` };
  walletMove(S, -quote.fee, `Apprenticeship enrolment: ${quote.label}`, 'career');
  S.trades.active = {
    tradeId, label: quote.label, routeName: quote.routeName,
    certLabel: quote.certLabel, country: S.country,
    totalMonths: quote.totalMonths, elapsedMonths: quote.creditMonths,
    feePaid: quote.fee, resitFee: quote.resitFee,
    wageByYear: quote.wageByYear, journeyman: quote.journeyman,
    standing: clamp(Math.round(S.education.academicSkill ?? 55), 20, 97),
    weakYears: 0,
    milestones: quote.creditMonths >= 3 ? ['safety'] : [],
    startedMonth: S.year * 12 + S.month,
    /* Weak35-D system facts, locked at the start so a later move or
       era change cannot rewrite the place the player took. */
    dayReleaseDays: quote.dayReleaseDays, studyPlace: quote.studyPlace,
    employerEndPct: quote.employerEndPct,
    transferProtected: quote.transferProtected,
    mature: quote.mature, startedAge: S.player.age, transfers: 0,
  };
  S.career.employed = true;
  S.career.job = {
    title: `Apprentice ${quote.label}`, employer: 'Training employer (modelled)',
    track: 'trades', level: 0, monthlyGross: quote.startWage,
    weeklyHours: 40, monthsInRole: 0, monthsAtFirm: 0,
    apprenticeTradeId: tradeId,
  };
  recordJournal(S, `Started ${/^[aeiou]/i.test(quote.label) ? 'an' : 'a'} ${quote.label.toLowerCase()} apprenticeship: ${quote.feeLine}. Fees paid by you. ${quote.dayReleaseLine}${quote.creditLine ? ` ${quote.creditLine}` : ''}${quote.matureLine ? ` ${quote.matureLine}` : ''}`, 'education');
  return { ok: true, msg: `Started your ${quote.label.toLowerCase()} apprenticeship at ${formatMoney(quote.startWage, S.country)} a month.` };
}

/* Weak35-D: dropping out is a real door with a named price, not a
   quiet job resignation that leaves the training record running.
   No certificate, fees already paid stay paid, the wage ends, and
   the same trade rests for 6 months. Time served is not credit —
   credit is only for a place the employer ended. */
export function leaveApprenticeship(S) {
  ensureTrades(S);
  const a = S.trades.active;
  if (!a) return { ok: false, msg: 'You are not in an apprenticeship (modelled).' };
  S.trades.history.push({ kind: 'dropped_out', tradeId: a.tradeId, year: S.year,
    monthIndex: S.year * 12 + S.month, elapsedMonths: a.elapsedMonths || 0 });
  S.trades.active = null;
  if (S.career.job?.apprenticeTradeId === a.tradeId) {
    S.career.employed = false; S.career.job = null;
  }
  const msg = `You left ${a.label.toLowerCase()} training after ${a.elapsedMonths || 0} months (modelled). No certificate was awarded, the ${formatMoney(a.feePaid || 0, S.country)} fee already paid is not refunded, and no provider takes you back for this trade for 6 months.`;
  recordJournal(S, msg, 'milestone');
  return { ok: true, msg };
}

/* Standing review, the undergraduate rule (weak17-B) on the training
   record: hard study lifts it, coasting drops it. Returns
   'ok' | 'warning' | 'repeat' | 'dismissed'. */
function standingReview(S, rec, placeLabel) {
  const delta = S.education.studyEffort === 'hard' ? 3
    : S.education.studyEffort === 'coasting' ? -4 : 1;
  rec.standing = clamp(Math.round((rec.standing ?? 55) + delta), 20, 97);
  if (S.education.studyEffort === 'hard')
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
  if (rec.standing >= 40) {
    if (rec.weakYears) {
      rec.weakYears = 0;
      recordJournal(S, `Your standing ${placeLabel} recovered to ${rec.standing}%, clear of the 40% warning line.`, 'career');
    }
    return 'ok';
  }
  rec.weakYears = (rec.weakYears || 0) + 1;
  if (rec.weakYears >= 3) return 'dismissed';
  if (rec.weakYears === 2) return 'repeat';
  recordJournal(S, `Warning ${placeLabel}: your standing is ${rec.standing}%, under the 40% line (modelled). Another weak year means repeating a year.`, 'career');
  return 'warning';
}

const TRADE_MILESTONES = [
  { at: 3, id: 'safety', label: 'safety and workshop induction' },
  { at: 0.5, frac: true, id: 'mid', label: 'mid-training skills assessment' },
  { at: 0.85, frac: true, id: 'final_prep', label: 'final exam preparation review' },
];

/* Monthly apprenticeship tick, called from the one monthly tick.
   Wage progression lands on each 12-month boundary; the final
   boundary reviews standing before any certificate is awarded, so
   elapsed time alone never qualifies anyone. */
/* Weak35-D: the employer-ends roll is hashed from the record and
   the training year, never the life's seeded stream, so replays and
   reloads agree. Exported so a test can find a triggering record
   without touching the stream. */
export function employerEndRoll(S, a) {
  return hashSeed(`appr-end|${a.tradeId}|${a.country || S.country}|${a.startedMonth}|${a.elapsedMonths}`) % 100;
}

export function tickTradesMonthly(S) {
  ensureTrades(S);
  const a = S.trades.active;
  if (!a) return;
  /* Weak35-D: resigning the apprentice job on the Career tab ends
     the training too — the record does not keep qualifying a person
     who no longer works there. */
  if (S.career.job?.apprenticeTradeId !== a.tradeId) {
    S.trades.history.push({ kind: 'dropped_out', tradeId: a.tradeId, year: S.year,
      monthIndex: S.year * 12 + S.month, elapsedMonths: a.elapsedMonths || 0 });
    S.trades.active = null;
    recordJournal(S, `Your ${a.label.toLowerCase()} apprenticeship ended when you left the training job after ${a.elapsedMonths || 0} months (modelled). No certificate was awarded and fees already paid are not refunded.`, 'milestone');
    return;
  }
  a.elapsedMonths = (Number(a.elapsedMonths) || 0) + 1;
  for (const m of TRADE_MILESTONES) {
    const due = m.frac ? Math.round(a.totalMonths * m.at) : m.at;
    if (a.elapsedMonths >= due && !a.milestones.includes(m.id)) {
      a.milestones.push(m.id);
      recordJournal(S, `Apprenticeship milestone: passed the ${m.label} for ${a.label.toLowerCase()} training (modelled).`, 'education');
    }
  }
  if (a.elapsedMonths % 12 !== 0) return;
  /* Weak35-D: once a year the employer itself can end the place
     (closure, insolvency, sponsor withdrawal) — never in the final
     exam month. A protected system re-places the apprentice; a thin
     one ends the apprenticeship with time-served credit. */
  if (a.elapsedMonths < a.totalMonths
      && employerEndRoll(S, a) < (Number(a.employerEndPct) || 0)) {
    if (a.transferProtected) {
      a.transfers = (Number(a.transfers) || 0) + 1;
      if (S.career.job) {
        S.career.job.employer = 'New training employer (modelled)';
        S.career.job.monthsAtFirm = 0;
      }
      recordJournal(S, `Your training employer folded during ${a.label.toLowerCase()} training, and the system placed you with a new training employer (modelled). Your ${a.elapsedMonths} months served, your wage and your exam date all stand.`, 'career');
    } else {
      S.trades.history.push({ kind: 'employer_ended', tradeId: a.tradeId, year: S.year,
        monthIndex: S.year * 12 + S.month, creditMonths: a.elapsedMonths });
      S.trades.active = null;
      S.career.employed = false; S.career.job = null;
      recordJournal(S, `Your training employer ended your ${a.label.toLowerCase()} apprenticeship after ${a.elapsedMonths} months (modelled). No certificate was awarded and fees already paid are not refunded, but restarting this trade within 24 months resumes with those ${a.elapsedMonths} months as credit at half the fee.`, 'milestone');
      return;
    }
  }
  const verdict = standingReview(S, a, `in ${a.label.toLowerCase()} training`);
  if (verdict === 'dismissed') {
    S.trades.history.push({ kind: 'dismissed', tradeId: a.tradeId, year: S.year, monthIndex: S.year * 12 + S.month });
    S.trades.active = null;
    if (S.career.job?.apprenticeTradeId === a.tradeId) {
      S.career.employed = false; S.career.job = null;
    }
    recordJournal(S, `Dismissed from ${a.label.toLowerCase()} training: your standing stayed under 40% (${a.standing}%) through a repeated year, so the training employer ended your place (modelled). Fees already paid are not refunded and no certificate was awarded.`, 'milestone');
    return;
  }
  if (verdict === 'repeat' || (verdict === 'warning' && a.elapsedMonths >= a.totalMonths)) {
    /* A weak final year repeats even on a first warning: the exam
       is not passed on time served. */
    a.elapsedMonths -= 12;
    a.milestones = a.milestones.filter(id => id === 'safety');
    walletMove(S, -(a.resitFee || 0), `Apprenticeship repeat year and resit: ${a.label}`, 'career');
    recordJournal(S, `You must repeat a year of ${a.label.toLowerCase()} training: standing under 40% (${a.standing}%), so the final exam is not passed yet (modelled). The resit and repeat year cost ${formatMoney(a.resitFee || 0, S.country)} and your apprentice wage stays at the repeated year's rate.`, 'career');
    return;
  }
  if (a.elapsedMonths >= a.totalMonths) {
    const done = a;
    S.trades.active = null;
    S.trades.completed.push({ tradeId: done.tradeId, label: done.label, certLabel: done.certLabel, year: S.year, country: done.country });
    registerCertificate(S, { id: `trade:${done.tradeId}:${done.country}`, label: `${done.certLabel} — ${done.label}`, institution: done.routeName, year: S.year, country: done.country, kind: 'trade' });
    if (S.career.job?.apprenticeTradeId === done.tradeId) {
      S.career.job = { ...S.career.job, title: `Qualified ${done.label}`, level: 1, monthlyGross: done.journeyman, apprenticeTradeId: null };
    }
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 8);
    recordJournal(S, `Qualified as ${/^[aeiou]/i.test(done.label) ? 'an' : 'a'} ${done.label.toLowerCase()}: awarded the ${done.certLabel} in ${countryNameInSentence(done.country)} after ${done.totalMonths / 12} years of training and the final exam (modelled). The certificate opens master-technician posts to apply for; it guarantees no promotion.`, 'milestone');
    return;
  }
  /* Wage progression into the next training year. */
  const yearIdx = Math.floor(a.elapsedMonths / 12);
  const wage = a.wageByYear[Math.min(yearIdx, a.wageByYear.length - 1)];
  if (S.career.job?.apprenticeTradeId === a.tradeId && wage !== S.career.job.monthlyGross) {
    S.career.job.monthlyGross = wage;
    recordJournal(S, `Year ${yearIdx + 1} of ${a.label.toLowerCase()} training: your apprentice wage rose to ${formatMoney(wage, S.country)} a month (modelled).`, 'career');
  }
}

/* Qualification gate for senior trade posts. Entry posts stay open
   (that is where apprentices start); a master-technician post needs
   a trade certificate, the vocational diploma, or nine years on the
   track — earned either way, never a bare application. Solar and EV
   posts above entry need the matching certificate or six years. */
export function tradeQualificationBlock(S, job) {
  if (!job) return '';
  ensureTrades(S);
  const level = Number(job.level) || 0;
  const exp = S.career?.trackExperience?.[job.track] || 0;
  if (job.track === 'trades' && level >= 2) {
    if (tradeCertificateHeld(S) || (S.education.degrees || []).includes('vocational') || exp >= 9) return '';
    return 'Needs a trade certificate (finish an apprenticeship on the Education tab), a technical diploma, or 9 years on this track. Time as an apprentice alone does not qualify you for a master post.';
  }
  if (job.track === 'renewable_energy' && level >= 1) {
    if (tradeCertificateHeld(S, 'solar_installer') || tradeCertificateHeld(S, 'electrician') || exp >= 6) return '';
    return 'Needs a solar installer or electrician certificate (finish an apprenticeship on the Education tab) or 6 years on this track.';
  }
  if (job.track === 'ev_technician' && level >= 1) {
    if (tradeCertificateHeld(S, 'auto_mechanic') || tradeCertificateHeld(S, 'electrician') || exp >= 6) return '';
    return 'Needs a motor vehicle mechanic or electrician certificate (finish an apprenticeship on the Education tab) or 6 years on this track.';
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Postgraduate standing, thesis milestones, no free farming           */
/* ------------------------------------------------------------------ */
export function postgradMilestonePlan(tier) {
  return tier === 'fellowship_phd'
    ? [
        { frac: 0.25, id: 'proposal', label: 'research proposal approved by your supervisor' },
        { frac: 0.5, id: 'data', label: 'fieldwork and data chapters drafted' },
        { frac: 0.75, id: 'draft', label: 'full thesis draft submitted to your supervisor' },
        { frac: 1, id: 'viva', label: 'thesis defended in the viva' },
      ]
    : [
        { frac: 0.25, id: 'proposal', label: 'dissertation proposal approved' },
        { frac: 0.5, id: 'data', label: 'research and data collection finished' },
        { frac: 0.75, id: 'draft', label: 'dissertation draft submitted' },
        { frac: 1, id: 'viva', label: 'dissertation submitted and marked' },
      ];
}

export function postgradCooldownLine(S, tier) {
  const at = S.postgrad?.dismissedAt?.[tier];
  if (at == null) return '';
  const left = 12 - ((S.year * 12 + S.month) - at);
  return left > 0
    ? `The university will not readmit you to this programme within a year of a dismissal (modelled); ${left} month${left === 1 ? '' : 's'} to wait, and the full fee is charged again.`
    : '';
}


/* Weak22-B: who pays a repeat year or corrections follows who paid
   for the programme. A loan-funded fee joins the loan, a family-funded
   fee is charged to the family while their funds cover it, and a
   scholarship does not cover failing: the award paid the course fee,
   so the extension is the student's own bill, said in the journal.
   Returns the journal note naming the payer and the exact amount. */
function chargePostgradFee(S, p, feeInProgrammeMoney, label) {
  if (!(feeInProgrammeMoney > 0)) return '';
  const from = p.country || S.country;
  const funding = p.funding || (p.paidBy === 'your parents' ? 'family'
    : p.paidBy === 'a student loan' ? 'loan' : null);
  const loan = (S.money.loans || []).find(l => l.narrativeKind === 'student'
    && l.deferredPostgradFor && p.startedMonth != null
    && l.deferredPostgradFor.startsWith(`${p.tier}|`)
    && l.deferredPostgradFor.endsWith(`|${p.startedMonth}`));
  if (loan && (funding === 'loan' || !funding)) {
    const extra = Math.round(convertCurrency(feeInProgrammeMoney, from, loan.country || S.country, S.year));
    loan.balance += extra;
    loan.amount = (loan.amount || 0) + extra;
    loan.monthlyPayment = refreshStudentLoanPayment(S,loan);
    return ` The ${label === 'repeated year' ? "repeated year's" : label} fees (${formatMoney(extra, loan.country || S.country)}) were added to your student loan.`;
  }
  const charge = Math.round(convertCurrency(feeInProgrammeMoney, from, S.country, S.year));
  if ((funding === 'family' || funding === 'parents') && chargeFamilyEducation(S, charge))
    return ` Your family paid the ${label} fees (${formatMoney(charge, S.country)}, modelled).`;
  walletMove(S, -charge, `Postgraduate ${label}: ${p.label}`, 'career');
  return funding === 'scholarship'
    ? ` The ${label} costs ${formatMoney(charge, S.country)} (modelled), paid by you: your scholarship paid the course fee, not a repeat or corrections.`
    : ` The ${label} costs ${formatMoney(charge, S.country)} (modelled ${label === 'repeated year' ? 'extension' : label} fee).`;
}

/* Monthly postgraduate progression. Decrements the clock, records
   thesis milestones, and reviews standing at each 12-month boundary
   (the final boundary included, before any award). Returns
   'continuing' | 'dismissed' | 'ready'; the caller awards the
   qualification on 'ready' through its existing path. A weak year
   warns, a second repeats the year at the quoted extension fee
   (added to a student loan when the loan funded the programme), a
   third dismisses. A final standing of 40-44% passes only after
   three months of corrections at the quoted corrections fee, once. */
export function tickPostgradMonthly(S) {
  const p = S.postgrad?.active;
  if (!p) return 'continuing';
  if (p.elapsedMonths == null)
    p.elapsedMonths = Math.max(0, (p.totalMonths || 0) - (p.monthsLeft || 0));
  if (p.standing == null)
    p.standing = clamp(Math.round(S.education.academicSkill ?? 55), 20, 97);
  if (!Array.isArray(p.milestones)) {
    /* An old save mid-programme: milestones already passed are
       recorded silently, never journalled retroactively. */
    p.milestones = postgradMilestonePlan(p.tier)
      .filter(m => p.elapsedMonths >= Math.round(p.totalMonths * m.frac) && m.frac < 1)
      .map(m => m.id);
  }
  p.elapsedMonths += 1;
  p.monthsLeft -= 1;
  S.player.vitals.stress = clamp(S.player.vitals.stress + 1);
  for (const m of postgradMilestonePlan(p.tier)) {
    if (m.frac < 1 && p.elapsedMonths >= Math.round(p.totalMonths * m.frac)
        && !p.milestones.includes(m.id)) {
      /* Weak22-B: the proposal is the entry milestone, but the data
         and draft milestones are a supervisor sign-off, not a date.
         Under the 40% warning line the supervisor does not sign;
         the milestone waits until standing recovers at a review. */
      if (m.id !== 'proposal' && p.standing < 40) {
        if (!p.milestoneHeld) {
          p.milestoneHeld = m.id;
          recordJournal(S, `Your supervisor has not signed off the next research milestone on your ${p.label}: your standing is ${p.standing}%, under the 40% line, so the work is not yet at the standard to pass it (modelled). It is reviewed again when your standing recovers.`, 'education');
        }
        continue;
      }
      p.milestones.push(m.id);
      if (p.milestoneHeld === m.id) p.milestoneHeld = null;
      recordJournal(S, `Research milestone on your ${p.label}: ${m.label} (modelled).`, 'education');
    }
  }
  const atBoundary = p.elapsedMonths % 12 === 0 || p.monthsLeft <= 0;
  if (!atBoundary) return 'continuing';
  /* Weak22-B: corrections are the outcome the quote promised for a
     final standing of 40-44% — submitting them passes. The old code
     reviewed standing again after the three months, so coasting
     through corrections dropped a 44% pass under 40% and turned it
     into a repeat year the quote never named. */
  if (p.inCorrections && p.monthsLeft <= 0) {
    p.inCorrections = false;
    for (const m of postgradMilestonePlan(p.tier)) {
      if (!p.milestones.includes(m.id)) {
        p.milestones.push(m.id);
        recordJournal(S, `Research milestone on your ${p.label}: ${m.label} (modelled).`, 'education');
      }
    }
    return 'ready';
  }
  if (p.reviewedAt === p.elapsedMonths && p.monthsLeft > 0) return 'continuing';
  p.reviewedAt = p.elapsedMonths;
  /* Same delta as the undergraduate review, heavy paid work included. */
  const hours = careerHours(S);
  const workDrag = hours >= 35 ? 3 : hours >= 20 ? 1 : 0;
  const delta = (S.education.studyEffort === 'hard' ? 3
    : S.education.studyEffort === 'coasting' ? -4 : 1) - workDrag;
  p.standing = clamp(Math.round(p.standing + delta), 20, 97);
  S.education.academicSkill = p.standing;
  if (S.education.studyEffort === 'hard')
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
  const place = p.uniName ? `at ${p.uniName}` : 'on your programme';
  if (p.standing < 40) {
    p.weakYears = (p.weakYears || 0) + 1;
    if (p.weakYears >= 3) {
      S.postgrad.history = S.postgrad.history || [];
      S.postgrad.history.push({ kind: 'dismissed', tier: p.tier, label: p.label, year: S.year });
      S.postgrad.dismissedAt = { ...(S.postgrad.dismissedAt || {}), [p.tier]: S.year * 12 + S.month };
      S.postgrad.active = null;
      recordJournal(S, `Dismissed from ${p.label} ${place}: your standing stayed under 40% (${p.standing}%) through a repeated year, so the university ended your place (modelled). Fees already paid are not refunded and no qualification was awarded.`, 'milestone');
      return 'dismissed';
    }
    if (p.weakYears === 2 || p.monthsLeft <= 0) {
      p.elapsedMonths -= 12;
      p.monthsLeft += 12;
      p.reviewedAt = p.elapsedMonths;
      p.milestones = p.milestones.filter(id => id === 'proposal');
      const years = Math.max(1, Math.round(p.totalMonths / 12));
      /* A scholarship-funded programme abroad recorded feePaid 0, so
         the repeat year was free. The extension is one year of the
         gross fee: annualDest on an overseas record, else feePaid. */
      const extensionFee = p.extensionFee
        ?? (p.annualDest || Math.round((p.feePaid || 0) / years));
      const feeNote = chargePostgradFee(S, p, extensionFee, 'repeated year');
      recordJournal(S, `You must repeat a year of ${p.label} ${place}: standing under 40% (${p.standing}%) ${p.weakYears >= 2 ? 'two years running' : 'in your final year'}, so the qualification is not awarded yet (modelled).${feeNote}`, 'career');
      return 'continuing';
    }
    recordJournal(S, `Academic warning ${place}: your standing on ${p.label} is ${p.standing}%, under the 40% line (modelled). Another weak year means repeating a year.`, 'career');
    return 'continuing';
  }
  if (p.weakYears) {
    p.weakYears = 0;
    recordJournal(S, `Your standing ${place} recovered to ${p.standing}%, clear of the 40% warning line.`, 'career');
  }
  if (p.monthsLeft <= 0 && p.standing < 45 && !p.correctionsDone) {
    p.correctionsDone = true;
    p.inCorrections = true;
    p.elapsedMonths -= 3;
    p.monthsLeft += 3;
    p.reviewedAt = p.elapsedMonths;
    const years = Math.max(1, Math.round(p.totalMonths / 12));
    const correctionsFee = p.correctionsFee
      ?? Math.round((p.annualDest || (p.feePaid || 0) / years) / 4);
    const feeNote = chargePostgradFee(S, p, correctionsFee, 'corrections');
    recordJournal(S, `Your ${p.tier === 'fellowship_phd' ? 'thesis' : 'dissertation'} needs corrections before the award: standing ${p.standing}% is a pass only after three months of corrections (modelled).${feeNote}`, 'career');
    return 'continuing';
  }
  if (p.monthsLeft <= 0) {
    /* Standing passed the final review, so any supervisor milestone
       held back while it was weak is signed off before the viva,
       never after it. */
    for (const m of postgradMilestonePlan(p.tier)) {
      if (!p.milestones.includes(m.id)) {
        p.milestones.push(m.id);
        recordJournal(S, `Research milestone on your ${p.label}: ${m.label} (modelled).`, 'education');
      }
    }
    p.milestoneHeld = null;
    return 'ready';
  }
  return 'continuing';
}
