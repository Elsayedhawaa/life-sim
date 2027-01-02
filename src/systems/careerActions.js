import { egyptHouseholdFor } from '../data/economy.js';
import { leaveQuote, startFamilyLeave, onFamilyLeave } from './parentalLeave.js';
import { onSabbatical } from './workPatterns.js'; /* Weak30-C */
import{careerHours,partTimeJob,firmYearsService}from'./careerSchedule.js';
/* ============================================================================
   World Life 2.0 — Career actions (v2.8 §3)
   Everything the player DOES inside a job: pace, stepping up, training,
   asking for more, transfers, leave, promotion, people at work, security,
   and the yearly review. Every action states its cost and consequence
   BEFORE the player takes it (the preview helpers at the bottom are what
   the Career tab prints under each button) and every consequence lands in
   the game's real systems: the ledger, the People-tab relationship records,
   the licence records the Education tab shows, the visa system, and the
   single vacation balance in src/data/economy.js.
   One-directional imports only: this file reads careerEducationEngine,
   visaMigrationEngine and completeLifeSystems, none of which import it.
   ========================================================================== */

import { payRatio } from './payShape.js';
import { recordJobEnd, recordPromotion } from './deedRecords.js';
import { rand, randInt, chance, clamp } from '../core/rng.js';
import { recordJournal, recordJournalCapped, walletMove, queueScene, ensureExtendedState } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import {
  eraUsdCost,
  computeMonthlyNetPay,
  computeOvertimePay,
  overtimeRuleFor,
  vacationEntitlementDays,
  vacationRuleFor,
  noticeAndSeveranceFor,
  contractRuleFor,
  statutoryWeekFor
} from '../data/economy.js';
import {
  getMergedCareerTracks,
  registerPromotionEligibility,
  registerSeniorRungActions,
  getRequiredForeignBoardForJob,
  getJobContract,
  jobEmploymentFraction,
  requestRaiseOrPromotion,
  resignCurrentJob,
  settleWageArrears,
  shiftFor,
  weeklyHoursForTrack
} from './careerEducationEngine.js';
import { applyDirectSkilledVisa, sponsoredJobEndedGrace } from './visaMigrationEngine.js';
import { rememberDeed, spawnManager } from './soulEngine.js';
import { sitExamOrLicensingBoard } from './completeLifeSystems.js';
import { licenceById, licenceLabel, licenceLock, licenceFeeLocal, licenceRenewalFeeLocal, licenceRenewalLapsed, licencesForTrackHere, recordLicenceEarned, recognitionState, recognitionPapersFeeLocal } from './professionalLicences.js';
import { standingStatus } from './professionalStanding.js';
import { recordDismissalCase } from './workplaceRights.js';
import { contractTypeOf, contractSeveranceScale, settleContractLeaving } from './workContracts.js'; /* Weak36-C */

/* ------------------------------------------------------------------ */
/* Job action state — lazy, so saves made before v2.8 keep working.   */
/* ------------------------------------------------------------------ */

export function ensureJobActionState(S) {
  const job = S?.career?.job;
  if (!job) return null;
  /* Weak26-E old-save shape: a string action state threw on the
     life and work tabs, which read it through here; it is no
     action state, so it is rebuilt like a missing one. */
  if (!job.actionState || typeof job.actionState !== 'object'
      || Array.isArray(job.actionState)) {
    const title = String(job.title || '');
    const regulated = /pilot|doctor|physician|surgeon|nurse|dentist/i.test(title) ||
      ['medicine', 'nursing', 'aviation'].includes(job.track);
    job.actionState = {
      warnings: 0,
      lowPerfMonths: 0,
      performancePlan: false,
      steppedUp: [],       // { kind, label, year, month }
      leaveLog: [],        // { kind, days, approved, reason, year, month }
      reviewLastYear: null,
      licence: {
        medicalDueYear: regulated ? (job.startYear || S.year) + 1 : null,
        simDueYear: (/pilot|first officer/i.test(title) || (job.track === 'aviation' && /^(senior )?captain$/i.test(title.trim()))) ? (job.startYear || S.year) + 1 : null,
        lapsed: false,
        lapsedNoted: false
      },
      training: [],        // { kind, label, year, cost }
      noticeServing: null, // { untilTurn, months }
      promotion: null,     // { rungTitle, stage, appliedYear }
      reference: null,     // { fromId, fromName, strength }
      lastAskYear: {}      // kind -> year
    };
  }
  if (!job.actionState.licence || typeof job.actionState.licence !== 'object'
      || Array.isArray(job.actionState.licence)) {
    job.actionState.licence = { medicalDueYear: null, simDueYear: null, lapsed: false, lapsedNoted: false };
  }
  /* Weak26-E: a string leave log threw on the work tab, which maps
     it; the log and its sibling lists are lists or they are empty. */
  for (const key of ['leaveLog', 'steppedUp', 'training'])
    if (!Array.isArray(job.actionState[key])) job.actionState[key] = [];
  if (!job.actionState.lastAskYear || typeof job.actionState.lastAskYear !== 'object'
      || Array.isArray(job.actionState.lastAskYear)) job.actionState.lastAskYear = {};
  return job.actionState;
}

export function yearsService(S) {
  const job = S?.career?.job;
  if (!job) return 0;
  return firmYearsService(job);
}

export function bossOf(S) {
  const job = S?.career?.job;
  if (!job || !job.bossId) return null;
  const boss = S.people[job.bossId];
  /* A dead or retired manager rates nobody. Played lives kept getting
     the annual review from a boss the NPC tick had retired at 70,
     because the job still pointed at them decades later. */
  return boss?.alive && boss.career?.title !== 'Retired' && !boss.career?.retiredYear ? boss : null;
}

/* Boss succession: when the manager on the job record dies, retires, or
   passes 72 with the yearly tick yet to record it, the employer puts a
   new manager in. The old boss stays in People as a former manager;
   the review, warnings and people options read the successor. */
export function ensureBossSuccession(S) {
  const job = S?.career?.job;
  if (!S?.career?.employed || !job || !job.bossId) return null;
  const old = S.people[job.bossId];
  /* Managers also move on: nobody manages the same person for thirty
     years. Twelve years in post and the employer rotates them, which
     is also what stops one name signing every annual review. */
  if (job.bossSinceYear == null) job.bossSinceYear = S.year;
  const rotated = !!(old?.alive && old.career?.title !== 'Retired' && !old.career?.retiredYear && (old.age || 0) < 72 && S.year - job.bossSinceYear >= 12);
  if (old?.alive && old.career?.title !== 'Retired' && !old.career?.retiredYear && (old.age || 0) < 72 && !rotated) return null;
  const boss = spawnManager(S, job.employer, job.track, job.monthlyGross || 0);
  const tenure = S.year - job.bossSinceYear;
  job.bossId = boss.id;
  job.bossSinceYear = S.year;
  if (old?.alive) old.relationLabel = `Former manager at ${job.employer}`;
  recordJournal(S, !old
    ? `${boss.fullName} is your manager now at ${job.employer}.`
    : !old.alive
      ? `After ${old.fullName}'s death, ${boss.fullName} took over as your manager at ${job.employer}.`
      : rotated
        ? `${old.fullName} moved to another team after ${tenure} years as your manager, and ${boss.fullName} is your manager now at ${job.employer}.`
        : `${old.fullName} retired, and ${boss.fullName} is your manager now at ${job.employer}.`, 'career');
  return boss;
}

export function colleaguesOf(S) {
  return (S.relations.colleagueIds || [])
    .map(id => S.people[id])
    .filter(p => p && p.alive && p.role === 'colleague' && p.career?.title !== 'Retired' && !p.career?.retiredYear); /* a retired colleague is not at work any more */
}

function bossScore(S) {
  const job = S.career.job;
  const boss = bossOf(S);
  const bossRespect = boss ? boss.rel.respect : 60;
  return { boss, bossRespect, score: job.performance * 0.6 + bossRespect * 0.4 };
}

/* ------------------------------------------------------------------ */
/* Vacation — the ONE balance. Every reader uses this helper.         */
/* ------------------------------------------------------------------ */

/* The leave balance lives in ONE place: job.leave = { annualDays,
   usedDays, year, extraDays }, owned by getJobContract (W1 §2b). This
   helper only READS it — nothing in §3 stores leave anywhere else. */
export function vacationBalance(S) {
  const job = S?.career?.job;
  if (!job) return { entitlement: 0, used: 0, left: 0, extra: 0, rule: null };
  const contract = getJobContract(S);
  const leave = (contract && contract.leave) || job.leave || { annualDays: vacationEntitlementDays(S.country, yearsService(S)), usedDays: 0, extraDays: 0 };
  return {
    entitlement: leave.annualDays,
    used: leave.usedDays,
    left: Math.max(0, leave.annualDays - leave.usedDays),
    extra: leave.extraDays || 0,
    rule: vacationRuleFor(S.country)
  };
}

/* ------------------------------------------------------------------ */
/* 1. Work pace — real hours, real pay, real stress/health.            */
/* ------------------------------------------------------------------ */

export const WORK_MODES = {
  normal: { label: 'Balanced pace', hoursPerWeek: 40, stressPerMonth: 0, healthPerMonth: 0, perfPerMonth: 0.4 },
  hard: { label: 'Work hard', hoursPerWeek: 50, stressPerMonth: 2, healthPerMonth: -1, perfPerMonth: 1.2 },
  overtime: { label: 'Overtime', hoursPerWeek: 60, stressPerMonth: 3, healthPerMonth: -1, perfPerMonth: 1.5 },
  coast: { label: 'Coast', hoursPerWeek: 32, stressPerMonth: -2, healthPerMonth: 1, perfPerMonth: -1.2 }
};

export function overtimePreview(S) {
  const job = S.career.job;
  if (!job) return null;
  const otGross = computeOvertimePay(job, S.country);
  const netWith = computeMonthlyNetPay(job.monthlyGross + otGross, S.country, S.year, true, egyptHouseholdFor(S)).net;
  const netWithout = computeMonthlyNetPay(job.monthlyGross, S.country, S.year, true, egyptHouseholdFor(S)).net;
  const rule = overtimeRuleFor(S.country);
  return {
    otGross,
    netExtra: Math.round(netWith - netWithout),
    mult: rule.mult,
    source: rule.source,
    note: rule.note
  };
}

export function workModePreview(S) {
  const job = S.career.job;
  if (!job) return [];
  const ot = overtimePreview(S);
  const fmt = (m) => {
    const pay = m === 'overtime'
      ? `Pay +${formatMoney(ot.otGross, S.country)}/mo gross (+${formatMoney(ot.netExtra, S.country)} net, ${ot.mult}× overtime${ot.source === 'modelled' ? ', typical rate' : ''})`
      : m === 'hard'
      ? 'Pay unchanged (salaried, the extra hours are unpaid)'
      : 'Pay unchanged';
    const stress = WORK_MODES[m].stressPerMonth > 0 ? `Stress +${WORK_MODES[m].stressPerMonth}/mo`
      : WORK_MODES[m].stressPerMonth < 0 ? `Stress ${WORK_MODES[m].stressPerMonth}/mo` : 'Stress unchanged';
    const health = WORK_MODES[m].healthPerMonth > 0 ? 'Health +1/mo'
      : WORK_MODES[m].healthPerMonth < 0 ? 'Health −1/mo' : 'Health unchanged';
    const perf = WORK_MODES[m].perfPerMonth > 0 ? `Performance +${WORK_MODES[m].perfPerMonth}/mo`
      : WORK_MODES[m].perfPerMonth < 0 ? `Performance ${WORK_MODES[m].perfPerMonth}/mo` : 'Performance +0.4/mo';
    const boss = m === 'hard' ? 'Your manager notices the extra effort (+respect).'
      : m === 'coast' ? 'Your manager notices you easing off (−respect).'
      : m === 'overtime' ? 'Your manager sees the extra hours (+respect).' : 'Your manager sees steady work.';
    return `${careerHours(S,m)}h/week · ${pay} · ${stress} · ${health} · ${perf} · ${boss}`;
  };
  return Object.keys(WORK_MODES).filter(m=>!partTimeJob(job)||!['hard','overtime'].includes(m)).map(m => ({ mode: m, label: WORK_MODES[m].label, preview: fmt(m) }));
}

export function setWorkMode(S, mode) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  if (!WORK_MODES[mode]) return { ok: false, msg: 'Unknown work pace.' };
  if(partTimeJob(S.career.job)&&['hard','overtime'].includes(mode))return{ok:false,msg:'This part-time contract is capped at20h/week. Change contract before adding full-time hours.'};
  const st = ensureJobActionState(S);
  if (mode === 'overtime' && st.licence.lapsed) {
    return { ok: false, msg: 'Your licence check is overdue. Renew it before taking overtime shifts (see Train & Licences).' };
  }
  S.career.job.workMode = mode;
  recordJournal(S, `Switched to ${WORK_MODES[mode].label.toLowerCase()} at ${S.career.job.employer} (${careerHours(S,mode)}h/week).`, 'career');
  return { ok: true, msg: `${WORK_MODES[mode].label}: ${careerHours(S,mode)}h/week.` };
}

/* ------------------------------------------------------------------ */
/* 2. Take on work — recorded, and the manager remembers.             */
/* ------------------------------------------------------------------ */

export const TAKE_ON_WORK = {
  hard_assignment: {
    label: 'Volunteer for the hard assignment',
    preview: 'Risk: 1-in-4 it goes wrong (−3 performance, +5 stress). Reward: +4 performance, +5 manager respect, and your manager remembers you stepped up.'
  },
  project: {
    label: 'Take on a project',
    preview: 'Reward: +3 performance, +3 manager respect. Cost: +4 stress this month. Recorded on your file.'
  },
  mentor: {
    label: 'Mentor a junior colleague',
    preview: 'Reward: +1 performance, +3 manager respect, and the junior thinks well of you. Cost: +2 stress.'
  },
  cover_shift: {
    label: 'Cover a colleague’s shift',
    preview: 'Reward: +2 performance, and the colleague owes you one (+8 trust). Cost: +3 stress, −1 health.'
  }
};

export function takeOnWork(S, kind) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const def = TAKE_ON_WORK[kind];
  if (!def) return { ok: false, msg: 'Unknown assignment.' };
  const job = S.career.job;
  const st = ensureJobActionState(S);
  /* Mentoring or covering needs a person on the record: no colleague, no
     reward for helping nobody. Checked before the cooldown is spent. */
  const junior = kind === 'mentor' ? colleaguesOf(S).filter(c => c.age < S.player.age).sort((a, b) => a.age - b.age)[0] : null;
  if (kind === 'mentor' && !junior) return { ok: false, msg: 'No junior colleague is on record at this employer to mentor.' };
  const coverFor = kind === 'cover_shift' ? colleaguesOf(S)[0] : null;
  if (kind === 'cover_shift' && !coverFor) return { ok: false, msg: 'No colleague is on record at this employer whose shift you could cover.' };
  const cdKey = `takeon_${kind}`;
  if (S.cooldowns[cdKey] && S.turn < S.cooldowns[cdKey]) {
    return { ok: false, msg: 'You only just did that, give it a few months before volunteering again.' };
  }
  S.cooldowns[cdKey] = S.turn + 3;
  const boss = bossOf(S);

  if (kind === 'hard_assignment') {
    const failed = chance(S, 0.25);
    if (failed) {
      job.performance = clamp(job.performance - 3, 0, 100);
      S.player.vitals.stress = clamp(S.player.vitals.stress + 5);
      st.steppedUp.push({ kind, label: def.label + ' (went wrong)', year: S.year, month: S.month });
      if (boss) rememberDeed(S, boss, 'stepped_up_failed', 'You volunteered for the hard assignment and it went wrong.', { respect: -2, resentment: 2 });
      recordJournal(S, `Volunteered for the hardest assignment at ${job.employer}, and it went wrong. Your manager saw you try, and saw it fail.`, 'career');
      return { ok: true, msg: 'The hard assignment went wrong, performance −3, stress +5. Your manager remembers you tried.' };
    }
    job.performance = clamp(job.performance + 4, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
    /* v2.15 W2 — the team sees who steps up: teamwork moves with the
       real work, not just the headline performance. */
    if (job.performanceParts) job.performanceParts.teamwork = clamp(job.performanceParts.teamwork + 1, 0, 100);
    st.steppedUp.push({ kind, label: def.label, year: S.year, month: S.month });
    if (boss) rememberDeed(S, boss, 'stepped_up', 'You volunteered for the hard assignment and delivered.', { respect: 5, affection: 2 });
    recordJournal(S, `Volunteered for the hardest assignment at ${job.employer} and delivered. ${boss ? boss.firstName : 'Your manager'} noticed.`, 'career');
    return { ok: true, msg: 'Delivered the hard assignment, performance +4, manager respect +5.' };
  }
  if (kind === 'project') {
    job.performance = clamp(job.performance + 3, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 4);
    /* v2.15 W2 — the team sees who steps up. */
    if (job.performanceParts) job.performanceParts.teamwork = clamp(job.performanceParts.teamwork + 1, 0, 100);
    st.steppedUp.push({ kind, label: def.label, year: S.year, month: S.month });
    if (boss) rememberDeed(S, boss, 'stepped_up', 'You took on a project without being asked.', { respect: 3 });
    recordJournal(S, `Took on a project at ${job.employer} without being asked.`, 'career');
    return { ok: true, msg: 'Project taken on, performance +3, manager respect +3, stress +4.' };
  }
  if (kind === 'mentor') {
    job.performance = clamp(job.performance + 1, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
    /* v2.15 W2 — mentoring a junior is the fastest way the team warms to you. */
    if (job.performanceParts) job.performanceParts.teamwork = clamp(job.performanceParts.teamwork + 2, 0, 100);
    st.steppedUp.push({ kind, label: def.label, year: S.year, month: S.month });
    if (junior) rememberDeed(S, junior, 'mentored', 'You mentored them when they were struggling.', { affection: 6, respect: 4, trust: 4 });
    if (boss) rememberDeed(S, boss, 'stepped_up', 'You mentored a junior colleague.', { respect: 3 });
    recordJournal(S, `Started mentoring a junior colleague at ${job.employer}.`, 'career');
    return { ok: true, msg: 'Mentoring a junior, performance +1, manager respect +3, stress +2.' };
  }
  /* cover_shift */
  job.performance = clamp(job.performance + 2, 0, 100);
  S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
  S.player.vitals.health = clamp(S.player.vitals.health - 1);
  /* v2.15 W2 — covering a shift is the fastest way the team warms to you. */
  if (job.performanceParts) job.performanceParts.teamwork = clamp(job.performanceParts.teamwork + 2, 0, 100);
  st.steppedUp.push({ kind, label: def.label, year: S.year, month: S.month });
  const colleague = coverFor;
  if (colleague) rememberDeed(S, colleague, 'covered_shift', 'You covered their shift when they needed it.', { affection: 5, trust: 8 });
  recordJournal(S, `Covered a colleague’s shift at ${job.employer}.`, 'career');
  return { ok: true, msg: 'Shift covered, performance +2, colleague trust +8, stress +3.' };
}

/* ------------------------------------------------------------------ */
/* 3. Train & qualify — the SAME licences the Education tab shows.    */
/*    Licence renewals are recorded on the licence id itself, so the   */
/*    Education tab and the Career tab can never disagree. An overdue  */
/*    medical / simulator check blocks promotion and overtime, plainly.*/
/* ------------------------------------------------------------------ */

function licenceRenewals(S) {
  if (!S.credentials) S.credentials = { licenses: [], languageCerts: [] };
  if (!S.credentials.licenceRenewals) S.credentials.licenceRenewals = {};
  return S.credentials.licenceRenewals;
}

export function licenceStatus(S) {
  const job = S?.career?.job;
  if (!job) return { required: null, held: false, lapsed: false, medicalDue: null, simDue: null };
  const st = ensureJobActionState(S);
  const track = (getMergedCareerTracks(S.year)[job.track] || {});
  /* NOTE: getRequiredForeignBoardForJob returns the MISSING board, or null
     when nothing is missing — so a non-null return means "not held". */
  const required = getRequiredForeignBoardForJob(S, job.track, track.reqDegrees || []);
  const renewalLapsed = licencesForTrackHere(S, track.reqDegrees || [])
    .some(l => (S.credentials.licenses || []).includes(l.id) && licenceRenewalLapsed(S, l));
  const medicalOverdue = st.licence.medicalDueYear != null && st.licence.medicalDueYear < S.year;
  const simOverdue = st.licence.simDueYear != null && st.licence.simDueYear < S.year;
  return {
    required,
    held: !required,
    lapsed: renewalLapsed || medicalOverdue || simOverdue,
    medicalDue: st.licence.medicalDueYear,
    simDue: st.licence.simDueYear,
    medicalOverdue,
    simOverdue,
    renewalLapsed
  };
}

export function trainOptions(S) {
  const job = S?.career?.job;
  if (!job) return [];
  const opts = [];
  const courseFee = Math.round(eraUsdCost(400, S.country, S.year));
  opts.push({
    kind: 'course', id: null,
    label: 'Short professional course',
    preview: `Costs ${formatMoney(courseFee, S.country)} and a month of evenings. One course per month. +3 performance, +2 manager respect. Counts toward your next rung.`
  });
  const track = (getMergedCareerTracks(S.year)[job.track] || {});
  /* Every licence for work in this country on this track, era-named.
     A held licence with no renewal (Approbation, ECFMG) offers no
     invented renewal; a held licence with one offers it when due. */
  for (const cert of licencesForTrackHere(S, track.reqDegrees || [])) {
    const label = licenceLabel(cert, S);
    const held = (S.credentials.licenses || []).includes(cert.id);
    if (held) {
      if (!cert.renewalYears) continue;
      const rec = licenceRenewals(S)[cert.id];
      const renewFee = licenceRenewalFeeLocal(cert, S);
      opts.push({
        kind: 'certification', id: cert.id,
        label: `Renew ${label}`,
        preview: `You hold this licence${rec ? ` (current until ${rec.validUntilYear})` : ''}. Renewal costs ${formatMoney(renewFee, S.country)} and keeps it current for ${cert.renewalYears} year${cert.renewalYears === 1 ? '' : 's'}.`
      });
    } else {
      const recog = recognitionState(S, cert);
      const fee = recog.needed && recog.stage === 'none' ? recognitionPapersFeeLocal(S, cert) : licenceFeeLocal(cert, S);
      const lock = licenceLock(S, cert) || (recog.stage !== 'none' ? recog.lock : null);
      opts.push({
        kind: 'certification', id: cert.id,
        label: recog.needed && recog.stage === 'none' ? `Start papers check: ${label}` : `Sit ${label}`,
        preview: lock || (recog.needed
          ? `${recog.lock} Papers check costs ${formatMoney(fee, S.country)}.`
          : `Costs ${formatMoney(fee, S.country)} to sit. This is the same licence the Education tab shows.`)
      });
    }
  }
  const ls = licenceStatus(S);
  if (ls.medicalDue != null) {
    const fee = Math.round(eraUsdCost(150, S.country, S.year));
    opts.push({
      kind: 'medical', id: null,
      label: 'Annual fitness medical check',
      preview: `Costs ${formatMoney(fee, S.country)}. Your fitness check is due ${ls.medicalOverdue ? 'NOW, it is overdue, and promotion and overtime are blocked until you renew it' : `in ${ls.medicalDue}`}. Renewing keeps you cleared to practise for another year.`
    });
  }
  if (ls.simDue != null) {
    const fee = Math.round(eraUsdCost(600, S.country, S.year));
    opts.push({
      kind: 'sim', id: null,
      label: 'Simulator proficiency session',
      preview: `Costs ${formatMoney(fee, S.country)}. Your simulator check is due ${ls.simOverdue ? 'NOW, it is overdue, and promotion and overtime are blocked until you renew it' : `in ${ls.simDue}`}. Renewing keeps you cleared to fly for another year.`
    });
  }
  return opts.map(o=>({...o,locked:trainingLock(S,o.kind,o.id)}));
}

export function trainingLock(S,kind,id=null){
 const st=ensureJobActionState(S);if(!st)return 'No job.';
 if(kind==='course'&&(st.training||[]).some(t=>t.kind==='course'&&t.year===S.year&&t.month===S.month))return 'One short course per month.';
 if(kind==='medical'&&st.licence.medicalDueYear>S.year)return 'Fitness check current until '+st.licence.medicalDueYear+'.';
 if(kind==='sim'&&st.licence.simDueYear>S.year)return 'Simulator check current until '+st.licence.simDueYear+'.';
 if(kind==='certification'&&id){const cert=licenceById(id);if(!cert)return 'Licence not found.';const track=(getMergedCareerTracks(S.year)[S.career.job.track]||{});if(!licencesForTrackHere(S,track.reqDegrees||[]).some(l=>l.id===id))return licenceLabel(cert,S)+' is not a licence for work in this country. Sit it on the Education tab.';if(S.credentials.licenses.includes(id)){if(!cert.renewalYears)return 'You already hold '+licenceLabel(cert,S)+'. It does not need renewal.';const rec=licenceRenewals(S)[id];if(rec&&rec.validUntilYear>S.year)return 'Licence current until '+rec.validUntilYear+'.';}else{const lock=licenceLock(S,cert);if(lock)return lock;const recog=recognitionState(S,cert);if(recog.needed&&recog.stage!=='none'&&recog.lock)return recog.lock;}}
 return null;
}

export function trainQualify(S, kind, licId = null) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const job = S.career.job;
  const st = ensureJobActionState(S);
  const boss = bossOf(S);

  const lock=trainingLock(S,kind,licId);if(lock)return {ok:false,msg:lock};
  if (kind === 'course') {
    const fee = Math.round(eraUsdCost(400, S.country, S.year));
    if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the course fee.` };
    walletMove(S, -fee, 'Professional short course', 'career');
    job.performance = clamp(job.performance + 3, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
    st.training.push({ kind, label: 'Short professional course', year: S.year, month:S.month, cost: fee });
    if (boss) rememberDeed(S, boss, 'stepped_up', 'You paid for a professional course in your own time.', { respect: 2 });
    recordJournal(S, `Completed a short professional course (${formatMoney(fee, S.country)}). New skills for the next rung.`, 'career');
    return { ok: true, msg: 'Course completed, performance +3, manager respect +2.' };
  }

  if (kind === 'certification' && licId) {
    const cert = licenceById(licId);
    if (!cert) return { ok: false, msg: 'Licence not found.' };
    const label = licenceLabel(cert, S);
    if ((S.credentials.licenses || []).includes(licId)) {
      /* Renewal of a licence already held — same id, same record,
         for the period that licence actually runs. */
      if (!cert.renewalYears) return { ok: false, msg: `You already hold ${label}. It does not need renewal.` };
      const fee = licenceRenewalFeeLocal(cert, S);
      if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the renewal fee.` };
      walletMove(S, -fee, `${label} renewal`, 'career');
      licenceRenewals(S)[licId] = { lastRenewedYear: S.year, validUntilYear: S.year + cert.renewalYears };
      st.training.push({ kind, label: `Renewed ${label}`, year: S.year, cost: fee });
      recordJournal(S, `Renewed ${label} (${formatMoney(fee, S.country)}), current until ${S.year + cert.renewalYears}.`, 'career');
      return { ok: true, msg: `${label} renewed until ${S.year + cert.renewalYears}.` };
    }
    /* First sitting — the real licence, same as the Education tab. */
    const fee = licenceFeeLocal(cert, S);
    const res = sitExamOrLicensingBoard(S, 'board', licId);
    if (res.ok) {
      recordLicenceEarned(S, cert);
      st.training.push({ kind, label: res.stage === 'licensed' ? `Passed ${label}` : `${label}: ${res.stage}`, year: S.year, cost: res.feePaid ?? fee });
    }
    return res;
  }

  if (kind === 'medical') {
    const ls = licenceStatus(S);
    if (ls.medicalDue == null) return { ok: false, msg: 'Your role has no annual fitness medical check.' };
    const fee = Math.round(eraUsdCost(150, S.country, S.year));
    if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the medical check.` };
    walletMove(S, -fee, 'Annual fitness medical check', 'career');
    st.licence.medicalDueYear = S.year + 1;
    st.licence.lapsed = false;
    st.training.push({ kind, label: 'Annual fitness medical check', year: S.year, cost: fee });
    recordJournal(S, `Passed the annual fitness medical check (${formatMoney(fee, S.country)}), cleared to practise until ${S.year + 1}.`, 'career');
    return { ok: true, msg: `Medical check passed, cleared until ${S.year + 1}.` };
  }

  if (kind === 'sim') {
    const ls = licenceStatus(S);
    if (ls.simDue == null) return { ok: false, msg: 'Your role has no simulator check.' };
    const fee = Math.round(eraUsdCost(600, S.country, S.year));
    if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the simulator session.` };
    walletMove(S, -fee, 'Simulator proficiency session', 'career');
    st.licence.simDueYear = S.year + 1;
    st.licence.lapsed = false;
    job.performance = clamp(job.performance + 2, 0, 100);
    st.training.push({ kind, label: 'Simulator proficiency session', year: S.year, cost: fee });
    recordJournal(S, `Passed the simulator proficiency session (${formatMoney(fee, S.country)}), cleared to fly until ${S.year + 1}.`, 'career');
    return { ok: true, msg: `Simulator check passed, cleared to fly until ${S.year + 1}.` };
  }

  return { ok: false, msg: 'Unknown training.' };
}

/* ------------------------------------------------------------------ */
/* 4. Ask for more — raise, shift, vacation days, bonus. A refusal    */
/*    always names the reason.                                         */
/* ------------------------------------------------------------------ */

/* Weak13-A helpers: the ask previews and the charges read these, so a
   quote can never promise what the job record does not hold.
   - A better shift only exists on a roster with nights, evenings or
     weekends; an office-hours job has nothing to improve, and a
     granted daytime roster is stored on the job (getJobContract
     prints it) instead of evaporating after the journal line.
   - Negotiated extra vacation days carry into later years (the
     contract rollover keeps them) and stop at five extra days in
     total (modelled), so asking every year cannot stack a month off.
   - A bonus is pay, so tax and deductions come out of it through the
     same net-pay maths as overtime; the quote names gross and net. */
export const EXTRA_VACATION_CAP = 5;
function baseShiftWords(S) {
  const job = S.career.job;
  const industry = getMergedCareerTracks(S.year)[job.track]?.industry || 'general';
  return shiftFor(job.track, industry, Number(job.weeklyHours) || weeklyHoursForTrack(job.track, statutoryWeekFor(S.country)));
}
export function shiftAskLock(S) {
  const job = S?.career?.job;
  if (!job) return 'You are not currently employed.';
  if (job.daytimeShift) return 'You already have mostly daytime shifts, agreed with your manager. There is no better shift to ask for.';
  const base = baseShiftWords(S);
  if (!/night|evening|weekend|rotating|rostered|shift work/i.test(base)) {
    return `Your shift is already daytime (${base.charAt(0).toLowerCase() + base.slice(1)}). There are no nights to ask away.`;
  }
  return null;
}
export function bonusQuote(S) {
  const job = S.career.job;
  const gross = Math.round(job.monthlyGross * 0.5);
  const net = Math.round(
    computeMonthlyNetPay(job.monthlyGross + gross, S.country, S.year, true, egyptHouseholdFor(S)).net
    - computeMonthlyNetPay(job.monthlyGross, S.country, S.year, true, egyptHouseholdFor(S)).net);
  return { gross, net };
}
export function sickLeaveQuote(S) {
  const job = S.career.job;
  const st = ensureJobActionState(S);
  const allowance = contractRuleFor(S.country).sickDaysPaid || 0;
  const used = st && st.sickPaidYear === S.year ? (st.sickPaidDaysUsed || 0) : 0;
  const paidDays = Math.min(3, Math.max(0, allowance - used));
  const unpaidDays = 3 - paidDays;
  const net = computeMonthlyNetPay(job.monthlyGross, S.country, S.year, true, egyptHouseholdFor(S)).net;
  return { allowance, used, left: Math.max(0, allowance - used), paidDays, unpaidDays, deduction: Math.round((net / 30) * unpaidDays) };
}

export const ASK_KINDS = {
  shift: {
    label: 'Ask for a better shift',
    preview: 'Mostly daytime shifts instead of nights and weekends: −3 stress, +3 happiness if they agree, and the new roster stays on your contract. Needs your manager to rate you (performance + respect).'
  },
  vacation: {
    label: 'Ask for extra vacation days',
    preview: 'Up to 3 more paid days off a year, added to your real balance every year, five extra days at most (modelled). Needs a good year behind you. Your manager can say no.'
  },
  bonus: {
    label: 'Ask for a bonus',
    preview: 'A one-off bonus of half a month’s gross pay if they agree, taxed like pay. Needs strong performance and a manager who rates you. And the company has to be able to afford it.'
  }
};

export function askForMore(S, kind) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  if (kind === 'raise') return requestRaiseOrPromotion(S);
  const def = ASK_KINDS[kind];
  if (!def) return { ok: false, msg: 'Unknown request.' };
  const job = S.career.job;
  const st = ensureJobActionState(S);
  /* A locked ask is not an ask: it does not spend this year's chance. */
  if (kind === 'shift') { const lock = shiftAskLock(S); if (lock) return { ok: false, msg: lock }; }
  if (kind === 'vacation' && (getJobContract(S)?.leave?.extraDays || 0) >= EXTRA_VACATION_CAP) {
    return { ok: false, msg: `You already have ${EXTRA_VACATION_CAP} extra vacation days a year, the most this contract carries (modelled).` };
  }
  if (st.lastAskYear[kind] === S.year) {
    return { ok: false, msg: 'You already asked about that this year. Asking again now would only annoy your manager.' };
  }
  st.lastAskYear[kind] = S.year;
  const { boss, bossRespect, score } = bossScore(S);
  const bossName = boss ? boss.firstName : 'Management';

  const refuseReason = () => {
    if (job.performance < 60) return `your performance is ${Math.round(job.performance)}%. They want it higher before they agree to anything extra`;
    if (bossRespect < 55) return `${bossName} does not rate you highly enough yet (their respect for you is ${Math.round(bossRespect)}%)`;
    return 'the company is tight on money this year, so nothing extra is being approved';
  };

  if (kind === 'shift') {
    if (score >= 60 && chance(S, 0.45 + score / 200)) {
      job.daytimeShift = true;
      S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 3);
      if (boss) rememberDeed(S, boss, 'ask_granted', 'You asked for a better shift and they arranged it.', { affection: 3 });
      recordJournal(S, `${bossName} moved you onto mostly daytime shifts at ${job.employer}. The new roster is on your contract.`, 'career');
      return { ok: true, msg: 'Mostly daytime shifts agreed and put on your contract, stress −3, happiness +3.' };
    }
    recordJournal(S, `Asked ${bossName} for a better shift, refused, because ${refuseReason()}.`, 'career');
    return { ok: false, msg: `Shift request refused, ${refuseReason()}.` };
  }
  if (kind === 'vacation') {
    if (score >= 62 && chance(S, 0.4 + score / 200)) {
      /* Extra days live on the ONE balance: job.leave.extraDays, and
         annualDays is raised with them (getJobContract preserves them). */
      const contract = getJobContract(S);
      const leave = (contract && contract.leave) || job.leave;
      const granted = leave ? Math.min(3, EXTRA_VACATION_CAP - (leave.extraDays || 0)) : 0;
      if (leave && granted > 0) {
        leave.extraDays = (leave.extraDays || 0) + granted;
        leave.annualDays += granted;
      }
      if (boss) rememberDeed(S, boss, 'ask_granted', 'You asked for extra vacation days and they agreed.', { affection: 3 });
      recordJournal(S, `${bossName} added ${granted} extra vacation day${granted === 1 ? '' : 's'} to your yearly balance at ${job.employer}. You now have ${leave.extraDays} extra day${leave.extraDays === 1 ? '' : 's'} a year, and they stay in later years.`, 'career');
      return { ok: true, msg: `${granted} extra vacation day${granted === 1 ? '' : 's'} added. You now have ${leave.extraDays} extra day${leave.extraDays === 1 ? '' : 's'} a year, every year.` };
    }
    recordJournal(S, `Asked ${bossName} for extra vacation days, refused, because ${refuseReason()}.`, 'career');
    return { ok: false, msg: `Extra vacation days refused, ${refuseReason()}.` };
  }
  /* bonus */
  if (score >= 75 && chance(S, 0.35 + score / 220)) {
    const { gross, net } = bonusQuote(S);
    walletMove(S, net, `Performance bonus, ${job.employer}`, 'career');
    if (boss) rememberDeed(S, boss, 'ask_granted', 'You asked for a bonus and they paid one.', { affection: 4, respect: 2 });
    recordJournal(S, `${bossName} approved a ${formatMoney(gross, S.country)} gross bonus at ${job.employer}. After tax and deductions, ${formatMoney(net, S.country)} reached your account.`, 'career');
    return { ok: true, msg: `Bonus approved: ${formatMoney(gross, S.country)} gross, ${formatMoney(net, S.country)} after tax and deductions, paid into your account.` };
  }
  recordJournal(S, `Asked ${bossName} for a bonus, refused, because ${refuseReason()}.`, 'career');
  return { ok: false, msg: `Bonus refused, ${refuseReason()}.` };
}

/* ------------------------------------------------------------------ */
/* 5. Move inside the company — a REAL transfer through the visa and  */
/*    move systems, not a label change.                                */
/* ------------------------------------------------------------------ */

export const TRANSFER_DESTINATIONS = ['gbr', 'usa', 'deu', 'can', 'aus', 'sau', 'uae'];

export function requestTransfer(S) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const queued=queueScene(S,buildCareerMobilityScene(S));
  if (!queued) return { ok: false, msg: 'A transfer conversation is already open.' };
  return { ok: true, msg: 'Transfer request opened, pick a destination.' };
}

export function buildCareerMobilityScene(S,snapshot){
 const job=S.career.job;if(!job||!S.career.employed)return null;
 const q=snapshot||{employer:job.employer,title:job.title,track:job.track,country:S.country,year:S.year};
 const valid=st=>st.career.employed&&st.career.job?.employer===q.employer&&st.career.job?.title===q.title&&st.career.job?.track===q.track&&st.country===q.country;
 if(!valid(S))return null;
 return{key:'transfer_'+q.year,baseId:'job_transfer',category:'career',careerMobilitySnapshot:q,title:'Look for work abroad with a visa sponsor',text:'A new-employer search, not an internal transfer from '+q.employer+'. Visa rules, fees and moving checks apply. A match may mean moving your family and sorting out any business.',choices:TRANSFER_DESTINATIONS.filter(d=>d!==q.country).map(d=>({label:getCountry(d).name+' · search',available:valid,effect:st=>{if(valid(st))doTransfer(st,d);}})).concat([{label:'Stay where I am',effect:st=>recordJournal(st,'Kept the current job and location.','career')}])};
}
export function restoreCareerMobilityScene(S,saved){return saved?.careerMobilitySnapshot?buildCareerMobilityScene(S,saved.careerMobilitySnapshot):null;}

function doTransfer(S, destCountry) {
  const job = S.career.job;
  if (!job) return;
  const oldCountry = S.country;
  const destName = getCountry(destCountry).name;
  const spouseId = (S.relations.spouseIds || [])[0];
  const spouse = spouseId ? S.people[spouseId] : null;
  if (spouse && spouse.alive && spouse.rel.affection < 45) {
    recordJournal(S, `You asked ${spouse.firstName} about moving the family to ${destName} for a transfer. They refused. “I am not leaving my life here.” The transfer is off until your marriage is stronger.`, 'career');
    return;
  }
  const children = (S.relations.childIds || []).map(id => S.people[id]).filter(p => p && p.alive);
  const res = applyDirectSkilledVisa(S, destCountry);
  if (!res.ok) {
    recordJournal(S, `Your transfer to ${destName} fell through: ${res.msg}`, 'career');
    return;
  }
  if(res.pending){recordJournal(S,`Your sponsored-work application for ${destName} is in. The decision takes weeks, and the family has not moved yet.`,'career');return;}
  if(res.deferred){recordJournal(S,'Sponsored-work match awaits the separate business and relocation decision. No completed move is claimed.','career');return;}
  /* The visa system moved the household. The spouse's old job does not
     survive the move — that is a real consequence, on their own record. */
  if (spouse && spouse.alive && spouse.career && spouse.career.employer) {
    const oldJob = `${spouse.career.title} at ${spouse.career.employer}`;
    spouse.career.title = 'Seeking Work';
    spouse.career.employer = null;
    spouse.career.monthlyIncomeNative = 0;
    recordJournal(S, `${spouse.firstName} left ${oldJob} in ${countryNameInSentence(oldCountry)} for the move to ${destName}. They will need to find work there.`, 'career');
  }
  if (children.length) {
    recordJournal(S, `The children (${children.map(c => c.firstName).join(', ')}) will need new schools in ${destName}.`, 'career');
  }
  recordJournal(S, `Moved to ${destName} through a new sponsored role. Review Passport and household records for the new status.`, 'career');
}

/* ------------------------------------------------------------------ */
/* 6. Take leave — vacation from the REAL balance, with approval.     */
/* ------------------------------------------------------------------ */

export const LEAVE_KINDS = {
  vacation5: { kind: 'vacation', days: 5, label: 'Take 5 days’ vacation' },
  vacation10: { kind: 'vacation', days: 10, label: 'Take 10 days’ vacation' },
  sick: { kind: 'sick', days: 3, label: 'Take sick leave (3 days)' },
  parental: { kind: 'parental', days: 30, label: 'Take family leave for a new child' },
  unpaid: { kind: 'unpaid', days: 5, label: 'Take unpaid leave (5 days)' }
};

export function leavePreview(S) {
  const bal = vacationBalance(S);
  const net = S.career.job ? computeMonthlyNetPay(S.career.job.monthlyGross, S.country, S.year, true, egyptHouseholdFor(S)).net : 0;
  const dailyNet = Math.round(net / 30);
  return {
    balance: bal,
    vacation5: `Needs your manager’s approval. Approved: ${bal.left} → ${Math.max(0, bal.left - 5)} days left, stress −5, happiness +5. Refused: nothing spent, but your manager remembers you asked.`,
    vacation10: `Needs your manager’s approval and ${bal.left >= 10 ? 'you have the days' : 'you do NOT have 10 days left. It will be refused'}. Approved: stress −10, happiness +10.`,
    sick: (() => { const q = sickLeaveQuote(S); return q.allowance <= 0
      ? `No paid sick days by law here, so 3 days are unpaid: ${formatMoney(q.deduction, S.country)} less pay. Once per month, no vacation days spent. Performance −1 (you were away), stress −4, health +2.`
      : q.unpaidDays > 0
        ? `${q.paidDays} paid sick day${q.paidDays === 1 ? '' : 's'} left of ${q.allowance} a year, so ${q.unpaidDays} of these 3 days ${q.unpaidDays === 1 ? 'is' : 'are'} unpaid: ${formatMoney(q.deduction, S.country)} less pay. Once per month, no vacation days spent. Performance −1 (you were away), stress −4, health +2.`
        : `Paid from your sick days: ${q.left} of ${q.allowance} paid sick days left this year, and this uses 3. Once per month, no vacation days spent. Performance −1 (you were away), stress −4, health +2.`; })(),
    parental: (() => { const q = ['maternity', 'paternity', 'parental', 'adoption'].map(k => leaveQuote(S, k)).find(x => x.ok);
      return q ? q.line + ' Performance −2, happiness +4.'
        : 'Family leave opens with a baby on the way, a birth, an adoption or a foster placement in the last 12 months (modelled).'; })(),
    unpaid: `One 5-day block per month with no pay, about ${aboutMoney(dailyNet * 5, S.country)} less. Performance −2, stress −3. Your manager can say no.`
  };
}

export function requestLeave(S, kindKey) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const def = LEAVE_KINDS[kindKey];
  if (!def) return { ok: false, msg: 'Unknown leave.' };
  const job = S.career.job;
  const st = ensureJobActionState(S);
  const period=S.year*12+S.month;
  if(def.kind==='sick'&&st.sickLeavePeriod===period)return {ok:false,msg:'You already took the sick-leave allowance this month.'};
  if(def.kind==='unpaid'&&st.unpaidLeavePeriod===period)return {ok:false,msg:'You already took this unpaid-leave block this month.'};
  if(def.kind!=='parental'&&onFamilyLeave(S))return {ok:false,msg:'You are on family leave. Sick, vacation and unpaid leave do not run on top of it, and leave pay never doubles with sick pay (modelled).'};
  if(onSabbatical(S))return {ok:false,msg:'You are on a sabbatical. Sick, vacation, unpaid and family leave do not run on top of it (modelled). Come back from the break first.'};
  const { boss, bossRespect, score } = bossScore(S);
  const bossName = boss ? boss.firstName : 'Management';
  const log = (approved, reason) => {
    st.leaveLog.unshift({ kind: def.kind, days: def.days, approved, reason, year: S.year, month: S.month });
    if (st.leaveLog.length > 24) st.leaveLog.length = 24;
  };

  if (def.kind === 'vacation') {
    const bal = vacationBalance(S);
    if (bal.left < def.days) {
      log(false, `Only ${bal.left} of ${bal.entitlement} vacation days left this year.`);
      return { ok: false, msg: `You only have ${bal.left} of your ${bal.entitlement} vacation days left this year, not enough for ${def.days} days.` };
    }
    if (score < 55 || !chance(S, 0.5 + score / 200)) {
      const reason = score < 55
        ? 'your performance is low and the team cannot spare you right now'
        : 'the team is short-staffed this month';
      log(false, `Manager refused: ${reason}.`);
      if (boss) rememberDeed(S, boss, 'leave_refused', 'You asked for vacation and they said no.', { resentment: 2 });
      recordJournal(S, `Asked ${bossName} for ${def.days} days’ vacation, refused, because ${reason}. The days stay in your balance.`, 'career');
      return { ok: false, msg: `Vacation refused, ${reason}. No days spent.` };
    }
    /* Spend from the ONE balance: job.leave.usedDays. */
    const contract = getJobContract(S);
    if (contract && contract.leave) contract.leave.usedDays += def.days;
    else if (job.leave) job.leave.usedDays += def.days;
    S.player.vitals.stress = clamp(S.player.vitals.stress - def.days);
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + def.days);
    log(true, `Approved by ${bossName}.`);
    recordJournal(S, `${bossName} approved ${def.days} days’ vacation, ${bal.left - def.days} of your ${bal.entitlement} days left this year.`, 'career');
    return { ok: true, msg: `${def.days} days’ vacation approved, ${bal.left - def.days} days left this year.` };
  }

  if (def.kind === 'sick') {
    /* Weak13-A: sick pay follows the country's own contract rule, the
       same figure the contract card prints. Where no paid sick days
       exist by law (USA, Japan) the days are unpaid, and where the
       year's paid days run out the rest is unpaid, at the quoted
       deduction. */
    const q = sickLeaveQuote(S);
    st.sickLeavePeriod = period;
    st.sickPaidYear = S.year;
    st.sickPaidDaysUsed = q.used + q.paidDays;
    if (q.deduction > 0) walletMove(S, -q.deduction, `Unpaid sick leave, ${q.unpaidDays} day${q.unpaidDays === 1 ? '' : 's'} without pay`, 'career');
    job.performance = clamp(job.performance - 1, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress - 4);
    S.player.vitals.health = clamp(S.player.vitals.health + 2);
    log(true, q.unpaidDays > 0 ? `${q.paidDays} paid, ${q.unpaidDays} unpaid sick days.` : 'Paid sick leave.');
    recordJournal(S, q.unpaidDays > 0
      ? `Took 3 days’ sick leave to recover: ${q.paidDays} paid, ${q.unpaidDays} unpaid (${formatMoney(q.deduction, S.country)} less pay).`
      : `Took 3 days’ paid sick leave to recover. ${q.left - q.paidDays} paid sick days are left this year.`, 'career');
    return { ok: true, msg: q.unpaidDays > 0
      ? `Sick leave taken: ${q.paidDays} paid, ${q.unpaidDays} unpaid (${formatMoney(q.deduction, S.country)} less pay), stress −4, health +2, performance −1.`
      : `Sick leave approved (paid), stress −4, health +2, performance −1. ${q.left - q.paidDays} paid sick days left this year.` };
  }

  if (def.kind === 'parental') {
    /* Weak26-A: one owner. The country and era table in
       parentalLeave.js decides months, pay and protection; this
       button starts the first leave open to this parent. */
    const kind = ['maternity', 'paternity', 'parental', 'adoption']
      .find(k => leaveQuote(S, k).ok);
    if (!kind) {
      const why = leaveQuote(S, S.player.gender === 'f' ? 'maternity' : 'paternity');
      return { ok: false, msg: why.block };
    }
    const started = startFamilyLeave(S, kind);
    if (started.ok) log(true, started.msg);
    return started;
  }

  /* unpaid */
  if (score < 50 || !chance(S, 0.55 + score / 220)) {
    const reason = score < 50 ? 'your performance is too low for time off without pay' : 'your manager needs you in the office this month';
    log(false, `Manager refused: ${reason}.`);
    recordJournal(S, `Asked ${bossName} for 5 days’ unpaid leave, refused, because ${reason}.`, 'career');
    return { ok: false, msg: `Unpaid leave refused, ${reason}.` };
  }
  st.unpaidLeavePeriod=period;
  const net = computeMonthlyNetPay(job.monthlyGross, S.country, S.year, true, egyptHouseholdFor(S)).net;
  const deduction = Math.round((net / 30) * def.days);
  walletMove(S, -deduction, `Unpaid leave, ${def.days} days without pay`, 'career');
  job.performance = clamp(job.performance - 2, 0, 100);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
  log(true, `Unpaid: ${formatMoney(deduction, S.country)} deducted.`);
  recordJournal(S, `Took ${def.days} days’ unpaid leave (${formatMoney(deduction, S.country)} less this month).`, 'career');
  return { ok: true, msg: `Unpaid leave approved, ${formatMoney(deduction, S.country)} less this month, stress −3.` };
}

/* ------------------------------------------------------------------ */
/* 7. Promotion — apply → interview scene → offer / rejection with a   */
/*    real reason. A player who does not qualify sees what is missing. */
/* ------------------------------------------------------------------ */

export function promotionEligibility(S) {
  const job = S?.career?.job;
  if (!job) return { nextRung: null, missing: ['You are not currently employed.'], eligible: false };
  const track = getMergedCareerTracks(S.year)[job.track];
  const nextRung = track?.rungs?.[job.level + 1] || null;
  if (!nextRung) return { nextRung: null, missing: ['You are already at the top rung of this track.'], eligible: false };
  const missing = [];
  const trackExp = S.career.trackExperience[job.track] || 0;
  if (trackExp < nextRung.minExp) missing.push(`needs ${nextRung.minExp} years’ experience in this track. You have ${trackExp}`);
  if ((job.monthsInRole || 0) < 6) missing.push(`needs at least 6 months in your current role. You have ${job.monthsInRole || 0}`);
  /* Weak18-B: the gate reads the number the player is shown. A raw
     71.6 prints as 72% everywhere, so "needs 72%, yours is 72%" and a
     refusal was the game contradicting itself. Rounded 72 passes. */
  if (Math.round(job.performance) < 72) missing.push(`needs performance of 72%, yours is ${Math.round(job.performance)}%`);
  const ls = licenceStatus(S);
  if (ls.required && !ls.held) missing.push(`needs ${ls.required.label}, you do not hold it (see Train & Licences)`);
  if (ls.lapsed) missing.push('your licence check is overdue. Renew it under Train & Licences');
  /* Weak26-B: grace, suspension and struck-off all block promotion;
     the standing card under Train & Licences is the road back. */
  const standing = standingStatus(S);
  if (standing && standing.status === 'grace')
    missing.push(`your ${standing.label} licence has lapsed and is in its grace period. Renew it under Licence & malpractice cover`);
  else if (standing && standing.status === 'suspended')
    missing.push(`your ${standing.label} licence is suspended by ${standing.regulator}. You cannot be promoted until it is renewed`);
  else if (standing && standing.status === 'struck_off')
    missing.push(`you are struck off the ${standing.label} register until ${standing.struckUntilWords}. Restoration comes before any promotion`);
  const st = ensureJobActionState(S);
  if (st.warnings >= 2) missing.push('you are on a performance plan after warnings, clear it first');
  /* Weak18-B: a freeze names its unfreeze date here, where the player
     decides whether to apply — not only after an interview. A pay
     freeze blocks promotion exactly as the yearly review already
     blocked it, and a grade freeze from a lost interview holds for
     that cycle, so re-applying the same month cannot re-roll it. */
  const payFrozenUntil = Number(job.payFrozenUntilYear) || 0;
  if (payFrozenUntil >= S.year) {
    missing.push(`promotions and raises are frozen through ${payFrozenUntil}. You can apply again in ${payFrozenUntil + 1}`);
  } else if (st.promotion?.stage === 'frozen' && (Number(st.promotion.frozenUntilYear) || 0) >= S.year
      && st.promotion.employer === job.employer && st.promotion.track === job.track) {
    const until = Number(st.promotion.frozenUntilYear);
    missing.push(`promotions above your grade are frozen through ${until}. They reopen in ${until + 1}, apply again then`);
  }
  return { nextRung, missing, eligible: missing.length === 0 };
}

registerPromotionEligibility(promotionEligibility);

/* Slice C: tenure and skills count in the promotion room, from the
   records themselves — years at the firm (monthsAtFirm, else months in
   role) up to +12, and the average practised work skill above 60 up to
   +10. One helper; decidePromotion and promotionScoreParts both read it,
   so the dashboard and the panel can never disagree. */
export function promotionTenureSkillBonus(S) {
  const job = S?.career?.job;
  if (!job) return { tenureBonus: 0, skillBonus: 0, yearsAtFirm: 0, avgSkill: null };
  const months = Number(job.monthsAtFirm ?? job.monthsInRole) || 0;
  const yearsAtFirm = Math.floor(months / 12);
  const tenureBonus = Math.min(12, yearsAtFirm * 2);
  const skills = Object.values(S.career.workSkills || {}).map(r => Number(r?.level)).filter(Number.isFinite);
  const avgSkill = skills.length ? skills.reduce((a, b) => a + b, 0) / skills.length : null;
  const skillBonus = avgSkill == null ? 0 : Math.max(0, Math.min(10, Math.round((avgSkill - 60) / 4)));
  return { tenureBonus, skillBonus, yearsAtFirm, avgSkill: avgSkill == null ? null : Math.round(avgSkill) };
}

/* Two-lives Slice C (2026-12-18): stepping up counts when it is recent.
   The old sum multiplied every stepped-up entry in a whole career by 3,
   so a long record swamped the panel while a newly eligible performer
   could not reach the bar at all. The last 24 months count, capped at
   +15, and the dashboard and the decision read this one helper. */
export function recentSteppedUp(S, st = null) {
  const state = st || ensureJobActionState(S);
  const now = (Number(S?.year) || 0) * 12 + (Number(S?.month) || 0);
  const recent = (state?.steppedUp || []).filter(x => {
    const at = (Number(x?.year) || 0) * 12 + (Number(x?.month) || 0);
    return at > 0 && now - at < 24 && now >= at;
  });
  return { count: recent.length, bonus: Math.min(15, recent.length * 3) };
}

/* Weak-area slice B: visible achievements are promotion evidence too.
   A completed piece of work already counts as stepped-up (+3, capped);
   a visible win on the record (S.career.workAchievements, the same list
   headhunters read) adds +2 each over the last 24 months, capped at +10,
   so the panel reads pieces delivered AND wins other people saw. One
   helper; decidePromotion and promotionScoreParts both read it. */
export function recentAchievements(S) {
  const now = (Number(S?.year) || 0) * 12 + (Number(S?.month) || 0);
  const recent = (S?.career?.workAchievements || []).filter(a => {
    const at = (Number(a?.year) || 0) * 12 + (Number(a?.month) || 0);
    return at > 0 && now - at < 24 && now >= at;
  });
  return { count: recent.length, bonus: Math.min(10, recent.length * 2) };
}

/* The evidence behind the performance number, with the maths: quality
   45%, attendance 15%, teamwork 15%, manager's view 25% — the weights
   tickCareerMonthly moves performance toward. The dashboard and the
   interview print this sum; performance itself is the record as it has
   moved month by month, so the two can differ by a point or two. */
export function promotionEvidenceParts(S) {
  const job = S?.career?.job;
  const parts = job?.performanceParts || {};
  const quality = Math.round(Number(parts.quality ?? job?.performance ?? 65));
  const attendance = Math.round(Number(parts.attendance ?? job?.performance ?? 65));
  const teamwork = Math.round(Number(parts.teamwork ?? 60));
  const managerView = Math.round(Number(parts.managerView ?? 60));
  const evidence = Math.round(quality * 0.45 + attendance * 0.15 + teamwork * 0.15 + managerView * 0.25);
  return { quality, attendance, teamwork, managerView, evidence };
}

/* A mentor or rival from a previous firm does not sit on this panel.
   Mirrors liveMentor/liveRival in careerMarket.js, which cannot be
   imported here without a cycle. */
function atThisFirm(S, personId) {
  const job = S?.career?.job;
  const person = personId && S.people?.[personId];
  if (!job || !person?.alive) return false;
  if (person.career?.employer) return person.career.employer === job.employer;
  return (S.relations?.colleagueIds || []).includes(personId);
}
function buildPromotionInterviewScene(S, nextRung) {
  const job = S.career.job;
  const boss = bossOf(S);
  const bossName = boss ? boss.fullName : 'your manager';
  const track = getMergedCareerTracks(S.year)[job.track];
  const currentRung = track?.rungs?.[job.level];
  const st = ensureJobActionState(S);
  return {
    key: `promotion_${nextRung.title}_${S.year}`,
    baseId: 'promotion_interview',
    /* Slice C: a promotion interview is a career process the player
       schedules, like the yearly review. Without recurring, the anti-spam
       caps dropped every application after the third in a life and the
       refusal lied ("Another scene is waiting") — the Senior ceiling. */
    recurring: true,
    title: `Promotion interview, ${nextRung.title}`,
    category: 'career',
    text: `${bossName} sits you down about the ${nextRung.title} opening. “We have one seat and three names on the list. Yours is on it, but I need to hear why it should be you.” Your performance is ${Math.round(job.performance)}% (quality ${promotionEvidenceParts(S).quality}% at 45%, attendance ${promotionEvidenceParts(S).attendance}% at 15%, teamwork ${promotionEvidenceParts(S).teamwork}% at 15%, manager's view ${promotionEvidenceParts(S).managerView}% at 25%), you stepped up ${recentSteppedUp(S, st).count} time${recentSteppedUp(S, st).count === 1 ? '' : 's'} and put ${recentAchievements(S).count} visible win${recentAchievements(S).count === 1 ? '' : 's'} on the record in the last two years, your practised skills average ${promotionTenureSkillBonus(S).avgSkill ?? 'unrecorded'}%, you have ${promotionTenureSkillBonus(S).yearsAtFirm} year${promotionTenureSkillBonus(S).yearsAtFirm === 1 ? '' : 's'} at the firm, and ${boss ? `${boss.firstName}’s respect for you is ${Math.round(boss.rel.respect)}%` : 'management is watching'}. What do you say?`,
    choices: [
      {
        label: 'Talk through the numbers, what you delivered this year',
        effect: (stt) => decidePromotion(stt, 'numbers')
      },
      {
        label: 'Ask what the role really needs, and listen',
        effect: (stt) => {
          const j = stt.career.job;
          if (!j) return;
          j.performance = clamp(j.performance + 1, 0, 100);
          const ast = ensureJobActionState(stt); if (ast) ast.promotion = null;
          recordJournal(stt, `In the promotion interview you asked what the ${nextRung.title} role really needs. ${bossName} was impressed you listened, and told you exactly what to build. Apply again when you have built it.`, 'career');
        }
      },
      {
        label: 'Withdraw the application',
        effect: (stt) => {
          const ast = ensureJobActionState(stt);
          if (ast) ast.promotion = null;
          recordJournal(stt, `Withdrew your application for ${nextRung.title}. The timing did not feel right.`, 'career');
        }
      }
    ]
  };
}

/* A pending promotion interview is rebuilt from state after a reload. If it cannot be (job gone or changed), the stuck "interview scheduled" flag is cleared instead of blocking every later application. */
export function restorePromotionInterviewScene(S, saved) {
  if (!saved || !/^promotion_/.test(saved.key || '')) return null;
  const st = ensureJobActionState(S);
  const pend = st?.promotion;
  const job = S.career?.job;
  if (!pend || pend.stage !== 'interview' || !job) { if (pend && pend.stage === 'interview') st.promotion = null; return null; }
  const track = getMergedCareerTracks(S.year)[job.track];
  const nextRung = track?.rungs?.[job.level + 1];
  /* v420: compare by rung index, not title: an early era renames modern rungs (Data Scientist reads Statistician before 2010), so a saved interview must survive a title that differs by era. Saves from before this field fall back to the title in either era wording. */
  const wantLevel = pend.rungLevel != null ? pend.rungLevel : null;
  const sameRung = nextRung && (wantLevel != null ? wantLevel === job.level + 1
    : (nextRung.title === pend.rungTitle || getMergedCareerTracks(2026)[job.track]?.rungs?.[job.level + 1]?.title === pend.rungTitle));
  if (!sameRung) { st.promotion = null; return null; }
  return { ...buildPromotionInterviewScene(S, nextRung), key: saved.key };
}

export function applyPromotion(S) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const job = S.career.job;
  const { nextRung, missing, eligible } = promotionEligibility(S);
  if (!eligible) {
    return { ok: false, msg: `Not yet ready for ${nextRung ? nextRung.title : 'the next rung'}: ${missing.join('; ')}.` };
  }
  const st = ensureJobActionState(S);
  if (st.promotion && st.promotion.stage === 'interview') {
    return { ok: false, msg: 'Your promotion interview is already scheduled. Check your scenes.' };
  }
  const boss = bossOf(S);
  const bossName = boss ? boss.fullName : 'your manager';
  const track = getMergedCareerTracks(S.year)[job.track];
  const currentRung = track?.rungs?.[job.level];
  st.promotion = { rungTitle: nextRung.title, rungLevel: job.level + 1, stage: 'interview', appliedYear: S.year, employer: job.employer, track: job.track, fromLevel: job.level };

  const queued = queueScene(S, buildPromotionInterviewScene(S, nextRung));
  if (!queued) {
    /* A waiting scene never blocks the application: queueScene already
       queues behind it. Only a duplicate interview for this rung can
       refuse here, and it says so plainly. */
    const already = (S.activeScene?.baseId === 'promotion_interview')
      || (S.sceneQueue || []).some(q => q.baseId === 'promotion_interview');
    if (!already) {
      S.sceneQueue = S.sceneQueue || [];
      S.sceneQueue.push({ ...buildPromotionInterviewScene(S, nextRung), urgent: false, createdTurn: S.turn, createdYear: S.year });
    }
  }
  return { ok: true, msg: S.activeScene?.baseId === 'promotion_interview'
    ? `Promotion interview scheduled with ${bossName}. Check the scene and answer it.`
    : `Promotion interview scheduled with ${bossName}. It waits behind the card on screen; answer that first, then the interview.` };
}

registerSeniorRungActions({ apply: applyPromotion, train: trainQualify });

function decidePromotion(S, approach) {
  const job = S.career.job;
  if (!job) return;
  const st = ensureJobActionState(S);
  /* The interview was for one seat at one employer. If the job changed
     since applying, or the eligibility bar is no longer met, this panel
     cannot promote the new job or waive the bar. */
  const pend = st.promotion;
  if (pend && ((pend.employer && pend.employer !== job.employer) || (pend.track && pend.track !== job.track) || (pend.fromLevel != null && pend.fromLevel !== job.level))) {
    st.promotion = null;
    recordJournal(S, 'The promotion interview lapsed: you changed jobs after applying, so that seat is no longer yours to take.', 'career');
    return;
  }
  const eligNow = promotionEligibility(S);
  if (!eligNow.eligible) {
    st.promotion = { rungTitle: eligNow.nextRung?.title || pend?.rungTitle, stage: 'rejected', appliedYear: S.year };
    recordJournal(S, `Passed over for ${eligNow.nextRung ? eligNow.nextRung.title : 'the next rung'} at ${job.employer}: ${eligNow.missing.join('; ')}.`, 'career');
    return;
  }
  const { nextRung } = eligNow;
  const rung = nextRung || (getMergedCareerTracks(S.year)[job.track]?.rungs?.[job.level + 1]);
  if (!rung) return;
  const boss = bossOf(S);
  const stepped = recentSteppedUp(S, st);
  const steppedUp = stepped.count;
  const refBonus = st.reference ? Math.min(10, st.reference.strength / 10) : 0;
  /* v2.15 W2 — a mentor's word in the room (+12) and a rival for the
     same seat (−10 if they are ahead of you, +5 if you are ahead).
     promotionScoreParts in careerMarket.js mirrors this sum exactly,
     including that only a mentor/rival at THIS firm counts. */
  const mentorRec = S.career.market?.mentor;
  const mentorBonus = mentorRec && atThisFirm(S, mentorRec.personId) ? 12 : 0;
  const rivalRaw = S.career.market?.rival;
  const rivalRec = rivalRaw && atThisFirm(S, rivalRaw.personId) ? rivalRaw : null;
  const rivalTerm = !rivalRec ? 0 : (rivalRec.performance ?? 0) > job.performance ? -10 : 5;
  const rivalPerson = rivalRec ? S.people[rivalRec.personId] : null;
  const { tenureBonus, skillBonus, yearsAtFirm } = promotionTenureSkillBonus(S);
  const achievements = recentAchievements(S);
  const score = job.performance + (boss ? boss.rel.respect : 60) + stepped.bonus + achievements.bonus + refBonus + mentorBonus + rivalTerm + tenureBonus + skillBonus + randInt(S, 0, 20);
  /* A freeze can delay a borderline case; it does not strand a proven
     senior performer for decades. Strong reviews (88+) with five years
     at the firm always get a real decision. */
  const frozen = !(Math.round(job.performance) >= 88 && yearsAtFirm >= 5) && chance(S, 0.12);
  if (frozen) {
    /* Weak18-B: the freeze carries its unfreeze date on the record
       and in the journal. "This cycle" with no date, re-rolled on
       every application, read as a permanent wall. */
    st.promotion = { rungTitle: rung.title, rungLevel: rung.level, stage: 'frozen',
      appliedYear: S.year, frozenUntilYear: S.year, unfreezeYear: S.year + 1,
      employer: job.employer, track: job.track, fromLevel: job.level };
    recordJournal(S, `Your promotion interview for ${rung.title} went well, but the company froze promotions above your grade through ${S.year}. Nothing about you: there is simply no seat to fill this year. Promotions above your grade reopen in ${S.year + 1}, apply again then.`, 'career');
    return;
  }
  if (score >= 150) {
    const track = getMergedCareerTracks(S.year)[job.track];
    const ratio = payRatio(S.country, job.track, track.payMult, track.rungs[job.level]?.mult || 1, rung.mult);
    const previousTitle = job.title;
    job.level = rung.level;
    job.title = jobEmploymentFraction(job) < 1 ? `Part-Time ${rung.title}` : rung.title;
    /* v460 TENURE SPLIT (design call, mine, disclosed): this promotion resets
       monthsInRole because the eligibility rules count months in the seat you
       are applying out of, and that meaning has to stay. The firm tenure is
       kept on monthsAtFirm instead, backfilled here first for a save that
       predates the field, so the reset cannot erase it. The title start is
       recorded for the badge's "as <title>" line. */
    if (job.monthsAtFirm == null) job.monthsAtFirm = Number(job.monthsInRole) || 0;
    job.titleSince = S.year * 12 + S.month;
    job.titleSinceTitle = job.title;
    job.monthlyGross = Math.round(job.monthlyGross * ratio); job.payIndexYear = S.year;
    job.monthsInRole = 0;
    job.performance = clamp(job.performance + 3, 0, 100);
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 8);
    recordPromotion(S, { employer: job.employer, title: job.title, previousTitle, noticedBy: boss ? boss.fullName : null });
    S.career.lastPromotion = { at: S.year * 12 + S.month, year: S.year, month: S.month, employer: job.employer, track: job.track, level: job.level, title: job.title, previousTitle };
    st.promotion = { rungTitle: rung.title, stage: 'offer', appliedYear: S.year };
    recordJournal(S, `Promoted to ${rung.title} at ${job.employer}! Monthly pay rose to ${formatMoney(job.monthlyGross, S.country)}.${rivalPerson ? ` You beat ${rivalPerson.firstName} to the seat.` : ''}`, 'milestone');
    return;
  }
  st.promotion = { rungTitle: rung.title, stage: 'rejected', appliedYear: S.year };
  let reason;
  if (rivalRec && rivalTerm < 0) reason = `${rivalPerson ? rivalPerson.firstName : 'Your rival'} had the panel's ear this time. Their performance is ${Math.round(rivalRec.performance)}% against your ${Math.round(job.performance)}%`;
  else if (job.performance < 78) reason = `your performance (${Math.round(job.performance)}%) cleared the 72% bar to apply, but the panel wanted a stronger record this year`;
  else if (steppedUp === 0) reason = 'the other candidate had led more projects and stepped up more visibly than you';
  else if (achievements.count === 0) reason = 'the other candidate had visible wins on the record from the last two years, and you had none the panel could point to';
  else if (boss && boss.rel.respect < 70) reason = `${boss.firstName} could not argue your case strongly enough in the room. Their respect for you is ${Math.round(boss.rel.respect)}%`;
  else reason = 'the other candidate had more years in the grade than you';
  recordJournalCapped(S, 'passed_over', [`Passed over for ${rung.title} at ${job.employer}: ${reason}. The application stays on your record. Fix it and apply again.`], 'career', 3);
}

/* ------------------------------------------------------------------ */
/* 8. People at work — the manager and colleagues are real people.    */
/* ------------------------------------------------------------------ */

export function peopleAtWork(S, action, personId) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'You are not currently employed.' };
  const person = personId ? S.people[personId] : null;
  if (!person || !person.alive) return { ok: false, msg: 'That person is not at work any more.' };
  const isBoss = person.id === S.career.job.bossId;
  const isColleague = person.role === 'colleague';
  if (!isBoss && !isColleague) return { ok: false, msg: 'That person does not work with you.' };
  const job = S.career.job;
  const st = ensureJobActionState(S);

  if (action === 'praise') {
    const cdKey = `praise_${person.id}`;
    if (S.cooldowns[cdKey] && S.turn < S.cooldowns[cdKey]) return { ok: false, msg: `You praised ${person.firstName} only recently. Praise every week reads as flattery, not regard.` };
    S.cooldowns[cdKey] = S.turn + 3;
    rememberDeed(S, person, 'praised', `You praised ${person.firstName} in front of the team.`, { affection: 5, respect: 3 });
    if (isBoss) recordJournal(S, `You told ${person.firstName}, your manager, that their leadership this quarter was genuinely good. They remembered it.`, 'career');
    else recordJournal(S, `You praised ${person.firstName} in front of the team.`, 'career');
    return { ok: true, msg: `${person.firstName} appreciated it, affection +5, respect +3.` };
  }

  if (action === 'ask_help') {
    const cdKey = `help_${person.id}`;
    if (S.cooldowns[cdKey] && S.turn < S.cooldowns[cdKey]) {
      return { ok: false, msg: `You asked ${person.firstName} for help only recently, do not lean on them again yet.` };
    }
    S.cooldowns[cdKey] = S.turn + 6;
    rememberDeed(S, person, 'helped', `You asked ${person.firstName} for help and they gave it.`, { affection: 3, trust: 4 });
    job.performance = clamp(job.performance + 2, 0, 100);
    S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
    recordJournal(S, `${person.firstName} helped you through a hard week at ${job.employer}. You owe them one.`, 'career');
    return { ok: true, msg: `${person.firstName} helped, performance +2, stress −3, trust +4.` };
  }

  if (action === 'ask_reference') {
    if (person.rel.respect < 65 || person.rel.trust < 60) {
      const missing = [];
      if (person.rel.respect < 65) missing.push(`their respect for you is ${Math.round(person.rel.respect)}% (needs 65%)`);
      if (person.rel.trust < 60) missing.push(`their trust in you is ${Math.round(person.rel.trust)}% (needs 60%)`);
      return { ok: false, msg: `${person.firstName} will not write you a reference yet, ${missing.join(' and ')}. Build the relationship first.` };
    }
    st.reference = { fromId: person.id, fromName: person.fullName, strength: Math.round(person.rel.respect) };
    rememberDeed(S, person, 'reference', `You asked ${person.firstName} for a reference and they agreed to write a strong one.`, { affection: 3, respect: 2 });
    recordJournal(S, `${person.firstName} agreed to write you a strong reference. It will help your next promotion interview and your next job application.`, 'career');
    return { ok: true, msg: `${person.firstName} will write you a strong reference (strength ${st.reference.strength}%).` };
  }

  if (action === 'argue') {
    rememberDeed(S, person, 'argued', `You argued with ${person.firstName} at work.`, { affection: -8, respect: -5, resentment: 10 });
    recordJournal(S, `You argued with ${person.firstName} at ${job.employer}, voices raised, in front of people. It reached the rest of the team.`, 'career');
    if (isBoss) {
      const boss = person;
      if (boss.rel.respect < 40 && st.warnings < 3) {
        st.warnings += 1;
        recordJournal(S, `${boss.firstName} put a formal warning on your file after the argument, warning ${st.warnings} of 3. One more process and you are on a performance plan.`, 'career');
        return { ok: true, msg: `The argument reached your manager, and earned you a formal warning (${st.warnings} of 3).` };
      }
      return { ok: true, msg: `You argued with your manager. It did not go well, and the air between you has turned cold.` };
    }
    return { ok: true, msg: `You argued with ${person.firstName}. It did not go well, and things between you are colder now.` };
  }

  return { ok: false, msg: 'Unknown interaction.' };
}

/* ------------------------------------------------------------------ */
/* 9. Security — warnings first, then a plan, then dismissal.         */
/*    Resigning serves a notice period; the reference depends on how   */
/*    you left. Redundancy/dismissal pays the country's severance.    */
/* ------------------------------------------------------------------ */

export function securitySummary(S) {
  const job = S?.career?.job;
  if (!job) return null;
  const st = ensureJobActionState(S);
  const { noticeMonths, severanceMonths, source, note } = noticeAndSeveranceFor(S.country, yearsService(S));
  return {
    warnings: st.warnings,
    performancePlan: st.performancePlan,
    noticeServing: st.noticeServing,
    noticeMonths: Math.max(1, Math.ceil(noticeMonths)),
    severanceMonths,
    severanceAmount: Math.round(job.monthlyGross * severanceMonths * contractSeveranceScale(contractTypeOf(S))), /* Weak36-C: agency/contractor carry no redundancy pay, zero-hours half */
    severanceSource: source,
    severanceNote: note,
    reference: S.career.lastReference || null
  };
}

export function requestResign(S) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'No active job.' };
  const st = ensureJobActionState(S);
  if (st.noticeServing) {
    const left = Math.max(0, st.noticeServing.untilTurn - S.turn);
    return { ok: false, msg: `Your notice is already being served, ${left} month${left === 1 ? '' : 's'} left. Walking out now is still possible, but it costs you the reference.` };
  }
  const { noticeMonths } = noticeAndSeveranceFor(S.country, yearsService(S));
  const months = Math.max(1, Math.ceil(noticeMonths));
  st.noticeServing = { untilTurn: S.turn + months, months };
  recordJournal(S, `You handed in your notice at ${S.career.job.employer}, ${months} month${months === 1 ? '' : 's'} to work before you leave. Your reference depends on how you leave: work the notice well and it is a good one.`, 'career');
  return { ok: true, msg: `Notice handed in, ${months} month${months === 1 ? '' : 's'} to serve. You keep working (and being paid) until then.` };
}

export function walkOut(S) {
  if (!S.career.employed || !S.career.job) return { ok: false, msg: 'No active job.' };
  const boss = bossOf(S);
  const employer = S.career.job.employer;
  S.career.lastReference = { kind: 'poor', from: boss ? boss.fullName : 'Management', note: 'Walked out without serving notice.' };
  const res = resignCurrentJob(S);
  recordJournal(S, `You walked out of ${employer} without serving notice. No handover, no goodbye. Your reference from ${boss ? boss.fullName : 'management'} will say so.`, 'career');
  return { ok: res.ok, msg: `${res.msg} You walked out. Your reference is now poor.` };
}

function completeNoticeResignation(S) {
  const job = S.career.job;
  if (!job) return;
  const st = ensureJobActionState(S);
  const boss = bossOf(S);
  const good = job.performance >= 60 && st.warnings === 0;
  S.career.lastReference = {
    kind: good ? 'good' : 'mixed',
    from: boss ? boss.fullName : 'Management',
    note: good ? 'Served the full notice period in good standing.' : 'Served notice, but with warnings on file.'
  };
  st.noticeServing = null;
  const res = resignCurrentJob(S);
  recordJournal(S, `Your notice period ended at ${job.employer}. Reference: ${S.career.lastReference.kind}, ${S.career.lastReference.note}`, 'career');
}

export function dismissForCause(S) {
  const job = S.career.job;
  if (!job) return;
  const { noticeMonths, severanceMonths, source } = noticeAndSeveranceFor(S.country, yearsService(S));
  const severance = Math.round(job.monthlyGross * severanceMonths * contractSeveranceScale(contractTypeOf(S))); /* Weak36-C */
  /* v2.40 — dismissal after warnings is still an ordinary employer-ended
     contract, so the notice period is paid in lieu (gross misconduct, which
     waives notice, is not what the three-warnings path models). */
  const noticePay = Math.round(job.monthlyGross * noticeMonths);
  const boss = bossOf(S);
  const employer = job.employer;
  settleContractLeaving(S, false); /* Weak36-C: employer-ended, taper waived, before the record goes */
  recordJobEnd(S, 'dismissed');
  S.career.employed = false;
  S.career.job = null;
  S.career.lastReference = { kind: 'poor', from: boss ? boss.fullName : 'Management', note: 'Dismissed after three warnings.' };
  /* Weak18-B: the dismissal record carries the seat that was lost,
     so the next application can tell a sideways move from an
     implausible jump straight into a higher grade. */
  (S.career.dismissedFrom ||= []).push({ employer, year: S.year, month: S.month,
    kind: 'dismissed', track: job.track, level: job.level, title: job.title });
  if (severance > 0) {
    walletMove(S, severance, `Leaving pay after being fired, ${employer}`, 'career');
  }
  if (noticePay > 0) {
    walletMove(S, noticePay, `Notice pay in lieu after being fired. ${employer} (${noticeMonths} month${noticeMonths === 1 ? '' : 's'}, ${source === 'law' ? 'by law' : 'usual practice'})`, 'career');
  }
  settleWageArrears(S);
  /* Weak27-B: the dismissal opens a modelled tribunal window. */
  recordDismissalCase(S, { kind: 'dismissed', employer, gross: job.monthlyGross, tenureMonths: Math.round(yearsService(S) * 12), warnings: 3, performance: job.performance, contractType: contractTypeOf(S) });
  sponsoredJobEndedGrace(S, employer, 'being fired');
  recordJournal(S, `Dismissed from ${employer} after three formal warnings, ${[severance > 0 ? `${formatMoney(severance, S.country)} leaving pay` : '', noticePay > 0 ? `${formatMoney(noticePay, S.country)} notice pay in lieu (${noticeMonths} month${noticeMonths === 1 ? '' : 's'})` : ''].filter(Boolean).join(' and ') || 'no leaving pay or notice pay is owed under local rules'} paid (${source === 'law' ? 'by law' : 'usual practice'}). Your reference will say you were dismissed.`, 'career');
}

/* ------------------------------------------------------------------ */
/* 10. The yearly review — a real scene with the manager, with words. */
/* ------------------------------------------------------------------ */

function queueReviewScene(S) {
  const job = S.career.job;
  const boss = bossOf(S);
  if (!boss) return;
  const perf = Math.round(job.performance);
  const band = perf >= 85 ? 'outstanding'
    : perf >= 72 ? 'strong'
    : perf >= 60 ? 'solid but unremarkable'
    : perf >= 45 ? 'below where it needs to be' : 'poor';
  const steppedUp = ensureJobActionState(S).steppedUp.filter(x => x.year === S.year).length;
  queueScene(S,buildCareerReviewScene(S,{year:S.year,bossId:boss.id,bossName:boss.firstName,employer:job.employer,jobId:job.id,perf,band,steppedUp}));
}

function queueWarningScene(S) {
  const job = S.career.job;
  const boss = bossOf(S);
  if (!boss) return;
  const st = ensureJobActionState(S);
  /* each issued warning is its own event: a warning withdrawn on appeal and earned again later in the same year is a new one, so its answer is not blocked by the earlier one */
  st.warningSeq = (st.warningSeq || 0) + 1;
  queueScene(S,buildCareerWarningScene(S,{year:S.year,bossId:boss.id,bossName:boss.firstName,employer:job.employer,jobId:job.id,warnings:st.warnings,seq:st.warningSeq}));
}

/* Monthly tick — called from the game loop after tickCareerMonthly. */
export function tickCareerActionsMonthly(S) {
  if (!S.career.employed || !S.career.job) return;
  ensureExtendedState(S);
  ensureBossSuccession(S); /* before any warning or review is signed */
  const job = S.career.job;
  if(partTimeJob(job)&&['hard','overtime'].includes(job.workMode))job.workMode='normal';
  const st = ensureJobActionState(S);
  if (!st) return;

  /* Leave-year rollover is owned by getJobContract (called by the monthly
     tick and by vacationBalance) — nothing here stores leave. */

  /* Work-hard effects (the base tick only handles overtime/coast). */
  if (job.workMode === 'hard') {
    job.performance = clamp(job.performance + 0.8 * clamp((100 - job.performance) / 40, 0.15, 1), 0, 97);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
    const boss = bossOf(S);
    if (boss) boss.rel.respect = clamp(boss.rel.respect + 1);
  }
  if (job.workMode === 'coast') {
    const boss = bossOf(S);
    if (boss) boss.rel.respect = clamp(boss.rel.respect - 1);
  }
  /* v2.19 W5 — the work-pace preview promises a health move (hard −1,
     overtime −1, coast +1 a month) but no tick ever applied
     WORK_MODES.healthPerMonth, and the overtime preview's "(+respect)"
     had no boss-respect move behind it (only managerView +1 in the base
     tick). Both now land here, from the same table the preview reads. */
  const wm = WORK_MODES[job.workMode];
  if (wm && wm.healthPerMonth) S.player.vitals.health = clamp(S.player.vitals.health + wm.healthPerMonth);
  if (job.workMode === 'overtime') {
    const boss = bossOf(S);
    if (boss) boss.rel.respect = clamp(boss.rel.respect + 1);
  }

  /* Licence lapse: an overdue medical / simulator check blocks promotion
     and overtime until renewed — the player is told plainly, in the tab. */
  const ls = licenceStatus(S);
  if (ls.lapsed && !st.licence.lapsedNoted) {
    st.licence.lapsed = true;
    st.licence.lapsedNoted = true;
    const flying = ls.simOverdue || /pilot|first officer|captain|aviation/i.test(`${job.title || ''} ${job.track || ''}`);
    recordJournal(S, `Your licence check is overdue (${ls.medicalOverdue ? 'fitness medical' : ''}${ls.medicalOverdue && ls.simOverdue ? ' and ' : ''}${ls.simOverdue ? 'simulator' : ''}${ls.renewalLapsed ? 'board renewal' : ''}), renew it under Train & Licences.${flying ? ' Flying duty is suspended for pilots with overdue medical/simulator checks; you are put on ground duty at 50% base pay.' : ''} Promotion and overtime are blocked until renewed.`, 'career');
  } else if (!ls.lapsed) {
    st.licence.lapsed = false;
    st.licence.lapsedNoted = false;
  }

  /* Warning process: three months under 45% performance earns a warning;
     three warnings earn dismissal — never a random firing. Two-lives
     Slice C: the first six months at a firm are probation, so a new hire
     driven down by health or events is coached, not warned, unless
     performance collapses under 30%. */
  const tenureMonths = Number(job.monthsAtFirm ?? job.monthsInRole) || 0;
  if (job.performance < 45 && (tenureMonths >= 6 || job.performance < 30)) st.lowPerfMonths += 1;
  else st.lowPerfMonths = 0;
  let justWarned = false;
  if (st.lowPerfMonths >= 3 && st.warnings < 3) {
    justWarned = true;
    st.warnings += 1;
    st.lowPerfMonths = 0;
    st.performancePlan = st.warnings >= 2;
    queueWarningScene(S);
  }
  /* Played defect: the third warning and the dismissal landed in the same month, so the player met two warning scenes and the journal said three. The third is now delivered, and dismissal follows on the next monthly tick. */
  if (st.warnings >= 3 && !justWarned) {
    dismissForCause(S);
    return;
  }

  /* Yearly review scene, on the 12-month marks of the role. */
  if ((job.monthsInRole || 0) > 0 && (job.monthsInRole % 12 === 0) && st.reviewLastYear !== S.year) {
    st.reviewLastYear = S.year;
    queueReviewScene(S);
  }

  /* Notice period served: the resignation completes through the real
     resign function (gratuity and visa grace preserved). */
  if (st.noticeServing && S.turn >= st.noticeServing.untilTurn) {
    completeNoticeResignation(S);
  }
}

/* ------------------------------------------------------------------ */
/* Preview helpers for the Career tab (what the player sees BEFORE     */
/* committing). Every button prints its cost and consequence.          */
/* ------------------------------------------------------------------ */

export function peopleOptions(S) {
  const out = [];
  const boss = bossOf(S);
  if (boss) {
    out.push({
      id: boss.id, name: boss.fullName, role: 'Manager',
      rel: `Affection ${Math.round(boss.rel.affection)} · Respect ${Math.round(boss.rel.respect)} · Trust ${Math.round(boss.rel.trust)}`
    });
  }
  for (const c of colleaguesOf(S)) {
    out.push({
      id: c.id, name: c.fullName, role: 'Colleague',
      rel: `Affection ${Math.round(c.rel.affection)} · Respect ${Math.round(c.rel.respect)} · Trust ${Math.round(c.rel.trust)}`
    });
  }
  return out;
}

export function actionPreviews(S) {
  if (!S.career.employed || !S.career.job) return null;
  const job = S.career.job;
  const st = ensureJobActionState(S);
  const promo = promotionEligibility(S);
  const sec = securitySummary(S);
  const ls = licenceStatus(S);
  return {
    workModes: workModePreview(S),
    takeOn: Object.entries(TAKE_ON_WORK).map(([kind, d]) => ({ kind, label: d.label, preview: d.preview })),
    train: trainOptions(S),
    ask: Object.entries(ASK_KINDS).map(([kind, d]) => {
      let preview = d.preview;
      if (kind === 'shift') { const lock = shiftAskLock(S); if (lock) preview = lock; }
      if (kind === 'vacation') {
        const extra = getJobContract(S)?.leave?.extraDays || 0;
        preview = extra >= EXTRA_VACATION_CAP
          ? `You already have ${EXTRA_VACATION_CAP} extra vacation days a year, the most this contract carries (modelled).`
          : `Up to ${Math.min(3, EXTRA_VACATION_CAP - extra)} more paid days off a year (you have ${extra} extra now, five at most, modelled), added to your real balance every year. Needs a good year behind you. Your manager can say no.`;
      }
      if (kind === 'bonus') { const q = bonusQuote(S); preview = `A one-off bonus of ${formatMoney(q.gross, S.country)} gross if they agree, ${formatMoney(q.net, S.country)} after tax and deductions. Needs strong performance and a manager who rates you. And the company has to be able to afford it.`; }
      return { kind, label: d.label, preview };
    }),
    leave: leavePreview(S),
    promotion: promo,
    people: peopleOptions(S),
    security: sec,
    licence: ls,
    steppedUpCount: st.steppedUp.length,
    leaveLog: st.leaveLog.slice(0, 5),
    reference: st.reference
  };
}

export function buildCareerReviewScene(S,snapshot){
 const{year,bossId,bossName,employer,jobId,perf,band,steppedUp}=snapshot;
 const boss=S.people[bossId];if(!boss?.alive||boss.career?.title==='Retired'||boss.career?.retiredYear||!S.career.job||S.career.job.employer!==employer||(jobId&&S.career.job.id!==jobId))return null;
  return {
    key: `review_${year}`,
    baseId: 'annual_review',
    recurring: true, /* the review is yearly for the whole career; the anti-spam caps dropped every one after the third */
    title: `Your annual review with ${boss.firstName}`,
    category: 'career',
    text: `${employer} · ${year}. ${bossName} rates you ${perf}% (${band}). ${steppedUp?`You took on extra work ${steppedUp} time${steppedUp===1?'':'s'} this year. `:''}Ask for feedback, check current promotion requirements, or contest the rating.`,
    careerReviewSnapshot:snapshot,
    choices: [
      {
        /* v385 - ROTATION (design call, mine): the same choice reads three ways across years, so a long career does not show one label 30 times. Same effect each time. */
        label: ['Thank them, and ask what to improve','Take the feedback, and ask what to work on','Thank them, and ask where you can grow'][Math.abs(year) % 3],
        effect: (stt) => {
          if(!stt.career.job||stt.career.job.employer!==employer||(jobId&&stt.career.job.id!==jobId)||!stt.people[bossId]?.alive)return;
          stt.career.reviewReplies??={};const replyKey=(snapshot.warnings!==undefined?'warning_'+warnings+(snapshot.seq?'#'+snapshot.seq:''):'review')+'_'+employer+'_'+year;if(stt.career.reviewReplies[replyKey]){recordJournal(stt,`You had already answered this at ${employer} in ${year}. Nothing changed.`,'career');return;}stt.career.reviewReplies[replyKey]=true;
          const b = stt.people[bossId];
          if (b) rememberDeed(stt, b, 'review_good', 'You took the review well and asked how to improve.', { affection: 3, respect: 4 });
          const gain = stt.career.job.performance < 70 ? 2 : stt.career.job.performance < 85 ? 1 : 0;
          if (stt.career.job) stt.career.job.performance = clamp(stt.career.job.performance + gain, 0, 95);
          /* v386 LEDGER CAP (design call, mine, parent's decision): the review line is journaled only when the rating moved 10 points or more since the last journaled review, or every 3rd year. The +2 performance and the boss's memory still apply every year. */
          const lastRev = stt.career.lastReviewJournal || null;
          const noteworthy = !lastRev || Math.abs(perf - lastRev.perf) >= 10 || year - lastRev.year >= 3;
          const revN = (stt.career.reviewJournalCount || 0); if (noteworthy) { stt.career.lastReviewJournal = { perf, year }; stt.career.reviewJournalCount = revN + 1; }
          if (!noteworthy) stt.__quietChoice = true;
          if (noteworthy) recordJournal(stt, [`Your annual review with ${boss.firstName}: ${perf}%. You thanked them and asked what to improve. Performance +${gain}.`,`Annual review, ${boss.firstName} rated you ${perf}%. You took the feedback and asked what to work on. Performance +${gain}.`,`${boss.firstName} gave you ${perf}% at review. You thanked them and asked where you can grow. Performance +${gain}.`,`${boss.firstName} went over your ${perf}% rating with you. You listened and asked what would move it. Performance +${gain}.`,`Review done: ${perf}% from ${boss.firstName}. You asked for specifics on what to do better. Performance +${gain}.`][revN % 5], 'career');
        }
      },
      {
        label: 'Ask directly about promotion',
        effect: (stt) => {
          if(!stt.career.job||stt.career.job.employer!==employer||(jobId&&stt.career.job.id!==jobId)||!stt.people[bossId]?.alive)return;
          stt.career.reviewReplies??={};const replyKey=(snapshot.warnings!==undefined?'warning_'+warnings+(snapshot.seq?'#'+snapshot.seq:''):'review')+'_'+employer+'_'+year;if(stt.career.reviewReplies[replyKey]){recordJournal(stt,`You had already answered this at ${employer} in ${year}. Nothing changed.`,'career');return;}stt.career.reviewReplies[replyKey]=true;
          const res = applyPromotion(stt);
          /* v385 - REPEAT CAP (design call, mine): the ask and the answer are one journal line, not two. */
          recordJournalCapped(stt, 'review_ask_promotion', res.ok ? [`At your review you asked ${boss.firstName} directly about promotion.`] : [`At your review you asked ${boss.firstName} directly about promotion. The answer: ${res.msg}`, `You raised promotion with ${boss.firstName} at the review. ${res.msg}`, `${boss.firstName} gave you a straight answer on promotion. ${res.msg}`], 'career', 3);
        }
      },
      {
        label: 'Push back, the rating is unfair',
        effect: (stt) => {
          if(!stt.career.job||stt.career.job.employer!==employer||(jobId&&stt.career.job.id!==jobId)||!stt.people[bossId]?.alive)return;
          stt.career.reviewReplies??={};const replyKey=(snapshot.warnings!==undefined?'warning_'+warnings+(snapshot.seq?'#'+snapshot.seq:''):'review')+'_'+employer+'_'+year;if(stt.career.reviewReplies[replyKey]){recordJournal(stt,`You had already answered this at ${employer} in ${year}. Nothing changed.`,'career');return;}stt.career.reviewReplies[replyKey]=true;
          const b = stt.people[bossId];
          if (!b) return;
          if (chance(stt, 0.4)) {
            stt.career.job.performance = clamp(stt.career.job.performance + 4, 0, 95);
            rememberDeed(stt, b, 'review_pushback', 'You pushed back on your review rating and made a fair case.', { respect: 2 });
            recordJournalCapped(stt, 'review_pushback_good', [`You pushed back on your review rating, and ${boss.firstName} admitted the year had been harder than the file showed. Your rating went up.`, `${boss.firstName} listened to your case on the review rating and agreed the year had been harder than the file said.`, `Your argument about the rating held up. ${boss.firstName} accepted the year was tougher than it looked on paper.`], 'career', 3);
          } else {
            stt.career.job.performance = clamp(stt.career.job.performance - 3, 0, 100);
            rememberDeed(stt, b, 'review_pushback_bad', 'You pushed back on your review rating and it went badly.', { respect: -5, resentment: 6 });
            recordJournalCapped(stt, 'review_pushback_bad', [`You pushed back on your review rating and ${boss.firstName} did not take it well. Your rating went down.`, `${boss.firstName} did not like being challenged on the rating. You could tell it had cost you something with them.`, `Arguing the rating went badly with ${boss.firstName}, and ${boss.firstName} thinks a little less of you now.`], 'career', 3);
          }
        }
      }
    ]
  };
}
export function restoreCareerReviewScene(S,saved){return saved?.careerReviewSnapshot?buildCareerReviewScene(S,saved.careerReviewSnapshot):null;}

export function buildCareerWarningScene(S,snapshot){
 const{year,bossId,bossName,employer,jobId,warnings}=snapshot;
 const boss=S.people[bossId],st={warnings};if(!boss?.alive||boss.career?.title==='Retired'||boss.career?.retiredYear||!S.career.job||S.career.job.employer!==employer||(jobId&&S.career.job.id!==jobId))return null;
  return {
    key: `warning_${st.warnings}_${year}${snapshot.seq?'_'+snapshot.seq:''}`,
    baseId: 'formal_warning',
    recurring: true, /* played defect: the anti-spam caps silently dropped the third warning, and later warnings in any later job */
    title: `A formal warning from ${boss.firstName}`,
    category: 'career',
    text: `${boss.firstName} calls you in. “Your performance has been under 45% for three months now. This is formal warning ${st.warnings} of 3. ${st.warnings >= 3 ? 'That is the last warning. The next step is being fired.' : st.warnings >= 2 ? 'You are now on a performance plan. Improve, or the next step is being fired.' : 'Two more warnings and you are on a performance plan. After that, being fired.'}” What do you do?`,
    careerWarningSnapshot:snapshot,
    choices: [
      {
        label: 'Accept it and commit to improving',
        effect: (stt) => {
          if(!stt.career.job||stt.career.job.employer!==employer||(jobId&&stt.career.job.id!==jobId)||!stt.people[bossId]?.alive)return;
          stt.career.reviewReplies??={};const replyKey=(snapshot.warnings!==undefined?'warning_'+warnings+(snapshot.seq?'#'+snapshot.seq:''):'review')+'_'+employer+'_'+year;if(stt.career.reviewReplies[replyKey]){recordJournal(stt,`You had already answered this at ${employer} in ${year}. Nothing changed.`,'career');return;}stt.career.reviewReplies[replyKey]=true;
          const b = stt.people[bossId];
          if (b) rememberDeed(stt, b, 'warning_accepted', 'You accepted a formal warning and committed to improving.', { respect: 2 });
          const gain = stt.career.job.performance < 70 ? 2 : stt.career.job.performance < 85 ? 1 : 0;
          if (stt.career.job) stt.career.job.performance = clamp(stt.career.job.performance + gain, 0, 95);
          recordJournalCapped(stt, `warning_accepted_${boss.firstName}`, [`You accepted the formal warning from ${boss.firstName} and committed to improving.`], 'career', 3);
        }
      },
      {
        label: 'Appeal it, the targets were impossible',
        effect: (stt) => {
          if(!stt.career.job||stt.career.job.employer!==employer||(jobId&&stt.career.job.id!==jobId)||!stt.people[bossId]?.alive)return;
          stt.career.reviewReplies??={};const replyKey=(snapshot.warnings!==undefined?'warning_'+warnings+(snapshot.seq?'#'+snapshot.seq:''):'review')+'_'+employer+'_'+year;if(stt.career.reviewReplies[replyKey]){recordJournal(stt,`You had already answered this at ${employer} in ${year}. Nothing changed.`,'career');return;}stt.career.reviewReplies[replyKey]=true;
          const b = stt.people[bossId];
          if (!b) return;
          if (chance(stt, 0.35)) {
            const ast = ensureJobActionState(stt);
            if (ast && ast.warnings > 0) ast.warnings -= 1;
            rememberDeed(stt, b, 'warning_appealed', 'You appealed a warning and it was withdrawn.', { respect: 2 });
            recordJournalCapped(stt, 'warning_appeal_won', [`You appealed the warning. ${boss.firstName} checked the targets and withdrew it.`, `The second warning went the same way. ${boss.firstName} looked again and withdrew it.`, `You appealed and ${boss.firstName} cancelled the warning.`], 'career', 3);
          } else {
            rememberDeed(stt, b, 'warning_appeal_failed', 'You appealed a warning and it was refused.', { respect: -3, resentment: 4 });
            recordJournalCapped(stt, 'warning_appeal_lost', [`You appealed the warning and ${boss.firstName} refused. The warning stands.`, `${boss.firstName} refused the appeal. The warning stands.`, `Your appeal was turned down and the warning stayed on file.`], 'career', 3);
          }
        }
      },
      {
        label: 'Accept it, and ask for written targets and support',
        effect: (stt) => {
          if(!stt.career.job||stt.career.job.employer!==employer||(jobId&&stt.career.job.id!==jobId)||!stt.people[bossId]?.alive)return;
          stt.career.reviewReplies??={};const replyKey=(snapshot.warnings!==undefined?'warning_'+warnings+(snapshot.seq?'#'+snapshot.seq:''):'review')+'_'+employer+'_'+year;if(stt.career.reviewReplies[replyKey]){recordJournal(stt,`You had already answered this at ${employer} in ${year}. Nothing changed.`,'career');return;}stt.career.reviewReplies[replyKey]=true;
          const b = stt.people[bossId];
          if (b) rememberDeed(stt, b, 'warning_targets', 'You accepted a formal warning and asked for written targets and support.', { respect: 3 });
          stt.career.job.performance = clamp(stt.career.job.performance + 1, 0, 95);
          stt.player.vitals.stress = clamp(stt.player.vitals.stress + 2);
          recordJournal(stt, `You accepted the formal warning from ${boss.firstName} and asked for the targets in writing, with the support to meet them. The warning stands; so does the plan.`, 'career');
        }
      }
    ]
  };
}
export function restoreCareerWarningScene(S,saved){return saved?.careerWarningSnapshot?buildCareerWarningScene(S,saved.careerWarningSnapshot):null;}
