import { egyptHouseholdFor } from '../data/economy.js';
import{eraLocalCost,statutoryRetirementAge}from '../data/economy.js';
import{recordUSCoveredEarnings}from './usRetirement.js';
import{potChoiceQuote,isAnnuityMode,isSurvivorAnnuityMode,annuitySurvivor}from './retirementMoney.js';
/* ============================================================================
   World Life 2.0 — v2.15 Worker 2: Career — a market, not a ladder.
   The payslip is real (v2.8). The market around it is built here:
   - Headhunters: a good performer is approached by a named recruiter
     with a named company and a real offer — salary through the same
     computePayslip, and a real trade-off (a demanding boss, a
     non-compete, a move to another city). Accept, decline, or use the
     offer to negotiate with the current employer (a real negotiation
     with a real outcome).
   - Performance dashboard: the three views of your work — what the
     boss thinks, what the team thinks, what the numbers say — drawn
     from the real records, with what would move each part.
   - Pension: auto-enrolment under the country's own rule, a real pot
     that grows in the monthly settlement, paid at retirement as a
     monthly top-up on top of the state pension. Opting out (UK / USA
     only) is a real decision with a real consequence.
   - Mentors and rivals: a senior colleague who can become a mentor
     (advice, an introduction, a real boost to promotion) or a rival
     for the same promotion (collaborate, compete, or undermine — each
     with a real consequence for the relationship and the career).
   One-directional imports only: this file reads careerEducationEngine,
   careerActions, soulEngine and the data files — none of them import
   it. The retirement payout is wired in main.js (the only live caller
   of retireFromCareer) and the monthly tick is called from gameLoop.
   RNG: this system has its OWN seeded stream (S.careerMarketRng,
   derived from the life seed exactly like v2.10's npcRng), so a new
   system never shifts the game's main stream: every seeded roll
   downstream lands exactly where it did before this round.
   ========================================================================== */

import { liveEmployerNames } from './npcCompanies.js';
import { payRatio } from './payShape.js';
import { payFreezeSentence } from './moneyTruth.js';
import { randInt, clamp, hashSeed } from '../core/rng.js';
import { isSkipAhead } from '../core/skipAhead.js';
import { recordJournal, recordJournalCapped, walletMove, moveBalance, ensureExtendedState, createPerson } from '../core/schema.js';
import { getCountry, formatMoney, unknownCountryStrict, warnUnknownCountryOnce } from '../data/countries.js';
import { computeMonthlyNetPay, pensionShareFor, employerPensionPctFor, isPensionCitizen, eraDepositRates, eraUsdCost } from '../data/economy.js';
import { getEmployersFor } from '../data/institutions.js';
import {
  PENSION_SCHEMES,
  PENSION_PAYOUT_MONTHS,
  HEADHUNTER_MONTHLY_CHANCE,
  HEADHUNTER_MENTORED_MULT,
  HEADHUNTER_OFFER_MONTHS,
  HEADHUNTER_APPROACH_COOLDOWN_TURNS,
  MENTOR_PROMOTION_BONUS,
  MENTOR_AUTO_PROMOTION_BOOST,
  RIVAL_AHEAD_PENALTY,
  RIVAL_BEHIND_BONUS
} from '../data/careerMarketData.js';
import {
  listAvailableJobs,
  getLadderForJob,
  getMergedCareerTracks,
  getPerformanceParts,
  getJobContract,
  resignCurrentJob,
  canLegallyWorkInCurrentCountry,
  employerCandidates,
  checkJobApplication,
  hireIntoJob
} from './careerEducationEngine.js';
import { colleaguesOf, bossOf, ensureJobActionState, promotionTenureSkillBonus, recentSteppedUp, recentAchievements, promotionEvidenceParts } from './careerActions.js';
import { rememberDeed } from './soulEngine.js';
import { crisisInfo, CRISIS_HEADHUNTER_MULT } from './careerConsequences.js';

/* The pay freeze lives on the job record (payFrozenUntilYear, set by
   careerConsequences when a crisis year is warned about). Read the
   field directly here — importing moneyTruth would cycle through
   economyEngine, which imports this file. */
function payFrozenHere(S) {
  const job = S?.career?.job;
  return !!job && (Number(job.payFrozenUntilYear) || 0) >= (Number(S.year) || 0);
}

/* ------------------------------------------------------------------ */
/* The career-market RNG stream (see header).                          */
/* ------------------------------------------------------------------ */

function cmRand(S) {
  if (typeof S.careerMarketRng !== 'number') {
    S.careerMarketRng = hashSeed(String(S.seed ?? 'world-life-2') + ':career-market');
  }
  let t = (S.careerMarketRng = (S.careerMarketRng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function cmChance(S, p) { return cmRand(S) < p; }
function cmRandInt(S, min, max) {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(cmRand(S) * (hi - lo + 1));
}
function cmPick(S, list) {
  if (!Array.isArray(list) || !list.length) return null;
  return list[Math.floor(cmRand(S) * list.length)];
}
/* Create a person using ONLY the market stream: createPerson draws names,
   traits and vitals from the state it is handed, and takes its ids from
   S.seq — so hand it a stand-in carrying the market stream and write back
   the advanced stream and id counter. The main stream never moves. */
function cmCreatePerson(S, opts = {}) {
  const standIn = { ...S, rngState: (typeof S.careerMarketRng === 'number' ? S.careerMarketRng : hashSeed(String(S.seed ?? 'world-life-2') + ':career-market')) };
  const person = createPerson(standIn, opts);
  S.careerMarketRng = standIn.rngState;
  S.seq = standIn.seq;
  S.personSeq = standIn.personSeq; /* weak33b personSeq: the stand-in allocated the person id, so its person counter writes back too - without this every stand-in person reissues the same p_ id and overwrites the last one in S.people */
  return person;
}

/* ------------------------------------------------------------------ */
/* State — lazy, so saves made before v2.15 keep working.             */
/* ------------------------------------------------------------------ */

export function ensureCareerMarket(S) {
  ensureExtendedState(S);
  if (!S.career) S.career = {};
  if (!S.career.market) {
    S.career.market = {
      pension: null,      // created on the first employed month
      offer: null,        // open headhunter offer, or null
      mentor: null,       // { personId, sinceYear, adviceTurn, introTurn, introductions }
      rival: null,        // { personId, performance, stance, sinceYear }
      lastApproachTurn: null,
      nonCompete: null,   // { employer, untilYear }
      rivalCooldownTurn: 0
    };
  }
  const m = S.career.market;
  if (m.lastApproachTurn === undefined) m.lastApproachTurn = null;
  if (m.rivalCooldownTurn === undefined) m.rivalCooldownTurn = 0;
  return m;
}

/* A mentor/rival is a person at THIS employer: alive, on the colleague
   record, and not recorded at a previous firm. After a job change the old
   mentor's word and the old rival's race do not follow the player. */
function atThisFirm(S, personId) {
  const job = S?.career?.job; const person = personId && S.people[personId];
  if (!job || !person?.alive) return false;
  /* Recorded at this employer is proof enough: colleagueIds is a capped
     display list, and treating its pruning as "left the firm" cleared and
     respawned the same rival every month. No employer record: the
     colleague list is the only evidence. */
  if (person.career?.employer) return person.career.employer === job.employer;
  return (S.relations?.colleagueIds || []).includes(personId);
}
export function liveMentor(S) { const m = S?.career?.market?.mentor; return m && atThisFirm(S, m.personId) ? m : null; }
export function liveRival(S) { const r = S?.career?.market?.rival; return r && atThisFirm(S, r.personId) ? r : null; }

export function ensurePension(S) {
  const m = ensureCareerMarket(S);
  if (!m.pension) {
    m.pension = {
      enrolled: true,
      optedOut: false,
      optedOutYear: null,
      pot: 0,
      employeeTotal: 0,
      employerTotal: 0,
      growthTotal: 0,
      monthsContributed: 0,
      history: [],        // { year, month, employee, employer, growth, pot, kind }
      paidOut: null,      // { pot, monthlyTopUp, year, month } once retired
      lastMonth: null
    };
  }
  return m.pension;
}

function trimPensionHistory(pen) {
  if (pen.history.length > 24) pen.history = pen.history.slice(-24);
}

/* ------------------------------------------------------------------ */
/* Pension                                                             */
/* ------------------------------------------------------------------ */

/* The month's pension money from a payslip on the pay that actually
   landed (gross AFTER any world-event pay move, so the pot never
   records money that was not paid). The employee part is the payslip's
   own pension line — the same derivation computePayslip uses (gross −
   income tax − net, × the country's pension share), so in a quiet month
   the pot's employee part IS the payslip line, exactly. The employer
   part is the payslip's employer top-up (UK 3%, Australia 12%).
   USA adds a real 401(k) on top: 6% of gross out of the player's cash
   (cashOut — it really leaves the account in the settlement) with a 3%
   employer match. voluntaryEmployee / voluntaryEmployer is the part an
   opt-out stops: the whole thing in the UK, the 401(k) only in the USA
   (Social Security keeps going in — the law says so). */
export function topUpPrivatePension(S,amount){
 const amt=Number(amount);if(!Number.isSafeInteger(amt)||amt<=0||S.money.savings<amt)return{ok:false,msg:'Not enough savings for this one-off pension top-up.'};
 if(S.career.retired)return{ok:false,msg:'Already drawing retirement funds.'};
 if((S.player?.age??0)<18)return{ok:false,msg:'A pension top-up is an adult account. Nothing was moved.'};
 /* Weak15-A: the top-up was unlimited, so the modelled US 401(k)
    limit in pensionSlipFor (and every real annual allowance) could
    be walked around by moving a fortune from savings into the pot
    the month before retiring, where it then drew the pot's
    guaranteed growth. One modelled annual allowance, era-priced:
    about USD 60,000 a year in local money. */
 const pen=ensurePension(S);
 const allowance=Math.max(1,Math.round(eraUsdCost(60000,S.country,S.year)));
 const usedThisYear=pen.topUpYear===S.year?Math.max(0,Number(pen.topUpYearTotal)||0):0;
 if(usedThisYear+amt>allowance)return{ok:false,msg:`That is over this year's pension top-up allowance of about ${formatMoney(allowance,S.country)} (${formatMoney(usedThisYear,S.country)} already paid in). Nothing was moved.`};
 moveBalance(S,'savings',-amt,'One-off private pension top-up','money');pen.pot+=amt;pen.employeeTotal+=amt;pen.voluntaryTopUps=(pen.voluntaryTopUps||0)+amt;pen.topUpYear=S.year;pen.topUpYearTotal=usedThisYear+amt;pen.history.push({year:S.year,month:S.month,employee:amt,employer:0,growth:0,pot:pen.pot,kind:'one-off top-up'});trimPensionHistory(pen);recordJournal(S,'One-off savings transfer to private pension. No monthly contribution rate changed and no employer match.','money');return{ok:true,msg:'Private pension top-up added.'};
}

export function pensionSlipFor(gross, countryId, year, isCit, household = null) {
  const g = Math.max(0, Math.round(Number(gross) || 0));
  const pay = computeMonthlyNetPay(g, countryId, year, isCit, household);
  const net = Math.round(pay.net);
  const incomeTax = Math.round(pay.incomeTax);
  const socialSecurity = Math.max(0, g - incomeTax - net);
  const share = pensionShareFor(countryId, isCit, year);
  const pensionContribution = Math.round(socialSecurity * share.share);
  const employerPension = Math.round(g * employerPensionPctFor(countryId, isCit, year));
  let employee = pensionContribution;
  let employer = employerPension;
  let cashOut = 0;
  let voluntaryEmployee = 0;
  let voluntaryEmployer = 0;
  if (countryId === 'usa' && year >= 1981) {
    /* Weak15-A: the 401(k) dates from the 1978 Act and the 1981
       regulations; it was deducted, with an employer match, from a
       1960 wage. Before 1981 there is no voluntary part to opt out
       of and Social Security stands alone, as the scheme note says. */
    const limitFactor=eraLocalCost(10000,'usa',year)/10000;
    const k401 = Math.round(Math.min(g * 0.06,24500*limitFactor/12));
    const match = Math.round(Math.min(g * 0.03,360000*limitFactor*.03/12));
    employee = k401;
    employer = match;
    cashOut = k401;
    voluntaryEmployee = k401;
    voluntaryEmployer = match;
  } else if (countryId === 'gbr') {
    voluntaryEmployee = pensionContribution;
    voluntaryEmployer = employerPension;
  }
  return {
    gross: g,
    employee,
    employer,
    cashOut,
    voluntaryEmployee,
    voluntaryEmployer,
    pensionContribution,
    employerPension
  };
}

/* Named gap: PENSION_SCHEMES carries all 18 countries, so an unknown code
   (stale save) is never read as the US 401(k). Strict outside the browser;
   in play a plain generic scheme with no opt-out keeps the screen alive. */
/* Two-lives Slice C (2026-12-18): GPSSA and GOSI are citizen schemes. A
   permanent resident in the UAE is still an expat for GPSSA, and a citizen
   must never be told "as an expat you pay no pension" on her own card.
   One helper decides citizen-or-not for pension, and the scheme text and
   the amounts both read it. */
export function pensionCitizenFor(S) { return isPensionCitizen(S); }
export function pensionSchemeFor(countryId, isCitizen = true, year = 2026) {
  const scheme = PENSION_SCHEMES[countryId];
  /* Weak15-A: the card quoted the modern scheme in every year —
     12% Australian super in 1970 (the guarantee began in 1992 at
     3%), UK auto-enrolment in 1960 (began 2012), a 401(k) before
     1981. The note and the opt-out follow the era the amounts do. */
  if (scheme && countryId === 'aus' && year < 2025) {
    const pct = employerPensionPctFor('aus', isCitizen, year) * 100;
    return { ...scheme, note: pct > 0
      ? `You pay nothing. Your employer pays ${Number(pct.toFixed(2))}% of your pay on top of your gross, straight into your super. You cannot opt out.`
      : 'There is no employer superannuation guarantee yet in this year; it begins in 1992. Nothing is paid into a pot for you.' };
  }
  if (scheme && countryId === 'gbr' && year < 2019) {
    return year < 2012
      ? { ...scheme, scheme: 'UK pension', canOptOut: false, note: 'Workplace pension auto-enrolment has not begun yet in this year; it starts in 2012. Your National Insurance builds your state pension instead.' }
      : { ...scheme, note: `Auto-enrolment is still staging in: this year you pay ${year < 2018 ? 1 : 3}% of your pay and your employer pays ${year < 2018 ? 1 : 2}%. You can opt out, but the employer part stops too.` };
  }
  if (scheme && countryId === 'usa' && year < 1981) {
    return { ...scheme, scheme: 'US Social Security', canOptOut: false, note: 'There is no 401(k) yet in this year; it arrives in 1981. Social Security is deducted from your pay and builds your state benefit record.' };
  }
  if (scheme && countryId === 'uae') {
    return isCitizen
      ? { ...scheme, scheme: 'UAE pension (GPSSA)', note: 'You are an Emirati citizen, so you pay 5% of your pay into GPSSA and your employer pays 12.5% on top of your gross. The end-of-service money is the expat payout, not yours.' }
      : { ...scheme, scheme: 'UAE pension (GPSSA for Emiratis)', note: 'GPSSA is for Emirati citizens. As an expat you pay no pension here and your employer pays none for you. The end-of-service money is your payout instead.' };
  }
  if (scheme && countryId === 'sau') {
    return isCitizen
      ? { ...scheme, note: 'You are a Saudi citizen, so the GOSI pension share of your pay is deducted and your employer pays 9% on top of your gross.' }
      : { ...scheme, note: 'GOSI pension is for Saudi citizens. As an expat you pay nothing in and your employer pays no pension for you. The end-of-service money is your payout instead.' };
  }
  if (scheme) return scheme;
  if (unknownCountryStrict()) throw new Error(`PENSION_SCHEMES: no row for country code "${countryId}".`);
  warnUnknownCountryOnce(String(countryId || ''), `PENSION_SCHEMES: no row for country code "${countryId}": showing a generic scheme so play keeps running, but this is a bug.`);
  return { scheme: 'Pension scheme', note: 'Part of your social insurance. No opt-out.', canOptOut: false };
}

/* What this month's pension looks like on the standard (unadjusted)
   payslip — what the Career tab shows. In a quiet month it is exactly
   what the settlement accrues; in a month a world event moves pay, the
   settlement accrues on the pay that actually landed instead. */
export function pensionMonthPreview(S) {
  const job = S?.career?.job;
  const pen = ensurePension(S);
  const isCit = pensionCitizenFor(S);
  const scheme = pensionSchemeFor(S.country, isCit, S.year);
  if (!job) return { scheme, pen, employee: 0, employer: 0, cashOut: 0, monthlyTopUp: Math.round(pen.pot / PENSION_PAYOUT_MONTHS) };
  const amounts = pensionSlipFor(job.monthlyGross, S.country, S.year, isCit, egyptHouseholdFor(S));
  return {
    scheme,
    pen,
    employee: pen.optedOut ? amounts.employee - amounts.voluntaryEmployee : amounts.employee,
    employer: pen.optedOut ? amounts.employer - amounts.voluntaryEmployer : amounts.employer,
    cashOut: pen.optedOut ? 0 : amounts.cashOut,
    monthlyTopUp: Math.round(pen.pot / PENSION_PAYOUT_MONTHS)
  };
}

/* The settlement calls this once a month, after the salary has landed
   (economyEngine §1 hands it the amounts for the pay that actually
   arrived). The employee part is money already deducted from pay and
   the employer part is the employer's money — neither moves cash here.
   The USA 401(k) employee part IS real cash out of the account, so it
   moves with its own ledger line, here. Opting out stops the voluntary
   part only; investment growth is applied by the monthly tick. */
export function accruePensionMonth(S, amounts) {
  const job = S?.career?.job;
  if (!job || !amounts) return { ok: false, employee: 0, employer: 0 };
  recordUSCoveredEarnings(S,amounts.gross);
  const pen = ensurePension(S);
  let employee = Math.max(0, Math.round(amounts.employee || 0));
  let employer = Math.max(0, Math.round(amounts.employer || 0));
  let cashOut = Math.max(0, Math.round(amounts.cashOut || 0));
  if (pen.optedOut) {
    employee = Math.max(0, employee - Math.round(amounts.voluntaryEmployee || 0));
    employer = Math.max(0, employer - Math.round(amounts.voluntaryEmployer || 0));
    cashOut = 0;
  }
  pen.pot += employee + employer;
  pen.employeeTotal += employee;
  pen.employerTotal += employer;
  if (employee > 0 || employer > 0) pen.monthsContributed += 1;
  /* Weak15-A: the contribution record the state pension reads.
     Months worked and the last gross, per country, written only in
     a month pay actually landed — so a pension is built from work
     in the country paying it, not from yearsExperience gathered
     anywhere and an entry salary invented on arrival. */
  if (amounts.gross > 0) {
    const rec = (S.career.pensionRecord ??= {});
    const row = (rec[S.country] ??= { months: 0, lastGross: 0, lastYear: S.year });
    row.months += 1; row.lastGross = Math.round(amounts.gross); row.lastYear = S.year;
  }
  /* A month with nothing in (opted out, or an expat with no pension
     here) leaves no history line — the pot's growth is recorded by the
     monthly tick instead. */
  if (employee > 0 || employer > 0) {
    pen.history.push({ year: S.year, month: S.month, employee, employer, growth: 0, pot: pen.pot, kind: 'contribution' });
    trimPensionHistory(pen);
  }
  pen.lastMonth = { year: S.year, month: S.month, employee, employer, pot: pen.pot };
  if (cashOut > 0) {
    walletMove(S, -cashOut, `401(k) contribution, you ${formatMoney(cashOut, S.country)}, employer matched ${formatMoney(Math.round(amounts.voluntaryEmployer || 0), S.country)} (pension pot now ${formatMoney(pen.pot, S.country)})`, 'monthly_settlement');
  }
  return { ok: true, employee, employer, pot: pen.pot };
}

/* Investment growth on the pot, applied by the monthly tick (every
   month, employed or not — the money stays invested). Kept as its own
   running total, so the pot always equals employee + employer + growth:
   contributions in = pot out, no invented money. */
export function applyPensionGrowth(S) {
  const pen = ensurePension(S);
  if ((pen.pot || 0) <= 0) return 0;
  /* Weak15-A: the pot grew a guaranteed 4% nominal in every country
     and era — a real loss of a fifth a year in 2024 Egypt and a
     risk-free fortune in deflationary Japan, where the bank paid
     near nothing, so the pot was the best savings account in the
     country. Growth now follows the country's own era deposit
     rate (three quarters of the 1-year certificate rate, modelled,
     capped), so it is never a free spread over the bank and never
     blind to the inflation regime it sits in. */
  const annual = Math.max(0.002, Math.min(0.14, eraDepositRates(S.country, S.year).cd1Yr * 0.75));
  const growth = Math.round(pen.pot * (annual / 12));
  if (growth <= 0) return 0;
  pen.pot += growth;
  pen.growthTotal += growth;
  pen.history.push({ year: S.year, month: S.month, employee: 0, employer: 0, growth, pot: pen.pot, kind: 'growth' });
  trimPensionHistory(pen);
  return growth;
}

export function optOutPension(S) {
  const job = S?.career?.job;
  if (!job) return { ok: false, msg: 'You are not employed. There is no pension to opt out of.' };
  const scheme = pensionSchemeFor(S.country, pensionCitizenFor(S), S.year);
  if (!scheme.canOptOut) {
    return { ok: false, msg: `${scheme.scheme} is part of your social insurance. The law does not let you opt out.` };
  }
  const pen = ensurePension(S);
  if (pen.optedOut) return { ok: false, msg: 'You have already opted out.' };
  const preview = pensionMonthPreview(S);
  pen.optedOut = true;
  pen.enrolled = false;
  pen.optedOutYear = S.year;
  recordJournal(
    S,
    S.country === 'usa'
      ? `You opted out of the 401(k). You keep ${formatMoney(preview.cashOut, S.country)}/month in your pocket, your employer stops matching, and Social Security remains a separate state-benefit record, not private savings. The ${formatMoney(pen.pot, S.country)} already in your pot stays yours.`
      : `You opted out of the workplace pension. Your employer stops paying ${formatMoney(preview.employer, S.country)}/month into your pot and you stop paying ${formatMoney(preview.employee, S.country)}/month. The ${formatMoney(pen.pot, S.country)} already in your pot stays yours.`,
    'money'
  );
  return {
    ok: true,
    msg: S.country === 'usa'
      ? `Opted out of the 401(k). You keep the 6% in your pocket, your employer stops matching 3%, and your Social Security remains separate from private savings. What is already in your pot stays yours.`
      : `Opted out, your employer stops paying ${formatMoney(preview.employer, S.country)}/month and you stop paying ${formatMoney(preview.employee, S.country)}/month. What is already in your pot stays yours, and it keeps earning investment growth.`
  };
}

export function optInPension(S) {
  const job = S?.career?.job;
  if (!job) return { ok: false, msg: 'You are not employed. There is no pension to opt into.' };
  const pen = ensurePension(S);
  if (!pen.optedOut) return { ok: false, msg: 'You are already enrolled.' };
  pen.optedOut = false;
  pen.enrolled = true;
  pen.optedOutYear = null;
  recordJournal(S, `You opted back into the pension. Payments from you and your employer start again next month.`, 'money');
  return { ok: true, msg: 'Opted back in, contributions from you and your employer start again next month.' };
}

/* The pot pays out at retirement: it becomes a monthly top-up on top of
   the state pension (pot / 240 months), and the pot is spent — the
   record of what it was stays on the pension record. Called from
   main.js right after retireFromCareer (the only live retirement path),
   so the top-up lands on the same monthlyPension the settlement pays. */
export function payOutPensionPot(S) {
  if(!S?.career?.retired)return {monthlyTopUp:0,pot:0};
  const pen = S?.career?.market?.pension;
  if (!pen || (pen.pot || 0) <= 0) return { monthlyTopUp: 0, pot: 0 };
  const pot = pen.pot;
  /* Weak21-D: the pot's fate is the player's recorded choice
     (retirementMoney owns the quotes; quote = charge). No choice on
     record keeps drawdown, now with growth and January indexation
     and a journalled end, instead of a silent fixed nominal draw.
     A second payout (return to work, retire again) adds its own
     drawdown balance to the first, as before; an annuity already
     bought stays bought and the new pot draws down beside it. */
  let mode = pen.paidOut && isAnnuityMode(pen.paidOut.mode)
    ? 'drawdown' : (pen.payoutChoice || 'drawdown');
  /* Weak24-C: a survivor preference whose named spouse is no longer a
     living spouse at payout cannot be bought as quoted; it falls back
     to the single-life equivalent and the journal below says so,
     rather than paying a survivor income to nobody. */
  let survivorFallback = null;
  if (isSurvivorAnnuityMode(mode) && !annuitySurvivor(S)) {
    survivorFallback = pen.payoutSurvivorName || 'your spouse';
    mode = mode === 'annuity_indexed_survivor' ? 'annuity_indexed' : 'annuity_level';
  }
  const q = potChoiceQuote(S, pot)[mode];
  const monthlyTopUp = q.monthly;
  const previous = pen.paidOut || null;
  const previousRemaining = previous && !isAnnuityMode(previous.mode)
    ? Math.max(0, previous.remaining ?? ((previous.pot||0)-Math.max(0,(S.year-previous.year)*12+S.month-previous.month)*(previous.monthlyTopUp||0))) : 0;
  const previousAnnuity = previous && isAnnuityMode(previous.mode)
    ? Math.max(0, Number(previous.annuityMonthly ?? previous.monthlyTopUp) || 0) : 0;
  if (isAnnuityMode(mode)) {
    pen.paidOut = { pot: pot + (previous?.pot || 0), monthlyTopUp: monthlyTopUp + previousAnnuity,
      annuityMonthly: monthlyTopUp + previousAnnuity, remaining: previousRemaining,
      mode: previousRemaining > 0 ? 'drawdown' : mode, indexed: mode.startsWith('annuity_indexed'),
      ...(isSurvivorAnnuityMode(mode) ? { survivorId: q.survivorId, survivorName: q.survivorName,
        survivorPct: q.survivorPct, survivorMonthly: q.survivorMonthly } : {}),
      year: S.year, month: S.month, indexedYear: S.year };
    /* A leftover drawdown balance beside a new annuity keeps drawing:
       settlePaidOutMonth reads mode, so keep the annuity on its own
       field and let the drawdown mode govern the balance. */
    if (previousRemaining > 0) pen.paidOut.annuityBeside = monthlyTopUp;
  } else {
    pen.paidOut = { pot: pot + (previous?.pot || 0),
      monthlyTopUp: monthlyTopUp + (previousRemaining > 0 ? (previous.monthlyTopUp || 0) : 0),
      remaining: previousRemaining + pot - (q.lump || 0), mode,
      lumpTaken: (previous?.lumpTaken || 0) + (q.lump || 0),
      year: S.year, month: S.month, indexedYear: S.year };
    if (previousAnnuity > 0) { pen.paidOut.annuityBeside = previousAnnuity; pen.paidOut.monthlyTopUp += previousAnnuity; }
    if (previous?.survivorMonthly) {
      pen.paidOut.survivorId = previous.survivorId; pen.paidOut.survivorName = previous.survivorName;
      pen.paidOut.survivorPct = previous.survivorPct; pen.paidOut.survivorMonthly = previous.survivorMonthly;
    }
  }
  pen.pot = 0;
  if (q.lump > 0) walletMove(S, q.lump, 'Tax-free quarter of the pension pot (modelled)', 'money');
  const stateNow = Math.max(0, Number(S.career.monthlyPension) || 0);
  recordJournal(S, isAnnuityMode(mode)
    ? `Your pension is now ${formatMoney(stateNow + monthlyTopUp, S.country)} a month: ${formatMoney(stateNow, S.country)} from the state and ${formatMoney(monthlyTopUp, S.country)} from ${mode.startsWith('annuity_indexed') ? 'an indexed' : 'a level'}${isSurvivorAnnuityMode(mode) ? ' survivor' : ''} annuity your pot of ${formatMoney(pot, S.country)} bought for your life (modelled). ${mode.startsWith('annuity_indexed') ? 'It rises with prices each January.' : 'It never rises, so prices erode it year by year.'}${isSurvivorAnnuityMode(mode) ? ` When you die, ${formatMoney(q.survivorMonthly, S.country)} a month continues to ${q.survivorName} for their life; it cannot be undone or changed, and there is no step-up if ${q.survivorName} dies first.` : ' It stops when you die.'}${survivorFallback ? ` The survivor option you chose named ${survivorFallback}, who is no longer a living spouse, so a single-life annuity was bought instead.` : ''} Nothing of the pot stays in your estate.`
    : `Your pension is now ${formatMoney(stateNow + monthlyTopUp, S.country)} a month: ${formatMoney(stateNow, S.country)} from the state and ${formatMoney(monthlyTopUp, S.country)} drawn from your pot of ${formatMoney(pot, S.country)} over about 20 years${q.lump ? `, after ${formatMoney(q.lump, S.country)} tax-free cash (modelled quarter)` : ''}. The balance still invested keeps growing and the draw rises with prices each January. The drawdown is not guaranteed income for life.`, 'money');
  return { monthlyTopUp, pot, mode, lump: q.lump || 0 };
}

/* ------------------------------------------------------------------ */
/* Performance dashboard                                               */
/* ------------------------------------------------------------------ */

/* The deterministic parts of the promotion-interview score — the same
   arithmetic decidePromotion uses in careerActions.js (the anchor there
   adds the mentor bonus and the rival term to the same sum). No RNG:
   the panel's mood (0–20) is shown as a range, so rendering the
   dashboard never moves the game's RNG. */
export function promotionScoreParts(S) {
  const job = S?.career?.job;
  if (!job) return null;
  const st = ensureJobActionState(S);
  const boss = bossOf(S);
  const m = S.career.market;
  const mentorBonus = liveMentor(S) ? MENTOR_PROMOTION_BONUS : 0;
  const rivalTerm = rivalPromotionTerm(S);
  const refBonus = st.reference ? Math.min(10, st.reference.strength / 10) : 0;
  const performance = job.performance ?? 65;
  const bossRespect = boss ? boss.rel.respect : 60;
  const stepped = recentSteppedUp(S, st);
  const steppedUpBonus = stepped.bonus;
  const achievements = recentAchievements(S);
  const evidence = promotionEvidenceParts(S);
  const { tenureBonus, skillBonus, yearsAtFirm, avgSkill } = promotionTenureSkillBonus(S);
  const base = performance + bossRespect + steppedUpBonus + achievements.bonus + refBonus + mentorBonus + rivalTerm + tenureBonus + skillBonus;
  return {
    performance: Math.round(performance),
    quality: evidence.quality,
    attendance: evidence.attendance,
    teamwork: evidence.teamwork,
    managerView: evidence.managerView,
    evidence: evidence.evidence,
    bossRespect: Math.round(bossRespect),
    steppedUp: stepped.count,
    steppedUpBonus,
    achievements: achievements.count,
    achievementsBonus: achievements.bonus,
    refBonus: Math.round(refBonus),
    mentorBonus,
    rivalTerm,
    tenureBonus,
    skillBonus,
    yearsAtFirm,
    avgSkill,
    base,
    min: Math.round(base),
    max: Math.round(base + 20),
    threshold: 150
  };
}

/* The full interview score WITH the panel's mood roll — for tests on a
   cloned state only. Never call this on the live state during render:
   it consumes the main RNG exactly like decidePromotion does. */
export function promotionInterviewScore(S) {
  const parts = promotionScoreParts(S);
  if (!parts) return null;
  const mood = randInt(S, 0, 20);
  return { ...parts, mood, score: parts.base + mood };
}

export function rivalPromotionTerm(S) {
  const r = liveRival(S);
  const job = S?.career?.job;
  if (!r || !job) return 0;
  return (r.performance ?? 0) > (job.performance ?? 0) ? RIVAL_AHEAD_PENALTY : RIVAL_BEHIND_BONUS;
}

/* The dashboard: three views of your work, each drawn from the real
   records, each with the one thing that would move it most. */
export function getPerformanceDashboard(S) {
  const job = S?.career?.job;
  if (!job) return null;
  getJobContract(S);
  const parts = getPerformanceParts(S);
  const st = ensureJobActionState(S);
  const boss = bossOf(S);
  const colleagues = colleaguesOf(S);
  const teamAvg = colleagues.length
    ? Math.round(colleagues.reduce((s, p) => s + ((p.rel.affection + p.rel.respect + p.rel.trust) / 3), 0) / colleagues.length)
    : null;
  const steppedUpCount = recentSteppedUp(S, st).count;
  const training = st.training || [];

  const bossValue = parts.managerView;
  /* v2.18 purge — with no manager the value line above already says
     "no manager on record"; the lever restated the same absence, so
     it is empty and the render skips it. */
  const bossLever = !boss
    ? ''
    : boss.rel.respect < 60
    ? `${boss.firstName}'s respect for you is ${Math.round(boss.rel.respect)}%, deliver a hard assignment (+5 respect) or praise them, and do not argue with them.`
    : boss.rel.respect < 75
    ? `${boss.firstName} rates you well enough. A hard assignment delivered (+5 respect) or a project taken on (+3) would push it higher.`
    : `${boss.firstName} rates you highly. Keep delivering and the next rung is a conversation, not a fight.`;

  const teamValue = teamAvg;
  const teamLever = teamAvg == null
    ? 'No colleagues on record yet. Nobody at work knows you well enough to rate you.'
    : teamAvg < 60
    ? `The team rates working with you at ${teamAvg}%, cover someone's shift (+8 trust) or mentor a junior, and they will notice.`
    : `The team thinks well of you (${teamAvg}%). Keep helping when asked and it stays that way.`;

  const numbersValue = Math.round((parts.quality + parts.attendance) / 2);
  const numbersLever = job.workMode === 'coast'
    ? 'You are coasting, so quality slips each month. Switch your pace to Normal or Overtime and it climbs again. Attendance follows your health.'
    : job.workMode === 'overtime'
    ? 'Overtime lifts quality faster, at +3 stress a month. Quality follows your practised skills and attendance follows your health.'
    : 'Quality follows your practised skills and the work you deliver. Attendance follows your health. A course or a hard assignment delivered lifts both.';

  return {
    overall: parts.overall,
    bossView: { value: bossValue, boss: boss ? { name: boss.fullName, affection: Math.round(boss.rel.affection), respect: Math.round(boss.rel.respect), trust: Math.round(boss.rel.trust) } : null, lever: bossLever },
    teamView: { value: teamValue, colleagueCount: colleagues.length, lever: teamLever },
    numbers: { value: numbersValue, quality: parts.quality, attendance: parts.attendance, lever: numbersLever },
    record: { steppedUp: steppedUpCount, training: training.length, workMode: job.workMode },
    promo: promotionScoreParts(S)
  };
}

/* ------------------------------------------------------------------ */
/* Headhunters                                                         */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Headhunters — the approach rate, as one readable number.            */
/* ------------------------------------------------------------------ */

/* Visible achievements in the job (S.career.workAchievements — an
   array of { id, label, year, month, trackId }, written by the real
   work system). A headhunter call follows real work: each achievement
   is worth +2 percentage points on the approach rate, capped at +10. */
export function workAchievements(S) {
  const list = Array.isArray(S?.career?.workAchievements) ? S.career.workAchievements : [];
  return list
    .filter((a) => a && typeof a.label === 'string' && a.label.trim())
    .sort((a, b) => ((Number(a.year) || 0) * 12 + (Number(a.month) || 0)) - ((Number(b.year) || 0) * 12 + (Number(b.month) || 0)));
}

export function latestWorkAchievement(S) {
  const list = workAchievements(S);
  return list.length ? list[list.length - 1] : null;
}

export function achievementHeadhunterBonus(S) {
  return Math.min(0.10, 0.02 * workAchievements(S).length);
}

/* The monthly chance a headhunter calls, before the roll. Base 8%;
   a mentor doubles it; a crisis year multiplies it down (×0.4 —
   nobody is hiring while the crisis lasts); each visible achievement
   adds 2 points, capped at +10. opts.chance overrides the base (a
   mentor's introduction rolls at 35%) but the crisis multiplier and
   the achievement bonus still apply — a crisis damps even a warm
   introduction. Capped at 90%: a call is never certain. */
export function headhunterApproachRate(S, opts = {}) {
  const m = ensureCareerMarket(S);
  let p = opts.chance ?? HEADHUNTER_MONTHLY_CHANCE;
  if (!opts.chance && liveMentor(S)) p *= HEADHUNTER_MENTORED_MULT;
  if (crisisInfo(S).crisis) p *= CRISIS_HEADHUNTER_MULT;
  p += achievementHeadhunterBonus(S);
  return Math.min(0.9, Math.max(0, p));
}

export function headhunterEligible(S) {
  const job = S?.career?.job;
  if (!S.career.employed || !job) return { ok: false, reason: 'You are not employed.' };
  /* Weak18-D: no headhunter calls a retired or pension-age life about
     a distant opening. The board would refuse the move anyway. */
  if (S.career.retired || (S.player?.age ?? 0) > statutoryRetirementAge(S.country, S.player.gender, S.year)) {
    return { ok: false, reason: 'headhunters do not approach a retired life' };
  }
  if ((S.player?.age ?? 0) < 18) return { ok: false, reason: 'headhunters do not approach workers under 18' };
  if ((job.performance ?? 0) < 75) return { ok: false, reason: `your performance is ${Math.round(job.performance ?? 0)}%, headhunters call at 75% and above` };
  if ((job.monthsInRole || 0) < 6) return { ok: false, reason: `you have only ${job.monthsInRole || 0} months in this role, headhunters want 6+` };
  const m = ensureCareerMarket(S);
  if (m.offer) return { ok: false, reason: 'an offer is already open' };
  const st = ensureJobActionState(S);
  if (st.warnings >= 2) return { ok: false, reason: 'you are on a performance plan' };
  if (m.lastApproachTurn != null && S.turn - m.lastApproachTurn < HEADHUNTER_APPROACH_COOLDOWN_TURNS) {
    return { ok: false, reason: 'a recruiter only just called. They will not call again so soon' };
  }
  const auth = canLegallyWorkInCurrentCountry(S);
  if (!auth.allowed || auth.partTimeOnly || auth.sponsorSearch) return { ok: false, reason: 'your permission to work does not cover a full-time move right now' };
  return { ok: true };
}

function buildHeadhunterOffer(S) {
  const job = S.career.job;
  const market = listAvailableJobs(S);
  const sameTrack = market.find(j => j.track === job.track);
  /* A real named employer in this track, not the one you work for. */
  const mk = ensureCareerMarket(S);
  /* A firm that has just filled the role does not ring again the next year. An employer that approached you in the last 3 years is skipped; when every other employer in the track has, nobody calls this time. GAME DESIGN (not a real-world figure): 3 years. */
  const recent = (mk.recentOfferEmployers || []).filter(r => S.year - r.year < 3).map(r => r.employer);
  const pool = liveEmployerNames(S, S.country, employerCandidates(S.country, S.year, job.track, getMergedCareerTracks(S.year)[job.track]?.industry)).filter(n => n && n !== job.employer && !recent.includes(n)); /* v2.47 folded firms make no offers; Phase 6 era-gated pool */
  let employer = pool.length ? cmPick(S, pool) : null;
  if (!employer && sameTrack && sameTrack.employer !== job.employer && !recent.includes(sameTrack.employer) && !getEmployersFor(S.country, job.track).length) employer = sameTrack.employer;
  if (!employer) return null;
  const ladder = getLadderForJob(S);
  let nextRung = ladder?.next || null;
  /* Weak18-B: the offer only names a rung the hire gate would let
     the player take — qualifications, board, experience, age and
     health included. A rung they cannot take falls back to a
     same-grade move; a grade they cannot take at all, no call. */
  if (nextRung && !checkJobApplication(S, { employer, title: nextRung.title,
      track: job.track, level: nextRung.level, monthlyGross: job.monthlyGross }).ok) {
    nextRung = null;
  }
  if (!nextRung && !checkJobApplication(S, { employer, title: job.title,
      track: job.track, level: job.level, monthlyGross: job.monthlyGross }).ok) return null;
  const title = nextRung ? nextRung.title : job.title;
  const level = nextRung ? nextRung.level : job.level;
  /* The offer pays for the title it names: your pay times the same rung step a promotion to that title gives, plus the usual 12-30% for changing employer. It was the market pay of your experience rung (not the named title), which could sit several rungs above your job and gave offers of 2-3x your pay.
     GAME DESIGN (not a real-world figure): the rung step is the promotion ratio already used in-game (next rung mult / current rung mult). */
  const trackDef = getMergedCareerTracks(S.year)[job.track] || {};
  const trackRungs = trackDef.rungs || [];
  const curRung = trackRungs.find(r => r.level === job.level), nxtRung = trackRungs.find(r => r.level === level);
  const rungStep = nextRung && curRung?.mult && nxtRung?.mult ? Math.max(1, payRatio(S.country, job.track, trackDef.payMult || 1, curRung.mult, nxtRung.mult)) : 1;
  const monthlyGross = Math.round(job.monthlyGross * rungStep * (1.12 + cmRand(S) * 0.18));
  if (monthlyGross <= job.monthlyGross) return null;
  mk.recentOfferEmployers = [...(mk.recentOfferEmployers || []).filter(r => S.year - r.year < 3), { employer, year: S.year }];

  const recruiter = cmCreatePerson(S, {
    role: 'recruiter',
    relationLabel: `Recruiter, ${employer}`,
    residenceCountry: S.country,
    city: S.city,
    jobTitle: 'Recruiter',
    employer,
    track: job.track,
    monthlyIncomeNative: Math.round(monthlyGross * 0.9),
    affection: 55,
    respect: 55,
    trust: 55
  });
  S.people[recruiter.id] = recruiter;

  const tradeoffs = [];
  if (cmChance(S, 0.55)) {
    tradeoffs.push({
      kind: 'demanding_boss',
      text: 'The manager there is demanding, people who work for them say respect has to be earned, and the first months are hard.'
    });
  }
  if (cmChance(S, 0.5)) {
    tradeoffs.push({
      kind: 'non_compete',
      text: `You would sign a non-compete: no going back to ${job.employer} for 2 years.`
    });
  }
  const cities = (getCountry(S.country).cities || []).filter(c => c !== S.city);
  let moveCity = null;
  if (cities.length && cmChance(S, 0.45)) {
    moveCity = cmPick(S, cities);
    tradeoffs.push({ kind: 'move_city', city: moveCity, text: `The job is in ${moveCity}, not ${S.city}. You would need to move there.` });
  }
  if (!tradeoffs.length) {
    tradeoffs.push({
      kind: 'demanding_boss',
      text: 'The manager there is demanding, people who work for them say respect has to be earned, and the first months are hard.'
    });
  }
  /* v2.18 W2 — the offer names the visible achievement that brought
     the call: a headhunter follows real work, and the player sees
     which piece of work did it. */
  const latest = latestWorkAchievement(S);
  return {
    recruiterId: recruiter.id,
    recruiterName: recruiter.fullName,
    employer,
    title,
    track: job.track,
    level,
    monthlyGross,
    city: moveCity || S.city,
    tradeoffs,
    hasNonCompete: tradeoffs.some(t => t.kind === 'non_compete'),
    bossQuality: tradeoffs.some(t => t.kind === 'demanding_boss') ? 'demanding' : 'fair',
    offeredYear: S.year,
    offeredMonth: S.month,
    fromEmployer: job.employer,
    fromTrack: job.track,
    expiresTurn: S.turn + HEADHUNTER_OFFER_MONTHS,
    expiresMonthIndex: S.year * 12 + S.month + HEADHUNTER_OFFER_MONTHS,
    status: 'open',
    achievementId: latest ? (latest.id || null) : null,
    achievementLabel: latest ? latest.label : null
  };
}

/* The monthly approach roll. opts.chance overrides the base rate (a
   mentor's introduction rolls at 35%); opts.force forces an approach
   (tests); opts.ignorePerformance lets a mentor's word open a door
   your performance alone would not. */
export function maybeHeadhunterApproach(S, opts = {}) {
  const m = ensureCareerMarket(S);
  if (!opts.ignorePerformance) {
    const elig = headhunterEligible(S);
    if (!elig.ok) return { ok: false, msg: elig.reason };
  } else {
    const job = S?.career?.job;
    if (!S.career.employed || !job) return { ok: false, msg: 'You are not employed.' };
    if (m.offer) return { ok: false, msg: 'An offer is already open.' };
    if ((job.monthsInRole || 0) < 6) return { ok: false, msg: 'You have less than 6 months in this role.' };
  }
  let p = headhunterApproachRate(S, opts);
  if (opts.force) p = 1;
  if (!cmChance(S, p)) return { ok: false, msg: 'No recruiter called this month.' };
  const offer = buildHeadhunterOffer(S);
  if (!offer) return { ok: false, msg: 'No better job on the market right now.' };
  m.offer = offer;
  m.lastApproachTurn = S.turn;
  recordJournal(
    S,
    `${offer.recruiterName}, a recruiter, called about ${/^[aeiou]/i.test(offer.title || '') ? 'an' : 'a'} ${offer.title} role at ${offer.employer}, ${formatMoney(offer.monthlyGross, S.country)}/month gross, against your ${formatMoney(S.career.job.monthlyGross, S.country)} now.${offer.achievementLabel ? ` They called because of your ${offer.achievementLabel}.` : ''} Answer it on the Timeline, or on your Career tab under Jobs.`,
    'career'
  );
  /* STOP-CLASS invariant: the generator window is three months
     (HEADHUNTER_OFFER_MONTHS), and all three frozen saves sat exactly
     three turns from expiry. An offer presented only inside Career >
     Jobs is a silent clock-stop for every player who never opens that
     tab, so creation itself presents it on the Timeline, same turn,
     whatever tab the player is on. */
  presentRecruiterOffer(S);
  return { ok: true, offer };
}

function staleOffer(S, m) {
  const offer = m.offer; const job = S.career.job;
  if (!offer) return null;
  if (S.turn >= (offer.expiresTurn ?? Infinity)) return 'expired';
  if (!job) return 'unemployed';
  if (offer.fromEmployer && (offer.fromEmployer !== job.employer || offer.fromTrack !== job.track)) return 'moved';
  return null;
}
export function acceptHeadhunterOffer(S) {
  const m = ensureCareerMarket(S);
  const offer = m.offer;
  if (!offer || offer.status !== 'open') return { ok: false, msg: 'There is no open headhunter offer right now.' };
  const job = S.career.job;
  if (!job) return { ok: false, msg: 'You are not employed any more. The offer has lapsed.' };
  if (staleOffer(S, m)) { m.offer = null; clearRecruiterOfferScene(S); return { ok: false, msg: 'That offer has lapsed: it was made for your previous job, or its window has closed.' }; }
  const auth = canLegallyWorkInCurrentCountry(S);
  if (!auth.allowed || auth.partTimeOnly || auth.sponsorSearch) {
    m.offer = null; clearRecruiterOfferScene(S);
    return { ok: false, msg: 'Your permission to work does not cover this move right now. The offer ends.' };
  }
  /* Weak18-B: a headhunter offer is not a bypass around the hire
     gate. The next-rung title used to land with no degree, board,
     experience, age or health check at all — and the resignation
     happened before the hire, so a failed move stranded the player
     unemployed. The one gate runs first, while the old job is
     still held; a refused offer lapses and nothing is resigned. */
  const gate = checkJobApplication(S, {
    employer: offer.employer, title: offer.title, track: offer.track,
    level: offer.level, monthlyGross: offer.monthlyGross
  });
  if (!gate.ok) {
    m.offer = null;
    return { ok: false, msg: `${offer.employer} cannot take you on for ${offer.title}: ${gate.msg} The offer lapses; you keep your job at ${job.employer}.` };
  }
  const oldEmployer = job.employer;
  const oldGross = job.monthlyGross;
  const oldCity = S.city;
  const res = resignCurrentJob(S);
  if (!res.ok) return res;
  /* The one hire path (hireIntoJob) at the exact offered gross — the
     offer letter and the pay match, and a sponsored visa transfers
     through the grace window the resignation opened. */
  const hired = hireIntoJob(S, {
    employer: offer.employer,
    title: offer.title,
    track: offer.track,
    level: offer.level,
    monthlyGross: offer.monthlyGross,
    reqDegrees: [],
    qualifiedByDegree: true
  }, auth, { exactGross: offer.monthlyGross });
  if (!hired.ok) {
    m.offer = null; clearRecruiterOfferScene(S);
    return { ok: false, msg: 'The move fell through after you resigned. The new employer withdrew. You are unemployed now.' };
  }
  if (offer.bossQuality === 'demanding') {
    const boss = bossOf(S);
    if (boss) {
      boss.rel.affection = 38;
      boss.rel.respect = 45;
      boss.rel.trust = 42;
      boss.traits.pride = Math.max(boss.traits.pride || 50, 78);
      boss.traits.warmth = Math.min(boss.traits.warmth || 50, 30);
      rememberDeed(S, boss, 'demanding_boss', 'Known as a demanding manager, respect has to be earned.', {});
    }
  }
  if (offer.city && offer.city !== oldCity) S.city = offer.city;
  if (offer.hasNonCompete) m.nonCompete = { employer: oldEmployer, untilYear: S.year + 2, monthlyGross: oldGross }; /* Weak27-B: the old gross prices garden-leave pay, challenge and buyout */
  m.offer = null; clearRecruiterOfferScene(S);
  recordJournal(
    S,
    `Accepted ${offer.recruiterName}'s offer: ${offer.title} at ${offer.employer}, ${formatMoney(offer.monthlyGross, S.country)}/month gross (was ${formatMoney(oldGross, S.country)} at ${oldEmployer}).${offer.city && offer.city !== oldCity ? ` You moved to ${offer.city} for the job.` : ''}${offer.hasNonCompete ? ` You signed a non-compete with ${oldEmployer} until ${S.year + 2}.` : ''}`,
    'career'
  );
  return { ok: true, msg: `Hired at ${offer.employer}, ${formatMoney(offer.monthlyGross, S.country)}/month gross.` };
}

export function declineHeadhunterOffer(S) {
  const m = ensureCareerMarket(S);
  const offer = m.offer;
  if (!offer) return { ok: false, msg: 'There is no open headhunter offer right now.' };
  /* Refusing clears any offer record, open or stale: it is the way out. */
  m.offer = null; clearRecruiterOfferScene(S);
  recordJournal(S, `Turned down ${offer.recruiterName}'s offer from ${offer.employer}. The money was better, but the trade-offs were not worth it.`, 'career');
  return { ok: true, msg: `Declined, ${offer.employer} will hire someone else.` };
}

/* Use the offer as leverage with the current employer. The offer is
   spent either way — you showed your hand. Score: performance and
   boss respect, +12 for a real offer in hand. 80+: they match most of
   the outside offer (90% of it, or an 8% raise, whichever is more).
   68–79: an 8% raise to stay. Below 68: they call your bluff — no
   raise, and your manager knows you were looking (respect −3). */
export function negotiateWithOffer(S) {
  const m = ensureCareerMarket(S);
  const offer = m.offer;
  const job = S?.career?.job;
  if (!offer || offer.status !== 'open') return { ok: false, msg: 'There is no open offer to negotiate with.' };
  if (!job) return { ok: false, msg: 'You are not employed any more. The offer has lapsed.' };
  if (staleOffer(S, m)) { m.offer = null; clearRecruiterOfferScene(S); return { ok: false, msg: 'That offer has lapsed: it was made for your previous job, or its window has closed. There is nothing to negotiate with.' }; }
  const boss = bossOf(S);
  const bossRespect = boss ? boss.rel.respect : 60;
  const score = job.performance * 0.6 + bossRespect * 0.4 + 12;
  m.offer = null; clearRecruiterOfferScene(S);
  /* v2.18 W2 — a frozen employer cannot match anything: pay is
     frozen while the crisis lasts, so negotiating with an outside
     offer gets a plain refusal, not a raise. The offer is spent
     either way — you showed your hand. */
  if (payFrozenHere(S)) {
    recordJournal(S, `You showed ${boss ? boss.firstName : 'management'} the ${offer.employer} offer. They cannot match it or raise you. ${payFreezeSentence(job)} The offer is gone now.`, 'career');
    return { ok: false, msg: `They cannot match the ${offer.employer} offer, and the offer is spent. ${payFreezeSentence(job)}` };
  }
  if (score >= 80) {
    const matched = Math.round(offer.monthlyGross * 0.9);
    const raised = Math.round(job.monthlyGross * 1.08);
    const next = Math.max(matched, raised);
    const old = job.monthlyGross;
    job.monthlyGross = next; job.payIndexYear = S.year;
    if (boss) boss.rel.respect = clamp(boss.rel.respect + 4);
    recordJournal(S, `You showed ${boss ? boss.firstName : 'management'} the ${offer.employer} offer. They matched most of it on the spot: ${formatMoney(old, S.country)} → ${formatMoney(next, S.country)}/month. You stayed.`, 'career');
    return { ok: true, msg: `Counter-offer accepted, your pay rises to ${formatMoney(next, S.country)}/month. You turned ${offer.employer} down.` };
  }
  if (score >= 68) {
    const old = job.monthlyGross;
    job.monthlyGross = Math.round(job.monthlyGross * 1.08);
    if (boss) boss.rel.respect = clamp(boss.rel.respect + 2);
    recordJournal(S, `You showed ${boss ? boss.firstName : 'management'} the ${offer.employer} offer. They would not match it, but they gave you an 8% raise to stay: ${formatMoney(old, S.country)} → ${formatMoney(job.monthlyGross, S.country)}/month.`, 'career');
    return { ok: true, msg: `They would not match ${offer.employer}, but they gave you an 8% raise to stay. Now ${formatMoney(job.monthlyGross, S.country)}/month.` };
  }
  if (boss) {
    boss.rel.respect = clamp(boss.rel.respect - 3);
    boss.rel.resentment = clamp((boss.rel.resentment || 0) + 4);
  }
  recordJournal(S, `You showed ${boss ? boss.firstName : 'management'} the ${offer.employer} offer and they called your bluff. No raise, no match. The offer is gone now.`, 'career');
  return { ok: false, msg: `They refused to match it, and the ${offer.employer} offer is spent. Your manager knows you were looking (respect −3).` };
}

/* STOP-CLASS (2026-12-22): an open offer stopped both advance buttons
   while its only card sat folded inside Career > Jobs, and its expiry
   counted turns that could not move while it blocked them. Rule now:
   an offer may stop the clock ONLY as this Timeline scene, answerable
   where the player pressed. Expiry is by calendar month as well as
   turn, and a stale offer (job gone/changed, window closed) is cleared
   with a journal line, never held. */
export function openRecruiterOffer(S) {
  const m = S?.career?.market; const offer = m?.offer;
  if (!offer) return null;
  const monthIndex = (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
  const expired = offer.status !== 'open'
    || (Number.isFinite(offer.expiresTurn) && S.turn >= offer.expiresTurn)
    || (Number.isFinite(offer.expiresMonthIndex) && monthIndex > offer.expiresMonthIndex);
  const job = S.career?.job;
  const stale = !job || (offer.fromEmployer && (offer.fromEmployer !== job.employer || offer.fromTrack !== job.track));
  if (expired || stale) {
    m.offer = null; clearRecruiterOfferScene(S);
    recordJournal(S, expired
      ? `The offer from ${offer.employer} expired. ${offer.recruiterName || 'The recruiter'} hired someone else.`
      : `The offer from ${offer.employer} lapsed: it was made for your previous job, so there was nothing left to answer.`, 'career');
    return null;
  }
  return offer;
}
export function buildRecruiterOfferScene(S) {
  const offer = openRecruiterOffer(S);
  if (!offer) return null;
  const job = S.career.job;
  const act = fn => st => { const r = fn(st); if (r && !r.ok && r.msg) recordJournal(st, r.msg, 'career'); };
  return {
    key: 'recruiter_offer', baseId: 'recruiter_offer', urgent: true, presentationExempt: true,
    title: `Recruiter offer from ${offer.employer}`, category: 'career',
    text: `${offer.recruiterName}, a recruiter, wants you for ${offer.title} at ${offer.employer}: ${formatMoney(offer.monthlyGross, S.country)} gross a month, against your ${formatMoney(job.monthlyGross, S.country)} now as ${job.title} at ${job.employer}. ${(offer.tradeoffs || []).map(t => t.text).join(' ')} Time does not move until you answer this, so answer it here: accept, ask your job to match it, or refuse. The same offer is on your Career tab under Jobs.`,
    choices: [
      { label: `Accept, move to ${offer.employer}`, effect: act(acceptHeadhunterOffer) },
      { label: 'Ask your job to match it', effect: act(negotiateWithOffer) },
      { label: `Refuse ${offer.employer} and stay`, effect: act(declineHeadhunterOffer) }
    ]
  };
}
/* Answering on the Career tab (or expiry/staleness) clears the record;
   the Timeline scene for that offer must go with it, or the player is
   left answering a dead offer while the clock stays held. */
export function clearRecruiterOfferScene(S) {
  if (S?.activeScene?.key === 'recruiter_offer') S.activeScene = null;
  if (Array.isArray(S?.sceneQueue)) S.sceneQueue = S.sceneQueue.filter(q => q.key !== 'recruiter_offer');
}
export function restoreRecruiterOfferScene(S, saved) {
  if (!saved || saved.key !== 'recruiter_offer') return null;
  return buildRecruiterOfferScene(S);
}
/* Present the offer on the Timeline, ahead of anything queued behind
   it. Returns the scene, or null when no live offer exists. */
export function presentRecruiterOffer(S) {
  const scene = buildRecruiterOfferScene(S);
  if (!scene) { clearRecruiterOfferScene(S); return null; }
  /* Never reuse a standing scene: a later offer (the loop recurs on
     every offer) must present its own employer and labels, not the
     previous offer's scene acting on the new record. */
  if (S.activeScene?.key === 'recruiter_offer') {
    S.activeScene = { ...scene, createdTurn: S.activeScene.createdTurn ?? S.turn, createdYear: S.activeScene.createdYear ?? S.year };
    return S.activeScene;
  }
  S.sceneQueue = (S.sceneQueue || []).filter(q => q.key !== 'recruiter_offer');
  if (S.activeScene) S.sceneQueue.unshift(S.activeScene);
  S.activeScene = { ...scene, createdTurn: S.turn, createdYear: S.year };
  return S.activeScene;
}


/* ------------------------------------------------------------------ */
/* Mentors                                                             */
/* ------------------------------------------------------------------ */

export function seniorColleagueCandidates(S) {
  return colleaguesOf(S).filter(p => p.age >= S.player.age + 5 && atThisFirm(S, p.id));
}

/* The workplace has more people than the one colleague record the hire
   spawns. If nobody senior is on record, a senior colleague you have
   worked with for years becomes a record — once, then they stay. */
export function ensureSeniorColleague(S) {
  const existing = seniorColleagueCandidates(S);
  if (existing.length) return existing[0];
  const job = S?.career?.job;
  if (!job) return null;
  /* Weak13-E: a bare old-save job record (no title, employer or
     pay on it) threw here on job.title.replace and took the whole
     Work tab down. The senior is still a person; the missing
     words read as not recorded, never invented. */
  const jobTitle = String(job.title || '').trim();
  const senior = cmCreatePerson(S, {
    age: Math.min(64, S.player.age + cmRandInt(S, 8, 15)),
    role: 'colleague',
    relationLabel: job.employer ? `Senior colleague at ${job.employer}` : 'Senior colleague',
    residenceCountry: S.country,
    city: S.city,
    /* A senior colleague sits one rank above you, never "Senior Senior":
       your own rank word is stepped up or kept, not prefixed again. */
    jobTitle: !jobTitle ? 'Senior colleague'
      : /^Senior /.test(jobTitle) ? `Lead ${jobTitle.slice(7)}`
      : /^(Lead|Principal|Director|Manager|Chief|Head) /.test(jobTitle) ? jobTitle
      : `Senior ${jobTitle.replace(/^(Apprentice \/|Apprentice|Junior|Trainee|Assistant|Graduate) /, '')}`,
    employer: job.employer || null,
    track: job.track || null,
    monthlyIncomeNative: Math.round((Number(job.monthlyGross) || 0) * 1.6),
    affection: 58,
    respect: 60,
    trust: 58
  });
  S.people[senior.id] = senior;
  if (!S.relations.colleagueIds.includes(senior.id)) {
    S.relations.colleagueIds.unshift(senior.id);
    if (S.relations.colleagueIds.length > 4) S.relations.colleagueIds.length = 4;
  }
  return senior;
}

export function askMentor(S, personId) {
  const m = ensureCareerMarket(S);
  if (m.mentor && !liveMentor(S)) m.mentor = null;
  if (m.mentor) return { ok: false, msg: 'You already have a mentor.' };
  const person = personId ? S.people[personId] : null;
  if (!person || !person.alive) return { ok: false, msg: 'That person is not at work any more.' };
  if (person.role !== 'colleague' || !atThisFirm(S, person.id)) return { ok: false, msg: 'That person does not work with you at this employer.' };
  if (person.age < S.player.age + 5) {
    return { ok: false, msg: `${person.firstName} is not senior enough to mentor you. Find someone at least 5 years older.` };
  }
  const missing = [];
  if (person.rel.respect < 60) missing.push(`their respect for you is ${Math.round(person.rel.respect)}% (needs 60%)`);
  if (person.rel.trust < 55) missing.push(`their trust in you is ${Math.round(person.rel.trust)}% (needs 55%)`);
  if (missing.length) {
    return { ok: false, msg: `${person.firstName} will not mentor you yet, ${missing.join(' and ')}. Build the relationship first (praise them, help them, ask for their help).` };
  }
  m.mentor = { personId: person.id, employer: S.career.job?.employer || null, sinceYear: S.year, adviceTurn: 0, introTurn: 0, introductions: 0 };
  rememberDeed(S, person, 'mentor', 'You asked them to mentor you, and they agreed.', { affection: 6, respect: 4, trust: 5 });
  recordJournal(S, `${person.fullName} agreed to mentor you. A senior colleague who has seen how this company really works.`, 'career');
  return { ok: true, msg: `${person.firstName} is your mentor now. Ask them for advice, or for an introduction.` };
}

export function askMentorAdvice(S) {
  const m = ensureCareerMarket(S);
  if (!m.mentor) return { ok: false, msg: 'You have no mentor. Ask a senior colleague first.' };
  const mentor = S.people[m.mentor.personId];
  if (!mentor || !mentor.alive || !liveMentor(S)) {
    m.mentor = null;
    return { ok: false, msg: 'Your mentor is no longer at work with you at this employer.' };
  }
  if (m.mentor.adviceTurn && S.turn - m.mentor.adviceTurn < 3) {
    return { ok: false, msg: 'You asked for advice only recently. Give it a few months.' };
  }
  const dash = getPerformanceDashboard(S);
  if (!dash) return { ok: false, msg: 'You are not employed.' };
  const job = S.career.job;
  const parts = [
    { key: 'boss', value: dash.bossView.value, part: 'managerView' },
    { key: 'team', value: dash.teamView.value ?? 60, part: 'teamwork' },
    { key: 'numbers', value: dash.numbers.value, part: 'quality' }
  ];
  const weakest = parts.reduce((a, b) => (b.value < a.value ? b : a));
  const adviceText = {
    boss: `${mentor.firstName} says: your manager's view of you is ${Math.round(dash.bossView.value)}%. The weakest part of your record. Deliver a hard assignment and praise them when they earn it; never argue in front of the team.`,
    team: `${mentor.firstName} says: the team rates working with you at ${Math.round(dash.teamView.value ?? 60)}%. The weakest part of your record. Cover someone's shift this month; the team remembers who helps.`,
    numbers: `${mentor.firstName} says: the work itself is ${Math.round(dash.numbers.value)}%. The weakest part of your record. Take a course, or put in overtime for a month; the numbers move when the work does.`
  }[weakest.key];
  if (job.performanceParts && job.performanceParts[weakest.part] != null) {
    job.performanceParts[weakest.part] = clamp(job.performanceParts[weakest.part] + 2, 0, 100);
  }
  job.performance = clamp(job.performance + 1, 0, 100);
  m.mentor.adviceTurn = S.turn;
  rememberDeed(S, mentor, 'mentor_advice', 'You asked them for advice. They told you plainly what to fix.', { affection: 2, trust: 2 });
  return { ok: true, msg: `${adviceText} You acted on it. That part of your record rose 2 points, performance +1.` };
}

export function askMentorIntroduction(S) {
  const m = ensureCareerMarket(S);
  if (!m.mentor) return { ok: false, msg: 'You have no mentor. Ask a senior colleague first.' };
  const mentor = S.people[m.mentor.personId];
  if (!mentor || !mentor.alive || !liveMentor(S)) {
    m.mentor = null;
    return { ok: false, msg: 'Your mentor is no longer at work with you at this employer.' };
  }
  if (m.mentor.introTurn && S.turn - m.mentor.introTurn < 6) {
    return { ok: false, msg: 'Your mentor only just put your name forward. Give it a few months.' };
  }
  if (m.offer) {
    return { ok: false, msg: 'You already have an open offer. Deal with that first, then ask for an introduction.' };
  }
  m.mentor.introductions += 1;
  m.mentor.introTurn = S.turn;
  rememberDeed(S, mentor, 'mentor_intro', `You asked ${mentor.firstName} to introduce you. They put your name forward with hiring managers they know.`, { affection: 2, trust: 3 });
  const approach = maybeHeadhunterApproach(S, { chance: 0.35, ignorePerformance: true });
  if (approach.ok) {
    return { ok: true, msg: `${mentor.firstName} introduced you to ${approach.offer.recruiterName} at ${approach.offer.employer}. An offer is on your Career tab.` };
  }
  return { ok: true, msg: `${mentor.firstName} put your name forward with two hiring managers they know. Nothing came back yet, but headhunters are twice as likely to call while ${mentor.firstName} is in your corner.` };
}

/* ------------------------------------------------------------------ */
/* Rivals                                                              */
/* ------------------------------------------------------------------ */

/* A colleague at your level who wants the same next rung. Spawns in the
   monthly tick once you are in contention (65%+, 6 months in role). */
export function maybeSpawnRival(S, opts = {}) {
  const m = ensureCareerMarket(S);
  const job = S?.career?.job;
  if (m.rival && !liveRival(S)) m.rival = null;
  if (!job || m.rival) return null;
  if (!opts.force) {
    if ((job.performance ?? 0) < 65 || (job.monthsInRole || 0) < 6) return null;
    if (!cmChance(S, 0.10)) return null;
  }
  const mentorId = m.mentor?.personId;
  /* Only a colleague at THIS firm can race you: picking a previous employer's
     colleague spawned a rival liveRival immediately cleared, monthly, forever. */
  let candidate = colleaguesOf(S).find(p => p.id !== mentorId && p.age >= S.player.age - 2 && atThisFirm(S, p.id));
  if (!candidate) {
    candidate = cmCreatePerson(S, {
      age: Math.max(21, S.player.age + cmRandInt(S, -2, 4)),
      role: 'colleague',
      relationLabel: `Colleague at ${job.employer}`,
      residenceCountry: S.country,
      city: S.city,
      jobTitle: job.title,
      employer: job.employer,
      track: job.track,
      monthlyIncomeNative: Math.round(job.monthlyGross * (0.9 + cmRand(S) * 0.2)),
      affection: 52,
      respect: 55,
      trust: 52
    });
    S.people[candidate.id] = candidate;
    if (!S.relations.colleagueIds.includes(candidate.id)) {
      S.relations.colleagueIds.unshift(candidate.id);
      if (S.relations.colleagueIds.length > 4) S.relations.colleagueIds.length = 4;
    }
  }
  m.rival = { personId: candidate.id, performance: cmRandInt(S, 62, 84), stance: 'competitor', sinceYear: S.year };
  recordJournal(S, `${candidate.fullName} has their eye on the same next rung as you. And they are good. The next promotion is a race now.`, 'career');
  return m.rival;
}

export function rivalAction(S, kind) {
  const m = ensureCareerMarket(S);
  const r = m.rival;
  if (!r) return { ok: false, msg: 'You have no rival at work right now.' };
  const rival = S.people[r.personId];
  if (!rival || !rival.alive || !liveRival(S)) {
    m.rival = null;
    return { ok: false, msg: 'Your rival is no longer at work with you at this employer.' };
  }
  const job = S?.career?.job;
  if (!job) return { ok: false, msg: 'You are not employed.' };
  const cdKey = `rival_${kind}`;
  if (S.cooldowns[cdKey] && S.turn < S.cooldowns[cdKey]) {
    return { ok: false, msg: 'You only just did that, give it a few months.' };
  }
  if (kind === 'collaborate') {
    S.cooldowns[cdKey] = S.turn + 3;
    rememberDeed(S, rival, 'rival_collaborate', 'You worked with them instead of against them.', { affection: 6, trust: 8, respect: 3 });
    if (job.performanceParts) job.performanceParts.teamwork = clamp(job.performanceParts.teamwork + 2, 0, 100);
    r.performance = clamp(r.performance + 1, 0, 100);
    r.stance = 'ally';
    recordJournal(S, `You worked with ${rival.firstName} on a shared piece of work instead of competing. The team noticed, and so did they.`, 'career');
    return { ok: true, msg: `${rival.firstName} is an ally now, trust +8, and the team rates you better. If you both go for the promotion, they will not undercut you.` };
  }
  if (kind === 'compete') {
    S.cooldowns[cdKey] = S.turn + 3;
    job.performance = clamp(job.performance + 2, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
    r.performance = clamp(r.performance + 2, 0, 100);
    rememberDeed(S, rival, 'rival_compete', 'You raced them for the same promotion, openly and fairly.', { respect: 3 });
    recordJournal(S, `You pushed harder to stay ahead of ${rival.firstName}, performance +2, stress +3. They pushed back just as hard.`, 'career');
    return { ok: true, msg: `A fair race, your performance +2, stress +3, and ${rival.firstName} pushed back too (their performance +2).` };
  }
  if (kind === 'undermine') {
    S.cooldowns[cdKey] = S.turn + 6;
    const discovered = cmChance(S, 1 / 3);
    if (discovered) {
      const boss = bossOf(S);
      if (boss) rememberDeed(S, boss, 'undermined_colleague', `Word got back that you tried to undercut ${rival.firstName}.`, { respect: -10, trust: -6 });
      rememberDeed(S, rival, 'undermined', 'You tried to undercut them behind their back. And they found out.', { affection: -8, respect: -12, trust: -15 });
      r.performance = clamp(r.performance + 2, 0, 100);
      recordJournal(S, `Word got back to your manager that you tried to undercut ${rival.firstName}. Your manager's respect fell 10 points, and ${rival.firstName} will not forget it.`, 'career');
      return { ok: true, msg: `It backfired, your manager heard about it (respect −10) and ${rival.firstName} knows. Their standing rose, not fell.` };
    }
    rememberDeed(S, rival, 'undermined', 'You quietly undercut them. They never found out it was you.', { affection: -4, trust: -8 });
    r.performance = clamp(r.performance - 5, 0, 100);
    recordJournal(S, `You quietly undercut ${rival.firstName}. A missed credit here, a rumour there. Their standing slipped, and nobody traced it to you.`, 'career');
    return { ok: true, msg: `It worked, ${rival.firstName}'s standing slipped (their performance −5) and nobody traced it to you. Your promotion odds just improved.` };
  }
  return { ok: false, msg: 'Unknown move.' };
}

/* ------------------------------------------------------------------ */
/* Monthly tick — called from gameLoop after tickCareerMonthly.        */
/* ------------------------------------------------------------------ */

export function tickCareerMarketMonth(S) {
  if (!S || (S.player?.age ?? 0) < 18) return;
  const m = ensureCareerMarket(S);
  /* Autonomous retirement pays the pot out on the same record manual
     retirement uses. */
  if (S.career.retired && (m.pension?.pot || 0) > 0) {
    const out = payOutPensionPot(S);
    if (out.monthlyTopUp > 0) S.career.monthlyPension = (Number(S.career.monthlyPension) || 0) + out.monthlyTopUp;
  }
  /* The pot stays invested whether you work or not. */
  applyPensionGrowth(S);
  const job = S.career.job;
  if (!S.career.employed || !job) {
    if (m.offer) { m.offer = null; clearRecruiterOfferScene(S); }
    return;
  }
  if (m.mentor && !liveMentor(S)) m.mentor = null;
  ensurePension(S);
  /* Slice C: Skip Ahead pauses an open offer's deadline month for month,
     so it can never expire unseen. The skip also stops when an offer
     arrives (gameLoop), and the card stays on the Career landing page. */
  if (m.offer && isSkipAhead(S) && Number.isFinite(m.offer.expiresTurn)) {
    m.offer.expiresTurn += 1;
    if (Number.isFinite(m.offer.expiresMonthIndex)) m.offer.expiresMonthIndex += 1;
  }
  /* An open offer expires after 3 months — they hire someone else. */
  if (m.offer && !m.offer.warned && S.turn >= m.offer.expiresTurn - 1) {
    m.offer.warned = true;
    recordJournalCapped(S, 'offer_expiry_warning', [`The offer from ${m.offer.employer} runs out next month. Answer it or lose it.`, `One month left on the ${m.offer.employer} offer. Decide soon.`, `${m.offer.employer} will not wait much longer. The offer ends next month.`], 'career', 3);
  }
  if (m.offer && S.turn >= m.offer.expiresTurn) {
    const o = m.offer;
    m.offer = null; clearRecruiterOfferScene(S);
    recordJournal(S, `The offer from ${o.employer} expired. ${o.recruiterName} hired someone else.`, 'career');
  }
  if (m.nonCompete && S.year > m.nonCompete.untilYear) m.nonCompete = null;
  /* Teamwork follows the team's live view of you, slowly — the stored
     part drifts 15% a month toward how your colleagues actually rate
     you, so it moves with the real relationships, not a script. */
  const colleagues = colleaguesOf(S);
  if (colleagues.length && job.performanceParts) {
    const avg = colleagues.reduce((s, p) => s + ((p.rel.affection + p.rel.respect + p.rel.trust) / 3), 0) / colleagues.length;
    job.performanceParts.teamwork = clamp(Math.round(job.performanceParts.teamwork + (avg - job.performanceParts.teamwork) * 0.15), 0, 100);
  }
  /* A good performer may be approached. */
  maybeHeadhunterApproach(S);
  /* A rival appears once you are in contention for the next rung. */
  if (!m.rival && S.turn >= (m.rivalCooldownTurn || 0)) maybeSpawnRival(S);
  if (m.rival) {
    const rival = S.people[m.rival.personId];
    if (!rival || !rival.alive || !liveRival(S)) {
      m.rival = null;
      m.rivalCooldownTurn = S.turn + 12;
    } else {
      m.rival.performance = clamp(m.rival.performance + cmRandInt(S, -3, 3), 55, 92);
    }
  }
}
