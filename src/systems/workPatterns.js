/* ============================================================================
   Weak30-C — Work patterns: second job, sabbatical, downshift.
   Before (measured): "sabbatical" and "moonlight" appeared in zero
   files; "second job" was one gig risk line. Gigs are one-month
   bookings (completeLifeSystems), not a standing second job beside
   the main one. Part-time existed only as a student-visa shape and
   the family-leave return (parentalLeave, 45%); no employed person
   could ask to reduce hours, take a career break, or moonlight.
   Now, one owner for the three patterns, all figures MODELLED game
   tuning shaped like the real schemes, labelled modelled wherever
   printed, no line claims a statute:
   - Second job: a standing part-time job beside the main job. Total
     hours share the one 70-hour week and the 50-hour stretched line
     (businessCapacity reads secondJobHoursFor from careerSchedule,
     so the hours are counted once, in the stretched line too). Pay
     is locked at the quote; tax is the exact marginal figure,
     net(main + second) - net(main) through computeMonthlyNetPay.
     Where the contract needs consent, asking is a real step and
     taking the job unasked carries a named discovery risk.
   - Sabbatical / career break: tenure gate, unpaid or part-paid by
     country and employer type, job held for modelled months then
     at-risk, pension gap named in money, return ramp, refusal with
     a reason, purpose (travel/study/care/family/rest) with its own
     monthly outcome. Never stacks with family leave: neither starts
     while the other runs, and the two pays never land together.
   - Downshift: switch to part-time hours (the existing 45% shape
     every reader already knows) with exact pay and pension effect,
     and a road back to full-time.
   Old saves get an empty record; nothing invented, nothing charged.
   ========================================================================== */
import { recordJournal } from '../core/schema.js';
import { clamp, chance } from '../core/rng.js';
import { formatMoney } from '../data/countries.js';
import {
  computeMonthlyNetPay, egyptHouseholdFor, isPensionCitizen,
  pensionShareFor, employerPensionPctFor,
} from '../data/economy.js';
import { careerHours, firmTenureMonths, partTimeJob, adultStudyHoursFor } from './careerSchedule.js';
import { onFamilyLeave } from './parentalLeave.js';
import { managementCapacityInfo, OWNER_WEEKLY_HOURS_MAX } from './businessCapacity.js';

/* consent: 'free' no consent needed, 'ask' contract usually needs the
   employer's consent, 'sponsor' the sponsor's consent (Gulf).
   sabTenure/sabMax/sabHold in months; sabPayPub/sabPayPriv are the
   pay % of gross on sabbatical for a public / private employer.
   ptRightFrom: year a modelled right to ask for part-time starts
   (before it, and where null, it is the employer's choice). */
export const WORK_PATTERN_RULES = {
  egy: { consent: 'ask', sabTenure: 36, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
  sau: { consent: 'sponsor', sabTenure: 60, sabMax: 3, sabPayPub: 50, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
  uae: { consent: 'sponsor', sabTenure: 60, sabMax: 3, sabPayPub: 0, sabPayPriv: 0, sabHold: 2, ptRightFrom: null },
  gbr: { consent: 'ask', sabTenure: 24, sabMax: 12, sabPayPub: 0, sabPayPriv: 0, sabHold: 12, ptRightFrom: 2014 },
  usa: { consent: 'free', sabTenure: 36, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
  deu: { consent: 'ask', sabTenure: 36, sabMax: 12, sabPayPub: 0, sabPayPriv: 0, sabHold: 12, ptRightFrom: 2001 },
  can: { consent: 'free', sabTenure: 36, sabMax: 12, sabPayPub: 0, sabPayPriv: 0, sabHold: 6, ptRightFrom: null },
  aus: { consent: 'ask', sabTenure: 60, sabMax: 12, sabPayPub: 50, sabPayPriv: 0, sabHold: 12, ptRightFrom: null },
  nld: { consent: 'ask', sabTenure: 36, sabMax: 12, sabPayPub: 0, sabPayPriv: 0, sabHold: 12, ptRightFrom: 2000 },
  fra: { consent: 'ask', sabTenure: 36, sabMax: 11, sabPayPub: 0, sabPayPriv: 0, sabHold: 11, ptRightFrom: 2000 },
  jpn: { consent: 'ask', sabTenure: 60, sabMax: 12, sabPayPub: 0, sabPayPriv: 0, sabHold: 6, ptRightFrom: null },
  ita: { consent: 'ask', sabTenure: 60, sabMax: 11, sabPayPub: 0, sabPayPriv: 0, sabHold: 11, ptRightFrom: null },
  sgp: { consent: 'free', sabTenure: 36, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
  bra: { consent: 'ask', sabTenure: 36, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
  ind: { consent: 'ask', sabTenure: 36, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
  che: { consent: 'ask', sabTenure: 36, sabMax: 12, sabPayPub: 25, sabPayPriv: 0, sabHold: 12, ptRightFrom: null },
  swe: { consent: 'ask', sabTenure: 24, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 6, ptRightFrom: 1995 },
  tur: { consent: 'ask', sabTenure: 60, sabMax: 6, sabPayPub: 0, sabPayPriv: 0, sabHold: 3, ptRightFrom: null },
};
const GULF = ['sau', 'uae'];
const PUBLIC_TRACKS = ['teaching', 'academia', 'medicine', 'nursing', 'government', 'clinical_psych'];
const nowAt = S => S.year * 12 + S.month;
const money = (S, v) => formatMoney(Math.round(v), S.country);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;

export function workPatternRule(S, countryId = S.country, year = S.year) {
  const base = WORK_PATTERN_RULES[countryId] || WORK_PATTERN_RULES.usa;
  /* Era shape, modelled: before 1980 a career break was short and
     unpaid everywhere in this game, and consent was the norm. */
  if (year < 1980) return { ...base, country: countryId, year,
    consent: base.consent === 'sponsor' ? 'sponsor' : 'ask',
    sabMax: Math.min(3, base.sabMax), sabHold: Math.min(3, base.sabHold),
    sabPayPub: 0, sabPayPriv: 0, ptRightFrom: null };
  return { ...base, country: countryId, year };
}

export function normalizeWorkPatterns(S) {
  if (!S.workPatterns || typeof S.workPatterns !== 'object' || Array.isArray(S.workPatterns))
    S.workPatterns = {};
  const wp = S.workPatterns;
  const sj = wp.secondJob;
  if (sj && (typeof sj !== 'object' || !sj.kind || !Number.isFinite(sj.hoursPerWeek)
      || sj.hoursPerWeek <= 0 || sj.hoursPerWeek > 24
      || !Number.isFinite(sj.monthlyGross) || sj.monthlyGross < 0
      || !Number.isFinite(sj.monthlyNet) || sj.monthlyNet < 0
      || sj.country !== S.country)) wp.secondJob = null;
  const sab = wp.sabbatical;
  if (sab && (typeof sab !== 'object' || !Number.isFinite(sab.monthsLeft)
      || sab.monthsLeft <= 0 || !Number.isFinite(sab.startedAt)
      || !SAB_PURPOSES[sab.purpose] || sab.country !== S.country)) wp.sabbatical = null;
  if (wp.downshift && (typeof wp.downshift !== 'object'
      || !Number.isFinite(wp.downshift.fullGross) || wp.downshift.fullGross <= 0))
    wp.downshift = null;
  return wp;
}

const mainJob = S => (S.career?.employed && S.career?.job ? S.career.job : null);
const isCitizen = S => (S.legal?.citizenships || []).includes(S.country);
const gulfExpat = S => GULF.includes(S.country) && !isCitizen(S);
export function employerTypeOf(S) {
  const job = mainJob(S);
  if (!job) return 'private';
  if (PUBLIC_TRACKS.includes(job.track)) return 'public';
  if (/hospital|school|university|council|ministry|municipal|nhs|clinic/i.test(job.employer || ''))
    return 'public';
  return 'private';
}
const netOf = (S, gross) => Math.round(computeMonthlyNetPay(
  Math.max(0, Math.round(gross)), S.country, S.year,
  isPensionCitizen(S), egyptHouseholdFor(S)).net);
/* Pension money a month at a gross, employee share plus employer
   share, the pensionSlipFor formula read from the same data table
   (USA 401(k) shape from 1981). Modelled, for naming the gap. */
function pensionMonthFor(S, gross) {
  const g = Math.max(0, Math.round(gross));
  if (!g) return 0;
  if (S.country === 'usa' && S.year >= 1981) return Math.round(g * 0.09);
  const pay = computeMonthlyNetPay(g, S.country, S.year, isPensionCitizen(S), egyptHouseholdFor(S));
  const social = Math.max(0, g - Math.round(pay.incomeTax) - Math.round(pay.net));
  const share = pensionShareFor(S.country, isPensionCitizen(S), S.year).share;
  return Math.round(social * share)
    + Math.round(g * employerPensionPctFor(S.country, isPensionCitizen(S), S.year));
}
const vitals = S => S.player.vitals;
function moveVitals(S, d) {
  const v = vitals(S);
  for (const k of ['health', 'happiness', 'stress', 'smarts'])
    if (d[k]) v[k] = clamp((Number(v[k]) || 50) + d[k]);
}
function movePerformance(S, d) {
  const job = mainJob(S);
  if (!job || !d) return;
  job.performance = clamp((Number(job.performance) || 65) + d, 0, 100);
  if (job.performanceParts)
    for (const k of ['quality', 'managerView'])
      if (Number.isFinite(job.performanceParts[k]))
        job.performanceParts[k] = clamp(job.performanceParts[k] + d, 0, 100);
}

/* ================= Second job / moonlighting ================= */
/* Standing part-time work beside the main job. payFactor is against
   the main job's own hourly rate, so the quote follows the life. */
export const SECOND_JOB_KINDS = {
  evening_shop: { label: 'Evening shop shifts', hours: 12, payFactor: 0.7, from: 1960 },
  weekend_work: { label: 'Weekend work', hours: 16, payFactor: 0.8, from: 1960 },
  tutoring: { label: 'Private tutoring', hours: 8, payFactor: 1.1, from: 1960 },
  online_freelance: { label: 'Online freelance work', hours: 12, payFactor: 1.0, from: 2010 },
};
export function consentNeededFor(S) {
  const rule = workPatternRule(S);
  const job = mainJob(S);
  if (!job) return { needed: false, why: '' };
  if (rule.consent === 'sponsor' && gulfExpat(S))
    return { needed: true, sponsor: true,
      why: `Your residence here is tied to ${job.employer} as sponsor. Working for anyone else without the sponsor's consent breaks that tie (modelled).` };
  if (S.career?.market?.nonCompete && S.year <= (S.career.market.nonCompete.untilYear || 0))
    return { needed: true, nonCompete: true,
      why: `You signed a non-compete that runs to ${S.career.market.nonCompete.untilYear}. Outside work needs consent while it runs (modelled).` };
  if (rule.consent === 'ask')
    return { needed: true,
      why: `Contracts here usually need the employer's consent for a second job, and ${job.employer} has not given it (modelled).` };
  if (employerTypeOf(S) === 'public')
    return { needed: true,
      why: `A public employer here asks to be told about outside work, and ${job.employer} has not been told (modelled).` };
  return { needed: false, why: '' };
}

export function secondJobQuote(S, kind) {
  const wp = normalizeWorkPatterns(S);
  const def = SECOND_JOB_KINDS[kind];
  const block = msg => ({ ok: false, kind, block: msg, modelled: true });
  if (!def) return block('That second job is not on offer here (modelled).');
  if (S.year < def.from)
    return block(`${def.label} does not exist here in ${S.year} (modelled). It arrives with home internet work around ${def.from}.`);
  const job = mainJob(S);
  if (!job) return block('A second job sits beside a main job. With no main job on your record there is nothing for it to sit beside (modelled); the job board is the road back to work.');
  if (wp.secondJob) return block(`You already work a second job: ${wp.secondJob.label}, ${wp.secondJob.hoursPerWeek} hours a week. Quit it before taking another (modelled).`);
  if (wp.sabbatical) return block('You are on a sabbatical. A second job does not start while your main job is holding your place (modelled).');
  if (onFamilyLeave(S)) return block('You are on family leave. A second job does not run on top of it, and leave pay never sits beside second-job pay (modelled).');
  const mainHours = careerHours(S);
  const cap = managementCapacityInfo(S);
  const businessHours = cap.ownerHoursUsed;
  const studyHours = adultStudyHoursFor(S); /* Weak35-D: study hours are already in the week */
  const total = mainHours + businessHours + studyHours + def.hours;
  if (total > OWNER_WEEKLY_HOURS_MAX)
    return block(`That week does not fit: ${mainHours} hours at ${job.employer}${businessHours ? `, ${businessHours} running your businesses` : ''} and ${def.hours} in a second job is ${total} hours, over the ${OWNER_WEEKLY_HOURS_MAX}-hour week (modelled). Ease your pace or hand a business to a manager first.`);
  const studentCap = ['student', 'student_visa'].includes(S.legal?.residency?.kind);
  if (studentCap && mainHours + def.hours > 20)
    return block(`A student visa allows 20 hours of work a week (modelled). Your main job already takes ${mainHours}, so a ${def.hours}-hour second job does not fit.`);
  const hourly = (Number(job.monthlyGross) || 0) / Math.max(1, mainHours * 4.345);
  const gross = Math.round(hourly * def.hours * 4.345 * def.payFactor);
  /* Exact marginal tax: the second income stacks on the main wage,
     so it is taxed at the rate the next pound of pay would face. */
  const mainGross = Math.round(Number(job.monthlyGross) || 0);
  const monthlyNet = Math.max(0, netOf(S, mainGross + gross) - netOf(S, mainGross));
  const marginalTax = gross - monthlyNet;
  const consent = consentNeededFor(S);
  const consented = !consent.needed || wp.consentFor === job.employer;
  const stretched = total > 50;
  const line = `${def.label}: ${def.hours} hours a week beside ${mainHours} at ${job.employer}, ${total} hours in all${businessHours ? ' counting your businesses' : ''} (modelled). `
    + `It pays ${money(S, gross)} gross a month, ${money(S, monthlyNet)} after ${money(S, marginalTax)} of tax and social insurance at your marginal rate, because it stacks on your main wage (modelled). `
    + (stretched
      ? `Over the 50-hour line you are stretched: stress +5 and main-job performance -2 a month from the stretched week, plus health -${Math.min(3, Math.ceil((total - 50) / 10))}, happiness -${total > 55 ? 2 : 1} and a further performance -1 for split attention (modelled). `
      : 'Under the 50-hour line there is no stretched penalty, but split attention still costs main-job performance -1 a month (modelled). ')
    + (consented
      ? (consent.needed ? `${job.employer} has consented, so there is no discovery risk (modelled).` : 'No consent is needed for outside work here, so there is no discovery risk (modelled).')
      : `${consent.why} Taking it unasked risks discovery: about ${consent.sponsor ? 12 : 8} in 100 each month, and discovery ends the second job with a warning on your record (modelled).`);
  return { ok: true, kind, label: def.label, hours: def.hours, mainHours,
    businessHours, totalHours: total, monthlyGross: gross, monthlyNet,
    marginalTax, consent, consented, stretched, line, modelled: true };
}

export function askSecondJobConsent(S) {
  const wp = normalizeWorkPatterns(S);
  const job = mainJob(S);
  if (!job) return { ok: false, msg: 'You are not currently employed.' };
  const consent = consentNeededFor(S);
  if (!consent.needed) return { ok: false, msg: 'No consent is needed for outside work here (modelled). You can take a second job openly.' };
  if (wp.consentFor === job.employer)
    return { ok: false, msg: `${job.employer} has already consented to a second job (modelled).` };
  if (wp.consentRefusedAt && nowAt(S) - wp.consentRefusedAt < 6)
    return { ok: false, msg: `${job.employer} refused consent ${monthsWord(nowAt(S) - wp.consentRefusedAt)} ago. Ask again after 6 months (modelled).` };
  const perf = Math.round(Number(job.performance) || 65);
  if (consent.sponsor) {
    wp.consentRefusedAt = nowAt(S);
    recordJournal(S, `You asked ${job.employer}, your sponsor, for consent to work elsewhere. They refused: your residence here is tied to them (modelled).`, 'career');
    return { ok: false, msg: `${job.employer} refused. As your sponsor they will not consent to work for anyone else (modelled). Taking a second job anyway risks discovery, about 12 in 100 each month.` };
  }
  if (perf < 60) {
    wp.consentRefusedAt = nowAt(S);
    recordJournal(S, `You asked ${job.employer} for consent to take a second job. They refused while your performance is ${perf}%: the main job comes first (modelled).`, 'career');
    return { ok: false, msg: `${job.employer} refused consent while your performance is ${perf}%. At 60% or better they would agree (modelled).` };
  }
  wp.consentFor = job.employer;
  recordJournal(S, `${job.employer} consented to you taking a second job, as long as the main job does not suffer (modelled).`, 'career');
  return { ok: true, msg: `${job.employer} consented to a second job (modelled). There is no discovery risk while you work there.` };
}

export function startSecondJob(S, kind) {
  const q = secondJobQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.block };
  const wp = normalizeWorkPatterns(S);
  wp.secondJob = {
    kind, label: q.label, country: S.country, startedAt: nowAt(S),
    hoursPerWeek: q.hours, monthlyGross: q.monthlyGross,
    monthlyNet: q.monthlyNet, marginalTax: q.marginalTax,
    mainEmployer: mainJob(S).employer, consented: q.consented,
    sponsorRisk: !!q.consent.sponsor, monthsWorked: 0, fatigueMonths: 0,
  };
  recordJournal(S, `You took a second job: ${q.label.toLowerCase()}, ${q.hours} hours a week, ${money(S, q.monthlyNet)} a month after marginal tax (modelled). ${q.consented ? 'It is open and consented.' : 'Your main employer has not consented, and discovery is a monthly risk.'}`, 'career');
  return { ok: true, msg: `Second job started: ${q.label}, ${q.hours} hours a week, ${money(S, q.monthlyNet)} a month after marginal tax (modelled).` };
}

export function quitSecondJob(S) {
  const wp = normalizeWorkPatterns(S);
  if (!wp.secondJob) return { ok: false, msg: 'You do not have a second job.' };
  const sj = wp.secondJob;
  wp.secondJob = null;
  recordJournal(S, `You quit the second job (${sj.label.toLowerCase()}) after ${monthsWord(sj.monthsWorked || 0)}. The ${sj.hoursPerWeek} hours a week are yours again.`, 'career');
  return { ok: true, msg: `Second job quit. ${sj.hoursPerWeek} hours a week back, ${money(S, sj.monthlyNet)} a month given up (modelled).` };
}

/* ================= Sabbatical / career break ================= */
export const SAB_PURPOSES = {
  travel: { label: 'Travel', monthly: { happiness: 3, stress: -3 },
    end: 'You came back with the trip in you: rested, and full of places.' },
  study: { label: 'Study', monthly: { smarts: 1, stress: -1 },
    end: 'You came back sharper for the study, and it shows in the work.' },
  care: { label: 'Care for family', monthly: { happiness: 1, stress: 1 },
    end: 'The caring is done as well as it could be done, and family knows it.' },
  family: { label: 'Time with family', monthly: { happiness: 2, stress: -2 },
    end: 'The family time was real time, and it stays with all of you.' },
  rest: { label: 'Rest and health', monthly: { health: 2, stress: -3 },
    end: 'You came back rested in body, not only in diary.' },
};

export function sabbaticalQuote(S, months, purpose = 'travel') {
  const wp = normalizeWorkPatterns(S);
  const rule = workPatternRule(S);
  const block = msg => ({ ok: false, block: msg, modelled: true });
  const job = mainJob(S);
  if (!job) return block('A sabbatical is time away from a job that holds your place. With no job on your record there is no place to hold (modelled).');
  if (!SAB_PURPOSES[purpose]) return block('Choose what the break is for: travel, study, care, family or rest (modelled).');
  if (wp.sabbatical) return block(`You are already on a sabbatical, with ${monthsWord(wp.sabbatical.monthsLeft)} left (modelled). One break at a time.`);
  if (onFamilyLeave(S)) return block('You are on family leave. A sabbatical does not stack on it, and the two pays never land together (modelled). Finish family leave first.');
  const tenure = firmTenureMonths(job);
  if (tenure < rule.sabTenure)
    return block(`A sabbatical here opens after ${monthsWord(rule.sabTenure)} with the same employer (modelled). You have ${monthsWord(tenure)} at ${job.employer}.`);
  if (wp.lastSabbaticalEndAt && nowAt(S) - wp.lastSabbaticalEndAt < 36)
    return block(`Your last sabbatical ended ${monthsWord(nowAt(S) - wp.lastSabbaticalEndAt)} ago. The next opens 36 months after it (modelled).`);
  if (gulfExpat(S))
    return block(`Your residence here is tied to ${job.employer} as sponsor, so a long break away ends the tie (modelled). A sabbatical is not open to a sponsored expatriate here; vacation and unpaid leave are the road.`);
  const wanted = Math.round(Number(months) || 0);
  if (wanted < 1 || wanted > rule.sabMax)
    return block(`A sabbatical here runs 1 to ${monthsWord(rule.sabMax)} (modelled). Choose a length inside that.`);
  const type = employerTypeOf(S);
  const payPct = type === 'public' ? rule.sabPayPub : rule.sabPayPriv;
  const gross = Math.round(Number(job.monthlyGross) || 0);
  const sabGross = Math.round(gross * payPct / 100);
  const monthlyNet = sabGross > 0 ? netOf(S, sabGross) : 0;
  const pensionGapMonthly = Math.max(0, pensionMonthFor(S, gross) - pensionMonthFor(S, sabGross));
  const holdMonths = Math.min(wanted, rule.sabHold);
  const perf = Math.round(Number(job.performance) || 65);
  const line = `Sabbatical for ${SAB_PURPOSES[purpose].label.toLowerCase()}: ${monthsWord(wanted)} away from ${job.employer} (modelled). `
    + (payPct > 0
      ? `As a ${type} employer here it pays ${payPct}% of gross, ${money(S, monthlyNet)} net a month, ${money(S, monthlyNet * wanted)} in all, in place of salary (modelled). `
      : `It is unpaid here for a ${type} employer: no salary and no sabbatical pay for ${monthsWord(wanted)} (modelled). `)
    + `Your job is held for ${monthsWord(holdMonths)}`
    + (wanted > holdMonths
      ? `; after that it is at risk while you are away, and you can be made redundant in that time (modelled). `
      : ', the whole break (modelled). ')
    + (pensionGapMonthly > 0
      ? `Pension money follows the pay down: about ${money(S, pensionGapMonthly)} a month less goes into the pot, ${money(S, pensionGapMonthly * wanted)} over the break (modelled). `
      : 'Pension contributions carry on with the pay (modelled). ')
    + 'Coming back has a ramp: performance -2 a month for the first 2 months back (modelled).'
    + (perf < 55 ? ` With performance at ${perf}% your manager will refuse: 55% or better is needed (modelled).` : '');
  return { ok: true, months: wanted, purpose, employerType: type, payPct,
    sabGross, monthlyNet, totalNet: monthlyNet * wanted, holdMonths,
    pensionGapMonthly, pensionGapTotal: pensionGapMonthly * wanted,
    performance: perf, line, modelled: true };
}

export function startSabbatical(S, months, purpose = 'travel') {
  const q = sabbaticalQuote(S, months, purpose);
  if (!q.ok) return { ok: false, msg: q.block };
  const job = mainJob(S);
  if (q.performance < 55) {
    recordJournal(S, `You asked ${job.employer} for a ${monthsWord(q.months)} sabbatical. They refused while your performance is ${q.performance}%: the team cannot spare you until the work is steady (modelled).`, 'career');
    return { ok: false, msg: `Sabbatical refused: performance ${q.performance}% is under the 55% your manager needs to spare you (modelled). Nothing changed.` };
  }
  const wp = normalizeWorkPatterns(S);
  wp.sabbatical = {
    country: S.country, startedAt: nowAt(S), monthsLeft: q.months,
    totalMonths: q.months, purpose, employer: job.employer,
    payPct: q.payPct, sabGross: q.sabGross, monthlyNet: q.monthlyNet,
    holdMonths: q.holdMonths, pensionGapMonthly: q.pensionGapMonthly,
    atRiskNoted: false,
  };
  recordJournal(S, `${q.line} The break starts with the next settled month; salary and sabbatical pay never land together.`, 'career');
  return { ok: true, msg: `Sabbatical started: ${monthsWord(q.months)} for ${SAB_PURPOSES[purpose].label.toLowerCase()}, ${q.payPct > 0 ? `${money(S, q.monthlyNet)} net a month` : 'unpaid'} (modelled). Your job at ${job.employer} is held for ${monthsWord(q.holdMonths)}.` };
}

export function onSabbatical(S) {
  const wp = normalizeWorkPatterns(S);
  return wp.sabbatical && mainJob(S) ? wp.sabbatical : null;
}
export function sabbaticalJobHeld(S) {
  const sab = onSabbatical(S);
  return !!(sab && (nowAt(S) - sab.startedAt) < sab.holdMonths);
}
export function endSabbatical(S, early = false) {
  const wp = normalizeWorkPatterns(S);
  const sab = wp.sabbatical;
  if (!sab) return { ok: false, msg: 'You are not on a sabbatical.' };
  wp.sabbatical = null;
  wp.lastSabbaticalEndAt = nowAt(S);
  wp.returnRampUntil = nowAt(S) + 2;
  const job = mainJob(S);
  const purpose = SAB_PURPOSES[sab.purpose];
  recordJournal(S, job
    ? `${early ? 'You came back early from the sabbatical' : 'The sabbatical ended'} and you are back at ${job.employer}. ${purpose.end} Salary runs again from the next settled month, with a 2-month return ramp (modelled).`
    : 'The sabbatical ended. There is no job on your record to return to.', 'career');
  return { ok: true, msg: job
    ? `Back at ${job.employer}. Salary runs again from the next settled month; performance -2 a month for 2 months while you find the rhythm (modelled).`
    : 'Sabbatical ended.' };
}

/* ================= Downshift to part-time ================= */
export function downshiftQuote(S) {
  const wp = normalizeWorkPatterns(S);
  const rule = workPatternRule(S);
  const block = msg => ({ ok: false, block: msg, modelled: true });
  const job = mainJob(S);
  if (!job) return block('Reducing hours needs a job to reduce. With no job on your record there are no hours to cut (modelled).');
  if (partTimeJob(job)) return block(`You are already on part-time hours at ${job.employer}, about 20 hours a week (modelled). Full-time hours are the change open to you.`);
  if (wp.sabbatical) return block('You are on a sabbatical. Hours are renegotiated when you are back at work (modelled).');
  /* Weak36-C: a non-permanent contract or a named pattern already
     sets the hours; the downshift would count them twice. */
  const ct = job.contractTerms;
  if (ct && (ct.type !== 'permanent' || ct.pattern))
    return block('Your contract already sets your hours. Change the contract shape on the work contracts card instead, so the hours are counted once (modelled).');
  if (onFamilyLeave(S)) return block('You are on family leave. The part-time return on the family card is the road there, so the two never double (modelled).');
  if (gulfExpat(S)) return block(`Your residence here is tied to full-time work for ${job.employer} as sponsor (modelled). Part-time hours would break that tie, so they are refused here.`);
  const tenure = firmTenureMonths(job);
  const right = rule.ptRightFrom && S.year >= rule.ptRightFrom && tenure >= 6;
  const perf = Math.round(Number(job.performance) || 65);
  const fullGross = Math.round(Number(job.monthlyGross) || 0);
  const partGross = Math.round(fullGross * 0.45);
  const line = `Part-time hours at ${job.employer}: about 20 hours a week instead of ${careerHours(S)}, pay ${money(S, partGross)} gross a month instead of ${money(S, fullGross)}, ${money(S, netOf(S, partGross))} net instead of ${money(S, netOf(S, fullGross))} (modelled). `
    + `Pension money follows the pay: about ${money(S, pensionMonthFor(S, partGross))} a month into the pot instead of ${money(S, pensionMonthFor(S, fullGross))} (modelled). `
    + (right
      ? `After 6 months here you have a modelled right to ask, and with ${monthsWord(tenure)} at ${job.employer} it will be granted.`
      : perf >= 55
        ? `It is ${job.employer}'s choice here, and at performance ${perf}% they will agree (modelled).`
        : `It is ${job.employer}'s choice here, and at performance ${perf}% they will refuse: 55% or better is needed (modelled).`);
  return { ok: true, fullGross, partGross, partNet: netOf(S, partGross),
    fullNet: netOf(S, fullGross), right: !!right, performance: perf,
    pensionPart: pensionMonthFor(S, partGross),
    pensionFull: pensionMonthFor(S, fullGross), line, modelled: true };
}

export function startDownshift(S) {
  const q = downshiftQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  const job = mainJob(S);
  if (!q.right && q.performance < 55) {
    recordJournal(S, `You asked ${job.employer} for part-time hours. They refused while your performance is ${q.performance}% (modelled).`, 'career');
    return { ok: false, msg: `Part-time hours refused: performance ${q.performance}% is under 55% (modelled). Nothing changed.` };
  }
  const wp = normalizeWorkPatterns(S);
  wp.downshift = { fullGross: q.fullGross, partGross: q.partGross,
    fullWeeklyHours: Number(job.weeklyHours) || careerHours(S),
    sinceAt: nowAt(S), employer: job.employer };
  job.employmentFraction = 0.45;
  job.monthlyGross = q.partGross;
  job.weeklyHours = 20;
  if (job.workMode === 'overtime' || job.workMode === 'hard') job.workMode = 'normal';
  recordJournal(S, `You moved to part-time hours at ${job.employer}: about 20 hours a week, ${money(S, q.partGross)} gross a month, ${money(S, q.partNet)} net (modelled). Full-time hours can be asked for again from the work patterns card.`, 'career');
  return { ok: true, msg: `Part-time hours at ${job.employer}: 20 hours a week, ${money(S, q.partGross)} gross, ${money(S, q.partNet)} net a month (modelled).` };
}

export function restoreFullTimeHours(S) {
  const wp = normalizeWorkPatterns(S);
  const job = mainJob(S);
  if (!wp.downshift || !job || !partTimeJob(job))
    return { ok: false, msg: 'You are not on part-time hours from a downshift.' };
  if (nowAt(S) - wp.downshift.sinceAt < 3)
    return { ok: false, msg: `Part-time hours run at least 3 months before full-time hours return (modelled). ${monthsWord(3 - (nowAt(S) - wp.downshift.sinceAt))} to go.` };
  /* Raises while part-time carry over: the full wage is the current
     part-time wage read back at the full rate. */
  const fullGross = Math.round((Number(job.monthlyGross) || 0) / 0.45);
  job.employmentFraction = 1;
  job.monthlyGross = fullGross;
  job.weeklyHours = wp.downshift.fullWeeklyHours || 40;
  wp.downshift = null;
  recordJournal(S, `You are back to full-time hours at ${job.employer}, ${money(S, fullGross)} gross a month (modelled).`, 'career');
  return { ok: true, msg: `Full-time hours restored at ${job.employer}, ${money(S, fullGross)} gross a month (modelled).` };
}

/* ================= Monthly settlement =================
   Called by the household settlement beside family-leave pay.
   Returns the lines to land; the caller adds them once. Sabbatical
   pay replaces salary (the caller withholds salary while
   onSabbatical), second-job pay pauses on family leave and on
   sabbatical, and neither pays in an unemployment month. */
export function settleWorkPatternsMonth(S, { unemploymentPaidThisMonth = false } = {}) {
  const wp = normalizeWorkPatterns(S);
  const out = { secondJobPay: 0, secondJobLabel: '', sabbaticalPay: 0,
    sabbaticalLabel: '', sabbaticalGross: 0 };
  const job = mainJob(S);

  if (wp.sabbatical) {
    const sab = wp.sabbatical;
    if (!job) {
      wp.sabbatical = null;
      wp.lastSabbaticalEndAt = nowAt(S);
      recordJournal(S, 'The sabbatical ended with the job it was taken from (modelled). No further sabbatical pay is due.', 'career');
    } else {
      if (!unemploymentPaidThisMonth && sab.monthlyNet > 0) {
        out.sabbaticalPay = sab.monthlyNet;
        out.sabbaticalGross = sab.sabGross;
        out.sabbaticalLabel = `Sabbatical pay at ${sab.payPct}% from ${sab.employer} (modelled, ${monthsWord(sab.monthsLeft - 1)} of the break left after this)`;
      }
      moveVitals(S, SAB_PURPOSES[sab.purpose].monthly);
      const elapsed = sab.totalMonths - sab.monthsLeft + 1;
      if (elapsed > sab.holdMonths) {
        movePerformance(S, -2);
        if (!sab.atRiskNoted) {
          sab.atRiskNoted = true;
          recordJournal(S, `The held months of your sabbatical are over. Your job at ${sab.employer} is at risk while you stay away: you can be made redundant in this time, and standing slips each month (modelled).`, 'career');
        }
      }
      sab.monthsLeft -= 1;
      if (sab.monthsLeft <= 0) endSabbatical(S);
    }
  } else if (wp.returnRampUntil && nowAt(S) < wp.returnRampUntil && job) {
    movePerformance(S, -2);
  }

  const sj = wp.secondJob;
  if (sj) {
    if (wp.sabbatical || onFamilyLeave(S)) {
      /* Paused, named on the card; no pay, no hours, no discovery. */
    } else if (unemploymentPaidThisMonth) {
      recordJournal(S, 'Pay while you have no job paid this month, so second-job pay did not. The two never pay together (modelled).', 'career');
    } else {
      out.secondJobPay = sj.monthlyNet;
      out.secondJobLabel = `Second job, ${sj.label.toLowerCase()} at ${sj.hoursPerWeek} hours a week, after ${money(S, sj.marginalTax)} marginal tax (modelled)`;
      sj.monthsWorked = (sj.monthsWorked || 0) + 1;
      const total = managementCapacityInfo(S).workloadHours;
      const over = Math.max(0, total - 50);
      if (over > 0) {
        moveVitals(S, { health: -Math.min(3, Math.ceil(over / 10)),
          happiness: total > 55 ? -2 : -1 });
        sj.fatigueMonths = total > 55 ? (sj.fatigueMonths || 0) + 1 : 0;
        if (sj.fatigueMonths === 6) {
          moveVitals(S, { health: -3 });
          recordJournal(S, `Six months over 55 hours a week is telling on you: health is slipping and the second job is the part you can put down (modelled). Quit it from the work patterns card before it costs more.`, 'career');
        }
      } else sj.fatigueMonths = 0;
      if (job) movePerformance(S, -1); /* split attention, beside any stretched -2 */
      /* Discovery: only where consent was needed and never given,
         and only while the main employer is still the same one. */
      if (job && !sj.consented && sj.mainEmployer === job.employer
          && chance(S, sj.sponsorRisk ? 0.12 : 0.08)) {
        wp.secondJob = null;
        wp.discoveries = (wp.discoveries || 0) + 1;
        if (!job.actionState || typeof job.actionState !== 'object') job.actionState = { warnings: 0 };
        job.actionState.warnings = (Number(job.actionState.warnings) || 0) + 1;
        movePerformance(S, -6);
        moveVitals(S, { stress: 6 });
        recordJournal(S, `${job.employer} found out about the second job you never had consent for. It ends now, a warning goes on your record (${job.actionState.warnings} of 3), and your standing takes the hit (modelled).`, 'career');
      }
    }
  }
  return out;
}

/* What the work patterns card prints: each fact once, buttons only
   where the action behind them exists right now. */
export function workPatternsStanding(S) {
  const wp = normalizeWorkPatterns(S);
  const job = mainJob(S);
  if (!job && !wp.secondJob) return null;
  const consent = job ? consentNeededFor(S) : { needed: false, why: '' };
  return {
    secondJob: wp.secondJob || null,
    secondJobPaused: !!(wp.secondJob && (wp.sabbatical || onFamilyLeave(S))),
    secondJobOffers: job && !wp.secondJob
      ? Object.keys(SECOND_JOB_KINDS).map(k => secondJobQuote(S, k)).filter(q => q.ok)
      : [],
    consent,
    consented: !!(job && wp.consentFor === job.employer),
    sabbatical: wp.sabbatical || null,
    sabbaticalQuotes: job && !wp.sabbatical
      ? [3, 6, 12].map(m => sabbaticalQuote(S, Math.min(m, workPatternRule(S).sabMax), 'travel'))
        .filter((q, i, a) => q.ok && a.findIndex(x => x.months === q.months) === i)
      : [],
    sabbaticalBlock: job && !wp.sabbatical
      ? (sabbaticalQuote(S, 3, 'travel').ok ? '' : sabbaticalQuote(S, 3, 'travel').block)
      : '',
    downshift: wp.downshift || null,
    downshiftQuote: job && !wp.downshift ? downshiftQuote(S) : null,
    line: 'Second jobs, sabbaticals and part-time hours here are modelled, not sourced law.',
  };
}
