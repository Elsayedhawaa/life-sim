/* ============================================================================
   Weak26-A — Parental leave and family benefits.
   Before (measured): maternity existed only as a hospital bill label,
   paternity and child benefit did not exist at all, and the one
   parental button charged half a month's net pay for a flat 30 days
   in every country and era. A baby changed no pay, no job security
   and no monthly benefit anywhere.
   Now: maternity, paternity, shared parental and adoption/fostering
   leave by country and era, with pay replacement, employer top-up,
   job protection, self-employed and Gulf-expat limits, monthly child
   benefit with age caps and an income taper, and a nursery subsidy
   that reads the same claim. Every figure in the table below is
   MODELLED game tuning shaped like the real schemes, not sourced
   law; the screens say so and no line claims a statute.
   Money truth: the quote locks each month's net pay when leave
   starts, and the settled month pays exactly that locked figure.
   Leave pay replaces salary, never sits beside it, and never pays
   in a month unemployment benefit paid. Sick leave cannot be taken
   on top of family leave. Old saves get an empty record, nothing
   invented and nothing charged.
   ========================================================================== */
import { recordJournal } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, computeMonthlyNetPay, egyptHouseholdFor } from '../data/economy.js';

/* schedule: [months, pay % of gross] segments, in order.
   benefit2026: monthly child benefit per child in 2026 local money.
   taperStart2026: household yearly income where the taper starts. */
export const FAMILY_BENEFIT_RULES = {
  egy: { mat: [[3, 100]], pat: [], parental: [[6, 0]], protect: 3, topUp: [0, 0],
    benefit2026: 0, benefitCapAge: 18, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 10, selfEmployed: false },
  sau: { mat: [[2.5, 100]], pat: [[0.1, 100]], parental: [], protect: 2.5, topUp: [0, 0],
    benefit2026: 300, benefitCapAge: 18, taperStart2026: 240000, taperRate: 0.05, nurserySubsidyPct: 0, selfEmployed: false, citizenBenefitOnly: true },
  uae: { mat: [[1.5, 100], [0.5, 50]], pat: [[0.17, 100]], parental: [], protect: 2, topUp: [0, 0],
    benefit2026: 400, benefitCapAge: 18, taperStart2026: 300000, taperRate: 0.05, nurserySubsidyPct: 0, selfEmployed: false, citizenBenefitOnly: true },
  gbr: { mat: [[1.5, 90], [7.5, 45], [3, 0]], pat: [[0.5, 45]], parental: [[12, 0]], protect: 12, topUp: [10, 3],
    benefit2026: 110, benefitCapAge: 16, taperStart2026: 60000, taperRate: 0.10, nurserySubsidyPct: 20, selfEmployed: true, tenureForPay: 6 },
  usa: { mat: [[3, 0]], pat: [[3, 0]], parental: [], protect: 3, topUp: [60, 1.5],
    benefit2026: 0, benefitCapAge: 17, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 10, selfEmployed: false, tenureForPay: 12 },
  deu: { mat: [[3.5, 100]], pat: [[2, 65]], parental: [[12, 65]], protect: 14, topUp: [0, 0],
    benefit2026: 250, benefitCapAge: 18, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 30, selfEmployed: true },
  can: { mat: [[4, 55]], pat: [[1.25, 55]], parental: [[8, 55]], protect: 12, topUp: [15, 2],
    benefit2026: 450, benefitCapAge: 18, taperStart2026: 35000, taperRate: 0.07, nurserySubsidyPct: 25, selfEmployed: true },
  aus: { mat: [[5, 45]], pat: [[0.5, 45]], parental: [[12, 0]], protect: 12, topUp: [20, 3],
    benefit2026: 250, benefitCapAge: 16, taperStart2026: 80000, taperRate: 0.20, nurserySubsidyPct: 30, selfEmployed: true },
  nld: { mat: [[4, 100]], pat: [[1.25, 70]], parental: [[2, 70], [4, 0]], protect: 10, topUp: [0, 0],
    benefit2026: 110, benefitCapAge: 18, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 35, selfEmployed: true },
  fra: { mat: [[4, 90]], pat: [[1, 90]], parental: [[12, 35]], protect: 16, topUp: [10, 2],
    benefit2026: 140, benefitCapAge: 20, taperStart2026: 70000, taperRate: 0.05, nurserySubsidyPct: 40, selfEmployed: true },
  jpn: { mat: [[3.5, 67]], pat: [[1, 67]], parental: [[10, 50]], protect: 14, topUp: [0, 0],
    benefit2026: 10000, benefitCapAge: 18, taperStart2026: 9600000, taperRate: 0.10, nurserySubsidyPct: 30, selfEmployed: true },
  ita: { mat: [[5, 80]], pat: [[0.33, 100]], parental: [[6, 30]], protect: 11, topUp: [20, 2],
    benefit2026: 175, benefitCapAge: 18, taperStart2026: 40000, taperRate: 0.10, nurserySubsidyPct: 25, selfEmployed: true },
  sgp: { mat: [[4, 100]], pat: [[1, 100]], parental: [], protect: 4, topUp: [0, 0],
    benefit2026: 0, benefitCapAge: 16, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 30, selfEmployed: true },
  bra: { mat: [[4, 100]], pat: [[0.17, 100]], parental: [], protect: 5, topUp: [0, 0],
    benefit2026: 60, benefitCapAge: 17, taperStart2026: 36000, taperRate: 0.15, nurserySubsidyPct: 15, selfEmployed: true },
  ind: { mat: [[6, 100]], pat: [[0.5, 100]], parental: [], protect: 6, topUp: [0, 0],
    benefit2026: 0, benefitCapAge: 18, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 10, selfEmployed: false, tenureForPay: 3 },
  che: { mat: [[3.5, 80]], pat: [[0.5, 80]], parental: [], protect: 4, topUp: [20, 2],
    benefit2026: 215, benefitCapAge: 16, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 20, selfEmployed: true },
  swe: { mat: [[3, 80]], pat: [[3, 80]], parental: [[10, 80]], protect: 16, topUp: [10, 3],
    benefit2026: 1250, benefitCapAge: 16, taperStart2026: 0, taperRate: 0, nurserySubsidyPct: 40, selfEmployed: true },
  tur: { mat: [[4, 67]], pat: [[0.17, 100]], parental: [[6, 50]], protect: 10, topUp: [0, 0],
    benefit2026: 500, benefitCapAge: 18, taperStart2026: 600000, taperRate: 0.10, nurserySubsidyPct: 15, selfEmployed: true },
};
const GULF = ['sau', 'uae'];
const nowAt = S => S.year * 12 + S.month;
const round1 = n => Math.round(n * 10) / 10;

/* Era shape, modelled: leave was shorter and fathers got little or
   nothing in earlier decades, and child benefit was smaller. */
function eraBand(year) {
  if (year < 1970) return { mat: 0.6, pat: 0, parental: 0.3, benefit: 0.4 };
  if (year < 1990) return { mat: 0.8, pat: 0.3, parental: 0.5, benefit: 0.7 };
  if (year < 2010) return { mat: 0.9, pat: 0.6, parental: 0.8, benefit: 0.9 };
  return { mat: 1, pat: 1, parental: 1, benefit: 1 };
}
export function familyBenefitRule(S, countryId = S.country, year = S.year) {
  const base = FAMILY_BENEFIT_RULES[countryId] || FAMILY_BENEFIT_RULES.usa;
  const era = eraBand(year);
  const scale = (sched, f) => sched
    .map(([m, pct]) => [round1(m * f), pct]).filter(([m]) => m > 0);
  return {
    ...base, country: countryId, year,
    mat: scale(base.mat, era.mat), pat: scale(base.pat, era.pat),
    parental: scale(base.parental, era.parental),
    benefit2026: Math.round(base.benefit2026 * era.benefit),
  };
}

export function normalizeFamilyBenefits(S) {
  if (!S.familyBenefits || typeof S.familyBenefits !== 'object') S.familyBenefits = {};
  const fb = S.familyBenefits;
  const lv = fb.leave;
  if (lv && (typeof lv !== 'object' || !Array.isArray(lv.schedule)
      || !lv.schedule.length || !Number.isFinite(lv.monthsLeft) || lv.monthsLeft <= 0
      || !Number.isFinite(lv.startedAt) || !['maternity', 'paternity', 'parental', 'adoption'].includes(lv.kind)))
    fb.leave = null;
  if (fb.childBenefit && (typeof fb.childBenefit !== 'object' || !fb.childBenefit.country))
    fb.childBenefit = null;
  if (!fb.usedLeave || typeof fb.usedLeave !== 'object') fb.usedLeave = {};
  return fb;
}

function isCitizen(S) { return (S.legal?.citizenships || []).includes(S.country); }
function gulfExpat(S) { return GULF.includes(S.country) && !isCitizen(S); }
function selfEmployedBase(S) {
  const profits = (S.career?.businesses || []).filter(b => b && !b.dead && b.lastPL)
    .map(b => Math.max(0, Number(b.lastPL.profit) || 0));
  const biz = profits.length ? Math.round(profits.reduce((a, b) => a + b, 0) / profits.length) : 0;
  return Math.max(biz, Math.round(Number(S.creatorChannel?.monthlyIncomeLocal) || 0));
}
/* The child whose arrival opens leave: born, adopted, kafala or
   fostered here within the last 12 months, youngest first. */
function arrivalChild(S) {
  const now = nowAt(S);
  let best = null;
  for (const id of S.relations?.childIds || []) {
    const c = S.people?.[id];
    if (!c?.alive || c.residenceCountry !== S.country) continue;
    const at = Number.isFinite(c.fosterPlacedAt) && c.adoptionKind === 'foster' ? c.fosterPlacedAt
      : Number.isFinite(c.adoptedYear) ? c.adoptedYear * 12 + (c.adoptedMonth || 1)
      : (c.birthYear || 0) * 12 + (c.birthMonth || 1);
    if (at > 0 && now - at >= 0 && now - at <= 12 && (!best || at > best.at))
      best = { child: c, at, placed: !!c.adoptionKind };
  }
  return best;
}
function twinsExtra(S, arrival) {
  if (!arrival || arrival.placed) return 0;
  const same = (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(c => c?.alive && !c.adoptionKind
      && (c.birthYear || 0) * 12 + (c.birthMonth || 1) === arrival.at).length;
  return same > 1 ? 1 : 0;
}

const KIND_LABEL = { maternity: 'Maternity leave', paternity: 'Paternity leave',
  parental: 'Parental leave', adoption: 'Adoption leave' };

export function leaveQuote(S, kind) {
  const fb = normalizeFamilyBenefits(S);
  const rule = familyBenefitRule(S);
  const label = KIND_LABEL[kind] || 'Family leave';
  const block = msg => ({ ok: false, kind, label, block: msg, modelled: true });
  if (fb.leave) return block(`You are already on ${KIND_LABEL[fb.leave.kind].toLowerCase()}, with ${round1(fb.leave.monthsLeft)} month${fb.leave.monthsLeft === 1 ? '' : 's'} left (modelled). One leave at a time.`);
  /* Weak30-C: family leave and a sabbatical never stack, so the two
     pays can never land together. Raw read of the one record, to
     keep the import one-way (workPatterns reads this file). */
  if (S.workPatterns?.sabbatical && S.workPatterns.sabbatical.monthsLeft > 0)
    return block('You are on a sabbatical. Family leave does not stack on it, and the two pays never land together (modelled). Come back from the break first.');
  const arrival = arrivalChild(S);
  const pregnant = !!S.marriage?.pregnancy;
  if (!arrival && !pregnant)
    return block('Family leave opens with a baby on the way, a birth, an adoption or a foster placement in the last 12 months (modelled). None is on your record now.');
  if (kind === 'maternity' && S.player.gender !== 'f')
    return block('Maternity leave is for the mother. Paternity or parental leave is your road (modelled).');
  if (kind === 'paternity' && S.player.gender === 'f' && !arrival?.placed)
    return block('Paternity leave is for the other parent. Maternity or parental leave is your road (modelled).');
  if (kind === 'adoption' && !arrival?.placed)
    return block('Adoption leave follows an adoption, kafala or foster placement. No placement in the last 12 months is on your record (modelled).');
  if ((kind === 'maternity' || kind === 'paternity') && arrival?.placed)
    return block(`A placed child opens adoption or parental leave here, not ${kind} leave (modelled).`);
  const childKey = arrival ? arrival.child.id : 'pregnancy';
  if (fb.usedLeave[`${childKey}:${kind}`])
    return block(`You already took ${label.toLowerCase()} for this child. It does not run twice for the same arrival (modelled).`);

  let sched = kind === 'maternity' ? rule.mat
    : kind === 'paternity' ? rule.pat
    : kind === 'adoption' ? (rule.parental.length ? rule.parental : rule.mat)
    : rule.parental;
  if (kind === 'adoption' && arrival?.child?.adoptionKind === 'foster')
    sched = sched.map(([m, pct]) => [round1(m / 2), pct]).filter(([m]) => m > 0);
  const extra = (kind === 'maternity' || kind === 'adoption') ? twinsExtra(S, arrival) : 0;
  if (extra) sched = sched.map(([m, pct], i) => [i === 0 ? round1(m + extra) : m, pct]);
  if (!sched.length)
    return block(`There is no paid or protected ${label.toLowerCase()} here in ${S.year} in this game (modelled). Time off would be unpaid leave or vacation.`);

  const job = S.career?.employed && S.career?.job ? S.career.job : null;
  const selfBase = job ? 0 : selfEmployedBase(S);
  if (!job && !selfBase)
    return block('Leave pay follows a job or self-employed income. With neither on your record there is no pay to replace and no job to protect (modelled).');
  if (!job && !rule.selfEmployed)
    return block(`Self-employed parents get no family-leave pay here in this game (modelled). Your income stops while you are away, so plan for that gap.`);
  const gross = job ? Math.round(Number(job.monthlyGross) || 0) : selfBase;
  const tenure = job ? Math.round(Number(job.monthsAtFirm ?? job.monthsInRole) || 0) : 0;
  const shortTenure = job && rule.tenureForPay && tenure < rule.tenureForPay;
  const expat = gulfExpat(S);
  const [topUpPts, topUpMonths] = (job && !expat) ? rule.topUp : [0, 0];
  const isCit = isCitizen(S) || S.legal?.residency?.kind === 'permanent_resident';

  /* Lock each segment's monthly net now. Top-up points lift the
     first months only; self-employed pay is modelled at four fifths
     of the employee share; short tenure keeps the time, not the pay. */
  /* Segments split at the top-up boundary so top-up points never
     leak past the months they were quoted for. A top-up can also be
     the only pay, as with modelled employer leave in the USA. */
  const pieces = [];
  let elapsed = 0;
  for (const [months, pct] of sched) {
    if (topUpPts > 0 && elapsed < topUpMonths && elapsed + months > topUpMonths) {
      pieces.push([round1(topUpMonths - elapsed), pct, true]);
      pieces.push([round1(months - (topUpMonths - elapsed)), pct, false]);
    } else pieces.push([months, pct, topUpPts > 0 && elapsed < topUpMonths]);
    elapsed = round1(elapsed + months);
  }
  const schedule = pieces.filter(([months]) => months > 0).map(([months, pct, topUp]) => {
    let effPct = shortTenure ? 0 : pct;
    if (!job) effPct = Math.round(effPct * 0.8);
    if (topUp && !shortTenure) effPct = Math.min(100, effPct + topUpPts);
    const monthlyGross = Math.round(gross * effPct / 100);
    const monthlyNet = monthlyGross > 0
      ? Math.round(computeMonthlyNetPay(monthlyGross, S.country, S.year, isCit, egyptHouseholdFor(S)).net) : 0;
    return { months, pct: effPct, monthlyNet, topUp: topUp && !shortTenure };
  });
  const months = round1(schedule.reduce((n, s) => n + s.months, 0));
  const totalNet = schedule.reduce((n, s) => n + Math.round(s.monthlyNet * s.months), 0);
  const protectedMonths = job ? (expat ? months : Math.max(months, Math.min(rule.protect, months + 3))) : 0;
  const segWords = schedule.map(s =>
    `${s.months} month${s.months === 1 ? '' : 's'} at ${s.pct}% pay (${formatMoney(s.monthlyNet, S.country)} a month${s.topUp ? ', employer top-up included' : ''})`).join(', then ');
  const line = `${label} here: ${segWords}, ${formatMoney(totalNet, S.country)} in all (modelled).`
    + (job ? ` Your job at ${job.employer} is protected for ${protectedMonths} month${protectedMonths === 1 ? '' : 's'}; you cannot be made redundant in that time (modelled).`
      : ' As a self-employed parent there is no job to protect; the pay is modelled at four fifths of the employee share.')
    + (shortTenure ? ` With under ${rule.tenureForPay} months at this employer the time is protected but unpaid here (modelled).` : '')
    + (expat ? ' As an expatriate here there is no employer top-up and no monthly child benefit (modelled).' : '')
    + (extra ? ' Twins add one month (modelled).' : '');
  return { ok: true, kind, label, schedule, months, totalNet, protectedMonths,
    employer: job?.employer || null, childId: arrival?.child?.id || null,
    childName: arrival?.child?.firstName || null, line, modelled: true };
}

export function startFamilyLeave(S, kind) {
  const q = leaveQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.block };
  const fb = normalizeFamilyBenefits(S);
  fb.leave = {
    kind, country: S.country, startedAt: nowAt(S), monthsLeft: q.months,
    totalMonths: q.months, schedule: q.schedule, protectedUntil: nowAt(S) + q.protectedMonths,
    employer: q.employer, childId: q.childId,
  };
  fb.usedLeave[`${q.childId || 'pregnancy'}:${kind}`] = nowAt(S);
  if (S.career?.job) S.career.job.performance = Math.max(0, Math.min(100, (Number(S.career.job.performance) || 65) - 2));
  S.player.vitals.happiness = Math.max(0, Math.min(100, (S.player.vitals.happiness || 50) + 4));
  recordJournal(S, `${q.line} Leave pay replaces your salary from the next settled month; the two never pay together.`, 'family');
  return { ok: true, msg: `${q.label} started: ${q.months} month${q.months === 1 ? '' : 's'}, ${formatMoney(q.totalNet, S.country)} in all (modelled). Your job is protected while it runs.` };
}

export function onFamilyLeave(S) {
  const fb = normalizeFamilyBenefits(S);
  return fb.leave && fb.leave.country === S.country ? fb.leave : null;
}
export function jobProtectedByLeave(S) {
  const fb = normalizeFamilyBenefits(S);
  return !!(fb.leave && nowAt(S) < fb.leave.protectedUntil);
}

export function endFamilyLeave(S, mode = 'full') {
  const fb = normalizeFamilyBenefits(S);
  const lv = fb.leave;
  if (!lv) return { ok: false, msg: 'You are not on family leave.' };
  fb.leave = null;
  const job = S.career?.employed && S.career?.job ? S.career.job : null;
  if (mode === 'part' && job && job.employmentFraction !== 0.45) {
    fb.partTimeReturn = { fullGross: Math.round(Number(job.monthlyGross) || 0), sinceAt: nowAt(S), employer: job.employer };
    job.employmentFraction = 0.45;
    job.monthlyGross = Math.round(fb.partTimeReturn.fullGross * 0.45);
    recordJournal(S, `You came back to ${job.employer} part-time after family leave: ${formatMoney(job.monthlyGross, S.country)} gross a month at part-time hours (modelled). Full-time hours can be restored from the family card.`, 'family');
    return { ok: true, msg: `Back at ${job.employer} part-time, ${formatMoney(job.monthlyGross, S.country)} gross a month (modelled).` };
  }
  recordJournal(S, job
    ? `Family leave ended and you are back at ${job.employer} full-time. Salary runs again from the next settled month.`
    : 'Family leave ended. There is no job on your record to return to.', 'family');
  return { ok: true, msg: job ? `Back at ${job.employer} full-time. Salary runs again from the next settled month.` : 'Family leave ended.' };
}
export function restoreFullTime(S) {
  const fb = normalizeFamilyBenefits(S);
  const job = S.career?.employed && S.career?.job ? S.career.job : null;
  if (!fb.partTimeReturn || !job || job.employmentFraction !== 0.45)
    return { ok: false, msg: 'You are not on part-time hours from a family-leave return.' };
  job.employmentFraction = 1;
  job.monthlyGross = fb.partTimeReturn.fullGross;
  fb.partTimeReturn = null;
  recordJournal(S, `You are back to full-time hours at ${job.employer}, ${formatMoney(job.monthlyGross, S.country)} gross a month (modelled).`, 'family');
  return { ok: true, msg: `Full-time hours restored at ${job.employer}, ${formatMoney(job.monthlyGross, S.country)} gross a month (modelled).` };
}

/* ---- Child benefit ---- */
function benefitChildren(S, rule) {
  return (S.relations?.childIds || []).map(id => S.people?.[id])
    .filter(c => c?.alive && c.residenceCountry === S.country
      && c.age < rule.benefitCapAge && c.adoptionKind !== 'foster');
}
function householdYearlyIncome(S) {
  const job = S.career?.employed && S.career?.job ? Math.round(Number(S.career.job.monthlyGross) || 0) : selfEmployedBase(S);
  const spouse = (S.relations?.spouseIds || []).map(id => S.people?.[id])
    .filter(p => p?.alive && p.residenceCountry === S.country)
    .reduce((n, p) => n + (Number(p.career?.monthlyIncomeNative) || 0), 0);
  return (job + spouse) * 12;
}
export function childBenefitQuote(S) {
  const fb = normalizeFamilyBenefits(S);
  const rule = familyBenefitRule(S);
  const kids = benefitChildren(S, rule);
  const perChild = rule.benefit2026 > 0
    ? Math.max(1, Math.round(eraLocalCost(rule.benefit2026, S.country, S.year))) : 0;
  const gross = perChild * kids.length;
  const taperStart = rule.taperStart2026 > 0
    ? Math.round(eraLocalCost(rule.taperStart2026, S.country, S.year)) : 0;
  const income = householdYearlyIncome(S);
  const taperCut = taperStart > 0 && income > taperStart
    ? Math.min(gross, Math.round((income - taperStart) * rule.taperRate / 12)) : 0;
  const monthly = Math.max(0, gross - taperCut);
  const residency = S.legal?.residency?.kind || 'citizen';
  const residencyOk = isCitizen(S) || ['permanent_resident', 'golden_visa', 'work_visa'].includes(residency);
  let block = '';
  if (perChild <= 0) block = `There is no monthly child benefit here in ${S.year} in this game (modelled). Children are supported through pay, leave and the nursery subsidy instead.`;
  else if (rule.citizenBenefitOnly && !isCitizen(S)) block = 'Monthly child benefit here is for citizens only in this game (modelled). As an expatriate you do not receive it.';
  else if (!residencyOk) block = 'Child benefit needs citizenship or a settled work status here (modelled). Your current status does not qualify.';
  else if (kids.length && monthly <= 0) block = `The income taper takes child benefit to nothing at your household income (modelled). It pays ${formatMoney(perChild, S.country)} a month per child under ${rule.benefitCapAge} before the taper.`;
  else if (!kids.length) block = `Child benefit pays for each child under ${rule.benefitCapAge} living with you here (modelled). No such child is on your record. A foster child is covered by the fostering allowance instead, never both.`;
  const claimed = !!(fb.childBenefit && fb.childBenefit.country === S.country);
  const line = block || `Child benefit: ${formatMoney(perChild, S.country)} a month for each of ${kids.length} child${kids.length === 1 ? '' : 'ren'} under ${rule.benefitCapAge}`
    + (taperCut > 0 ? `, cut by ${formatMoney(taperCut, S.country)} because household income passes ${formatMoney(taperStart, S.country)} a year (modelled taper)` : '')
    + `, ${formatMoney(monthly, S.country)} a month in all (modelled). It stops as each child reaches ${rule.benefitCapAge}.`;
  return { ok: !block, block, perChild, children: kids.length, gross, taperCut,
    taperStart, monthly, claimed, capAge: rule.benefitCapAge, line, modelled: true };
}
export function claimChildBenefit(S) {
  const q = childBenefitQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (q.claimed) return { ok: false, msg: `Child benefit is already claimed here: ${formatMoney(q.monthly, S.country)} a month at the current quote (modelled).` };
  normalizeFamilyBenefits(S).childBenefit = { country: S.country, claimedAt: nowAt(S) };
  recordJournal(S, `You claimed child benefit. ${q.line} It lands in each settled month while the children qualify.`, 'family');
  return { ok: true, msg: `Child benefit claimed: ${formatMoney(q.monthly, S.country)} a month (modelled), from the next settled month.` };
}

/* Nursery subsidy reads the same claim: claimed child benefit, or a
   household under the taper start where there is no benefit to claim. */
export function nurserySubsidyFor(S, child) {
  const rule = familyBenefitRule(S);
  if (!child || child.age > 5 || rule.nurserySubsidyPct <= 0) return { pct: 0, line: '' };
  const q = childBenefitQuote(S);
  const underTaper = !q.taperStart || householdYearlyIncome(S) <= q.taperStart;
  if (!q.claimed && !(q.perChild <= 0 && underTaper)) return { pct: 0, line: '' };
  return { pct: rule.nurserySubsidyPct,
    line: `Nursery subsidy covers ${rule.nurserySubsidyPct}% of the fee (modelled${q.claimed ? ', through your child benefit claim' : ''}).` };
}

/* ---- Monthly settlement, called by the household settlement ---- */
export function settleFamilyBenefitsMonth(S, { unemploymentPaidThisMonth = false } = {}) {
  const fb = normalizeFamilyBenefits(S);
  const out = { leavePay: 0, leaveLabel: '', childBenefit: 0, childBenefitLabel: '' };
  const lv = fb.leave;
  if (lv) {
    if (lv.country !== S.country) {
      fb.leave = null;
      recordJournal(S, 'Family leave ended when you left the country it was granted in (modelled). No further leave pay is due.', 'family');
    } else {
      const take = Math.min(1, lv.monthsLeft);
      /* The segment this settled month falls in, from months used. */
      let used = round1(lv.totalMonths - lv.monthsLeft), seg = lv.schedule.at(-1);
      for (const s of lv.schedule) { if (used < s.months) { seg = s; break; } used = round1(used - s.months); }
      let due = Math.round(seg.monthlyNet * take);
      if (!lv.employer && due > 0) {
        /* Self-employed leave pay does not sit beside a profitable
           month from the same business (modelled). */
        const profit = (S.career?.businesses || [])
          .filter(b => b && !b.dead && b.lastPL && b.lastPL.year === S.year && b.lastPL.month === S.month && b.lastPL.profit > 0)
          .reduce((n, b) => n + b.lastPL.profit, 0);
        due = Math.max(0, due - Math.round(profit));
      }
      if (unemploymentPaidThisMonth) {
        recordJournal(S, 'Pay while you have no job paid this month, so family-leave pay did not. The two never pay together (modelled).', 'family');
      } else if (due > 0) {
        out.leavePay = due;
        out.leaveLabel = `${KIND_LABEL[lv.kind]} pay at ${seg.pct}% (modelled, ${round1(lv.monthsLeft - take)} month${round1(lv.monthsLeft - take) === 1 ? '' : 's'} of leave left after this)`;
      }
      lv.monthsLeft = round1(lv.monthsLeft - take);
      if (lv.monthsLeft <= 0) {
        fb.leave = null;
        recordJournal(S, S.career?.employed && S.career?.job
          ? `Family leave is over. You return to ${S.career.job.employer}; salary runs again from the next settled month, or come back part-time from the family card.`
          : 'Family leave is over.', 'family');
      }
    }
  }
  if (fb.childBenefit) {
    if (fb.childBenefit.country !== S.country) {
      fb.childBenefit = null;
      recordJournal(S, 'Child benefit stopped when you left the country it was claimed in (modelled). Claim again where you now live if it exists there.', 'family');
    } else {
      const q = childBenefitQuote(S);
      if (!q.ok || q.monthly <= 0) {
        fb.childBenefit = null;
        recordJournal(S, 'Child benefit stopped: no child under the age cap lives with you here any more, or the income taper took it to nothing (modelled).', 'family');
      } else {
        out.childBenefit = q.monthly;
        out.childBenefitLabel = `Child benefit for ${q.children} child${q.children === 1 ? '' : 'ren'} (modelled${q.taperCut > 0 ? `, after a ${formatMoney(q.taperCut, S.country)} income taper cut` : ''})`;
      }
    }
  }
  return out;
}

/* What the family card prints: each fact once, buttons only where
   the action behind them exists right now. */
export function familyBenefitsStanding(S) {
  const fb = normalizeFamilyBenefits(S);
  const rule = familyBenefitRule(S);
  const benefit = childBenefitQuote(S);
  const kinds = ['maternity', 'paternity', 'parental', 'adoption']
    .map(kind => leaveQuote(S, kind)).filter(q => q.ok);
  return {
    leave: fb.leave ? { ...fb.leave, label: KIND_LABEL[fb.leave.kind] } : null,
    kinds, benefit,
    partTimeReturn: fb.partTimeReturn || null,
    nurserySubsidyPct: rule.nurserySubsidyPct,
    line: 'Leave pay, job protection, child benefit and nursery subsidy here are modelled, not sourced law.',
  };
}
export function familyArrivalNote(S) {
  const kinds = ['maternity', 'paternity', 'parental', 'adoption']
    .map(kind => leaveQuote(S, kind)).filter(q => q.ok);
  const benefit = childBenefitQuote(S);
  const parts = [];
  if (kinds.length) parts.push(`${kinds[0].label} can be claimed from the family card: ${kinds[0].months} month${kinds[0].months === 1 ? '' : 's'}, ${formatMoney(kinds[0].totalNet, S.country)} in all (modelled).`);
  if (benefit.ok && !benefit.claimed) parts.push(`Child benefit of ${formatMoney(benefit.monthly, S.country)} a month can be claimed there too (modelled).`);
  return parts.join(' ');
}
