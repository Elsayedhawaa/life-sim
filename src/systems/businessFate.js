import { monthIndex as monthIndexOfYearMonth, stateMonthIndexOrZero } from '../core/monthIndex.js';
import{creditScore}from'./familyName.js';
import{convertCurrency}from'../data/economy.js';
/* ============================================================================
   World Life 2.0 — Business Fate (v2.17 W5, §6)
   The business's fate reaches the rest of the life.

   checkBusinessFate(S) is called once per month, AFTER the monthly
   settlement (settleHouseholdMonth) has posted the month's P&L — so it
   reads the fresh numbers, never last month's. It looks at every
   business and fires consequences that land OUTSIDE the business card:

   FAILING (dead, or at risk with sustained losses):
     F1  the bank calls about the loan (or the unpaid business debt) —
         restructure vs pay now, real loan numbers, real ledger moves.
     F2  the spouse reacts to the lost income — worry, an argument, or
         support, depending on the relationship (affection).
     F3  a friend offers a job — a real job offer (real wage, real
         employer) the player can take or refuse.

   BOOMING (broken out — biz.group set — or level 6+ with sustained
   profit):
     B1  the spouse wants a bigger house — a real scene, a real choice,
         a real effect on the marriage (and a house-hunt flag the
         property side can read).
     B2  the bank offers a bigger loan — a real offer with real terms
         (APR, monthly payment), taken through takeBusinessLoan.
     B3  a rival tries to copy you — a price war or a copycat opening
         nearby, with a real effect on revenue / repeat customers.

   Every consequence is a real scene in the event engine's own shape
   (title / text / choices with effect functions), queued with
   queueScene and resolved by resolveActiveSceneChoice — the same
   machinery every random event uses. They are NOT in the random pool
   (src/data/eventsBusiness.js): a bank calling about a dead business
   must fire when the business dies, not win a 24%-a-month lottery.
   Each scene fires at most once per business per kind (biz.fate
   flags), at most one fate scene per business per month, and at most
   two fate scenes per monthly call, so a bad month never floods the
   queue.

   CONTRACT (built against, hand-tested — W2 writes these):
     - business death:  biz.dead === true, biz.deathCause (plain words)
     - breakout:       biz.group (object — head office, regional
                       manager, supply chain)
   Everything else read here already exists in the v2.16 base:
   monthsLosing, debtLocal, misses, lastPL, history, level,
   consecutiveProfitableMonths / monthsInBusiness (businessEngine.js),
   getBusinessLoan / takeBusinessLoan / payExtraOnBusinessLoan /
   businessLoanTerms (businessLoans.js).
   ========================================================================== */

import{checkJobApplication,hireIntoJob,getMergedCareerTracks}from'./careerEducationEngine.js';
import { clamp } from '../core/rng.js';
import { recordJournal, walletMove, moveBalance, queueScene, ensureExtendedState } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';
import { migrateBusinesses, consecutiveProfitableMonths } from './businessEngine.js';
import { businessesOf } from './businessPremises.js';
import {
  getBusinessLoan, takeBusinessLoan, payExtraOnBusinessLoan, businessLoanTerms,
} from './businessLoans.js';
import { adjustCreditScore } from './creditScoreScale.js';

/* One fate scene per business per month; two per monthly call, so a
   portfolio of failing businesses never floods the scene queue. */
export const FATE_MAX_SCENES_PER_CALL = 2;

/* A business counts as failing while it is dead, or while the losses
   have lasted long enough to be a pattern, not one bad month: two
   losing months in a row, or unpaid business debt on the books. The
   settlement already warns in plain words at miss 2 (economyEngine.js
   §3) — fate is the consequence that follows the warning. */
export function isFailingBusiness(S, biz) {
  if (!biz) return false;
  if (biz.dead === true) return true;
  if ((Number(biz.monthsLosing) || 0) >= 2) return true;
  if ((Number(biz.debtLocal) || 0) > 0) return true;
  return false;
}

/* A business counts as booming when it has broken out — W2's group
   record exists — or, independently of the group record, when it is
   past the old level-5 ceiling with a sustained profitable run. */
export function isBoomingBusiness(S, biz) {
  if (!biz) return false;
  if (biz.group && typeof biz.group === 'object') return true;
  if ((Number(biz.level) || 1) >= 6 && consecutiveProfitableMonths(biz) >= 6) return true;
  return false;
}

/* Per-business fate bookkeeping, created lazily so older saves and
   hand-built records never crash the check. */
export function ensureFateState(biz) {
  if (!biz) return null;
  if (!biz.fate || typeof biz.fate !== 'object') biz.fate = {};
  return biz.fate;
}

function fateFired(biz, kind) {
  const f = ensureFateState(biz);
  return !!(f && f[kind]);
}

function markFateFired(S, biz, kind) {
  const f = ensureFateState(biz);
  f[kind] = { year: S.year, month: S.month };
  f.lastFiredYear = S.year;
  f.lastFiredMonth = S.month;
}

function firedThisMonth(S, biz) {
  const f = ensureFateState(biz);
  return f.lastFiredYear === S.year && f.lastFiredMonth === S.month;
}

/* --- People, resolved the way the event engine does (eventEngine.js:
   resolveEventCtx) — a missing person never crashes the text. --- */
export function spouseOf(S) {
  const ids = S?.relations?.spouseIds || [];
  for (const id of ids) {
    const p = S.people && S.people[id];
    if (p && p.alive) return p;
  }
  const partner = S?.relations?.partnerId ? S.people[S.relations.partnerId] : null;
  return partner && partner.alive ? partner : null;
}

/* A friend can only offer a job if they really have one: a named employer,
   real income, an actual title (not a student/unemployed/retired placeholder). */
const NON_JOB_TITLES = /^(infant|primary school|secondary student|university student|unemployed|seeking work|retired|homemaker|student)/i;
export function friendWithRealJob(S) {
  let best = null;
  for (const id of S?.relations?.friendIds || []) {
    const p = S.people && S.people[id];
    const c = p?.career;
    if (!p || !p.alive || !c) continue;
    if (!(Number(c.monthlyIncomeNative) > 0) || !c.employer || !c.title || NON_JOB_TITLES.test(String(c.title))) continue;
    if (!getMergedCareerTracks(S.year)?.[c.track]) continue; /* the offer must sit on a real career track with a promotion ladder */
    if (!best || (Number(p.rel?.affection) || 0) > (Number(best.rel?.affection) || 0)) best = p;
  }
  return best;
}

export function friendOf(S) {
  const ids = S?.relations?.friendIds || [];
  let best = null;
  for (const id of ids) {
    const p = S.people && S.people[id];
    if (!p || !p.alive) continue;
    if (!best || (Number(p.rel?.affection) || 0) > (Number(best.rel?.affection) || 0)) best = p;
  }
  return best;
}

function personName(p, fallback) {
  return (p && (p.fullName || p.name)) || fallback;
}

function shiftAffection(p, delta) {
  if (!p) return;
  if (!p.rel || typeof p.rel !== 'object') p.rel = {};
  p.rel.affection = clamp(Math.round((Number(p.rel.affection) || 50) + delta), 0, 100);
}

function shiftVitals(S, { stress = 0, happiness = 0 } = {}) {
  if (!S.player || !S.player.vitals) return;
  if (stress) S.player.vitals.stress = clamp(Math.round((Number(S.player.vitals.stress) || 0) + stress));
  if (happiness) S.player.vitals.happiness = clamp(Math.round((Number(S.player.vitals.happiness) || 0) + happiness));
}

const monthIndex = stateMonthIndexOrZero; /* one helper, core/monthIndex.js (Phase 5) */

/* ============================================================================
   FAILING — F1: the bank calls about the loan (or the unpaid debt).
   ========================================================================== */

/* "<name> has closed" plus its cause. A cause the engine wrote as "closed for want of funding. It was ..." already starts with the
   word, so it is not said twice; any other cause keeps the comma shape. */
function closedClause(biz) {
  const cause = String(biz.deathCause || '');
  if (!cause) return `${biz.name} has closed`;
  return /^closed\b/i.test(cause) ? `${biz.name} has closed${cause.replace(/^closed/i, '')}` : `${biz.name} has closed, ${cause}`;
}

function rawBankCallScene(S, biz) {
  const loan = getBusinessLoan(S, biz);
  const debt = Math.round(Number(biz.debtLocal) || 0);
  const deadNote = biz.dead === true
    ? `${closedClause(biz)}. `
    : '';
  if (loan) {
    const monthly = Math.round(Number(loan.monthlyPayment) || 0);
    const balance = Math.round(Number(loan.balance) || 0);
    const extraPayment = Math.min(balance, monthly * 3);
    const extendedMonths = Math.max(1, Math.ceil((Number(loan.remainingMonths)||1) * 1.5));
    const rate = loan.flatMarkup ? 0 : Math.max(0,Number(loan.annualRate)||0)/12;
    const extendedPayment = Math.max(1,Math.ceil(rate > 0 ? balance*rate/(1-Math.pow(1+rate,-extendedMonths)) : balance/extendedMonths));
    return {
      key: `fate_bank_${biz.id}`,
      baseId: `fate_bank_${biz.id}`,
      maxPerLife: 1,
      category: 'money',
      title: `The Bank Calls About ${biz.name}`,
      text: `${deadNote}Your bank's business team is on the phone about the ${biz.name} loan, ${formatMoney(balance, S.country)} still owed, ${formatMoney(monthly, S.country)} a month. "${biz.name} is not covering its payments. We need a plan today, restructure the loan, or pay something now."`,
      choices: [
        {
          label: `Restructure, ${formatMoney(extendedPayment, S.country)}/mo for ${extendedMonths} months`,
          available:st=>!getBusinessLoan(st,biz)?.inCollections,
          effect: (st) => {
            const l = getBusinessLoan(st, biz);
            if (!l || l.inCollections) return {ok:false};
            l.monthlyPayment = extendedPayment;
            l.remainingMonths = extendedMonths;
            if (st.money) adjustCreditScore(st, -5);
            recordJournal(st, `Restructured the ${biz.name} loan, ${formatMoney(l.monthlyPayment, st.country)}/month for ${l.remainingMonths} months at the existing rate. The final payment is capped at the balance; the bank notes the change on your credit file.`, 'money');
          },
        },
        {
          label: `${extraPayment >= balance ? 'Clear the loan' : 'Pay extra principal'}, ${formatMoney(extraPayment, S.country)}`,
          available: (st) => !getBusinessLoan(st,biz)?.inCollections && extraPayment > 0 && (Number(st.money?.cash) || 0) >= extraPayment,
          effect: (st) => {
            const r = payExtraOnBusinessLoan(st, biz, extraPayment);
            if (r.ok) {
              if (st.money) adjustCreditScore(st, +5);
              recordJournal(st, `Paid ${formatMoney(extraPayment, st.country)} off the ${biz.name} loan principal. ${r.cleared ? 'The loan is cleared.' : 'Normal monthly payments still apply.'}`, 'money');
            }
            return r;
          },
        },
        {
          label: 'Decline a plan, keep the current payment schedule',
          effect: (st) => {
            if (st.money) adjustCreditScore(st, -3);
            shiftVitals(st, { stress: 4 });
            recordJournal(st, `Declined a new plan for the ${biz.name} loan. Nothing is paid or deferred; the current payment schedule and any existing missed payments remain.`, 'money');
          },
        },
      ],
    };
  }
  /* No loan on the books, but unpaid business debt is — the bank
     (through the same collections path the settlement uses) wants the
     arrears, not a restructure: there is nothing to restructure. */
  const canPayDebt = (Number(S.money?.cash) || 0) >= debt && debt > 0;
  return {
    key: `fate_bank_${biz.id}`,
    baseId: `fate_bank_${biz.id}`,
    maxPerLife: 1,
    category: 'money',
    title: `The Bank Calls About ${biz.name}`,
    text: `${deadNote}Your bank is on the phone about ${biz.name}: ${formatMoney(debt, biz.figuresCurrency||biz.country||S.country)} of unpaid business bills is on the books${(Number(biz.misses) || 0) > 0 ? ` after ${biz.misses} missed month${biz.misses === 1 ? '' : 's'}` : ''}. "The late payments need paying, or we start collections."`,
    choices: [
      {
        label: `Pay what is late now, ${formatMoney(debt, biz.figuresCurrency||biz.country||S.country)}`,
        available: (st) => (Number(st.money?.cash) || 0) >= Math.round(convertCurrency(Number(biz.debtLocal)||0,biz.figuresCurrency||biz.country||st.country,st.country,st.year)) && (Number(biz.debtLocal) || 0) > 0,
        effect: (st) => {
          const owed = Math.round(Number(biz.debtLocal) || 0);
          if (owed <= 0) return;
          walletMove(st, -Math.round(convertCurrency(owed,biz.figuresCurrency||biz.country||st.country,st.country,st.year)), `Cleared ${biz.name} business late payments after the bank's call`, 'bank');
          biz.debtLocal = 0;
          biz.misses = 0;
          recordJournal(st, `Cleared the ${formatMoney(owed, biz.figuresCurrency||biz.country||st.country)} of late payments on ${biz.name} after the bank's call, the account is clean again.`, 'money');
        },
      },
      {
        label: 'Ask for three months to catch up',
        effect: (st) => {
          const f = ensureFateState(biz);
          f.bankCatchUpUntil = monthIndex(st) + 3;
          shiftVitals(st, { stress: 3 });
          recordJournal(st, `Agreed a three-month catch-up window for ${biz.name}. Missed-bill closure is paused through month ${st.month + 3 > 12 ? st.month - 9 : st.month + 3}/${st.month + 3 > 12 ? st.year + 1 : st.year}. Bills and late fees still add up. Nothing is paid yet.`, 'money');
        },
      },
      {
        label: `Pay half now, ${formatMoney(Math.round(debt / 2), biz.figuresCurrency||biz.country||S.country)}, and catch up the rest in three months`,
        available: (st) => (Number(st.money?.cash) || 0) >= Math.round(convertCurrency(Math.round((Number(biz.debtLocal)||0) / 2),biz.figuresCurrency||biz.country||st.country,st.country,st.year)) && (Number(biz.debtLocal) || 0) > 0,
        effect: (st) => {
          const owed = Math.round(Number(biz.debtLocal) || 0);
          if (owed <= 0) return;
          const half = Math.round(owed / 2);
          walletMove(st, -Math.round(convertCurrency(half,biz.figuresCurrency||biz.country||st.country,st.country,st.year)), `Paid half the ${biz.name} late payments after the bank's call`, 'bank');
          biz.debtLocal = owed - half;
          const f = ensureFateState(biz);
          f.bankCatchUpUntil = monthIndex(st) + 3;
          shiftVitals(st, { stress: 2 });
          recordJournal(st, `Paid half the late payments on ${biz.name}, ${formatMoney(half, biz.figuresCurrency||biz.country||st.country)}, and agreed three months to catch up the ${formatMoney(biz.debtLocal, biz.figuresCurrency||biz.country||st.country)} still owed. Bills and late fees still add up meanwhile.`, 'money');
        },
      },
    ],
  };
}

/* ============================================================================
   FAILING — F2: the spouse reacts to the lost income.
   ========================================================================== */

function rawSpouseReactionScene(S, biz, spouse) {
  const name = personName(spouse, 'Your spouse');
  const first = name.split(' ')[0];
  const affection = Number(spouse?.rel?.affection) || 50;
  const lost = biz.lastPL && Number(biz.lastPL.net) < 0
    ? ` It lost ${formatMoney(Math.abs(biz.lastPL.net), S.country)} last month alone.`
    : '';
  const deadNote = biz.dead === true
    ? `${closedClause(biz)}, and the income it brought in is gone.`
    : `${biz.name} has lost money ${Number(biz.monthsLosing) || 0} month${(Number(biz.monthsLosing) || 0) === 1 ? '' : 's'} in a row.${lost}`;
  if (affection >= 55) {
    /* Support: a strong relationship holds — and the spouse helps cut
       costs, which is a real number on the business. */
    return {
      key: `fate_spouse_${biz.id}`,
      baseId: `fate_spouse_${biz.id}`,
      maxPerLife: 1,
      category: 'relationship',
      title: `${first} Worries About ${biz.name}`,
      text: `${deadNote} ${first} sits down with you after dinner. ${biz.dead === true ? '"So that is that. The business is gone, and the money went with it. Let us see what is left."' : '"I know this hurts. We will get through it, but we have to stop the bleeding. Let us go through the costs together and cut what we can."'}`,
      choices: biz.dead === true ? [
        {
          label: 'Sit down together and go through what is left',
          effect: (st) => {
            shiftAffection(spouse, 5);
            shiftVitals(st, { stress: -5 });
            recordJournal(st, `${first} sat down with you after ${biz.name} closed and went through what was left. It is finished, and you faced it together.`, 'relationship');
          },
        },
        {
          label: "Say you'll handle it alone",
          effect: (st) => {
            shiftAffection(spouse, -4);
            shiftVitals(st, { stress: 4 });
            recordJournal(st, `Told ${first} you would deal with the closing of ${biz.name} alone. They backed off, but the worry did not go away.`, 'relationship');
          },
        },
        {
          label: 'Make a plan together to replace the income',
          effect: (st) => {
            shiftAffection(spouse, 3);
            shiftVitals(st, { stress: -2 });
            st.fateIncomePlan = { bizId: biz.id, bizName: biz.name, year: st.year, month: st.month };
            recordJournal(st, `You and ${first} made a plan to replace the income ${biz.name} used to bring in, instead of only going over what was lost. It does not bring money in by itself; the looking still has to happen.`, 'relationship');
          },
        },
      ] : [
        {
          label: 'Cut costs together, trim the business by 5%',
          effect: (st) => {
            biz.monthlyCost = Math.max(1, Math.round((Number(biz.monthlyCost) || 0) * 0.95));
            shiftAffection(spouse, 5);
            shiftVitals(st, { stress: -5 });
            recordJournal(st, `${first} sat down with the ${biz.name} books and helped cut the monthly costs by 5%. The business is leaner, and you faced it together.`, 'relationship');
          },
        },
        {
          label: "Say you'll handle it alone",
          effect: (st) => {
            shiftAffection(spouse, -4);
            shiftVitals(st, { stress: 4 });
            recordJournal(st, `Told ${first} you would handle ${biz.name} alone. They backed off, but the worry did not go away.`, 'relationship');
          },
        },
        {
          label: 'Agree a deadline: if it still loses in three months, you close it',
          effect: (st) => {
            biz.monthlyCost = Math.max(1, Math.round((Number(biz.monthlyCost) || 0) * 0.98));
            shiftAffection(spouse, 3);
            shiftVitals(st, { stress: -2 });
            const f = ensureFateState(biz);
            f.closeDeadlineAbs = monthIndex(st) + 3;
            recordJournal(st, `You and ${first} agreed a deadline for ${biz.name}: costs trimmed by 2% now, and if it is still losing money in three months, you close it instead of feeding it.`, 'relationship');
          },
        },
      ],
    };
  }
  /* Argument: a strained relationship rows about the money. */
  return {
    key: `fate_spouse_${biz.id}`,
    baseId: `fate_spouse_${biz.id}`,
    maxPerLife: 1,
    category: 'relationship',
    title: `A Row About ${biz.name}`,
    text: `${deadNote} ${first} does not hide it any more. "We are paying for a business that does not pay us. How much longer? I need to know there is a plan, not just hope."`,
    choices: [
      {
        label: 'Apologise and make a plan together',
        effect: (st) => {
          if (biz.dead !== true) biz.monthlyCost = Math.max(1, Math.round((Number(biz.monthlyCost) || 0) * 0.97));
          shiftAffection(spouse, 6);
          shiftVitals(st, { stress: -3 });
          recordJournal(st, biz.dead === true
            ? `Apologised to ${first} about ${biz.name} and made a real plan together for what comes after it. The row ended in a plan instead of silence.`
            : `Apologised to ${first} about ${biz.name} and made a real plan together. Costs trimmed by 3%, and the row ended in a plan instead of silence.`, 'relationship');
        },
      },
      {
        label: "Row back, it's your business, not theirs",
        effect: (st) => {
          shiftAffection(spouse, -10);
          shiftVitals(st, { stress: 8, happiness: -5 });
          recordJournal(st, `Rowed with ${first} about ${biz.name} and told them it was your business, not theirs. The money is still lost, and now the evening is lost too.`, 'relationship');
        },
      },
      {
        label: 'Show them the real numbers and agree a loss limit',
        effect: (st) => {
          if (biz.dead !== true) biz.monthlyCost = Math.max(1, Math.round((Number(biz.monthlyCost) || 0) * 0.98));
          shiftAffection(spouse, 2);
          shiftVitals(st, { stress: 2 });
          const f = ensureFateState(biz);
          f.lossLimitAbs = monthIndex(st) + 3;
          recordJournal(st, biz.dead === true
            ? `You showed ${first} the real numbers behind ${biz.name} and agreed what the household can and cannot carry from here. It was a hard evening, and an honest one.`
            : `You showed ${first} the real numbers for ${biz.name}, trimmed costs by 2%, and agreed a loss limit: three more losing months and the business closes.`, 'relationship');
        },
      },
    ],
  };
}

/* ============================================================================
   FAILING — F3: a friend offers a job.
   ========================================================================== */

export function friendJobOffer(S, friend) {
  const cObj = getCountry(S.country);
  const midAnnual = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year) || 0;
  const midMonthly = Math.max(1, Math.round(midAnnual / 12));
  const currentGross = (S.career?.employed && S.career?.job) ? (Number(S.career.job.monthlyGross) || 0) : 0;
  /* A friend does not offer a pay cut: the offer beats a current job
     by 15%, or pays the country's mid salary to someone out of work. */
  const monthlyGross = currentGross > 0
    ? Math.round(currentGross * 1.15)
    : midMonthly;
  /* v2.18 W2 — FIX: a person's job lives at person.career.*
     (createPerson stores title/employer/track there); the old code
     read friend.employer / friend.jobTitle / friend.track at the top
     level, which is always undefined for a real person — so every
     live F3 offer was "Shop Assistant" at "the firm where X works"
     instead of the friend's real job. The top-level read stays as a
     fallback for hand-built records. */
  const friendEmployer = (friend && (friend.career?.employer || friend.employer)) || null;
  const friendTitle = (friend && (friend.career?.title || friend.jobTitle)) || null;
  const friendTrack = (friend && (friend.career?.track || friend.track)) || 'general';
  const employer = friendEmployer;
  const title = friendTitle
    ? `Junior ${friendTitle}`
    : 'Shop Assistant';
  return {
    employer,
    employerLabel: employer || `the firm where ${personName(friend, 'your friend')} works`,
    title,
    track: friendTrack,
    monthlyGross,
  };
}

/* The offer carries only employer/title/track/pay. The hard gate (checkJobApplication) also needs the track's degree requirement and whether THIS player meets it; without them every friend offer failed with "Requires a degree in ." and could never be taken. Same rule as the job market listing. */
function friendJobApplication(st,offer){
  const track=getMergedCareerTracks(st.year)?.[offer.track];
  const req=track?.reqDegrees||[];
  const degrees=st.education?.degrees||[];
  return {...offer,employer:offer.employer||offer.employerLabel,level:0,reqDegrees:req,qualifiedByDegree:req.length===0||req.some(d=>degrees.includes(d))};
}

function rawFriendJobScene(S, biz, friend, savedOffer=null) {
  const offer = savedOffer||friendJobOffer(S, friend);
  const fname = personName(friend, 'A friend');
  const first = fname.split(' ')[0];
  const deadNote = biz.dead === true
    ? `${closedClause(biz)}. ${first} knows it.`
    : `${biz.name} is bleeding money, and ${first} has watched it happen.`;
  return {
    key: `fate_friendjob_${biz.id}`,
    baseId: `fate_friendjob_${biz.id}`,
    maxPerLife: 1,
    category: 'career',
    title: `${first} Offers You a Job`,
    text: `${deadNote} ${first} calls: "Come and work with me at ${offer.employerLabel}, ${offer.title}, ${formatMoney(offer.monthlyGross, S.country)} a month. You still need the right certificates and permission to work. The offer stands until the end of the month."`,
    choices: [
      {
        label: `Take the job, ${offer.title}, ${formatMoney(offer.monthlyGross, S.country)}/mo`,
        available:st=>checkJobApplication(st,friendJobApplication(st,offer)).ok,
        lockReason:st=>checkJobApplication(st,friendJobApplication(st,offer)).msg||'You do not meet the requirements for this job yet.',
        effect: (st) => {
          const application=friendJobApplication(st,offer);const gate=checkJobApplication(st,application);if(!gate.ok)return {ok:false};hireIntoJob(st,application,gate.workAuth);
          shiftVitals(st, { stress: -6 });
          recordJournal(st, `Took the ${offer.title} job ${first} offered at ${offer.employerLabel} (${formatMoney(offer.monthlyGross, st.country)}/month) while ${biz.name} ${biz.dead === true ? 'is closed' : 'struggles'}, steady pay again, from next month's settlement.`, 'career');
        },
      },
      {
        label: biz.dead === true ? 'Turn it down, you keep looking on your own terms' : 'Turn it down, you stay with the business',
        effect: (st) => {
          shiftAffection(friend, 2);
          shiftVitals(st, { stress: -2 });
          recordJournal(st, biz.dead === true ? `Turned down ${first}'s job offer. ${biz.name} is finished and nothing changes there, so you keep looking on your own terms. ${first} understands, even if the money is tight.` : `Turned down ${first}'s job offer to stay with ${biz.name}. ${first} respects the loyalty, even if the money is tight.`, 'career');
        },
      },
      {
        label: `Turn it down, but ask ${first} for a reference and introductions`,
        effect: (st) => {
          shiftAffection(friend, 1);
          st.reference = { fromId: friend.id, fromName: fname, strength: Math.round(Number(friend?.rel?.respect) || 50) };
          recordJournal(st, `Turned down ${first}'s job at ${offer.employerLabel}, but asked for a reference and introductions instead. The reference will help your next job application; it does not pay this month's bills.`, 'career');
        },
      },
    ],
  };
}

/* ============================================================================
   BOOMING — B1: the spouse wants a bigger house.
   ========================================================================== */

function rawBiggerHouseScene(S, biz, spouse) {
  const name = personName(spouse, 'Your spouse');
  const first = name.split(' ')[0];
  const profit = biz.lastPL && Number(biz.lastPL.net) > 0
    ? ` Last month alone it made ${formatMoney(biz.lastPL.net, S.country)}.`
    : '';
  return {
    key: `fate_house_${biz.id}`,
    baseId: `fate_house_${biz.id}`,
    maxPerLife: 1,
    category: 'relationship',
    title: `${first} Wants a Bigger House`,
    text: `${biz.name} is doing real money now.${profit} ${first} has been looking at bigger places. More room, a better street. "We can finally afford it. Let us start looking, properly, this time."`,
    choices: [
      {
        label: 'Agree, start looking for a bigger place',
        effect: (st) => {
          shiftAffection(spouse, 8);
          shiftVitals(st, { happiness: 4 });
          /* A machine-readable flag, not just a journal line: the
             property side can read S.fateHouseHunt and know this
             household is hunting for a bigger home, for which
             business, and since when. */
          st.fateHouseHunt = { bizId: biz.id, bizName: biz.name, year: st.year, month: st.month };
          recordJournal(st, `Agreed with ${first} to start looking for a bigger house. ${biz.name} is earning enough to afford it now.`, 'relationship');
        },
      },
      {
        label: 'Not yet, the money stays in the business',
        effect: (st) => {
          shiftAffection(spouse, -4);
          shiftVitals(st, { stress: -2 });
          recordJournal(st, `Told ${first} the ${biz.name} money stays in the business for now. No bigger house yet. They understand, but they are disappointed.`, 'relationship');
        },
      },
      {
        label: 'Set a savings target and a date to look again',
        effect: (st) => {
          shiftAffection(spouse, 2);
          shiftVitals(st, { happiness: 1 });
          st.fateHousePlan = { bizId: biz.id, bizName: biz.name, year: st.year, month: st.month, reviewAbs: monthIndex(st) + 12 };
          recordJournal(st, `You and ${first} set a savings target for a bigger house and a date a year from now to look again. The ${biz.name} money keeps working meanwhile, and the plan is written down, not just promised.`, 'relationship');
        },
      },
    ],
  };
}

/* ============================================================================
   BOOMING — B2: the bank offers a bigger loan.
   ========================================================================== */

export function biggerLoanOffer(S, biz) {
  const terms0 = businessLoanTerms(S, 1, { typeId: biz.typeId });
  const capital = Math.round(Number(biz.capitalInvested) || 0);
  let amount = Math.round(capital * 0.5);
  if (terms0.maxAmount > 0) amount = Math.min(amount, terms0.maxAmount);
  if (amount <= 0) return null;
  const terms = businessLoanTerms(S, amount, { typeId: biz.typeId });
  if (creditScore(S) < terms.reqScore) return null;
  if ((S.money?.loans || []).length >= 2) return null;
  return { amount, terms };
}

function rawBiggerLoanScene(S, biz) {
  const offer = biggerLoanOffer(S, biz);
  if (!offer) return null;
  const { amount, terms } = offer;
  /* A half loan below the product minimum would fall through at
     signing, so that third is only offered when the bank would
     actually write it; otherwise the third is taking the loan and
     parking half of it in savings as a reserve. */
  const halfAmount = Math.round(amount / 2);
  const halfOk = halfAmount >= (terms.minAmount || 0);
  return {
    key: `fate_loan_${biz.id}`,
    baseId: `fate_loan_${biz.id}`,
    maxPerLife: 1,
    category: 'money',
    title: `The Bank Offers ${biz.name} a Bigger Loan`,
    text: `${biz.name} is trading well, and the bank has noticed. They offer ${formatMoney(amount, S.country)} to grow, ${terms.source}, ${formatMoney(terms.monthlyPayment, S.country)} a month for ${terms.termYears} year${terms.termYears === 1 ? '' : 's'}. The money lands in your account the moment you sign.`,
    choices: [
      {
        label: `Take it, ${formatMoney(amount, S.country)} at ${formatMoney(terms.monthlyPayment, S.country)}/mo`,
        effect: (st) => {
          const r = takeBusinessLoan(st, biz, amount);
          if (!r.ok) {
            recordJournal(st, `The bank's bigger loan for ${biz.name} fell through at signing: ${r.msg}`, 'money');
          }
          return r;
        },
      },
      {
        label: 'Turn it down, grow on your own money',
        effect: (st) => {
          recordJournal(st, `Turned down the bank's ${formatMoney(amount, st.country)} growth loan for ${biz.name}. The business grows on its own money, not borrowed money.`, 'money');
        },
      },
      halfOk ? {
        label: `Take half, ${formatMoney(halfAmount, S.country)}, and grow slower`,
        effect: (st) => {
          const r = takeBusinessLoan(st, biz, halfAmount);
          if (!r.ok) {
            recordJournal(st, `The bank's smaller growth loan for ${biz.name} fell through at signing: ${r.msg}`, 'money');
          }
          return r;
        },
      } : {
        label: `Take it, and put half, ${formatMoney(halfAmount, S.country)}, straight into savings as a reserve`,
        effect: (st) => {
          const r = takeBusinessLoan(st, biz, amount);
          if (!r.ok) {
            recordJournal(st, `The bank's bigger loan for ${biz.name} fell through at signing: ${r.msg}`, 'money');
            return r;
          }
          const reserve = Math.min(halfAmount, Math.max(0, Math.floor(st.money.cash || 0)));
          if (reserve > 0) {
            walletMove(st, -reserve, `Reserve from the ${biz.name} growth loan`, 'bank');
            moveBalance(st, 'savings', reserve, `Reserve from the ${biz.name} growth loan`, 'bank');
          }
          recordJournal(st, `Took the bank's ${formatMoney(amount, st.country)} growth loan for ${biz.name} and put ${formatMoney(reserve, st.country)} of it straight into savings as a reserve. The payments are on the full amount; the reserve is what stands behind them.`, 'money');
          return r;
        },
      },
    ],
  };
}

/* ============================================================================
   BOOMING — B3: a rival tries to copy you.
   ========================================================================== */

function rawRivalScene(S, biz) {
  return {
    key: `fate_rival_${biz.id}`,
    baseId: `fate_rival_${biz.id}`,
    maxPerLife: 1,
    category: 'business',
    title: `A Rival Copies ${biz.name}`,
    text: `A copycat has opened two streets away from ${biz.name}, same look, same prices, undercutting you by a little on everything. Your regulars have noticed, and so have you. What do you do?`,
    choices: [
      {
        label: 'Cut prices to keep your customers',
        effect: (st) => {
          biz.monthlyRev = Math.max(1, Math.round((Number(biz.monthlyRev) || 0) * 0.92));
          biz.repeatRate = clamp((Number(biz.repeatRate ?? 0.5)) + 0.03, 0, 1);
          recordJournal(st, `Cut prices at ${biz.name} to hold customers against the copycat. Sales down 8%, but more customers come back.`, 'business');
        },
      },
      {
        label: 'Hold your prices and trust your regulars to stay',
        effect: (st) => {
          biz.repeatRate = clamp((Number(biz.repeatRate ?? 0.5)) - 0.04, 0, 1);
          recordJournal(st, `Held prices at ${biz.name} while the copycat undercuts you. The profit left stays, but some regulars drift to the cheaper shop.`, 'business');
        },
      },
      {
        label: 'Spend on quality and service so you are not the same shop',
        effect: (st) => {
          biz.monthlyCost = Math.max(1, Math.round((Number(biz.monthlyCost) || 0) * 1.03));
          biz.repeatRate = clamp((Number(biz.repeatRate ?? 0.5)) + 0.05, 0, 1);
          recordJournal(st, `Spent more on quality and service at ${biz.name} instead of matching the copycat's prices. Monthly costs up 3%, and more of your regulars have a reason to come back.`, 'business');
        },
      },
    ],
  };
}

/* ============================================================================
   The monthly check.
   ========================================================================== */

export function checkBusinessFate(S) {
  const report = { fired: [], skipped: [], atRisk: [], booming: [] };
  if (!S || S.gameOver) return report;
  if ((S.player?.age ?? 0) < 18) return report;
  ensureExtendedState(S);
  migrateBusinesses(S);
  const list = businessesOf(S);
  if (!list.length) return report;

  const spouse = spouseOf(S);
  const friend = friendOf(S);

  for (const biz of list) {
    if (report.fired.length >= FATE_MAX_SCENES_PER_CALL) break;
    if (!biz) continue; /* Branches included: a branch is its own business record with its own P&L and loan, so its fate fires its own scenes, named for the branch ("Parent: City"). */
    if (firedThisMonth(S, biz)) continue;

    if (isFailingBusiness(S, biz)) {
      report.atRisk.push(biz.id);
      /* Priority: bank first (the money is urgent), then spouse,
         then the friend's job offer. One scene per business per
         month — the rest wait for next month, so the player is never
         hit with three crises at once. */
      const loan = getBusinessLoan(S, biz);
      const debt = Math.round(Number(biz.debtLocal) || 0);
      let scene = null;
      let kind = null;
      if (!fateFired(biz, 'bank') && (loan || debt > 0)) {
        scene = buildBankCallScene(S, biz);
        kind = 'bank';
      } else if (!fateFired(biz, 'spouse') && spouse) {
        scene = buildSpouseReactionScene(S, biz, spouse);
        kind = 'spouse';
      } else if (!fateFired(biz, 'friendJob') && friendWithRealJob(S)) {
        scene = buildFriendJobScene(S, biz, friendWithRealJob(S));
        kind = 'friendJob';
      }
      if (scene && kind) {
        if (queueScene(S, scene, true)) {
          markFateFired(S, biz, kind);
          report.fired.push({ kind, bizId: biz.id, bizName: biz.name, sceneKey: scene.key, title: scene.title });
        } else {
          report.skipped.push({ kind, bizId: biz.id, reason: 'queue refused (already queued, or cap)' });
        }
      } else {
        report.skipped.push({ bizId: biz.id, reason: 'no failing consequence available (no loan/debt, no spouse, no friend, or all fired)' });
      }
      continue;
    }

    if (isBoomingBusiness(S, biz)) {
      report.booming.push(biz.id);
      let scene = null;
      let kind = null;
      if (!fateFired(biz, 'house') && spouse) {
        scene = buildBiggerHouseScene(S, biz, spouse);
        kind = 'house';
      } else if (!fateFired(biz, 'loan') && biggerLoanOffer(S, biz)) {
        scene = buildBiggerLoanScene(S, biz);
        kind = 'loan';
      } else if (!fateFired(biz, 'rival')) {
        scene = buildRivalScene(S, biz);
        kind = 'rival';
      }
      if (scene && kind) {
        if (queueScene(S, scene, true)) {
          markFateFired(S, biz, kind);
          report.fired.push({ kind, bizId: biz.id, bizName: biz.name, sceneKey: scene.key, title: scene.title });
        } else {
          report.skipped.push({ kind, bizId: biz.id, reason: 'queue refused (already queued, or cap)' });
        }
      } else {
        report.skipped.push({ bizId: biz.id, reason: 'no booming consequence available (all fired)' });
      }
    }
  }
  return report;
}

function fateFingerprint(S,biz){const loan=getBusinessLoan(S,biz);return JSON.stringify({country:S.country,figuresCurrency:biz.figuresCurrency,loan:loan?{id:loan.id,balance:loan.balance,monthlyPayment:loan.monthlyPayment,remainingMonths:loan.remainingMonths,inCollections:loan.inCollections,annualRate:loan.annualRate,flatMarkup:loan.flatMarkup,missedMonths:loan.missedMonths}:null,debt:biz.debtLocal,rev:biz.monthlyRev,cost:biz.monthlyCost,repeat:biz.repeatRate,capital:biz.capitalInvested});}
function fateValid(st,q,kind){const b=businessesOf(st).find(b=>b.id===q.bizId);if(!b||st.country!==q.country||fateFingerprint(st,b)!==q.fingerprint)return false;if(q.personId&&(!st.people[q.personId]?.alive))return false;if(kind==='SpouseReaction'&&q.affection!==undefined&&(Number(st.people[q.personId]?.rel?.affection)||0)!==q.affection)return false;if(kind==='BiggerLoan'&&JSON.stringify(biggerLoanOffer(st,b))!==JSON.stringify(q.offer))return false;if(['SpouseReaction','BiggerHouse'].includes(kind)&&spouseOf(st)?.id!==q.personId)return false;return true;}
function durableFateScene(S,biz,person,kind,snapshot){
 if(!biz)return null;const q=snapshot||{kind,bizId:biz.id,bizName:biz.name,country:S.country,personId:person?.id,year:S.year,month:S.month,fingerprint:fateFingerprint(S,biz),affection:kind==='SpouseReaction'?Number(person?.rel?.affection)||0:null,offer:kind==='FriendJob'?friendJobOffer(S,person):kind==='BiggerLoan'?biggerLoanOffer(S,biz):null};
 const raw={BankCall:rawBankCallScene,SpouseReaction:rawSpouseReactionScene,FriendJob:rawFriendJobScene,BiggerHouse:rawBiggerHouseScene,BiggerLoan:rawBiggerLoanScene,Rival:rawRivalScene}[kind];
 const scene=kind==='FriendJob'?raw(S,biz,person,q.offer):raw(S,biz,person);if(!scene)return null;
 scene.businessFateSnapshot=q;
 const valid=st=>fateValid(st,q,kind);
 scene.choices=scene.choices.map(c=>({...c,available:st=>valid(st)&&(!c.available||c.available(st))&&(kind!=='FriendJob'||st.year===q.year&&st.month===q.month),effect:st=>{if(!valid(st)||c.available&&!c.available(st)||kind==='FriendJob'&&(st.year!==q.year||st.month!==q.month))return;st.career.businessFateReplies??={};const key=kind+'_'+q.bizId;if(st.career.businessFateReplies[key])return;const r=c.effect?.(st);if(r?.ok===false)return r;st.career.businessFateReplies[key]=true;return r;}}));return scene;
}
export function buildBankCallScene(S,biz,person){return durableFateScene(S,biz,person,'BankCall');}
export function buildSpouseReactionScene(S,biz,person){return durableFateScene(S,biz,person,'SpouseReaction');}
export function buildFriendJobScene(S,biz,person){return durableFateScene(S,biz,person,'FriendJob');}
export function buildBiggerHouseScene(S,biz,person){return durableFateScene(S,biz,person,'BiggerHouse');}
export function buildBiggerLoanScene(S,biz,person){return durableFateScene(S,biz,person,'BiggerLoan');}
export function buildRivalScene(S,biz,person){return durableFateScene(S,biz,person,'Rival');}
export function restoreBusinessFateScene(S,saved){
  const q=saved?.businessFateSnapshot;if(!q)return null;
  /* v654 - a saved card that no longer fits is rebuilt from the life as it is, exactly like the one on screen (reconcileFateCard),
     and dropped only when the situation itself is gone, with a line that names it. The loader's generic "put off" line is the
     fallback for everything else, so a named drop sets S.fateNamedDrop to stop it printing a second, vaguer line. */
  const biz=businessesOf(S).find(b=>b.id===q.bizId);
  const person=q.personId?S.people[q.personId]:null;
  const base=biz?durableFateScene(S,biz,person,q.kind,q):null;
  const r=reconcileFateCard(S,base||{businessFateSnapshot:q});
  if(r.scene)return r.scene;
  if(r.line){recordJournal(S,r.line,'life');S.fateNamedDrop=true;}
  else if(r.silent)S.fateNamedDrop=true;
  return null;
}

/* v652 - A FATE CARD THAT WENT STALE IS REBUILT OR NAMED, NEVER LOST SILENTLY.
   A fate card fires once per life (maxPerLife 1, markFateFired), so when its snapshot stops matching the life it must not
   just vanish. Two cases, told apart by what changed:
   - the business is still there, the person is alive, the country and the spouse are the same, and only the numbers or her
     affection moved (the monthly tick or the player's own earlier choices): the same card is rebuilt from the life as it is
     now, in the same month, so it shows true figures. It is still the one firing; nothing is marked fired again.
   - the situation itself is gone (business closed or sold, person died, player moved country, spouse changed): the card is
     dropped, and the journal line names which situation no longer applies.
   Returns {scene} to keep or replace, or {scene:null, line} to drop. */
export function reconcileFateCard(S,scene){
  const q=scene&&scene.businessFateSnapshot;if(!q)return{scene};
  const biz=businessesOf(S).find(b=>b.id===q.bizId);
  const person=q.personId?S.people[q.personId]:null;
  const first=person?String(person.firstName||'Your family member'):'';
  const name=(biz&&biz.name)||q.bizName||'the business';
  const about={BankCall:'The bank\'s call about',SpouseReaction:first+'\'s worry about',FriendJob:'The job offer at',BiggerHouse:first+'\'s idea of a bigger house because of',BiggerLoan:'The bigger loan offer for',Rival:'The rival\'s move against'}[q.kind]||'The situation with';
  const drop=why=>({scene:null,line:`${about} ${name} no longer applies: ${why}.`});
  /* A card the player already answered is finished: rebuilding it would offer the same decision twice. */
  if(S.career&&S.career.businessFateReplies&&S.career.businessFateReplies[q.kind+'_'+q.bizId])return{scene:null,silent:true};
  if(!biz)return drop('the business is gone');
  if(S.country!==q.country)return drop('you moved country');
  if(q.personId&&!(person&&person.alive))return drop(`${first||'that person'} has died`);
  if(['SpouseReaction','BiggerHouse'].includes(q.kind)&&spouseOf(S)?.id!==q.personId)return drop('your spouse is not the same person any more');
  const stale=!fateValid(S,q,q.kind)||(q.kind==='FriendJob'&&(S.year!==q.year||S.month!==q.month));
  if(!stale)return{scene};
  const fresh=durableFateScene(S,biz,person,q.kind);
  if(!fresh)return drop('nothing is left to decide');
  if(scene.urgent!==undefined)fresh.urgent=scene.urgent; /* v658: a rebuilt card keeps the urgent crossroads banner it was queued with */
  return{scene:fresh,rebuilt:true};
}
