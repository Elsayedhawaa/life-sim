import{careerHours,secondJobHoursFor,adultStudyHoursFor}from'./careerSchedule.js';
/* ============================================================================
   World Life 2.0 — Business Capacity (v2.14 §1, Worker 1)
   The hard 3-business cap is gone. The real limit is TIME and MONEY:

   - A business you run yourself costs your hours (full-time ~40h/week,
     part-time ~18h/week — the same hours the v2.11 workload system
     counts; see businessEngine.js computeWorkload, unchanged).
   - A business with a manager costs the manager's salary and runs
     WITHOUT your hours (biz.manager — the fixed contract; this file
     reads biz.manager only and never invents a second manager field).
   - A business with no manager AND no owner-hours goes UNMANAGED:
     revenue falls and staff morale falls each month it stays unmanaged;
     after 3 unmanaged months it is flagged at risk (biz.atRisk) and the
     player is told in plain words (one journal line, no new channel).

   OWNER HOURS — INTENT vs CAPACITY (read this before touching it):
   - biz.ownerManaged / biz.ownerHoursPerWeek (Worker 2's fields) are the
     INTENT: does the player mean to run this business themselves, and
     for how many hours a week. A manager quitting/fired sets
     ownerManaged = false — nobody runs it until the player takes it
     over again (takeOverBusiness) or hires a new manager.
   - This file computes the CAPACITY reality: one person can work at
     most OWNER_WEEKLY_HOURS_MAX hours a week in total (job + the
     businesses they run themselves). Hours are handed out in portfolio
     order (businesses[0] first — the oldest business gets your time
     first); a business whose full weekly hours do not fit in what is
     left gets NO owner-hours and goes unmanaged.
   - Why 70, not 50: 50 is the STRETCHED line (over 50 hrs/week you are
     strained — stress +5/month, the v2.11 penalty, unchanged). A
     part-time business next to a 48-hour job is 66 hrs/week: strained,
     but genuinely run — v2.11 §11 proves it (stress +5, performance
     -2) and the game treats a side business next to a job as a real,
     supported combination. A hard 50-hour capacity would have called
     that business unmanaged on day one. 70 = 50 normal hours + 20
     stretched hours: the point where there are simply no more hours in
     the week to give. It is a named constant — tune it, do not hard-code
     around it.
   - computeWorkload (businessEngine.js) reads the ALLOCATED hours
     from this file — one allocation walk owns the hours. The header,
     the Stretched penalty and the card all read that one number, so
     used + free always equals the week and the workload is the same
     everywhere it is shown. There is no second, intended-hours
     computation any more: what a business NEEDS but did not get is
     reported separately as uncovered hours (see
     managementCapacityInfo), never folded into the workload.

   UNMANAGED DECAY (owned by this file, called once per settled month
   from applyWorkloadMonth in businessEngine.js — the settlement already
   calls that once a month, after the P&L loop, so the P&L of month N
   uses the unmanaged state of month N-1 and the tick then advances it):
   - unmanagedMonths counts CONSECUTIVE unmanaged months, reset to 0
     the month the business is managed again (manager hired, or taken
     over with hours to spare).
   - Revenue multiplier: 1 - 0.10 per unmanaged month, floored at 0.55.
     Applied read-only in computeBusinessMonth (never a permanent cut
     to biz.monthlyRev — a managed-again business earns normally).
   - Staff morale: -6 per unmanaged month, per employee (clamped 5-100).
     Morale already moves revenue through teamMoraleFactor, so the two
     effects compound honestly.
   - atRisk: true when unmanagedMonths >= 3. One journal line, in plain
     words, the month it flips (unmanagedMonths === 3 exactly — no spam
     in months 4, 5, ...). One journal line when it recovers from atRisk.
   - CALLER CONTRACT: tick once per settled month per business. This
     file does NOT stamp months (a direct call is one month passing);
     calling it twice for the same month would count two months.

   MERGE NOTE FOR THE COORDINATOR (Worker 2 overlap — do not wire both):
   businessManager.js tickManagerMonth ALSO increments unmanagedMonths
   for any business without a manager — including owner-run ones (it
   never checks ownerManaged), and it writes its own 3-month journal
   line. If both ticks run, unmanagedMonths advances twice a month and
   owner-run businesses get flagged. ONE tick must own the counter:
   this file's (it checks manager AND owner-hours AND capacity). Gate
   or remove the unmanaged branch of tickManagerMonth at merge.
   ========================================================================== */

import { clamp } from '../core/rng.js';
import { recordJournal } from '../core/schema.js';
import { contractRuleFor } from '../data/economy.js';
import { getCountry } from '../data/countries.js';

/* Weekly hours a business needs from its owner, by mode — mirrors
   BUSINESS_FULL_TIME_HOURS / BUSINESS_PART_TIME_HOURS in
   businessEngine.js (duplicated, not imported, so this file never
   imports businessEngine and the dependency stays one-way). */
export const OWNER_FULL_TIME_HOURS = 40;
export const OWNER_PART_TIME_HOURS = 18;
/* The Stretched line (v2.11): over this many hours a week you are
   strained. Mirrors BUSINESS_STRETCHED_HOURS. */
export const OWNER_STRETCHED_HOURS = 50;
/* One person can work at most this many hours a week in total (job +
   the businesses they run themselves). 50 normal + 20 stretched. */
export const OWNER_WEEKLY_HOURS_MAX = 70;
/* Unmanaged decay rates. */
export const UNMANAGED_REVENUE_DECAY_PER_MONTH = 0.10;
export const UNMANAGED_REVENUE_FLOOR = 0.55;
export const UNMANAGED_MORALE_DROP_PER_MONTH = 6;
export const UNMANAGED_AT_RISK_MONTHS = 3;

export function hoursNeededForMode(mode) {
  return mode === 'full_time' ? OWNER_FULL_TIME_HOURS : OWNER_PART_TIME_HOURS;
}

/* v878 - THE OWNER'S HOURS ARE WRITTEN ONCE, HERE, AND BOTH THE LAUNCH ROSTER AND THE MONTH READ THEM. Parent ruling,
   7 Dec 2026 13:35: the roster owns the owner's hours and businessCatalog reads them from there; ownerMinutes is deleted
   rather than left beside it. A part-time owner contributes 18 hours of rota and a full-time one 40, and a manager-run shop
   has no owner hours at all. */
export const WEEKS_PER_MONTH_V878 = 4.345;
export function ownerRotaMinutes({ mode = 'part_time', runBy = 'self', hoursPerWeek = null } = {}) {
  if (String(runBy || 'self') === 'manager') return 0;
  /* v878 - ZERO HOURS IS AN ANSWER, NOT A MISSING VALUE. The first cut read "no hours given" and "no hours this week" as the same
     thing and fell back to the mode's hours, so an owner whose week is full of his job - ownerHoursPerWeek 0, which is what the
     game writes for him - was counted as working a full week at the shop. Only a value that was never supplied takes the mode's
     hours; a supplied 0 stays 0. */
  const supplied = hoursPerWeek !== null && hoursPerWeek !== undefined && Number.isFinite(Number(hoursPerWeek));
  const h = supplied ? Math.max(0, Number(hoursPerWeek)) : hoursNeededForMode(mode);
  return Math.max(0, Math.round(h * WEEKS_PER_MONTH_V878 * 60));
}

/* The player's job hours this week (0 when not employed). Mirrors the
   job-hours rule in computeWorkload exactly. */
export function jobHoursFor(S) {
  if (S?.career?.employed && S?.career?.job) {
    return careerHours(S);
  }
  return 0;
}

function portfolioOf(S) {
  return Array.isArray(S?.career?.businesses) ? S.career.businesses : [];
}

/* Hours the owner MEANS to give this business this week: its full
   mode hours when they run it themselves, 0 when a manager runs it
   or nobody runs it. Intended, not allocated — compare with
   ownerHoursForBusiness to find the hours a business needs but did
   not get (uncovered). */
export function ownerHoursIntended(S, biz) {
  if (!biz || typeof biz !== 'object') return 0;
  if (biz.manager) return 0;
  if (biz.ownerManaged === false) return 0;
  if (!ownerIsInThatCountry(S, biz)) return 0;
  return hoursNeededForMode(biz.mode);
}

/* v674 - THE OWNER IS IN ONE PLACE, AND THIS IS THE ONE PLACE THAT SAYS SO. v557 ruled that a business in another country gets
   none of his hours until he lives there, and normalizeBusiness has enforced it on biz.ownerHoursPerWeek ever since. The
   function the settlement actually reads, ownerHoursForBusiness, never asked the question, so his Manchester and Edinburgh
   shops each counted 18 owner hours a week while he sat in Cairo: 54 hours of himself a week, 36 of them in a country he was
   not in. That is how a branch with no staff still traded - Edinburgh's August settled 359 units and 519 GBP with an empty
   roster, because the counter was priced from 4,676 minutes of owner time (1,564 units of service cap) that could not be
   there. The same test as normalizeBusiness, read once. */
export function ownerIsInThatCountry(S, biz) {
  const there = String((biz && biz.country) || (S && S.country) || '');
  const here = String((S && (S.country || S.homeCountry)) || '');
  return !there || !here || there === here;
}

/* Hours the owner actually gives this business this week: its full
   mode hours, or 0. 0 when a manager runs it (the manager's salary is
   the cost, not your hours), 0 when nobody runs it (ownerManaged ===
   false — a manager left and the player never took it back), and 0
   when the owner's week is already full: hours are handed out in
   portfolio order against OWNER_WEEKLY_HOURS_MAX, after the job.
   A business not in the portfolio (a preview or a scratch record)
   gets its full hours — there is nothing ahead of it to compete with. */
export function ownerHoursForBusiness(S, biz) {
  if (!biz || typeof biz !== 'object') return 0;
  if (biz.manager) return 0;
  if (biz.ownerManaged === false) return 0;
  /* v674 - none of his hours in a country he is not in (see ownerIsInThatCountry). */
  if (!ownerIsInThatCountry(S, biz)) return 0;
  const need = hoursNeededForMode(biz.mode);
  const list = portfolioOf(S);
  const idx = list.findIndex(b => b === biz || (b && biz && b.id && b.id === biz.id));
  if (idx < 0) return need;
  /* Hand the hours out in portfolio order, skipping businesses that
     got nothing themselves: an earlier business that did not fit
     costs 0, so it must not eat the hours of the ones behind it. */
  let remaining = OWNER_WEEKLY_HOURS_MAX - jobHoursFor(S) - secondJobHoursFor(S) - adultStudyHoursFor(S); /* Weak30-C second job, Weak35-D part-time study: spoken for before a business is handed any */
  for (let i = 0; i < idx; i++) {
    const other = list[i];
    if (!other || other.manager || other.ownerManaged === false) continue;
    /* v777 - A SHOP IN A COUNTRY HE IS NOT IN CANNOT EAT THE HOURS HE HAS WHERE HE IS.
       The allocation skipped the country question while the allocation itself asked it, so a shop abroad consumed his week and then
       received none of it: Elsayed's Manchester and Edinburgh shops took 36 of his 70 hours in Egypt and were handed nothing, and his
       Cairo shop - which is in the country he is in - was offered zero of the remaining 34 for the 40 a full-time owner needs. The
       ledger read 52 hours free while 36 of them were silently spoken for, which is the same fault as a figure nothing charges. */
    if (!ownerIsInThatCountry(S, other)) continue;
    const needOther = hoursNeededForMode(other.mode);
    if (needOther <= remaining) remaining -= needOther;
  }
  return need <= remaining ? need : 0;
}

/* Managed = someone is actually running it: a manager, or the owner
   with hours to spare for it. Anything else is unmanaged. */
export function businessIsManaged(S, biz) {
  if (!biz || typeof biz !== 'object') return false;
  if (biz.manager) return true;
  if (biz.ownerManaged === false) return false;
  return ownerHoursForBusiness(S, biz) >= hoursNeededForMode(biz.mode);
}

/* The Ventures header numbers: hours the owner actually gives their
   businesses inside the 70-hour week, hours still free, how many
   businesses are managed vs unmanaged, and the at-risk records.
   ownerHoursUsed is ALLOCATED business hours (job hours are not in it;
   ownerHoursFree = 70 - job hours - ownerHoursUsed). workloadHours is
   the whole week the player works — job + allocated business hours —
   and ownerHoursFree = 70 - workloadHours, so the two always add to
   the week. uncoveredHours is what the businesses NEED but did not
   get (intended minus allocated), with the names in uncoveredNames —
   shown separately, never folded into the workload. atRiskList holds
   the business records themselves (read .id / .name /
   .unmanagedMonths off them). */
export function managementCapacityInfo(S) {
  const list = portfolioOf(S);
  let ownerHoursUsed = 0;
  let uncoveredHours = 0;
  const uncoveredNames = [];
  let managedCount = 0;
  let unmanagedCount = 0;
  /* v766 - THE NAMES AND THE CLAIM COUNT COME OFF THE SAME WALK. The list screen prints his week, and a count with nobody
     named sends him hunting through the cards; a count computed somewhere else could disagree with them. Both are counted
     here, beside the hours, so the line and the cards read one ledger. */
  const unmanagedNames = [];
  let claimingCount = 0;
  const atRiskList = [];
  for (const biz of list) {
    if (!biz || typeof biz !== 'object') continue;
    /* v766 - A CLOSED BUSINESS IS NOT A BUSINESS WITH NOBODY RUNNING IT. His save carries two closed records, and the walk
       counted both as unmanaged: the list's week line named two shops that no longer exist. A dead record draws no hours and
       needs no manager, so it is not counted here at all. */
    if (biz.dead) continue;
    const allocated = ownerHoursForBusiness(S, biz);
    ownerHoursUsed += allocated;
    if (allocated > 0) claimingCount += 1;
    const uncovered = ownerHoursIntended(S, biz) - allocated;
    if (uncovered > 0) {
      uncoveredHours += uncovered;
      uncoveredNames.push(biz.name);
    }
    /* v2.20 merge — the header counts match the CARDS: a branch renders
       only as a row inside its parent's card (I1), never as a card of
       its own, so branches are not counted here as managed or
       unmanaged. A branch's need still shows: its hours land in
       uncoveredHours/uncoveredNames above, and its row says who runs
       it (businessBranches.js reads the same allocated figure). */
    if (!biz.isBranch) {
      if (businessIsManaged(S, biz)) managedCount += 1;
      else { unmanagedCount += 1; if (biz.name) unmanagedNames.push(biz.name); }
    }
    if (biz.atRisk) atRiskList.push(biz);
  }
  const jobHours = jobHoursFor(S);
  const secondJobHours = secondJobHoursFor(S); /* Weak30-C: counted once, here, so the stretched line and the free hours read the same week */
  const studyHours = adultStudyHoursFor(S); /* Weak35-D: evening/open study and adult courses join the same week and stretched line */
  const workloadHours = jobHours + secondJobHours + studyHours + ownerHoursUsed;
  const ownerHoursFree = Math.max(0, OWNER_WEEKLY_HOURS_MAX - workloadHours);
  return { ownerHoursUsed, ownerHoursFree, jobHours, secondJobHours, studyHours, workloadHours, uncoveredHours, uncoveredNames, managedCount, unmanagedCount, unmanagedNames, claimingCount, atRiskList };
}

/* Revenue multiplier for the business's current unmanaged state:
   1 while managed, then -10% per unmanaged month, floored at 0.55.
   Read-only — computeBusinessMonth applies it; the tick advances the
   counter. Never a permanent cut to biz.monthlyRev. */
export function unmanagedRevenueMult(biz) {
  /* CUT: revenue no longer slides while a business has no manager. The slide was a punishment with no decision in it:
     the player could only watch a number fall. A business with nobody running it still says so on its row, and the
     manager is still the thing that runs it. */
  return 1;
}

/* One month of unmanaged decay, applied to one business. Returns
   { revenueMult, moraleDelta, flagged }:
   - revenueMult: the multiplier computeBusinessMonth should use for
     this business from next month (1 while managed).
   - moraleDelta: the morale change applied per employee this month
     (-6 while unmanaged, 0 when managed or with no staff).
   - flagged: true only in the month the business BECOMES at risk
     (unmanagedMonths hits 3) — the month the player is told.
   Managed again: unmanagedMonths resets to 0, atRisk clears, and a
   business recovering from atRisk gets one plain-words journal line. */
export function applyUnmanagedDecay(S, biz) {
  /* CUT: no monthly decay, no morale drop and no at-risk flag. The counters are kept and cleared, so a save that carries
     them loads clean and nothing on a card reads a number that no longer moves. */
  if (!biz || typeof biz !== 'object') return { revenueMult: 1, moraleDelta: 0, flagged: false };
  biz.unmanagedMonths = 0;
  biz.atRisk = false;
  biz.unmanagedSince = null;
  return { revenueMult: 1, moraleDelta: 0, flagged: false };
}

/* v808 - AN UNMANAGED SHOP CARRIES THE DECISION, AND ONLY THE DECISION THAT IS TRUE FOR IT. Parent ruling, 6 Dec 2026: the slide
   stays cut - "a slide he can only watch is a punishment with no decision in it" - and the card must not answer with "nothing is
   being charged for it today", which is true and useless. But the two cases are not the same case, and the first draft of this
   line said they were: it told him a manager would take the hours off his week "for another shop" on a shop ABROAD, where his
   hours were never there to take. His hours do not cross a border - the same sentence said so two clauses earlier - so on a shop
   abroad a manager frees nothing and the only lever is the people he pays. On a shop AT HOME the manager claim is true and is
   kept. Two of his four shops are the abroad case: Manchester and Edinburgh, both unmanaged because he is in Egypt.
   The line speaks only about a business that is unmanaged and not closed, and it says what the shop runs on: the people he
   hired, or nobody at all. */
export function unmanagedCardLine(S, biz) {
  if (!biz || typeof biz !== 'object' || biz.dead) return { speaks: false, sentence: '' };
  if (businessIsManaged(S, biz)) return { speaks: false, sentence: '' };
  const staff = Array.isArray(biz.staff) ? biz.staff.filter(w => w && w.role) : [];
  const heads = staff.length;
  const needHours = hoursNeededForMode(biz.mode);
  const abroad = !ownerIsInThatCountry(S, biz);
  /* v809 - EVERY BRANCH IS A SENTENCE A SHOP OWNER CAN READ OFF A PHONE. The first version ended the at-home no-team branch on
     "or your own hours would", an auxiliary with nothing after it, at the end of a block: on the page it read as a sentence that
     got cut off. So each branch now finishes the verb and names who does it - hire somebody behind the counter, put a manager
     in, work the hours yourself - and the label "Unmanaged: no manager here" is gone, because the line above the block already
     says "No manager" and the chip says it a third time. A fact stated once, in the branch where it decides something. */
  const runsOn = heads > 0
    ? `It runs on the ${heads === 1 ? 'person' : heads + ' people'} you hired.`
    : 'It has nobody behind the counter, so it serves no customer.';
  if (abroad) {
    /* THE HONEST ABROAD SENTENCE: nothing of his is there to free, so a manager is not sold on freed hours - and on a staffed
       shop the note says nothing about a manager at all. The paragraph above it has just named his takings, his payroll and his
       biggest cost, so an instruction to go and hire reads as advice about the smaller of his two costs, on a shop where a
       manager frees no hours. It ends on the fact that decides the case: his hours do not cross a border, and the shop runs on
       the people he hired. An empty shop still needs a way out, and that one names the hire first, because a counter hand is
       cheaper than a manager and also puts a person on the floor. */
    const decision = heads > 0
      ? ''
      : 'The way out is to hire somebody behind the counter, or close it.';
    return {
      speaks: true, heads, hoursNeeded: needHours, abroad,
      sentence: `Your own hours cannot reach this shop, because they do not cross a border. ${runsOn}${decision ? ' ' + decision : ''}`
    };
  }
  const decision = heads > 0
    ? `Running it yourself would take the ${needHours} hours a week it needs, or a manager would cover those hours and leave your week free for another shop.`
    : `The way out is to hire somebody behind the counter, or work the ${needHours} hours a week yourself.`;
  return {
    speaks: true, heads, hoursNeeded: needHours, abroad,
    sentence: `None of your hours are on it. ${runsOn} ${decision}`
  };
}

/* The monthly business tick: one month of decay for every business in
   the portfolio. Called once per settled month from applyWorkloadMonth
   (businessEngine.js). Returns a summary for the caller. */
export function tickBusinessCapacityMonth(S) {
  const list = [...portfolioOf(S)];
  const out = { ticked: 0, managed: 0, unmanaged: 0, newlyAtRisk: [] };
  for (const biz of list) {
    if (!biz || typeof biz !== 'object') continue;
    const r = applyUnmanagedDecay(S, biz);
    out.ticked += 1;
    if (businessIsManaged(S, biz)) out.managed += 1;
    else out.unmanaged += 1;
    if (r.flagged) out.newlyAtRisk.push(biz.name);
  }
  return out;
}
