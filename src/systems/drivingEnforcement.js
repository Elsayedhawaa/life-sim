/* Weak32-D DRIVING ENFORCEMENT — the residuals the audit found empty:
   licence penalty points (0 files), congestion charging (0), speeding
   (one legacy fine card that said "carries points" and recorded none),
   drink/drug driving, vehicle-inspection failure, and car write-off
   categories (breakdown and crash repair already existed and are not
   duplicated: a crash still repairs through majorLifeEvents, a
   breakdown through carBreakdowns; this module only adds what those
   never had — the licence record, the zone bill, the test failure and
   the insurer's write-off settlement).

   Every figure is MODELLED unless a sentence says otherwise: the
   profiles follow the real shape of each system (Britain totts to a
   ban at 12 points, Flensburg at 8, France and Italy count down from
   12 and 20, Brazil allows 40 in a year, Turkey 100, the Gulf black
   points ban at 24) but the fine anchors are game anchors in 2026
   local money, era-priced by eraLocalCost, not published fee tables.
   Countries with no general points system (Sweden, Switzerland, the
   Netherlands for most drivers, India, Egypt) carry a modelled
   equivalent toward a ban and the card says so. Quote and charge read
   the same function everywhere, so the number on the card is the
   number that leaves the account. Rolls are hashes of seed, car and
   month — no draw from the life's random stream. */
import { recordJournal, recordJournalCapped, walletMove } from '../core/schema.js';
import { formatMoney, countryNameInSentence } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { carInsuranceLaw } from '../data/megaCarsAndShop.js';
import { recordConviction, monthIndexWords } from './jail.js';
import { carValueInPlayerMoney } from './carResale.js';

export const monthIdx = (S) => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const hash01 = (key) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 100000) / 100000;
};
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Points per offence, by the shape of the real system. Keys:
   speed_minor / speed_major / speed_excessive / phone / red_light /
   no_insurance / unroadworthy. */
const POINTS = {
  std: { speed_minor: 3, speed_major: 4, speed_excessive: 6, phone: 6, red_light: 3, no_insurance: 6, unroadworthy: 3 },
  deu: { speed_minor: 1, speed_major: 2, speed_excessive: 3, phone: 1, red_light: 1, no_insurance: 3, unroadworthy: 1 },
  fra: { speed_minor: 1, speed_major: 2, speed_excessive: 4, phone: 3, red_light: 4, no_insurance: 6, unroadworthy: 3 },
  ita: { speed_minor: 3, speed_major: 5, speed_excessive: 10, phone: 5, red_light: 6, no_insurance: 10, unroadworthy: 5 },
  jpn: { speed_minor: 2, speed_major: 3, speed_excessive: 6, phone: 3, red_light: 2, no_insurance: 6, unroadworthy: 2 },
  gulf: { speed_minor: 4, speed_major: 8, speed_excessive: 12, phone: 8, red_light: 8, no_insurance: 12, unroadworthy: 6 },
  sgp: { speed_minor: 4, speed_major: 8, speed_excessive: 12, phone: 12, red_light: 12, no_insurance: 12, unroadworthy: 6 },
  bra: { speed_minor: 4, speed_major: 5, speed_excessive: 7, phone: 7, red_light: 7, no_insurance: 7, unroadworthy: 5 },
  tur: { speed_minor: 10, speed_major: 20, speed_excessive: 30, phone: 20, red_light: 20, no_insurance: 30, unroadworthy: 20 },
  soft: { speed_minor: 2, speed_major: 3, speed_excessive: 5, phone: 3, red_light: 3, no_insurance: 5, unroadworthy: 3 },
  nld: { speed_minor: 1, speed_major: 2, speed_excessive: 3, phone: 2, red_light: 2, no_insurance: 3, unroadworthy: 2 },
};

/* One row per country, all 18. baseFine2026 is the modelled minor-
   speeding anchor in 2026 local money; other offences are multiples.
   drinkLimit is mg of alcohol per 100 ml of blood (0 = no tolerance).
   course: fee in 2026 local money, hours, onceYears — null where no
   course-instead-of-points route is modelled. inspection: the test's
   real name, first due at that car age, then every that many years. */
export const ENFORCEMENT_PROFILES = {
  egy: { threshold: 12, expiryYears: 3, baseFine2026: 1500, phoneFrom: 2014, drinkLimit: 0, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 3, points: 'soft', modelledPoints: true, course: null,
    inspection: { name: 'technical inspection', from: 1960, firstAge: 3, everyYears: 3, fee2026: 110 }, note: 'Egypt has no general points table the game can source, so points here are a modelled equivalent toward a ban.' },
  sau: { threshold: 24, expiryYears: 1, baseFine2026: 500, phoneFrom: 2018, drinkLimit: 0, drinkBanMonths: 12, drinkFineWeeks: 8, retestAfterDrink: true, tottingBanMonths: 6, points: 'gulf', course: null,
    inspection: { name: 'Fahs periodic inspection', from: 1986, firstAge: 3, everyYears: 1, fee2026: 115 }, note: 'Black points: 24 in a year bans the licence (modelled shape). Alcohol is prohibited, so the limit is zero.' },
  uae: { threshold: 24, expiryYears: 1, baseFine2026: 600, phoneFrom: 2017, drinkLimit: 0, drinkBanMonths: 12, drinkFineWeeks: 8, retestAfterDrink: true, tottingBanMonths: 6, points: 'gulf', course: null,
    inspection: { name: 'RTA vehicle test', from: 1996, firstAge: 3, everyYears: 1, fee2026: 170 }, note: 'Black points: 24 bans the licence for a modelled period. The drink limit is zero.' },
  gbr: { threshold: 12, expiryYears: 3, baseFine2026: 100, phoneFrom: 2003, drinkLimit: 80, drinkBanMonths: 12, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 6, points: 'std',
    course: { fee2026: 90, hours: 4, onceYears: 3, name: 'speed awareness course' },
    inspection: { name: 'MOT test', from: 1960, firstAge: 3, everyYears: 1, fee2026: 55 }, note: '12 points inside three years is a totting-up ban, modelled at six months. Scotland sets a lower drink limit; the game models one British limit.' },
  usa: { threshold: 12, expiryYears: 3, baseFine2026: 200, phoneFrom: 2009, drinkLimit: 80, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 3, points: 'std', modelledPoints: true,
    course: { fee2026: 60, hours: 6, onceYears: 2, name: 'traffic school' },
    inspection: { name: 'state safety inspection', from: 1960, firstAge: 1, everyYears: 1, fee2026: 35 }, note: 'Points, phone bans and inspections are state law; the game models one state-shaped system and says so.' },
  deu: { threshold: 8, expiryYears: 3, baseFine2026: 70, phoneFrom: 2001, drinkLimit: 50, drinkBanMonths: 9, drinkFineWeeks: 4, retestAfterDrink: true, tottingBanMonths: 6, points: 'deu',
    course: { fee2026: 400, hours: 8, onceYears: 5, name: 'driver-improvement seminar' },
    inspection: { name: 'Hauptuntersuchung (TÜV)', from: 1951, firstAge: 3, everyYears: 2, fee2026: 120 }, note: 'Flensburg points: 8 revokes the licence, and getting it back means a medical-psychological assessment and a retest (modelled).' },
  can: { threshold: 15, expiryYears: 2, baseFine2026: 180, phoneFrom: 2010, drinkLimit: 80, drinkBanMonths: 12, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 3, points: 'std', modelledPoints: true,
    course: { fee2026: 100, hours: 6, onceYears: 3, name: 'defensive-driving course' },
    inspection: { name: 'provincial safety inspection', from: 1970, firstAge: 2, everyYears: 2, fee2026: 60 }, note: 'Demerit points are provincial; the game models one province-shaped system.' },
  aus: { threshold: 12, expiryYears: 3, baseFine2026: 300, phoneFrom: 2005, drinkLimit: 50, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 3, points: 'std',
    course: { fee2026: 150, hours: 4, onceYears: 3, name: 'traffic offender programme' },
    inspection: { name: 'roadworthy inspection', from: 1970, firstAge: 5, everyYears: 1, fee2026: 50 }, note: '12 demerit points inside three years suspends the licence (modelled shape; states differ).' },
  nld: { threshold: 6, expiryYears: 5, baseFine2026: 180, phoneFrom: 2002, drinkLimit: 50, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: true, tottingBanMonths: 3, points: 'nld', modelledPoints: true, course: null,
    inspection: { name: 'APK inspection', from: 1985, firstAge: 4, everyYears: 1, fee2026: 50 }, note: 'The Netherlands has no general points system for established drivers, so points here are a modelled equivalent toward a ban.' },
  fra: { threshold: 12, expiryYears: 3, baseFine2026: 90, phoneFrom: 2003, drinkLimit: 50, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 6, points: 'fra',
    course: { fee2026: 250, hours: 14, onceYears: 1, name: 'points-recovery course' },
    inspection: { name: 'contrôle technique', from: 1992, firstAge: 4, everyYears: 2, fee2026: 80 }, note: 'France counts down from 12 points; the game counts up to the same ban so one record reads everywhere.' },
  jpn: { threshold: 15, expiryYears: 3, baseFine2026: 15000, phoneFrom: 2004, drinkLimit: 30, drinkBanMonths: 12, drinkFineWeeks: 6, retestAfterDrink: true, tottingBanMonths: 6, points: 'jpn',
    course: { fee2026: 8000, hours: 6, onceYears: 3, name: 'suspension-shortening lecture' },
    inspection: { name: 'shaken inspection', from: 1960, firstAge: 3, everyYears: 2, fee2026: 0 }, note: 'The shaken cost is already spread through the registration renewal figure, so the test itself charges no second fee here; repairs still cost.' },
  ita: { threshold: 20, expiryYears: 3, baseFine2026: 170, phoneFrom: 2003, drinkLimit: 50, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: true, tottingBanMonths: 6, points: 'ita',
    course: { fee2026: 200, hours: 12, onceYears: 2, name: 'points-recovery course' },
    inspection: { name: 'revisione', from: 1992, firstAge: 4, everyYears: 2, fee2026: 80 }, note: 'Italy counts down from 20 points; the game counts up to the same ban.' },
  sgp: { threshold: 24, expiryYears: 2, baseFine2026: 200, phoneFrom: 2015, drinkLimit: 80, drinkBanMonths: 12, drinkFineWeeks: 6, retestAfterDrink: true, tottingBanMonths: 6, points: 'sgp', course: null,
    inspection: { name: 'LTA periodic inspection', from: 1980, firstAge: 3, everyYears: 1, fee2026: 70 }, note: '24 demerit points inside two years suspends the licence (modelled shape).' },
  bra: { threshold: 40, expiryYears: 1, baseFine2026: 200, phoneFrom: 2016, drinkLimit: 0, drinkBanMonths: 12, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 6, points: 'bra',
    course: { fee2026: 300, hours: 30, onceYears: 1, name: 'recycling course' },
    inspection: { name: 'vistoria inspection', from: 1998, firstAge: 5, everyYears: 1, fee2026: 150 }, note: '40 points inside a year suspends the licence; the drink limit is effectively zero (Lei Seca, modelled).' },
  ind: { threshold: 12, expiryYears: 3, baseFine2026: 2000, phoneFrom: 2019, drinkLimit: 30, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 3, points: 'soft', modelledPoints: true, course: null,
    inspection: { name: 'fitness test', from: 1989, firstAge: 15, everyYears: 5, fee2026: 1000 }, note: 'India has no national points system, so points here are a modelled equivalent toward a ban. A private car first faces the fitness test at fifteen years.' },
  che: { threshold: 12, expiryYears: 3, baseFine2026: 250, phoneFrom: 2003, drinkLimit: 50, drinkBanMonths: 6, drinkFineWeeks: 6, retestAfterDrink: true, tottingBanMonths: 3, points: 'std', modelledPoints: true, course: null,
    inspection: { name: 'MFK inspection', from: 1960, firstAge: 4, everyYears: 2, fee2026: 80 }, note: 'Switzerland bans by warnings and withdrawal, not points, and fines follow income; points here are a modelled equivalent.' },
  swe: { threshold: 12, expiryYears: 3, baseFine2026: 2000, phoneFrom: 2018, drinkLimit: 20, drinkBanMonths: 12, drinkFineWeeks: 6, retestAfterDrink: true, tottingBanMonths: 3, points: 'std', modelledPoints: true, course: null,
    inspection: { name: 'besiktning', from: 1965, firstAge: 3, everyYears: 1, fee2026: 400 }, note: 'Sweden has no points system and one of the lowest drink limits; points here are a modelled equivalent toward a ban.' },
  tur: { threshold: 100, expiryYears: 1, baseFine2026: 3000, phoneFrom: 2012, drinkLimit: 50, drinkBanMonths: 6, drinkFineWeeks: 4, retestAfterDrink: false, tottingBanMonths: 2, points: 'tur', course: null,
    inspection: { name: 'muayene inspection', from: 2009, firstAge: 3, everyYears: 2, fee2026: 1800 }, note: '100 penalty points inside a year takes the licence for a modelled two months.' },
};
export function enforcementProfile(countryId) {
  return ENFORCEMENT_PROFILES[countryId] || ENFORCEMENT_PROFILES.gbr;
}
/* The drink limit in force in a year: a few well-known tightenings,
   modelled; before the per-se limit the offence still existed as
   driving while impaired, so the ban and fine still apply. */
export function drinkLimitFor(countryId, year) {
  const p = enforcementProfile(countryId);
  const y = Number(year) || 2026;
  if (countryId === 'usa' && y < 2004) return 100;
  if (countryId === 'fra' && y < 1995) return 80;
  if (countryId === 'deu' && y < 2001) return 80;
  if (countryId === 'swe' && y < 1990) return 50;
  if (countryId === 'jpn' && y < 2002) return 50;
  if (countryId === 'gbr' && y < 1967) return null;
  return p.drinkLimit;
}

/* The record. Old saves carry none of it: every reader normalizes
   through here and an absent record reads as a clean licence, never
   as invented offences. */
export function drivingRecordOf(S) {
  if (!S.drivingRecord || typeof S.drivingRecord !== 'object' || Array.isArray(S.drivingRecord))
    S.drivingRecord = {};
  const r = S.drivingRecord;
  if (!Array.isArray(r.offences)) r.offences = [];
  r.offences = r.offences.filter(o => o && typeof o === 'object');
  if (!Array.isArray(r.drinkConvictions)) r.drinkConvictions = [];
  if (!Number.isFinite(r.banUntilIdx)) r.banUntilIdx = 0;
  if (!Number.isFinite(r.courseLastIdx)) r.courseLastIdx = 0;
  if (!Number.isFinite(r.zoneArrears)) r.zoneArrears = 0;
  if (!['pay', 'ignore'].includes(r.zoneMode)) r.zoneMode = 'pay';
  return r;
}
export function activePoints(S) {
  const now = monthIdx(S);
  return (S.drivingRecord?.offences || [])
    .filter(o => o && !o.spentForTotting && (Number(o.expiresIdx) || 0) > now)
    .reduce((n, o) => n + (Number(o.points) || 0), 0);
}
export function licenceBanned(S) {
  return (Number(S.drivingRecord?.banUntilIdx) || 0) > monthIdx(S);
}
export function banWords(S) {
  const r = S.drivingRecord || {};
  if (!licenceBanned(S)) return null;
  return `Your licence is banned until ${monthIndexWords(r.banUntilIdx)}${r.banReason ? ` (${r.banReason})` : ''}. Driving anyway is a criminal offence here (modelled).`;
}
/* Insurance loading from the record, read by autoInsuranceDriverFactor:
   modelled 4% per active point, capped, and a drink/drug conviction
   loads the premium hard for five years. One factor, named on the
   insurance card through the same driver-factor line. */
export function enforcementLoadingFactor(S) {
  const now = monthIdx(S);
  let f = 1 + Math.min(0.6, activePoints(S) * 0.04);
  const drink = (S.drivingRecord?.drinkConvictions || [])
    .some(d => d && now - (Number(d.idx) || 0) < 60);
  if (drink) f *= 1.8;
  return Math.min(2.5, Math.round(f * 100) / 100);
}
export function monthlyIncomeLocal(S) {
  return Math.max(0, Math.round((Number(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal) || 0)
    + (Number(S.career?.monthlyPension) || 0)));
}
const DRIVING_JOB = /driver|taxi|truck|lorry|delivery|courier|chauffeur|bus\b|van\b/i;
export function jobNeedsDriving(S) {
  const t = String(S.career?.job?.title || '');
  return !!S.career?.employed && DRIVING_JOB.test(t);
}
function loseDrivingJob(S, why) {
  if (!jobNeedsDriving(S)) return '';
  const title = S.career.job.title;
  S.career.employed = false; S.career.job = null;
  return ` Your job as ${title} is gone: it needs a licence you no longer hold (${why}).`;
}

const OFFENCE_WORDS = {
  speed_minor: 'speeding, a little over the limit',
  speed_major: 'speeding, well over the limit',
  speed_excessive: 'speeding, far over the limit',
  phone: 'using a hand-held phone at the wheel',
  red_light: 'running a red light',
  no_insurance: 'driving with no insurance',
  unroadworthy: 'driving an unroadworthy car',
};
const FINE_MULT = { speed_minor: 1, speed_major: 2.2, speed_excessive: 5, phone: 2, red_light: 1.5, no_insurance: 6, unroadworthy: 2 };
/* Income-based fines where that is the real shape: far-over speeding
   in Germany, Switzerland, France and Britain is priced off weekly
   income in the model, with the flat anchor as a floor. */
const INCOME_FINE_COUNTRIES = ['deu', 'che', 'fra', 'gbr'];

export function courseEligibility(S, kind) {
  const p = enforcementProfile(S.country);
  if (!p.course) return { ok: false, reason: `No course-instead-of-points route is modelled in ${countryNameInSentence(S.country)}.` };
  if (kind !== 'speed_minor')
    return { ok: false, reason: `The ${p.course.name} is offered for minor speeding only, not for this offence (modelled).` };
  const r = drivingRecordOf(S);
  const since = monthIdx(S) - r.courseLastIdx;
  if (r.courseLastIdx && since < p.course.onceYears * 12)
    return { ok: false, reason: `You took the ${p.course.name} inside the last ${p.course.onceYears} year${p.course.onceYears === 1 ? '' : 's'}, so it is not offered again yet (modelled once-per-period rule).` };
  return { ok: true, fee: Math.max(1, Math.round(eraLocalCost(p.course.fee2026, S.country, S.year))),
    hours: p.course.hours, name: p.course.name, onceYears: p.course.onceYears };
}

export function offenceQuote(S, kind) {
  const p = enforcementProfile(S.country);
  if (!OFFENCE_WORDS[kind]) return { ok: false, msg: 'No such offence.' };
  if (kind === 'phone' && S.year < p.phoneFrom)
    return { ok: false, msg: `Hand-held phone use at the wheel is not yet a specific offence in ${countryNameInSentence(S.country)} in ${S.year}; the modelled ban starts in ${p.phoneFrom}.` };
  if (kind === 'no_insurance' && !carInsuranceLaw(S.country, S.year).mandatory)
    return { ok: false, msg: `Third-party cover is not yet compulsory in ${countryNameInSentence(S.country)} in ${S.year}, so there is no uninsured-driving offence to record.` };
  const base = Math.max(1, Math.round(eraLocalCost(p.baseFine2026, S.country, S.year)));
  let fine = Math.max(1, Math.round(base * FINE_MULT[kind]));
  let incomeBased = false;
  if (kind === 'speed_excessive' && INCOME_FINE_COUNTRIES.includes(S.country)) {
    const weekly = Math.round(monthlyIncomeLocal(S) * 12 / 52);
    if (weekly > fine) { fine = weekly; incomeBased = true; }
  }
  const points = POINTS[p.points][kind];
  const course = courseEligibility(S, kind);
  const sentence = `${OFFENCE_WORDS[kind][0].toUpperCase() + OFFENCE_WORDS[kind].slice(1)} in ${countryNameInSentence(S.country)}: a ${formatMoney(fine, S.country)} fine${incomeBased ? ', priced off a week of your income (modelled)' : ' (modelled figure)'} and ${points} point${points === 1 ? '' : 's'} on your licence for ${p.expiryYears} year${p.expiryYears === 1 ? '' : 's'}${p.modelledPoints ? ' (modelled equivalent; this country has no general points system)' : ''}. ${activePoints(S) + points} of ${p.threshold} points toward a ban if you accept it.`;
  return { ok: true, kind, fine, points, expiryYears: p.expiryYears, threshold: p.threshold,
    course: course.ok ? course : null, courseReason: course.ok ? null : course.reason, sentence };
}

/* Record points (and check the totting-up ban) without moving money:
   the legacy speeding card charges its own fine and calls this so its
   "carries points" line is finally true; applyOffence below is the
   whole charge for everything else. */
export function recordOffencePoints(S, kind) {
  const q = offenceQuote(S, kind);
  if (!q.ok) return q;
  const r = drivingRecordOf(S);
  const now = monthIdx(S);
  const entry = { kind, points: q.points, year: S.year, month: S.month, idx: now,
    expiresIdx: now + q.expiryYears * 12, country: S.country };
  r.offences.push(entry);
  let banLine = '';
  const total = activePoints(S);
  if (total >= q.threshold && !licenceBanned(S)) {
    const p = enforcementProfile(S.country);
    r.banUntilIdx = now + p.tottingBanMonths;
    r.banReason = 'totting up points';
    if (['deu', 'fra', 'jpn', 'ita', 'sgp'].includes(S.country)) r.retestRequired = true;
    for (const o of r.offences) if (!o.spentForTotting && o.expiresIdx > now) o.spentForTotting = true;
    banLine = ` That takes you to ${total} points, so your licence is banned for ${p.tottingBanMonths} months, until ${monthIndexWords(r.banUntilIdx)} (modelled totting-up ban)${r.retestRequired ? ', and you must pass the test again before you drive' : ''}.`;
    banLine += loseDrivingJob(S, 'totting-up ban');
    if (S.career?.job?.commute?.mode === 'car') S.career.job.commute = null;
  }
  return { ok: true, entry, totalPoints: total, banLine };
}

export function applyOffence(S, kind, { viaCourse = false } = {}) {
  const q = offenceQuote(S, kind);
  if (!q.ok) return q;
  if (viaCourse) {
    if (!q.course) return { ok: false, msg: q.courseReason };
    walletMove(S, -q.course.fee, `Speed awareness course fee (${q.course.name})`, 'money');
    const r = drivingRecordOf(S);
    r.courseLastIdx = monthIdx(S);
    const msg = `You took the ${q.course.name} instead: ${formatMoney(q.course.fee, S.country)} and ${q.course.hours} hours of your time, no fine and no points (modelled). It is not offered again for ${q.course.onceYears} year${q.course.onceYears === 1 ? '' : 's'}.`;
    recordJournal(S, msg, 'life');
    return { ok: true, msg, course: true, fee: q.course.fee };
  }
  walletMove(S, -q.fine, `Driving fine: ${OFFENCE_WORDS[kind]}`, 'money');
  const rec = recordOffencePoints(S, kind);
  const msg = `${q.sentence} You paid the ${formatMoney(q.fine, S.country)} fine.${rec.banLine}`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, fine: q.fine, points: q.points, totalPoints: rec.totalPoints, banned: licenceBanned(S) };
}

/* ---- Drink and drug driving ---- */
export function drinkQuote(S, level = 'over') {
  const p = enforcementProfile(S.country);
  const limit = drinkLimitFor(S.country, S.year);
  const r = drivingRecordOf(S);
  const now = monthIdx(S);
  const priors = r.drinkConvictions.filter(d => now - (Number(d.idx) || 0) < 120).length;
  const levelMult = level === 'high' ? 1.5 : level === 'drug' ? 1.25 : 1;
  const banMonths = Math.round(p.drinkBanMonths * levelMult * (priors ? 2 : 1));
  const weeks = p.drinkFineWeeks * (level === 'high' ? 2 : level === 'drug' ? 1.5 : 1) * (priors ? 1.5 : 1);
  const base = Math.max(1, Math.round(eraLocalCost(p.baseFine2026, S.country, S.year)));
  const incomeFine = Math.round(monthlyIncomeLocal(S) * 12 / 52 * weeks);
  const fine = Math.max(base * 8, incomeFine);
  const limitWords = level === 'drug'
    ? 'Drug driving has no safe limit in the model: impairment itself is the offence.'
    : limit === null
      ? `There is no per-se drink limit in ${countryNameInSentence(S.country)} in ${S.year} yet; driving while impaired is still the offence (modelled).`
      : limit === 0
        ? `The drink limit in ${countryNameInSentence(S.country)} is zero: any alcohol at the wheel is the offence.`
        : `The drink limit in ${countryNameInSentence(S.country)} in ${S.year} is ${limit} mg of alcohol per 100 ml of blood (modelled figure).`;
  const sentence = `${limitWords} ${level === 'drug' ? 'Drug driving' : level === 'high' ? 'Driving far over the limit' : 'Drink driving'} here means a ${banMonths}-month ban${priors ? ', doubled for a repeat conviction inside ten years (modelled)' : ''}, a ${formatMoney(fine, S.country)} fine priced off ${weeks} week${weeks === 1 ? '' : 's'} of income with a modelled floor, a criminal record, and insurance loaded for five years${p.retestAfterDrink ? ', and you must pass the test again before you drive' : ''}.`;
  return { ok: true, level, limit, banMonths, fine, weeks, priors, retest: p.retestAfterDrink, sentence };
}
export function applyDrinkDriving(S, level = 'over') {
  const q = drinkQuote(S, level);
  const r = drivingRecordOf(S);
  const now = monthIdx(S);
  walletMove(S, -q.fine, level === 'drug' ? 'Drug-driving fine' : 'Drink-driving fine', 'money');
  r.drinkConvictions.push({ idx: now, year: S.year, month: S.month, level, country: S.country });
  r.banUntilIdx = Math.max(r.banUntilIdx, now + q.banMonths);
  r.banReason = level === 'drug' ? 'drug driving' : 'drink driving';
  if (q.retest) r.retestRequired = true;
  /* The conviction goes on the same record visas and employers read. */
  recordConviction(S, { charge: level === 'drug' ? 'drug driving' : 'drink driving', crimeId: 'drink_driving', months: 0, fine: q.fine });
  let jobLine = loseDrivingJob(S, 'drink-driving ban');
  if (!jobLine && S.career?.employed)
    jobLine = ' Your employer is told of the conviction; a driving job would be gone, and this one is on warning (modelled).';
  if (S.career?.job?.commute?.mode === 'car') S.career.job.commute = null;
  const msg = `${q.sentence} You paid the ${formatMoney(q.fine, S.country)} fine. Your licence is banned until ${monthIndexWords(r.banUntilIdx)}.${jobLine} The conviction stays on your record while it is unspent, which visa officers and employers can read.`;
  recordJournal(S, msg, 'life');
  return { ok: true, msg, fine: q.fine, banMonths: q.banMonths, bannedUntilIdx: r.banUntilIdx };
}

/* ---- Congestion and low-emission zones ---- */
/* City charges with their real start years; daily figures modelled
   2026 local money. London carries both the congestion charge (2003)
   and the ULEZ (2019): an older petrol car pays both, a compliant car
   only congestion, an electric car was exempt from congestion until
   the modelled end of that exemption after 2025 and never pays ULEZ. */
export const ZONE_CHARGES = [
  { country: 'gbr', city: 'London', name: 'London congestion charge', from: 2003, daily2026: 15, residentDiscount: 0.9, evExemptUntil: 2025 },
  { country: 'gbr', city: 'London', name: 'London ULEZ', from: 2019, daily2026: 12.5, residentDiscount: 0, evExemptUntil: 9999, lowEmission: true },
  { country: 'swe', city: 'Stockholm', name: 'Stockholm congestion tax', from: 2007, daily2026: 45, residentDiscount: 0, evExemptUntil: 0 },
  { country: 'ita', city: 'Milan', name: 'Milan Area C charge', from: 2012, daily2026: 5, residentDiscount: 0.5, evExemptUntil: 9999 },
  { country: 'sgp', city: 'Singapore', name: 'Singapore ERP road pricing', from: 1998, daily2026: 6, residentDiscount: 0, evExemptUntil: 0 },
  { country: 'usa', city: 'New York', name: 'New York congestion toll', from: 2025, daily2026: 9, residentDiscount: 0, evExemptUntil: 0 },
  { country: 'uae', city: 'Dubai', name: 'Dubai Salik toll', from: 2007, daily2026: 4, residentDiscount: 0, evExemptUntil: 0 },
  { country: 'uae', city: 'Abu Dhabi', name: 'Abu Dhabi Darb toll', from: 2021, daily2026: 4, residentDiscount: 0, evExemptUntil: 0 },
  { country: 'fra', city: 'Paris', name: 'Paris low-emission zone charge', from: 2019, daily2026: 8, residentDiscount: 0.5, evExemptUntil: 9999, lowEmission: true },
  { country: 'deu', city: 'Berlin', name: 'Berlin low-emission zone charge', from: 2008, daily2026: 6, residentDiscount: 0.5, evExemptUntil: 9999, lowEmission: true },
  { country: 'nld', city: 'Amsterdam', name: 'Amsterdam low-emission zone charge', from: 2020, daily2026: 7, residentDiscount: 0.5, evExemptUntil: 9999, lowEmission: true },
];
export const ZONE_DAYS_A_MONTH = 8; /* modelled driving days into the zone */
export function carIsElectric(car) {
  return String(car?.class || '').toLowerCase() === 'ev' || car?.ev === true;
}
export function zoneQuote(S, car) {
  if (!car || car.moveDecision === 'store' || (car.country || S.country) !== S.country)
    return { ok: false, totalMonthly: 0, lines: [], sentence: 'No car driven here, so no zone charge.' };
  const zones = ZONE_CHARGES.filter(z => z.country === S.country && z.city === S.city && S.year >= z.from);
  if (!zones.length)
    return { ok: false, totalMonthly: 0, lines: [], sentence: `No congestion or low-emission zone charge is modelled for ${S.city || countryNameInSentence(S.country)} in ${S.year}.` };
  const ev = carIsElectric(car);
  const compliant = ev || (Number(car.manufYear || car.boughtYear) || 0) >= 2015;
  const resident = S.housing?.settlement === 'city_centre';
  const lines = [];
  for (const z of zones) {
    if (z.lowEmission && compliant) {
      lines.push({ name: z.name, monthly: 0, words: `${z.name}: your ${car.name} is ${ev ? 'electric' : 'new enough to be compliant'}, so it pays nothing (modelled compliance by model year).` });
      continue;
    }
    if (ev && S.year <= z.evExemptUntil) {
      lines.push({ name: z.name, monthly: 0, words: `${z.name}: electric cars are exempt in ${S.year} (modelled exemption${z.evExemptUntil < 9000 ? `, ending after ${z.evExemptUntil}` : ''}), so it pays nothing.` });
      continue;
    }
    const daily = eraLocalCost(z.daily2026, S.country, S.year);
    const discount = resident ? z.residentDiscount : 0;
    const monthly = Math.max(1, Math.round(daily * ZONE_DAYS_A_MONTH * (1 - discount)));
    lines.push({ name: z.name, monthly, daily: Math.round(daily * 100) / 100, discount,
      words: `${z.name}: ${formatMoney(monthly, S.country)} a month, modelled at ${ZONE_DAYS_A_MONTH} driving days${discount ? ` with the ${Math.round(discount * 100)}% resident discount for living in the zone` : ''} (modelled figure, in force since ${z.from}).` });
  }
  const totalMonthly = lines.reduce((n, l) => n + l.monthly, 0);
  return { ok: totalMonthly > 0, totalMonthly, lines,
    sentence: lines.map(l => l.words).join(' ') + (totalMonthly > 0 ? ` Together ${formatMoney(totalMonthly, S.country)} a month while you drive the ${car.name} here.` : '') };
}
export function setZoneMode(S, mode) {
  if (!['pay', 'ignore'].includes(mode)) return { ok: false, msg: 'Choose to pay zone charges or risk the penalty.' };
  const r = drivingRecordOf(S);
  if (r.zoneMode === mode) return { ok: false, msg: mode === 'pay' ? 'You already pay zone charges as they fall due.' : 'You are already letting zone charges pile up.' };
  r.zoneMode = mode;
  const msg = mode === 'pay'
    ? 'Zone charges will be paid as they fall due each month.'
    : 'You stop paying zone charges. Each unpaid month adds a modelled penalty of half the month\'s charge to the arrears, and the whole arrears stays owed until you settle it.';
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}
export function payZoneArrears(S) {
  const r = drivingRecordOf(S);
  const due = Math.round(r.zoneArrears);
  if (!(due > 0)) return { ok: false, msg: 'No zone arrears are owed.' };
  walletMove(S, -due, 'Congestion-zone arrears and penalties settled', 'money');
  r.zoneArrears = 0;
  const msg = `You settled ${formatMoney(due, S.country)} of zone arrears and penalties. Nothing of it is still owed.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, paid: due };
}

/* ---- Vehicle inspection ---- */
export function inspectionDueYear(S, car) {
  const p = enforcementProfile(car?.country || S.country).inspection;
  if (car?.inspection?.nextDueYear) return Number(car.inspection.nextDueYear);
  const made = Number(car?.manufYear || car?.boughtYear) || S.year;
  return made + p.firstAge;
}
export function inspectionQuote(S, car) {
  const country = car?.country || S.country;
  const p = enforcementProfile(country).inspection;
  if (S.year < p.from)
    return { ok: false, msg: `No ${p.name} is modelled in ${countryNameInSentence(country)} in ${S.year}; it starts in ${p.from}.` };
  const dueYear = inspectionDueYear(S, car);
  const feeNative = p.fee2026 === 0 ? 0 : Math.max(1, Math.round(eraLocalCost(p.fee2026, country, S.year)));
  const fee = Math.max(0, Math.round(convertCurrency(feeNative, country, S.country, S.year)));
  const sentence = fee === 0
    ? `The ${p.name} on your ${car.name} carries no second fee here: its cost is already spread through the registration renewal (modelled). It falls due every ${p.everyYears} years, next in ${dueYear}.`
    : `The ${p.name} on your ${car.name} costs ${formatMoney(fee, S.country)} (modelled figure), due every ${p.everyYears} year${p.everyYears === 1 ? '' : 's'} from age ${p.firstAge}, next due in ${dueYear}. Failing means a repair quote to pay and a retest inside a month; driving it unroadworthy risks a fine and points.`;
  return { ok: true, fee, dueYear, overdue: S.year > dueYear, name: p.name, everyYears: p.everyYears, sentence };
}
export function inspectionRepairQuote(S, car) {
  const value = Math.max(0, carValueInPlayerMoney(S, car));
  const cond = Math.min(100, Math.max(0, Number(car.condition ?? 95)));
  const quote = Math.max(1, Math.round(Math.max(value * (100 - cond) / 400, (Number(car.monthlyUpkeep) || 0) * 2)));
  return { quote, sentence: `The repair the ${enforcementProfile(car.country || S.country).inspection.name} failure needs on your ${car.name} is quoted at ${formatMoney(quote, S.country)} (modelled quote; the charge is this figure exactly). Paying it readies the car for its retest inside the month.` };
}
export function takeInspection(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  const q = inspectionQuote(S, car);
  if (!q.ok) return q;
  if (S.year < q.dueYear && !car.inspection?.failedIdx && !car.writeOff?.needsCheck)
    return { ok: false, msg: `The ${q.name} on your ${car.name} is not due until ${q.dueYear}. Nothing was charged.` };
  if (car.inspection?.failedIdx && !car.inspection.repairedSinceFail)
    return { ok: false, msg: `Your ${car.name} failed its ${q.name} and the repair is not paid yet. Pay the repair quote first, then retest inside the month.` };
  if ((Number(S.money?.cash) || 0) < q.fee)
    return { ok: false, msg: `The ${q.name} costs ${formatMoney(q.fee, S.country)} and you hold ${formatMoney(Math.max(0, Math.floor(S.money.cash)), S.country)} in cash.` };
  if (q.fee > 0) walletMove(S, -q.fee, `${q.name}, ${car.name}`, 'lifestyle');
  const cond = Math.min(100, Math.max(0, Number(car.condition ?? 95)));
  const roll = hash01(`${S.seed}|inspection|${car.id}|${S.year}|${S.month}`);
  /* A paid failure repair passes its retest: the repair was the
     failure item, so the retest is not a second lottery. */
  const passed = (car.writeOff?.needsCheck && car.writeOff.repaired) || car.inspection?.repairedSinceFail
    ? true
    : cond >= 60 || (cond >= 45 && roll < 0.5);
  car.inspection = car.inspection || {};
  if (passed) {
    const wasCheck = !!car.writeOff?.needsCheck;
    car.inspection.passedYear = S.year;
    car.inspection.nextDueYear = S.year + q.everyYears;
    car.inspection.failedIdx = 0;
    car.inspection.repairedSinceFail = false;
    car.unroadworthy = false;
    if (wasCheck) { car.writeOff.needsCheck = false; car.writeOff.returnedYear = S.year; }
    const msg = wasCheck
      ? `Your ${car.name} passed its identity and roadworthiness check${q.fee ? ` for ${formatMoney(q.fee, S.country)}` : ''} and is back on the road, its write-off category still on its record (modelled). The next ${q.name} falls due in ${car.inspection.nextDueYear}.`
      : `Your ${car.name} passed its ${q.name}${q.fee ? ` for ${formatMoney(q.fee, S.country)}` : ' with no second fee'} (modelled). The next one falls due in ${car.inspection.nextDueYear}.`;
    recordJournal(S, msg, 'life');
    return { ok: true, msg, passed: true, fee: q.fee };
  }
  car.inspection.failedIdx = monthIdx(S);
  car.inspection.repairedSinceFail = false;
  car.unroadworthy = true;
  const repair = inspectionRepairQuote(S, car);
  car.inspection.repairQuote = repair.quote;
  const msg = `Your ${car.name} failed its ${q.name}${q.fee ? ` (${formatMoney(q.fee, S.country)} paid)` : ''}. ${repair.sentence} Until it passes, driving it risks an unroadworthy fine and points.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, passed: false, fee: q.fee, repairQuote: repair.quote };
}
export function payInspectionRepair(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if (!car.inspection?.failedIdx || car.inspection.repairedSinceFail)
    return { ok: false, msg: `Your ${car.name} has no unpaid inspection failure to repair.` };
  const quote = Math.round(Number(car.inspection.repairQuote) || inspectionRepairQuote(S, car).quote);
  if ((Number(S.money?.cash) || 0) < quote)
    return { ok: false, msg: `The repair is quoted at ${formatMoney(quote, S.country)} and you hold ${formatMoney(Math.max(0, Math.floor(S.money.cash)), S.country)} in cash.` };
  walletMove(S, -quote, `Inspection-failure repair, ${car.name}`, 'lifestyle');
  car.condition = Math.min(100, Math.round((Number(car.condition) || 0) + 15));
  car.inspection.repairedSinceFail = true;
  const msg = `You paid the quoted ${formatMoney(quote, S.country)} repair on your ${car.name}. It is ready for its retest inside the month; the retest is the same ${enforcementProfile(car.country || S.country).inspection.name} fee again (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, paid: quote };
}

/* ---- Write-off categories and settlement ---- */
export function ownDamageInsured(S, car) {
  const tier = S.insurance?.autoTier || (S.insurance?.auto ? 'compreh' : 'none');
  if (['compreh', 'compreh_pl'].includes(tier)) return true;
  return Number(car?.insurance?.paidYear) === Number(S.year) && !!car?.insurance?.comprehensive;
}
export function writeOffEligible(S, car) {
  if (!car) return false;
  const now = monthIdx(S);
  const recentCrash = (S.carCrashes || []).some(c => c.carId === car.id && now - (c.year * 12 + c.month) <= 12);
  return recentCrash || (Number(car.condition ?? 100) <= 40) || (Number(car.repairOwed) || 0) > 0;
}
export function writeOffQuote(S, car, damageShare = null) {
  const value = Math.max(0, Math.round(carValueInPlayerMoney(S, car)));
  if (!value) return { ok: false, msg: `No value is recorded for your ${car.name}, so no write-off can be priced.` };
  let share = damageShare;
  if (share == null) {
    const now = monthIdx(S);
    const crash = [...(S.carCrashes || [])].reverse()
      .find(c => c.carId === car.id && now - (c.year * 12 + c.month) <= 12);
    share = crash ? Math.min(1.2, (Number(crash.repair) || 0) / value)
      : Math.min(1.2, Math.max(0.2, (100 - (Number(car.condition ?? 95))) / 80));
  }
  const repairEstimate = Math.max(1, Math.round(value * share));
  const category = share >= 0.9 ? 'scrap_only'
    : share >= 0.6 ? (hash01(`${S.seed}|writeoff|${car.id}|${S.year}`) < 0.5 ? 'structural' : 'non_structural')
    : share >= 0.4 ? 'economic' : 'repairable';
  const insured = ownDamageInsured(S, car);
  const excess = insured ? Math.round(value * 0.05) : 0;
  const salvage = Math.round(value * 0.2);
  const surrenderPayout = insured ? Math.max(0, value - excess) : Math.round(value * 0.08);
  const buyBackPayout = insured && category !== 'scrap_only' ? Math.max(0, value - excess - salvage) : null;
  const catWords = {
    scrap_only: 'scrap only: it must never return to the road',
    structural: 'a structural write-off: repairable, but it needs an identity and roadworthiness check before it returns to the road',
    non_structural: 'a non-structural write-off: repairable, and it needs an identity and roadworthiness check before it returns to the road',
    economic: 'an economic write-off: the repair costs more than the insurer will pay, though the car can be repaired',
    repairable: 'not a write-off at all: the repair is worth doing',
  }[category];
  const sentence = `Your ${car.name} is worth ${formatMoney(value, S.country)} and the repair is estimated at ${formatMoney(repairEstimate, S.country)} (modelled), so it is ${catWords}. ${insured
    ? `Surrendering it pays ${formatMoney(surrenderPayout, S.country)} after a ${formatMoney(excess, S.country)} excess${buyBackPayout != null ? `; buying the wreck back pays ${formatMoney(buyBackPayout, S.country)} instead and the car stays yours, off the road until repaired and checked` : ''}.`
    : `With no own-damage cover there is no insurer payout: a breaker pays ${formatMoney(surrenderPayout, S.country)} for scrap, or you keep it and pay the repair yourself.`}`;
  return { ok: true, value, repairEstimate, damageShare: share, category, insured,
    excess, salvage, surrenderPayout, buyBackPayout, sentence, year: S.year, month: S.month };
}
export function assessWriteOff(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if (!writeOffEligible(S, car))
    return { ok: false, msg: `Your ${car.name} has no recent crash, repair bill or worn-out condition to assess. Nothing was charged.` };
  const q = writeOffQuote(S, car);
  if (!q.ok) return q;
  if (q.category === 'repairable') {
    recordJournal(S, q.sentence, 'money');
    return { ok: true, msg: q.sentence, quote: q };
  }
  car.writeOffOffer = q;
  recordJournal(S, q.sentence, 'money');
  return { ok: true, msg: q.sentence, quote: q };
}
function settleCarLoanFrom(S, car, proceeds) {
  let paid = 0;
  for (const loan of (S.money.loans || []).filter(l => l.carId === car.id)) {
    const loanCountry = loan.keepOriginalCurrency ? (loan.country || car.country || S.country) : S.country;
    const owed = Math.max(0, Math.round(convertCurrency(Number(loan.balance) || 0, loanCountry, S.country, S.year)));
    const pay = Math.min(owed, Math.max(0, Math.round(S.money.cash || 0)));
    if (pay > 0) {
      walletMove(S, -pay, `Settled the loan on ${car.name} from the write-off`, 'debt');
      paid += pay;
      loan.balance = Math.max(0, Math.round(convertCurrency(owed - pay, S.country, loanCountry, S.year)));
      if (loan.balance === 0) loan.remainingMonths = 0;
    }
  }
  S.money.loans = (S.money.loans || []).filter(l => !(l.carId === car.id && (Number(l.balance) || 0) <= 0));
  const still = (S.money.loans || []).filter(l => l.carId === car.id)
    .reduce((n, l) => n + Math.max(0, Math.round(convertCurrency(Number(l.balance) || 0, l.keepOriginalCurrency ? (l.country || S.country) : S.country, S.country, S.year))), 0);
  return { paid, still };
}
export function settleWriteOff(S, carId, kind) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return { ok: false, msg: 'Vehicle not found.' };
  if (kind === 'repair') {
    if (!car.writeOff?.needsCheck || car.writeOff.repaired)
      return { ok: false, msg: `Your ${car.name} has no bought-back write-off waiting on repair.` };
    const quote = Math.round(car.writeOff.repairQuote);
    if ((Number(S.money?.cash) || 0) < quote)
      return { ok: false, msg: `Repairing the bought-back ${car.name} is quoted at ${formatMoney(quote, S.country)} and you hold ${formatMoney(Math.max(0, Math.floor(S.money.cash)), S.country)} in cash.` };
    walletMove(S, -quote, `Write-off repair, ${car.name}`, 'lifestyle');
    car.condition = Math.max(Number(car.condition) || 0, 65);
    car.writeOff.repaired = true;
    const msg = `You paid the quoted ${formatMoney(quote, S.country)} to repair your bought-back ${car.name} (modelled). It still needs its identity and roadworthiness check before it returns to the road.`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg, paid: quote };
  }
  const offer = car.writeOffOffer;
  if (!offer || monthIdx(S) - (offer.year * 12 + offer.month) > 2)
    return { ok: false, msg: `No live write-off offer stands on your ${car.name}. Ask for an assessment first; nothing was charged.` };
  if (kind === 'buyback') {
    if (offer.buyBackPayout == null)
      return { ok: false, msg: `Your ${car.name} cannot be bought back: ${offer.category === 'scrap_only' ? 'it is scrap only and must never return to the road' : 'there is no insurer settlement to buy it back from'}.` };
    walletMove(S, offer.buyBackPayout, `Write-off settlement with buy-back, ${car.name}`, 'money');
    car.writeOff = { category: offer.category, year: S.year, needsCheck: true, repaired: false,
      repairQuote: Math.max(1, Math.round(offer.repairEstimate * 0.7)) };
    car.unroadworthy = true;
    car.condition = Math.min(Number(car.condition) || 35, 35);
    car.writeOffOffer = null;
    const msg = `You bought your written-off ${car.name} back: the insurer paid ${formatMoney(offer.buyBackPayout, S.country)} after excess and salvage (modelled). Repairing it is quoted at ${formatMoney(car.writeOff.repairQuote, S.country)}, then it needs its identity and roadworthiness check before it returns to the road, and its category stays on its record.`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg, payout: offer.buyBackPayout };
  }
  if (kind === 'surrender') {
    const payout = offer.surrenderPayout;
    S.cars = S.cars.filter(c => c.id !== car.id);
    walletMove(S, payout, offer.insured ? `Write-off settlement, ${car.name}` : `Scrap value, ${car.name}`, 'money');
    const loan = settleCarLoanFrom(S, car, payout);
    const loanWords = loan.paid > 0
      ? ` ${formatMoney(loan.paid, S.country)} of its loan was settled from the money${loan.still > 0 ? `, and ${formatMoney(loan.still, S.country)} is still owed` : ''}.`
      : loan.still > 0 ? ` ${formatMoney(loan.still, S.country)} of its loan is still owed.` : '';
    const msg = offer.insured
      ? `You surrendered your written-off ${car.name} for ${formatMoney(payout, S.country)} after the excess (modelled). It is gone from your garage.${loanWords}`
      : `A breaker took your ${car.name} for ${formatMoney(payout, S.country)} of scrap value (modelled). It is gone from your garage.${loanWords}`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg, payout, loanPaid: loan.paid, stillOwed: loan.still };
  }
  return { ok: false, msg: 'Choose surrender, buy-back or repair.' };
}

/* ---- Pending offence: the choice the player actually makes ---- */
export function resolvePendingOffence(S, choice) {
  const r = drivingRecordOf(S);
  const pend = r.pending;
  if (!pend) return { ok: false, msg: 'No offence is waiting on your answer.' };
  r.pending = null;
  if (pend.kind === 'drink') {
    if (choice === 'contest') {
      const fee = Math.round(pend.fine * 0.25);
      if (hash01(`${S.seed}|drinkcontest|${pend.idx}`) < 0.15) {
        const msg = 'Your lawyer found the breath-test procedure flawed and the drink-driving charge was dropped. No ban, no fine, no record (modelled).';
        recordJournal(S, msg, 'life');
        return { ok: true, msg, dropped: true };
      }
      const res = applyDrinkDriving(S, pend.level);
      walletMove(S, -fee, 'Court costs, failed drink-driving contest', 'money');
      const msg = `You contested the drink-driving charge and lost. ${res.msg} Court costs of ${formatMoney(fee, S.country)} are added (modelled).`;
      recordJournal(S, msg, 'money');
      return { ok: true, msg };
    }
    return applyDrinkDriving(S, pend.level);
  }
  if (choice === 'course') return applyOffence(S, pend.kind, { viaCourse: true });
  if (choice === 'contest') {
    const q = offenceQuote(S, pend.kind);
    const fee = Math.round(q.fine * 0.25);
    if (hash01(`${S.seed}|contest|${pend.idx}|${pend.kind}`) < 0.2) {
      const msg = `You contested the ${OFFENCE_WORDS[pend.kind]} charge and won: no fine and no points (modelled).`;
      recordJournal(S, msg, 'life');
      return { ok: true, msg, dropped: true };
    }
    const res = applyOffence(S, pend.kind);
    walletMove(S, -fee, 'Court costs, failed contest', 'money');
    const msg = `You contested the charge and lost. ${res.msg} Court costs of ${formatMoney(fee, S.country)} are added (modelled).`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg };
  }
  return applyOffence(S, pend.kind);
}

/* ---- Monthly tick ---- */
export function tickDrivingEnforcement(S) {
  if ((Number(S.player?.age) || 0) < 18) return;
  const r = drivingRecordOf(S);
  const now = monthIdx(S);
  /* Ban served: said once, with what comes next. */
  if (r.banUntilIdx && r.banUntilIdx <= now && !r.banServedNotice) {
    r.banServedNotice = r.banUntilIdx;
    recordJournal(S, r.retestRequired
      ? `Your driving ban is served. Before you drive again you must pass the test again on the Cars screen (modelled retest rule).`
      : `Your driving ban is served. Your licence is yours to use again; the points that banned you do not count toward the next ban.`, 'life');
  }
  /* A pending offence left unanswered settles itself, dearer. */
  if (r.pending && now - r.pending.idx >= 2) {
    const pend = r.pending; r.pending = null;
    if (pend.kind === 'drink') {
      const res = applyDrinkDriving(S, pend.level);
      recordJournal(S, `You never answered the drink-driving charge, so it settled against you. ${res.msg}`, 'money');
    } else {
      const q = offenceQuote(S, pend.kind);
      const late = Math.round(q.fine * 0.5);
      const res = applyOffence(S, pend.kind);
      walletMove(S, -late, 'Late fee, unanswered driving offence', 'money');
      recordJournal(S, `You never answered the ${OFFENCE_WORDS[pend.kind]} charge, so it settled against you with a ${formatMoney(late, S.country)} late fee added (modelled). ${res.msg}`, 'money');
    }
  }
  const driven = (S.cars || []).filter(c => c.moveDecision !== 'store' && (c.country || S.country) === S.country);
  const chauffeur = (S.housing?.staff || []).some(x => x.roleKey === 'driver');
  if (!driven.length || chauffeur) return;
  const lic = S.drivingLicence || {};
  const licOk = !!(lic.valid && lic.expiresYear > S.year
    && (lic.country || S.homeCountry || S.country) === S.country);
  /* Driving while banned: the checkpoint the ban words promise. */
  if (licenceBanned(S)) {
    if (r.lastBannedDrivingYear !== S.year
      && hash01(`${S.seed}|banneddriving|${S.year}|${S.month}`) < 0.04) {
      r.lastBannedDrivingYear = S.year;
      const p = enforcementProfile(S.country);
      const fine = Math.max(1, Math.round(eraLocalCost(p.baseFine2026, S.country, S.year) * 10));
      walletMove(S, -fine, 'Fine: driving while banned', 'money');
      r.banUntilIdx += 6;
      recordConviction(S, { charge: 'driving while banned', crimeId: 'driving_while_banned', months: 0, fine });
      recordJournal(S, `Stopped at a checkpoint driving while banned: fined ${formatMoney(fine, S.country)} (modelled), your ban is extended six months to ${monthIndexWords(r.banUntilIdx)}, and the conviction is on your record for visa officers and employers to read.`, 'money');
    }
    return; /* a banned driver pays no zone charge: he should not be driving */
  }
  /* Zone charges on the first driven car here. */
  const zone = zoneQuote(S, driven[0]);
  if (zone.ok && licOk) {
    if (r.zoneMode === 'ignore') {
      const penalty = Math.round(zone.totalMonthly * 0.5);
      r.zoneArrears = Math.round(r.zoneArrears + zone.totalMonthly + penalty);
      if (r.zoneNoticeYear !== S.year) {
        r.zoneNoticeYear = S.year;
        recordJournal(S, `Zone charges went unpaid again: ${formatMoney(zone.totalMonthly, S.country)} for the month plus a ${formatMoney(penalty, S.country)} penalty (modelled). Arrears now stand at ${formatMoney(r.zoneArrears, S.country)} and stay owed until settled on the Cars screen.`, 'money');
      }
    } else {
      walletMove(S, -zone.totalMonthly, `Congestion and low-emission zone charges, ${driven[0].name}`, 'lifestyle');
      if (r.zoneNoticeYear !== S.year) {
        r.zoneNoticeYear = S.year;
        recordJournal(S, `${zone.sentence} The charge leaves your account monthly while you drive here.`, 'money');
      }
    }
  }
  /* Inspection overdue / unroadworthy: notice once a year, a fine at
     most once a year, hash-rolled like the other checkpoint fines. */
  for (const car of driven) {
    const q = inspectionQuote(S, car);
    if (!q.ok) continue;
    if ((q.overdue || car.unroadworthy) && licOk) {
      car.inspection = car.inspection || {};
      if (car.inspection.overdueNoticeYear !== S.year) {
        car.inspection.overdueNoticeYear = S.year;
        recordJournal(S, car.unroadworthy
          ? `Your ${car.name} is unroadworthy after failing its ${q.name}. Driving it risks a fine and points; repair and retest are on the Cars screen.`
          : `The ${q.name} on your ${car.name} fell due in ${q.dueYear} and is overdue. Driving on it risks a fine; the test is ${q.fee ? formatMoney(q.fee, S.country) : 'already paid for through registration'} (modelled).`, 'money');
      }
      if (r.lastUnroadworthyFineYear !== S.year
        && hash01(`${S.seed}|unroadworthy|${car.id}|${S.year}|${S.month}`) < 0.03) {
        r.lastUnroadworthyFineYear = S.year;
        const res = applyOffence(S, 'unroadworthy');
        recordJournal(S, `Stopped driving your ${car.name} ${car.unroadworthy ? 'unroadworthy' : 'with its inspection overdue'}. ${res.msg}`, 'money');
      }
      break;
    }
  }
  /* A fresh offence, rarely, as a choice rather than a silent charge:
     pay, take the course where offered, or contest. Drink driving
     only reaches a life with a real alcohol dependence, and only as
     the stop that follows it. */
  if (!licOk || r.pending) return;
  const roll = hash01(`${S.seed}|enforcement|${S.year}|${S.month}`);
  const dependence = Number(S.habitDependence?.alcohol?.level) || 0;
  if (dependence >= 40 && roll < 0.002) {
    const q = drinkQuote(S, dependence >= 70 ? 'high' : 'over');
    r.pending = { kind: 'drink', level: q.level, fine: q.fine, idx: now, sentence: q.sentence };
    recordJournal(S, `Stopped after drinking and breath-tested over the limit. ${q.sentence} Answer the charge on the Cars screen: plead, or contest it with a lawyer. Left two months, it settles against you.`, 'life');
    return;
  }
  if (roll >= 0.009) return;
  const pick = hash01(`${S.seed}|enforcement-kind|${S.year}|${S.month}`);
  const p = enforcementProfile(S.country);
  let kind = pick < 0.55 ? 'speed_minor' : pick < 0.75 ? 'speed_major'
    : pick < 0.85 ? 'red_light' : (S.year >= p.phoneFrom ? 'phone' : 'speed_minor');
  const q = offenceQuote(S, kind);
  if (!q.ok) return;
  r.pending = { kind, fine: q.fine, points: q.points, idx: now, sentence: q.sentence };
  recordJournal(S, `A notice arrives: ${q.sentence} Answer it on the Cars screen${q.course ? ` — pay, take the ${q.course.name} for ${formatMoney(q.course.fee, S.country)} instead of points, or contest` : ' — pay or contest'}. Left two months, it settles against you with a late fee.`, 'money');
}

/* ---- The Cars-screen panel ---- */
export function renderDrivingEnforcementHtml(S) {
  const r = drivingRecordOf(S);
  const p = enforcementProfile(S.country);
  const pts = activePoints(S);
  const ink = 'color:#141413', sub = 'color:#524C43';
  const line = (t) => `<div style="font-size:0.82rem;${sub};padding-top:4px">${t}</div>`;
  let html = `<div class="driving-enforcement" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;margin-bottom:12px;box-sizing:border-box;max-width:100%;overflow:hidden">`;
  html += `<div style="font-weight:800;${ink}">Licence points, zones and the test</div>`;
  html += line(esc(`${pts} of ${p.threshold} points toward a ban in ${countryNameInSentence(S.country)}; points expire after ${p.expiryYears} year${p.expiryYears === 1 ? '' : 's'} (modelled). ${p.note}`));
  const ban = banWords(S);
  if (ban) html += line(`<strong>${esc(ban)}</strong>`);
  else if (r.retestRequired) html += line('<strong>Your ban is served, but you must pass the test again before you drive (modelled retest rule).</strong>');
  const drink = drinkQuote(S, 'over');
  html += line(esc(drink.sentence));
  const load = enforcementLoadingFactor(S);
  if (load > 1) html += line(esc(`Your record loads car insurance x${load.toFixed(2)} right now (modelled: points, and a drink or drug conviction loads five years).`));
  if (r.pending) {
    const pend = r.pending;
    html += `<div style="margin-top:8px;padding:8px;border:1px solid rgba(140,47,57,0.4);border-radius:10px">`;
    html += line(`<strong>Waiting on your answer:</strong> ${esc(pend.sentence)}`);
    html += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">`;
    html += `<button class="btn btn-sm btn-primary" data-action="enforcement-resolve" data-choice="pay">${pend.kind === 'drink' ? 'Plead and take the ban' : `Pay ${esc(formatMoney(pend.fine, S.country))} and take the points`}</button>`;
    if (pend.kind !== 'drink') {
      const q = offenceQuote(S, pend.kind);
      if (q.ok && q.course)
        html += `<button class="btn btn-sm" data-action="enforcement-resolve" data-choice="course">${esc(q.course.name)} · ${esc(formatMoney(q.course.fee, S.country))}, ${q.course.hours} hours, no points</button>`;
      else if (q.ok && q.courseReason) html += line(esc(q.courseReason));
    }
    html += `<button class="btn btn-sm" data-action="enforcement-resolve" data-choice="contest">Contest it</button></div></div>`;
  }
  const cars = (S.cars || []).filter(c => c.moveDecision !== 'store');
  for (const car of cars) {
    const zone = zoneQuote(S, car);
    if (zone.lines.length) html += line(esc(zone.sentence));
    const q = inspectionQuote(S, car);
    if (q.ok) {
      html += line(esc(q.sentence));
      const buttons = [];
      if (car.inspection?.failedIdx && !car.inspection.repairedSinceFail) {
        const repair = inspectionRepairQuote(S, car);
        buttons.push(`<button class="btn btn-sm" data-action="car-inspection-repair" data-id="${esc(car.id)}">Pay repair ${esc(formatMoney(Math.round(car.inspection.repairQuote || repair.quote), S.country))}</button>`);
      } else if (S.year >= q.dueYear || car.writeOff?.needsCheck) {
        buttons.push(`<button class="btn btn-sm" data-action="car-inspection" data-id="${esc(car.id)}">${car.writeOff?.needsCheck ? 'Identity and roadworthiness check' : esc(q.name)}${q.fee ? ` · ${esc(formatMoney(q.fee, S.country))}` : ''}</button>`);
      }
      if (car.writeOff?.needsCheck && !car.writeOff.repaired)
        buttons.push(`<button class="btn btn-sm" data-action="car-writeoff" data-id="${esc(car.id)}" data-kind="repair">Repair bought-back write-off · ${esc(formatMoney(Math.round(car.writeOff.repairQuote), S.country))}</button>`);
      if (car.writeOffOffer) {
        const o = car.writeOffOffer;
        buttons.push(`<button class="btn btn-sm" data-action="car-writeoff" data-id="${esc(car.id)}" data-kind="surrender">${o.insured ? 'Surrender write-off' : 'Sell for scrap'} · ${esc(formatMoney(o.surrenderPayout, S.country))}</button>`);
        if (o.buyBackPayout != null)
          buttons.push(`<button class="btn btn-sm" data-action="car-writeoff" data-id="${esc(car.id)}" data-kind="buyback">Buy it back · ${esc(formatMoney(o.buyBackPayout, S.country))} paid to you</button>`);
      } else if (writeOffEligible(S, car)) {
        buttons.push(`<button class="btn btn-sm" data-action="car-writeoff" data-id="${esc(car.id)}" data-kind="assess">Ask for a write-off assessment</button>`);
      }
      if (buttons.length)
        html += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${buttons.join('')}</div>`;
    }
  }
  const zoneCar = cars.find(c => (c.country || S.country) === S.country);
  if (zoneCar && zoneQuote(S, zoneCar).ok) {
    html += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <button class="btn btn-sm ${r.zoneMode === 'pay' ? 'btn-navy' : ''}" data-action="enforcement-zone-mode" data-mode="pay" ${r.zoneMode === 'pay' ? 'disabled' : ''}>Pay zone charges monthly</button>
      <button class="btn btn-sm ${r.zoneMode === 'ignore' ? 'btn-navy' : ''}" data-action="enforcement-zone-mode" data-mode="ignore" ${r.zoneMode === 'ignore' ? 'disabled' : ''}>Let them pile up (penalty)</button>
      ${r.zoneArrears > 0 ? `<button class="btn btn-sm btn-primary" data-action="enforcement-zone-pay">Settle arrears · ${esc(formatMoney(Math.round(r.zoneArrears), S.country))}</button>` : ''}
    </div>`;
    if (r.zoneArrears > 0) html += line(esc(`Zone arrears stand at ${formatMoney(Math.round(r.zoneArrears), S.country)} and grow by half a month's charge each unpaid month (modelled penalty).`));
  }
  const minor = offenceQuote(S, 'speed_minor');
  const phone = offenceQuote(S, 'phone');
  if (minor.ok) html += line(esc(minor.sentence));
  if (phone.ok) html += line(esc(phone.sentence));
  else html += line(esc(phone.msg));
  html += `</div>`;
  return html;
}
