/* ============================================================================
   Weak36-C — Work contracts & contractor depth.
   Before (measured): "agency work", "flexitime", "compressed hours",
   "annualised hours", "IR35", "relocation package", "retention
   bonus", "training bond" and "golden handcuffs" appeared in zero
   files under src/; "zero hours" was one comment about a missing
   value, "job share" a substring of "job shared", "term-time" a
   teaching shift line, "clawback" only sport/adult-learning. Every
   job was a permanent contract (getJobContract said so), part-time
   was one 45% downshift shape (workPatterns), remote/hybrid already
   lived in workplaceRights and is not duplicated here.
   Now one owner for contract terms, stored on the job record itself
   (job.contractTerms; absent = the permanent contract every old
   save already has, nothing invented, nothing charged):
   - Types at hire (named on the market card) and renegotiation:
     permanent, fixed-term (premium, real end date, conversion or
     expiry), agency/temp (agency is the employer, equal-treatment
     pay step, conversion fee and fee-free date), zero-hours
     (bounded income volatility, rolled-up holiday accrual), and
     part-time patterns job-share / term-time / compressed /
     flexitime / annualised hours with exact pro-rata pay, holiday
     and pension. Hours live in job.weeklyHours, so careerHours and
     the stretched line count them once.
   - Contractor route: day rate, sole trader vs limited vs umbrella
     modelled tax and expenses, IR35-style inside/outside where
     that is real (GBR; named local shapes elsewhere), no sick or
     holiday pay, no employer pension, gaps between contracts.
     The day-rate premium is bounded by billed days, gaps, tax and
     benefits lost, so it is not a money printer.
   - Signing and retention bonuses, training bond and relocation /
     expat package (moving costs, housing allowance months, tax
     equalisation modelled), each with an exact taper clawback if
     the player leaves early; waived when the employer ends it.
   - Dismissal and redundancy rights differ by contract type
     truthfully (severance scale + tribunal road), read by
     careerActions / careerConsequences / workplaceRights.
   Money truth: job.monthlyGross IS the contract gross, so the
   salary settlement pays exactly the quote; zero-hours and
   contractor months settle the exact difference between the
   expected figure already paid and the month's actual figure.
   Every figure is MODELLED game tuning shaped like the real
   schemes, labelled modelled wherever printed.
   ========================================================================== */
import { recordJournal, walletMove } from '../core/schema.js';
import { clamp, rand } from '../core/rng.js';
import { formatMoney } from '../data/countries.js';
import {
  computeMonthlyNetPay, egyptHouseholdFor, isPensionCitizen,
  pensionShareFor, employerPensionPctFor, vacationEntitlementDays,
  noticeAndSeveranceFor,
} from '../data/economy.js';
import { careerHours, firmTenureMonths, firmYearsService } from './careerSchedule.js';
import { onFamilyLeave } from './parentalLeave.js';
import { onSabbatical } from './workPatterns.js';

/* agencyFrom: year agency/temp work is a regulated, named route
   here (modelled). equalMonths: months until equal-treatment pay
   with direct hires (GBR 12 weeks; DEU 9 months; FRA day one;
   null = no such step modelled). zero: 'open' | 'restricted' |
   'closed' for zero-hours style contracts, zeroFrom its era.
   fixedMax: longest fixed term before it must convert (months,
   modelled; null = no cap modelled). contractor: the named local
   shape; ir35 only where that regime is real; umbrellaFrom where
   umbrella companies are a real route. convFeePct: agency
   conversion (transfer) fee, % of a year's pay, charged to the
   hirer; feeFreeMonths: assignment length after which conversion
   is free. All modelled, shaped like the real schemes. */
export const WORK_CONTRACT_RULES = {
  egy: { agencyFrom: 1990, equalMonths: null, zero: 'restricted', zeroFrom: 1990, fixedMax: null, contractor: 'freelance work on a tax card', ir35: false, umbrellaFrom: null, convFeePct: 10, feeFreeMonths: 6 },
  sau: { agencyFrom: 2011, equalMonths: null, zero: 'closed', zeroFrom: null, fixedMax: null, contractor: 'contracting through a sponsor or agency', ir35: false, umbrellaFrom: null, convFeePct: 10, feeFreeMonths: 12 },
  uae: { agencyFrom: 2010, equalMonths: null, zero: 'closed', zeroFrom: null, fixedMax: null, contractor: 'a freelance permit or free-zone licence', ir35: false, umbrellaFrom: null, convFeePct: 10, feeFreeMonths: 12 },
  gbr: { agencyFrom: 1973, equalMonths: 3, zero: 'open', zeroFrom: 1995, fixedMax: 48, contractor: 'a limited company or an umbrella company', ir35: true, umbrellaFrom: 2000, convFeePct: 15, feeFreeMonths: 6 },
  usa: { agencyFrom: 1960, equalMonths: null, zero: 'open', zeroFrom: 1960, fixedMax: null, contractor: '1099 independent contracting', ir35: false, umbrellaFrom: null, convFeePct: 15, feeFreeMonths: 6 },
  deu: { agencyFrom: 1972, equalMonths: 9, zero: 'restricted', zeroFrom: 2019, fixedMax: 24, contractor: 'freelance work, with bogus self-employment (Scheinselbständigkeit) policed', ir35: false, umbrellaFrom: null, convFeePct: 15, feeFreeMonths: 9 },
  can: { agencyFrom: 1960, equalMonths: null, zero: 'open', zeroFrom: 1980, fixedMax: null, contractor: 'incorporated or sole-proprietor contracting', ir35: false, umbrellaFrom: null, convFeePct: 15, feeFreeMonths: 6 },
  aus: { agencyFrom: 1960, equalMonths: null, zero: 'open', zeroFrom: 1980, fixedMax: 24, contractor: 'contracting on an ABN', ir35: false, umbrellaFrom: null, convFeePct: 15, feeFreeMonths: 6 },
  nld: { agencyFrom: 1965, equalMonths: 0, zero: 'restricted', zeroFrom: 2020, fixedMax: 36, contractor: 'ZZP freelancing, with the DBA rules against bogus self-employment', ir35: false, umbrellaFrom: null, convFeePct: 15, feeFreeMonths: 6 },
  fra: { agencyFrom: 1972, equalMonths: 0, zero: 'closed', zeroFrom: null, fixedMax: 18, contractor: 'portage salarial or a micro-entreprise', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  jpn: { agencyFrom: 1986, equalMonths: 0, zero: 'restricted', zeroFrom: 2000, fixedMax: 60, contractor: 'freelance work on a service contract', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  ita: { agencyFrom: 1997, equalMonths: 0, zero: 'restricted', zeroFrom: 2003, fixedMax: 24, contractor: 'partita IVA freelancing', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  sgp: { agencyFrom: 1970, equalMonths: null, zero: 'open', zeroFrom: 1990, fixedMax: null, contractor: 'contracting through your own company or an agency', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  bra: { agencyFrom: 1974, equalMonths: 0, zero: 'restricted', zeroFrom: 2017, fixedMax: 24, contractor: 'PJ contracting through your own company', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  ind: { agencyFrom: 1970, equalMonths: null, zero: 'restricted', zeroFrom: 1990, fixedMax: null, contractor: 'contract staffing or independent consulting', ir35: false, umbrellaFrom: null, convFeePct: 10, feeFreeMonths: 6 },
  che: { agencyFrom: 1991, equalMonths: 0, zero: 'restricted', zeroFrom: 2000, fixedMax: null, contractor: 'freelance work through a payroll company', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  swe: { agencyFrom: 1993, equalMonths: 0, zero: 'open', zeroFrom: 1990, fixedMax: 24, contractor: 'freelance work, often through an egenanställning payroll firm', ir35: false, umbrellaFrom: null, convFeePct: 12, feeFreeMonths: 6 },
  tur: { agencyFrom: 2016, equalMonths: 0, zero: 'restricted', zeroFrom: 2016, fixedMax: null, contractor: 'freelance work on a service contract', ir35: false, umbrellaFrom: null, convFeePct: 10, feeFreeMonths: 6 },
};
export const CONTRACT_TYPES = {
  permanent: { label: 'Permanent contract' },
  fixed_term: { label: 'Fixed-term contract' },
  agency: { label: 'Agency / temp work' },
  zero_hours: { label: 'Zero-hours contract' },
  contractor: { label: 'Contractor (day rate)' },
};
export const WORK_PATTERNS_SHAPES = {
  job_share: { label: 'Job-share', fraction: 0.5, words: 'You share one full-time job with a partner, half the week each' },
  term_time: { label: 'Term-time only', fraction: 39 / 52, words: 'You work school terms only, about 39 weeks a year, and the pay is spread evenly over 12 months' },
  compressed: { label: 'Compressed hours', fraction: 1, words: 'The same full-time hours squeezed into 4 longer days a week' },
  flexitime: { label: 'Flexitime', fraction: 1, words: 'The same hours, but you choose your start and finish inside agreed limits' },
  annualised: { label: 'Annualised hours', fraction: 1, words: 'Your hours are counted over the year, busier in peak months and quieter off-peak, with the same pay every month' },
};
const GULF = ['sau', 'uae'];
const nowAt = S => S.year * 12 + S.month;
const money = (S, v) => formatMoney(Math.round(v), S.country);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const jobOf = S => (S.career?.employed && S.career?.job ? S.career.job : null);
const isCitizen = S => (S.legal?.citizenships || []).includes(S.country);
const gulfExpat = S => GULF.includes(S.country) && !isCitizen(S);

export function workContractRule(S, countryId = S.country) {
  return WORK_CONTRACT_RULES[countryId] || WORK_CONTRACT_RULES.usa;
}
/* The terms on the job record, normalised. An old save (or a plain
   hire) has none: that is the permanent contract, full hours. */
export function contractTermsOf(S) {
  const job = jobOf(S);
  const t = job?.contractTerms;
  if (!t || typeof t !== 'object' || Array.isArray(t) || !CONTRACT_TYPES[t.type])
    return null;
  if (!Number.isFinite(t.fullGross) || t.fullGross <= 0
    || !Number.isFinite(t.fullHours) || t.fullHours <= 0) return null;
  return t;
}
export function contractTypeOf(S) {
  return contractTermsOf(S)?.type || 'permanent';
}
/* The permanent-equivalent gross/hours every quote is built from:
   stored terms when they exist, else the job as it stands (a 45%
   downshift reads back to its full wage, the workPatterns rule). */
function baseOf(S) {
  const job = jobOf(S);
  const t = contractTermsOf(S);
  if (t) return { fullGross: Math.round(t.fullGross), fullHours: t.fullHours };
  const frac = job.employmentFraction === 0.45 ? 0.45 : 1;
  return {
    fullGross: Math.round((Number(job.monthlyGross) || 0) / frac),
    fullHours: frac < 1 ? 40 : (Number(job.weeklyHours) || 40),
  };
}
const netOf = (S, gross) => Math.round(computeMonthlyNetPay(
  Math.max(0, Math.round(gross)), S.country, S.year,
  isPensionCitizen(S), egyptHouseholdFor(S)).net);
/* Pension money a month at a gross (the workPatterns formula). */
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
const holidayDaysFor = (S, fraction) => {
  const full = vacationEntitlementDays(S.country, firmYearsService(jobOf(S)));
  return { full, days: Math.round(full * fraction * 2) / 2 };
};
function moveVitals(S, d) {
  const v = S.player.vitals;
  for (const k of ['health', 'happiness', 'stress'])
    if (d[k]) v[k] = clamp((Number(v[k]) || 50) + d[k]);
}

/* ================= Contractor arithmetic (pure) =================
   Day rate carries a 25% premium on the permanent day value, but
   billed days are bounded (12-20 a month, a gap month about 1 in
   6), expenses and tax come out of it, and there is no employer
   pension, no paid holiday and no sick pay. Expected billed gross
   is therefore close to the permanent gross, and expected net
   after tax and the lost benefits is not ahead of the employee. */
export const CONTRACTOR = {
  premium: 1.25, billedDaysExpected: 16, billedDaysMin: 12,
  billedDaysMax: 20, gapChance: 1 / 6, gapDays: 4,
  soleExpenses: 0.08, limitedExpenses: 0.06, limitedCorpTax: 0.19,
  limitedDividendTax: 0.10, umbrellaFee: 0.03, umbrellaEmployerCost: 0.138,
};
export function contractorDayRate(fullGross) {
  return Math.round(fullGross * 12 / 220 * CONTRACTOR.premium);
}
export function contractorNetFor(S, billedGross, vehicle, ir35Inside = false) {
  const billed = Math.max(0, Math.round(billedGross));
  if (!billed) return { net: 0, tax: 0, expenses: 0, fees: 0 };
  if (ir35Inside || vehicle === 'umbrella') {
    /* Inside IR35 / umbrella: taxed like an employee on what is
       left after the umbrella fee and employer costs are passed
       down the chain (modelled). No employer pension on top. */
    const fees = Math.round(billed * CONTRACTOR.umbrellaFee);
    const employerCost = Math.round(billed * CONTRACTOR.umbrellaEmployerCost);
    const payeGross = Math.max(0, billed - fees - employerCost);
    const net = netOf(S, payeGross);
    return { net, tax: payeGross - net, expenses: 0, fees: fees + employerCost, payeGross };
  }
  if (vehicle === 'limited') {
    const expenses = Math.round(billed * CONTRACTOR.limitedExpenses);
    const profit = Math.max(0, billed - expenses);
    const corpTax = Math.round(profit * CONTRACTOR.limitedCorpTax);
    const dividendTax = Math.round((profit - corpTax) * CONTRACTOR.limitedDividendTax);
    return { net: profit - corpTax - dividendTax,
      tax: corpTax + dividendTax, expenses, fees: 0 };
  }
  /* Sole trader: expenses off the top, then income tax and social
     insurance on the profit through the same payslip engine
     (modelled; no employer pension share is paid by anyone). */
  const expenses = Math.round(billed * CONTRACTOR.soleExpenses);
  const profit = Math.max(0, billed - expenses);
  const net = netOf(S, profit);
  return { net, tax: profit - net, expenses, fees: 0 };
}
/* One month's actuals from a roll in [0,1): bounded volatility.
   Zero-hours hours land between 40% and 110% of full hours;
   contractor billed days between the gap floor and the cap. */
export function contractMonthActuals(terms, roll) {
  const r = Math.min(0.999, Math.max(0, Number(roll) || 0));
  if (terms.type === 'zero_hours') {
    const fraction = 0.4 + r * 0.7;
    const hours = Math.round(terms.fullHours * fraction);
    const gross = Math.round(terms.fullGross * 1.10 * fraction);
    const holidayAccrual = Math.round(gross * 0.1207);
    return { hours, gross, holidayAccrual, taxable: gross + holidayAccrual };
  }
  if (terms.type === 'contractor') {
    const gap = r < CONTRACTOR.gapChance;
    const days = gap ? CONTRACTOR.gapDays
      : CONTRACTOR.billedDaysMin + Math.floor(
        (r - CONTRACTOR.gapChance) / (1 - CONTRACTOR.gapChance)
        * (CONTRACTOR.billedDaysMax - CONTRACTOR.billedDaysMin + 1));
    return { days, gap, billed: days * terms.dayRate };
  }
  return {};
}

/* ================= Quotes ================= */
function commonBlock(S) {
  const job = jobOf(S);
  if (!job) return 'Contract terms sit on a job. With no job on your record there is nothing to renegotiate (modelled); the job board is the road back to work.';
  if (onSabbatical(S)) return 'You are on a sabbatical. Contract terms are renegotiated when you are back at work (modelled).';
  if (onFamilyLeave(S)) return 'You are on family leave. Contract terms wait until you are back, so leave pay never sits beside a new contract shape (modelled).';
  if (S.workPatterns?.downshift) return 'You are on part-time hours from a downshift. Restore full-time hours first, then change the contract shape, so the hours are never counted twice (modelled).';
  return '';
}
export function contractQuote(S, type, opts = {}) {
  const block = msg => ({ ok: false, type, block: msg, modelled: true });
  const bad = commonBlock(S);
  if (bad) return block(bad);
  if (!CONTRACT_TYPES[type]) return block('That contract type is not on offer here (modelled).');
  const job = jobOf(S);
  const rule = workContractRule(S);
  const { fullGross, fullHours } = baseOf(S);
  const current = contractTypeOf(S);
  const pattern = opts.pattern || null;
  if (pattern && !WORK_PATTERNS_SHAPES[pattern])
    return block('That working pattern is not on offer here (modelled).');
  if (pattern && type !== 'permanent')
    return block('Part-time patterns sit on a permanent contract here (modelled). Choose the pattern with a permanent contract, or the contract type on full-time hours.');
  if (type === current && !pattern && type !== 'contractor')
    return block(`You are already on a ${CONTRACT_TYPES[type].label.toLowerCase()} at ${job.employer} (modelled).`);
  const sponsored = gulfExpat(S);
  if (sponsored && ['agency', 'zero_hours', 'contractor'].includes(type))
    return block(`Your residence here is tied to full-time work for ${job.employer} as sponsor (modelled). ${CONTRACT_TYPES[type].label} would break that tie, so it is refused here; a fixed-term or permanent contract with the sponsor is the road.`);
  if (sponsored && pattern && WORK_PATTERNS_SHAPES[pattern].fraction < 1)
    return block(`Your residence here is tied to full-time work for ${job.employer} as sponsor (modelled). ${WORK_PATTERNS_SHAPES[pattern].label} hours would break that tie, so they are refused here.`);

  const hol = f => holidayDaysFor(S, f);
  const rights = contractRightsLine(S, type);
  let q = { ok: true, type, pattern, fullGross, fullHours, modelled: true };

  if (type === 'permanent' && !pattern) {
    const gross = fullGross;
    q = { ...q, gross, net: netOf(S, gross), hours: fullHours, fraction: 1,
      line: `Permanent contract at ${job.employer}: ${fullHours} hours a week, ${money(S, gross)} gross a month, ${money(S, netOf(S, gross))} net (modelled). Holiday ${hol(1).days} days a year, pension money about ${money(S, pensionMonthFor(S, gross))} a month into the pot. ${rights}` };
  } else if (type === 'permanent' && pattern) {
    const shape = WORK_PATTERNS_SHAPES[pattern];
    const f = shape.fraction;
    const gross = Math.round(fullGross * f);
    const hours = Math.round(fullHours * f);
    const days = pattern === 'compressed' ? 4 : pattern === 'job_share' ? 2.5 : 5;
    q = { ...q, gross, net: netOf(S, gross), hours, fraction: f, daysPerWeek: days,
      holidayDays: hol(f).days, pension: pensionMonthFor(S, gross),
      line: `${shape.label} at ${job.employer}: ${shape.words.toLowerCase()} (modelled). `
        + (f < 1
          ? `Pay is exactly pro-rata: ${money(S, gross)} gross a month (${Math.round(f * 100)}% of ${money(S, fullGross)}), ${money(S, netOf(S, gross))} net, about ${hours} hours a week counted once in your week. Holiday is pro-rata too: ${hol(f).days} days a year instead of ${hol(1).days}, and pension money follows the pay at about ${money(S, pensionMonthFor(S, gross))} a month instead of ${money(S, pensionMonthFor(S, fullGross))} (modelled). `
          : `Pay and hours are unchanged: ${money(S, gross)} gross a month, ${money(S, netOf(S, gross))} net, ${fullHours} hours a week counted once in your week. Holiday stays ${hol(1).days} days a year and pension money stays about ${money(S, pensionMonthFor(S, gross))} a month (modelled). `
            + (pattern === 'compressed' ? 'The 4 longer days cost stress +2 a month and buy a free weekday (modelled). '
              : pattern === 'flexitime' ? 'Choosing your hours eases stress -2 a month (modelled). '
              : 'Peak months run about 20% over your usual hours and quiet months about 20% under, inside the same week count, stress +1 in peak months (modelled). '))
        + rights };
  } else if (type === 'fixed_term') {
    const months = Math.min(12, rule.fixedMax || 12);
    const gross = Math.round(fullGross * 1.04);
    q = { ...q, gross, net: netOf(S, gross), hours: fullHours, fraction: 1, months,
      line: `Fixed-term contract at ${job.employer}: ${monthsWord(months)}, then it ends or converts (modelled${rule.fixedMax ? `; fixed terms here run at most ${monthsWord(rule.fixedMax)} before they must convert` : ''}). The shorter promise pays a 4% premium: ${money(S, gross)} gross a month instead of ${money(S, fullGross)}, ${money(S, netOf(S, gross))} net, ${fullHours} hours a week. Holiday ${hol(1).days} days a year and pension money about ${money(S, pensionMonthFor(S, gross))} a month, the same shape as permanent while it runs. At the end, performance of 55% or better converts it to permanent; below that the contract simply expires. ${rights}` };
  } else if (type === 'agency') {
    if (S.year < rule.agencyFrom)
      return block(`Agency work is not a regulated route here in ${S.year} (modelled; it arrives around ${rule.agencyFrom}). A direct contract is the road in this era.`);
    const startGross = Math.round(fullGross * 0.92);
    const equalGross = fullGross;
    const convFee = Math.round(fullGross * 12 * rule.convFeePct / 100);
    q = { ...q, gross: startGross, net: netOf(S, startGross), hours: fullHours,
      fraction: 1, equalGross, convFee, feeFreeMonths: rule.feeFreeMonths,
      line: `Agency / temp work at ${job.employer}: the agency is your employer and ${job.employer} is the hirer (modelled). Pay starts at ${money(S, startGross)} gross a month, ${money(S, netOf(S, startGross))} net, ${fullHours} hours a week. `
        + (rule.equalMonths === null
          ? 'There is no equal-treatment step modelled here, so the agency rate is the rate for the whole assignment. '
          : rule.equalMonths === 0
            ? `Equal treatment with direct hires applies from day one here, so pay steps up to ${money(S, equalGross)} gross from the first settled month (modelled). `
            : `After ${monthsWord(rule.equalMonths)} on assignment, equal treatment with direct hires steps pay up to ${money(S, equalGross)} gross a month (modelled). `)
        + `Holiday accrues pro-rata at ${hol(1).days} days a year and pension money is about ${money(S, pensionMonthFor(S, startGross))} a month. `
        + `Going permanent with ${job.employer} before ${monthsWord(rule.feeFreeMonths)} costs the hirer a conversion fee of ${money(S, convFee)} (${rule.convFeePct}% of a year's pay, modelled), so they will refuse; after ${monthsWord(rule.feeFreeMonths)} conversion is fee-free. ${rights}` };
  } else if (type === 'zero_hours') {
    if (rule.zero === 'closed')
      return block(`Zero-hours contracts are not a lawful shape here (modelled). ${job.employer} must offer guaranteed hours; a fixed-term or agency contract is the flexible road.`);
    if (rule.zeroFrom && S.year < rule.zeroFrom)
      return block(`Zero-hours contracts do not exist here in ${S.year} (modelled; they arrive around ${rule.zeroFrom}). Casual shifts are hired week to week in this era, with no contract to sign.`);
    const expectedGross = Math.round(fullGross * 1.10 * 0.75);
    const lowGross = Math.round(fullGross * 1.10 * 0.4);
    const highGross = Math.round(fullGross * 1.10 * 1.1);
    const expectedTaxable = expectedGross + Math.round(expectedGross * 0.1207);
    q = { ...q, gross: expectedGross, net: netOf(S, expectedTaxable),
      hours: Math.round(fullHours * 0.75), fraction: 0.75,
      lowGross, highGross, restricted: rule.zero === 'restricted',
      line: `Zero-hours contract at ${job.employer}: no hours are guaranteed, and you can refuse shifts (modelled${rule.zero === 'restricted' ? '; on-call work here is restricted, so a minimum call-out is paid when you are summoned' : ''}). The hourly rate carries a 10% premium for the uncertainty. `
        + `A typical month is about ${Math.round(fullHours * 0.75)} hours a week and ${money(S, expectedGross)} gross; a quiet month can fall to ${money(S, lowGross)} gross and a busy one reach ${money(S, highGross)} gross, and that swing is the real price. `
        + `Holiday accrues at 12.07% of pay and is paid rolled-up each month: on a typical month that is ${money(S, Math.round(expectedGross * 0.1207))} on top, so ${money(S, netOf(S, expectedTaxable))} net in all (modelled). Pension money follows the hours actually worked. ${rights}` };
  } else if (type === 'contractor') {
    const vehicle = opts.vehicle || (rule.umbrellaFrom && S.year >= rule.umbrellaFrom ? 'umbrella' : 'sole');
    if (!['sole', 'limited', 'umbrella'].includes(vehicle))
      return block('Choose how you contract: sole trader, limited company or umbrella company (modelled).');
    if (vehicle === 'umbrella' && (!rule.umbrellaFrom || S.year < rule.umbrellaFrom))
      return block(`Umbrella companies are not a route here${rule.umbrellaFrom ? ` in ${S.year} (modelled; they arrive around ${rule.umbrellaFrom})` : ' (modelled)'}. Contracting here runs through ${rule.contractor}.`);
    const dayRate = contractorDayRate(fullGross);
    const expectedBilled = dayRate * CONTRACTOR.billedDaysExpected;
    /* Inside IR35 is paid PAYE through an umbrella; the limited
       route is the outside-IR35 road, sole trader its own shape. */
    const ir35Inside = !!(rule.ir35 && S.year >= 2000
      && (vehicle === 'umbrella' || opts.ir35 === 'inside'));
    const exp = contractorNetFor(S, expectedBilled, vehicle, ir35Inside);
    const gapBilled = dayRate * CONTRACTOR.gapDays;
    const gap = contractorNetFor(S, gapBilled, vehicle, ir35Inside);
    const empNet = netOf(S, fullGross);
    const empPension = pensionMonthFor(S, fullGross);
    q = { ...q, gross: expectedBilled, net: exp.net, hours: fullHours,
      fraction: 1, vehicle, dayRate, ir35Inside, expectedBilled,
      tax: exp.tax, expenses: exp.expenses, fees: exp.fees, gapNet: gap.net,
      employeeNet: empNet, employeePension: empPension,
      line: `Contractor at ${job.employer} through ${vehicle === 'sole' ? 'sole-trader status' : vehicle === 'limited' ? 'your own limited company' : 'an umbrella company'}: a day rate of ${money(S, dayRate)}, 25% over the permanent day value, billed only for days worked (modelled). `
        + `Here contracting runs through ${rule.contractor}. `
        + (rule.ir35
          ? (S.year < 2000
            ? 'There is no IR35 yet in this era (modelled; it arrives in 2000), so the company route is taxed as a company. '
            : ir35Inside
              ? 'This engagement is inside IR35 (modelled): taxed like an employee through the umbrella, fee and employer costs passed down the chain, but with none of an employee’s rights. '
              : 'This engagement is outside IR35 (modelled): the company route stands, and the tax saving is real while the status holds. ')
          : '')
        + `A typical month bills ${CONTRACTOR.billedDaysExpected} days, ${money(S, expectedBilled)} billed, ${money(S, exp.net)} kept after ${money(S, exp.tax)} of tax${exp.expenses ? ` and ${money(S, exp.expenses)} of expenses` : ''}${exp.fees ? ` and ${money(S, exp.fees)} of umbrella fee and employer costs` : ''} (modelled). `
        + `About 1 month in 6 is a gap between contracts, billing ${CONTRACTOR.gapDays} days and keeping ${money(S, gap.net)}. `
        + `There is no paid holiday, no sick pay and no employer pension: the permanent job keeps ${money(S, empNet)} net plus about ${money(S, empPension)} a month of pension money and ${hol(1).days} paid holiday days, so the day-rate premium is mostly the benefits and the gaps handed back (modelled). ${rights}` };
  }
  return q;
}
export function contractRightsLine(S, type) {
  const rule = workContractRule(S);
  const job = jobOf(S);
  const years = job ? firmYearsService(job) : 0;
  const { severanceMonths } = noticeAndSeveranceFor(S.country, years);
  const scale = contractSeveranceScale(type);
  const sev = job ? Math.round((Number(job.monthlyGross) || 0) * severanceMonths * scale) : 0;
  if (type === 'contractor')
    return 'Rights: none of an employee’s — no redundancy pay, no dismissal tribunal, no notice beyond the contract’s own break clause; the engagement simply ends (modelled).';
  if (type === 'agency')
    return 'Rights: the agency, not the hirer, is your employer, so there is no redundancy pay from the hirer and no dismissal tribunal against them; an assignment can end with a week’s notice (modelled).';
  if (type === 'zero_hours')
    return `Rights: you are an employee, but redundancy pay follows the hours actually worked, modelled at half the permanent figure — about ${money(S, sev)} today — and the tribunal road still exists (modelled).`;
  if (type === 'fixed_term')
    return `Rights: while it runs you carry the same dismissal and redundancy rights as permanent staff, about ${money(S, sev)} of leaving pay today; expiry itself is not a dismissal, and no redundancy pay is owed for a contract that simply ends on its date (modelled).`;
  return `Rights: full dismissal and redundancy rights, about ${money(S, sev)} of leaving pay today, and the tribunal road if you are dismissed (modelled).`;
}
export function contractSeveranceScale(type) {
  return { permanent: 1, fixed_term: 1, zero_hours: 0.5, agency: 0, contractor: 0 }[type] ?? 1;
}
/* What the market card names at hire: the shapes on offer here. */
export function contractOfferLine(S) {
  const rule = workContractRule(S);
  const parts = ['permanent', 'fixed-term'];
  if (S.year >= rule.agencyFrom) parts.push('agency/temp');
  if (rule.zero !== 'closed' && (!rule.zeroFrom || S.year >= rule.zeroFrom))
    parts.push('zero-hours');
  parts.push('contractor day rate');
  return `Contract shapes here: ${parts.join(', ')}, plus job-share, term-time, compressed and flexitime patterns on a permanent contract. Terms are renegotiated from the job card after you start (modelled).`;
}

export function changeContract(S, type, opts = {}) {
  const q = contractQuote(S, type, opts);
  if (!q.ok) return { ok: false, msg: q.block };
  const job = jobOf(S);
  const prev = contractTermsOf(S);
  const terms = {
    type, pattern: q.pattern || null,
    fullGross: q.fullGross, fullHours: q.fullHours,
    startedAt: nowAt(S), country: S.country, employer: job.employer,
    clawbacks: prev?.clawbacks || [],
    housing: prev?.housing || null,
    ...(type === 'fixed_term' ? { endsAt: nowAt(S) + q.months, months: q.months } : {}),
    ...(type === 'agency' ? { equalMonths: workContractRule(S).equalMonths,
      convFee: q.convFee, feeFreeAt: nowAt(S) + q.feeFreeMonths, equalPaid: false } : {}),
    ...(type === 'contractor' ? { vehicle: q.vehicle, dayRate: q.dayRate,
      ir35Inside: q.ir35Inside } : {}),
  };
  job.contractTerms = terms;
  job.monthlyGross = q.gross;
  job.weeklyHours = q.hours;
  if (q.pattern && q.fraction < 1) job.employmentFraction = q.fraction;
  else if (job.employmentFraction !== 0.45) job.employmentFraction = 1;
  if (type !== 'permanent' || q.pattern) {
    if (job.workMode === 'overtime' || job.workMode === 'hard') job.workMode = 'normal';
  }
  recordJournal(S, `${q.line} The new terms start with the next settled month.`, 'career');
  return { ok: true, msg: `${CONTRACT_TYPES[type].label}${q.pattern ? `, ${WORK_PATTERNS_SHAPES[q.pattern].label.toLowerCase()}` : ''} at ${job.employer}: ${money(S, q.gross)} gross a month, ${money(S, q.net)} net on a typical month (modelled).` };
}
/* Agency conversion to permanent with the hirer. */
export function convertAgencyToPermanent(S) {
  const job = jobOf(S);
  const t = contractTermsOf(S);
  if (!job || t?.type !== 'agency')
    return { ok: false, msg: 'You are not on an agency assignment.' };
  if (nowAt(S) < t.feeFreeAt) {
    const left = t.feeFreeAt - nowAt(S);
    recordJournal(S, `You asked ${job.employer} to take you on permanently. They refused for now: converting before the fee-free date costs them a ${money(S, t.convFee)} conversion fee, and ${monthsWord(left)} of the assignment still run (modelled).`, 'career');
    return { ok: false, msg: `${job.employer} refused for now: conversion before the fee-free date costs them ${money(S, t.convFee)} (modelled). ${monthsWord(left)} to go.` };
  }
  return changeContract(S, 'permanent');
}

/* ================= Bonuses, bond, relocation =================
   Each is paid now and carries a taper clawback: leave voluntarily
   before the taper ends and the unexpired share is repaid, exact
   to the month. Employer-ended departures waive it (named). */
export const CLAWBACK_DEALS = {
  signing: { label: 'Signing bonus', monthsOfGross: 1, taperMonths: 24,
    words: 'paid for joining and staying' },
  retention: { label: 'Retention bonus', monthsOfGross: 2, taperMonths: 36,
    words: 'golden handcuffs: paid now for staying' },
  training_bond: { label: 'Training bond', monthsOfGross: 2, taperMonths: 36,
    words: 'the employer pays for training you keep' },
  relocation: { label: 'Relocation package', monthsOfGross: 1.5, taperMonths: 24,
    words: 'moving costs paid by the employer' },
};
export function clawbackOwedAt(deal, atAbs) {
  const elapsed = Math.max(0, atAbs - deal.startedAt);
  const share = Math.max(0, 1 - elapsed / deal.taperMonths);
  return Math.round(deal.total * share);
}
export function clawbackQuote(S, kind) {
  const block = msg => ({ ok: false, kind, block: msg, modelled: true });
  const bad = commonBlock(S);
  if (bad) return block(bad);
  const def = CLAWBACK_DEALS[kind];
  if (!def) return block('That deal is not on offer here (modelled).');
  const job = jobOf(S);
  const t = contractTermsOf(S);
  const type = contractTypeOf(S);
  if (['agency', 'contractor'].includes(type))
    return block(`${def.label}s sit on an employment contract (modelled). On ${type === 'agency' ? 'an agency assignment the hirer owes you no bonus' : 'a day rate there is no employer to pay one'}; convert to a direct contract first.`);
  const { fullGross } = baseOf(S);
  const live = (t?.clawbacks || []).filter(c => c.kind === kind
    && clawbackOwedAt(c, nowAt(S)) > 0);
  if (live.length)
    return block(`A ${def.label.toLowerCase()} is already running, with ${money(S, clawbackOwedAt(live[0], nowAt(S)))} still repayable if you leave now (modelled). One at a time.`);
  if (kind === 'signing' && firmTenureMonths(job) >= 3 && type === 'permanent' && !t)
    return block(`A signing bonus is paid at hire (modelled). With ${monthsWord(firmTenureMonths(job))} at ${job.employer} that door has closed; a retention bonus is the staying deal open now.`);
  if (kind === 'relocation' && S.country === S.homeCountry && firmTenureMonths(job) >= 6)
    return block('A relocation package pays for a move made for the job (modelled). You are working in your home country and settled in the role, so there is no move to pay for.');
  const amount = Math.round(fullGross * def.monthsOfGross);
  const net = Math.max(0, netOf(S, (Number(job.monthlyGross) || 0) + amount)
    - netOf(S, Number(job.monthlyGross) || 0));
  const tax = amount - net;
  let extra = '';
  let housing = null;
  if (kind === 'relocation') {
    const housingMonthly = Math.round(fullGross * 0.3);
    housing = { monthly: housingMonthly, monthsLeft: 6, totalMonths: 6 };
    const equalisation = Math.max(0,
      netOf(S, (Number(job.monthlyGross) || 0) + housingMonthly)
      - netOf(S, Number(job.monthlyGross) || 0));
    extra = ` On top, a housing allowance of ${money(S, housingMonthly)} a month for 6 months lands with pay, with tax equalisation modelled: the employer covers the tax on it, so the full ${money(S, housingMonthly)} is what you keep (the tax slice alone would be ${money(S, housingMonthly - equalisation)}). Housing already paid joins the clawback if you leave early.`;
  }
  if (kind === 'training_bond')
    extra = ' The training itself is yours to keep wherever you work next; only the money tapers.';
  const line = `${def.label} at ${job.employer}: ${money(S, amount)} gross paid now, ${money(S, net)} kept after ${money(S, tax)} of tax at your marginal rate, ${def.words} (modelled). `
    + `Leave voluntarily inside ${monthsWord(def.taperMonths)} and you repay the unexpired share: all ${money(S, amount)} today, ${money(S, Math.round(amount / 2))} halfway through, nothing after ${monthsWord(def.taperMonths)}. `
    + `If ${job.employer} ends the job instead — dismissal or redundancy — the repayment is waived (modelled).${extra}`;
  return { ok: true, kind, amount, net, tax, taperMonths: def.taperMonths,
    housing, line, modelled: true };
}
export function takeClawbackDeal(S, kind) {
  const q = clawbackQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.block };
  const job = jobOf(S);
  const { fullGross, fullHours } = baseOf(S);
  if (!contractTermsOf(S))
    job.contractTerms = { type: 'permanent', pattern: null, fullGross,
      fullHours, startedAt: nowAt(S), country: S.country,
      employer: job.employer, clawbacks: [], housing: null };
  const t = job.contractTerms;
  t.clawbacks = [...(t.clawbacks || []),
    { kind, total: q.amount, startedAt: nowAt(S), taperMonths: q.taperMonths }];
  if (q.housing) t.housing = q.housing;
  walletMove(S, q.net, `${CLAWBACK_DEALS[kind].label}, ${job.employer} (modelled, after tax)`, 'career');
  recordJournal(S, `${q.line} ${money(S, q.net)} landed in your account.`, 'career');
  return { ok: true, msg: `${CLAWBACK_DEALS[kind].label}: ${money(S, q.net)} kept after tax (modelled). Leaving voluntarily inside ${monthsWord(q.taperMonths)} repays the unexpired share of ${money(S, q.amount)}.` };
}
export function clawbackStanding(S) {
  const t = contractTermsOf(S);
  return (t?.clawbacks || [])
    .map(c => ({ ...c, owedNow: clawbackOwedAt(c, nowAt(S)) }))
    .filter(c => c.owedNow > 0);
}
/* Called by every job-ending road before the job record goes.
   Voluntary leaving repays; employer-ended waives, named. */
export function settleContractLeaving(S, voluntary) {
  const job = jobOf(S);
  const owed = clawbackStanding(S);
  if (!job || !owed.length) return { repaid: 0, waived: 0 };
  const total = owed.reduce((n, c) => n + c.owedNow, 0);
  const names = owed.map(c => CLAWBACK_DEALS[c.kind]?.label.toLowerCase() || c.kind).join(' and ');
  if (voluntary) {
    walletMove(S, -total, `Bonus and package repayment on leaving, ${job.employer} (modelled clawback)`, 'career');
    recordJournal(S, `Leaving ${job.employer} inside the taper repaid ${money(S, total)} of the ${names} — the unexpired share, exact to the month (modelled clawback).`, 'career');
    return { repaid: total, waived: 0 };
  }
  recordJournal(S, `${job.employer} ended the job, so the ${money(S, total)} still inside the ${names} taper is waived, not repaid (modelled).`, 'career');
  return { repaid: 0, waived: total };
}

/* ================= Monthly tick & settlement =================
   The tick (gameLoop, before settlement) handles dates: agency
   equal-treatment step, fixed-term expiry. The settlement
   (economyEngine) lands the exact money difference for variable
   months and the housing allowance. Salary itself is already paid
   at job.monthlyGross by the one salary path. */
export function tickWorkContractsMonthly(S) {
  const job = jobOf(S);
  const t = contractTermsOf(S);
  if (!job || !t || S.gameOver || S.player?.alive === false) return;
  if (t.type === 'agency' && !t.equalPaid && t.equalMonths !== null
    && nowAt(S) - t.startedAt >= t.equalMonths) {
    t.equalPaid = true;
    job.monthlyGross = t.fullGross;
    recordJournal(S, `Equal treatment on your agency assignment at ${job.employer}: pay steps up to ${money(S, t.fullGross)} gross a month, the direct-hire rate, from this month (modelled).`, 'career');
  }
  if (t.type === 'fixed_term' && t.endsAt && nowAt(S) >= t.endsAt) {
    const perf = Math.round(Number(job.performance) || 65);
    if (perf >= 55) {
      const clawbacks = t.clawbacks || [];
      const housing = t.housing || null;
      job.contractTerms = { type: 'permanent', pattern: null,
        fullGross: t.fullGross, fullHours: t.fullHours,
        startedAt: nowAt(S), country: S.country, employer: job.employer,
        clawbacks, housing };
      job.monthlyGross = t.fullGross;
      recordJournal(S, `Your fixed-term contract at ${job.employer} reached its end and converted to permanent at ${money(S, t.fullGross)} gross a month: performance ${perf}% kept the seat (modelled). The 4% fixed-term premium ends with it.`, 'career');
    } else {
      const employer = job.employer;
      settleContractLeaving(S, false);
      S.career.jobLoss = { ...(S.career.jobLoss || {}),
        lastJob: { employer, title: job.title, monthlyGross: job.monthlyGross,
          year: S.year, month: S.month, reason: 'fixed_term_expiry' } };
      S.career.employed = false;
      S.career.job = null;
      S.career.unemployedMonths = 0;
      if (S.workPatterns?.secondJob) S.workPatterns.secondJob = null;
      recordJournal(S, `Your fixed-term contract at ${employer} expired and was not renewed: performance ${perf}% was under the 55% conversion line (modelled). Expiry is not a dismissal, so no leaving pay is owed and there is no tribunal road; any bonus taper is waived.`, 'career');
    }
  }
}
export function settleWorkContractsMonth(S, { unemploymentPaidThisMonth = false } = {}) {
  const out = { lines: [], pensionGap: false };
  const job = jobOf(S);
  const t = contractTermsOf(S);
  if (!job || !t) return out;
  if (onSabbatical(S) || onFamilyLeave(S)) return out;
  if (unemploymentPaidThisMonth) return out;

  if (t.housing && t.housing.monthsLeft > 0) {
    const amt = t.housing.monthly;
    t.housing.monthsLeft -= 1;
    const deal = (t.clawbacks || []).find(c => c.kind === 'relocation');
    if (deal) deal.total += amt;
    out.lines.push({ amount: amt,
      label: `Housing allowance from ${job.employer}, tax equalised so the full amount is kept (modelled, ${monthsWord(t.housing.monthsLeft)} left after this)` });
    if (t.housing.monthsLeft === 0) t.housing = null;
  }

  if (t.type === 'zero_hours') {
    const a = contractMonthActuals(t, rand(S));
    job.weeklyHours = a.hours;
    const actualNet = netOf(S, a.taxable);
    /* The salary path already paid net of the typical gross; the
       delta lands the month at exactly the actual net. */
    const expectedNet = netOf(S, job.monthlyGross);
    const delta = actualNet - expectedNet;
    if (delta !== 0) out.lines.push({ amount: delta,
      label: `Zero-hours month at ${job.employer}: ${a.hours} hours a week worked, ${money(S, a.gross)} gross plus ${money(S, a.holidayAccrual)} rolled-up holiday accrual, settled against the typical month already paid (modelled)` });
    recordJournal(S, `Zero-hours month at ${job.employer}: ${a.hours} hours a week, ${money(S, a.gross)} gross plus ${money(S, a.holidayAccrual)} of holiday accrual at 12.07%, ${money(S, actualNet)} net in all (modelled). ${a.hours < t.fullHours * 0.6 ? 'A quiet month — the swing is the price of no guaranteed hours.' : a.hours > t.fullHours ? 'A busy month, over full-time hours.' : 'A middling month.'}`, 'career');
  }
  if (t.type === 'contractor') {
    out.pensionGap = true;
    const a = contractMonthActuals(t, rand(S));
    const actual = contractorNetFor(S, a.billed, t.vehicle, t.ir35Inside);
    const expectedNet = netOf(S, job.monthlyGross);
    const delta = actual.net - expectedNet;
    if (delta !== 0) out.lines.push({ amount: delta,
      label: `Contractor month at ${job.employer}: ${a.days} days billed at ${money(S, t.dayRate)}, ${money(S, a.billed)} billed, ${money(S, actual.net)} kept after tax and costs, settled against the typical month already paid (modelled)` });
    recordJournal(S, a.gap
      ? `Gap month between contracts at ${job.employer}: only ${a.days} days billed, ${money(S, actual.net)} kept, and no sick pay, holiday pay or employer pension fills it (modelled).`
      : `Contractor month at ${job.employer}: ${a.days} days billed at ${money(S, t.dayRate)}, ${money(S, a.billed)} billed, ${money(S, actual.net)} kept after ${money(S, actual.tax)} of tax${actual.expenses ? ` and ${money(S, actual.expenses)} of expenses` : ''}${actual.fees ? ` and ${money(S, actual.fees)} of umbrella fee and employer costs` : ''} (modelled).`, 'career');
  }
  if (t.pattern === 'compressed') moveVitals(S, { stress: 2, happiness: 1 });
  if (t.pattern === 'flexitime') moveVitals(S, { stress: -2 });
  if (t.pattern === 'annualised') {
    const peak = [11, 12, 1].includes(S.month);
    job.weeklyHours = Math.round(t.fullHours * (peak ? 1.2 : 0.95));
    if (peak) moveVitals(S, { stress: 1 });
  }
  return out;
}

/* What the contract card prints: current terms, every road open
   now with its quote, blocked roads named. */
export function workContractsStanding(S) {
  const job = jobOf(S);
  if (!job) return null;
  const t = contractTermsOf(S);
  const type = contractTypeOf(S);
  const rule = workContractRule(S);
  const quotes = [];
  for (const ty of Object.keys(CONTRACT_TYPES)) {
    if (ty === 'contractor') {
      for (const vehicle of ['sole', 'limited', 'umbrella']) {
        const q = contractQuote(S, ty, { vehicle });
        if (q.ok) quotes.push(q);
      }
    } else {
      const q = contractQuote(S, ty);
      if (q.ok) quotes.push(q);
    }
  }
  const patternQuotes = Object.keys(WORK_PATTERNS_SHAPES)
    .map(p => contractQuote(S, 'permanent', { pattern: p })).filter(q => q.ok);
  const dealQuotes = Object.keys(CLAWBACK_DEALS)
    .map(k => clawbackQuote(S, k)).filter(q => q.ok);
  const blocked = ['agency', 'zero_hours', 'contractor']
    .map(ty => contractQuote(S, ty)).filter(q => !q.ok).map(q => q.block);
  return {
    type, pattern: t?.pattern || null, terms: t, rule,
    currentLine: t
      ? `${CONTRACT_TYPES[type].label}${t.pattern ? `, ${WORK_PATTERNS_SHAPES[t.pattern].label.toLowerCase()}` : ''} at ${job.employer} since ${monthsWord(Math.max(0, nowAt(S) - t.startedAt))} ago: ${money(S, job.monthlyGross)} gross a month on a typical month, ${careerHours(S)} hours a week in your week count (modelled). ${contractRightsLine(S, type)}`
      : `Permanent contract at ${job.employer}: ${money(S, job.monthlyGross)} gross a month, ${careerHours(S)} hours a week (modelled). ${contractRightsLine(S, 'permanent')}`,
    quotes, patternQuotes, dealQuotes, blocked,
    clawbacks: clawbackStanding(S),
    agencyConvert: type === 'agency'
      ? { feeFreeAt: t.feeFreeAt, convFee: t.convFee,
          ready: nowAt(S) >= t.feeFreeAt,
          monthsLeft: Math.max(0, t.feeFreeAt - nowAt(S)) }
      : null,
    fixedEndsIn: type === 'fixed_term' && t.endsAt
      ? Math.max(0, t.endsAt - nowAt(S)) : null,
    line: 'Contract types, patterns, day rates and bonuses here are modelled, not sourced law.',
  };
}
