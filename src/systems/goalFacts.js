/* ============================================================================
   GOAL FACTS — one home for what a goal is worth right now.
   Moved, not rewritten: goalProgressDetail, goalProgressRaw, goalStageProgress
   and refreshGoalsProgress were copied out of src/ui/views.js (1419-1530) and
   src/core/gameLoop.js (301-339) with their bodies unchanged, so the goals
   screen, the chapter card, the Legacy Score and the balanced ambition can all
   ask the same question and get the same answer. goalIsComplete is the one new
   function: the rule the readers ask, so a goal that the save no longer holds
   cannot read as reached. A save-for goal is a milestone about money that was
   put by, so it keeps the record it made.
   ============================================================================ */
import { closeBondCount } from './closeBond.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';
import { computeNetWorthLocal, liquidFundsLocal, hasHonoredParents, ambitionProgress, hasSecondStatusAbroad, recordJournal, buildStarterGoals, isMarried, noteRepair } from '../core/schema.js';
import { careerRankPct, ambitionStatus } from './storyLibrary.js';
import { legacyScoreFor } from './healthDirectorEngine.js';

/* ONE PREDICATE. A goal is done when every one of its stages is done, and a stage is done once it has been true: it is latched on the
   goal with the year it became true, and stays true for that goal whatever the world does next (a home sold, a team let go, a move
   back). This is a life checklist, not a live status panel. The stored `done` flag only records when the goal was reached. There is
   no separate grant rule: the stages ARE the rule. Save-for goals keep their own record, as before. */
export function goalIsComplete(S, g) {
  if (!g) return false;
  if (g.kind === 'save_property') return !!g.done;
  const stages = g.stages || [];
  if (!stages.length) return !!g.done;
  return goalStageProgress(S, g).every(st => st.state === 'done');
}

/* Record every stage that is true now and is not yet latched, with this year. Returns how many were newly latched. */
export function latchGoalStages(S, g, year = S.year) {
  if (!g || g.kind === 'save_property' || !(g.stages || []).length) return 0;
  const live = goalStageLiveChecks(S, g);
  g.latched = g.latched && typeof g.latched === 'object' ? g.latched : {};
  let n = 0;
  for (const st of g.stages) if (!g.latched[st.check] && live[st.check]) { g.latched[st.check] = year; n++; }
  return n;
}

/* HOW MANY GOALS THIS LIFE HAS FINISHED: one count, asked of the same rule as every goal card. The chapter card, the goals card and
   the Legacy Score each used to count a stored tick of their own, so one screen said 4 of 5 and the next said 5 of 5. */
export function completedGoalCount(S) {
  return (S?.goals || []).filter(g => goalIsComplete(S, g)).length;
}

/* A goal is staged when it has stages and is not a save-for goal (those keep their own record). */
function isStagedGoal(g) { return !!g && g.kind !== 'save_property' && (g.stages || []).length > 0; }

/* The ambition's old grant rule, as a fact on the save. It is only used to judge a stamp written before stages latched. */
function oldAmbitionFactTrue(S) {
  if (S.ambition === 'global_passport') return hasSecondStatusAbroad(S);
  return null;
}

/* ONCE, ON LOAD, per save. Goals written under the old rules carried a done stamp whose grant was a rule of its own, and stages that
   asked for more than the goal promised. This puts every staged goal on the one predicate:
   1. the stage list becomes the gate the goal's title promises (the extras leave);
   2. every stage that is true now is latched, with this year;
   3. a stamp keeps what it earned: its stages latch with the stamp's own year, whatever the world holds today;
   4. the one stamp known to have been written without its fact (the passport ambition, stamped by living abroad) is cleared if
      no second passport or residency is held and none is latched, and the game says so in one line with the Legacy Score before and
      after.
   Silent otherwise: a save whose stamps and latches agree changes nothing and says nothing. */
export function migrateGoalDoneFromStages(S) {
  if (!S || !Array.isArray(S.goals)) return false;
  S.migrations = S.migrations || {};
  if (S.migrations.goalLatchStages) return false;
  S.migrations.goalLatchStages = true;
  const gate = {};
  try { for (const sg of buildStarterGoals(S)) if (sg.id && Array.isArray(sg.stages)) gate[sg.id] = sg.stages; } catch (_) { /* leave stage lists as stored */ }
  const storedCount = S.goals.filter(g => g.done).length;
  const before = legacyScoreFor(S, storedCount);
  const cleared = [];
  for (const g of S.goals) {
    if (!isStagedGoal(g)) continue;
    if (gate[g.id]) g.stages = gate[g.id].map(s => ({ ...s }));
    g.latched = g.latched && typeof g.latched === 'object' ? g.latched : {};
    if (g.id === 'g_ambition' && g.done && oldAmbitionFactTrue(S) === false && !g.latched.second_passport) {
      const held = (S.legal?.citizenships || []).map(c => getCountry(c).name);
      g.done = false; delete g.doneYear; delete g.doneAge; delete g.doneMonth;
      cleared.push({ g, held });
      latchGoalStages(S, g);
      continue;
    }
    latchGoalStages(S, g);
    if (g.done) {
      /* A stamp keeps what it earned, but it cannot invent a permanent
         record: no child in childIds means no child was ever had, whatever
         the stamp says, so that stage does not latch and the stamp clears. */
      const live = goalStageLiveChecks(S, g);
      const PERMANENT_CHECKS = new Set(['has_child', 'has_degree', 'exams_taken']);
      const missing = g.stages.filter(st => PERMANENT_CHECKS.has(st.check) && !live[st.check]);
      for (const st of g.stages) if (!g.latched[st.check] && !missing.includes(st)) g.latched[st.check] = g.doneYear || S.year;
      if (missing.length) {
        g.done = false; delete g.doneYear; delete g.doneAge; delete g.doneMonth;
        cleared.push({ g, openStep: missing[0].label });
      }
    }
  }
  if (!cleared.length) return true;
  const after = legacyScoreFor(S, completedGoalCount(S));
  const names = cleared.map(({ g, held, openStep }) => held
    ? `${g.label || g.id} (still open: hold a second passport or permanent residency; your only citizenship is ${held.length === 1 ? held[0] : held.join(' and ')})`
    : `${g.label || g.id} (still open: ${String(openStep || 'a step it needs').toLowerCase()})`);
  /* v676 - a repair is not a life event: it says its piece in the repair log, never in the month feed. */
  noteRepair(S, `${names.length === 1 ? 'A goal was' : `${names.length} goals were`} counted as finished without the step it needs: ${names.join('; ')}. It now counts only when that step holds. Your Legacy Score is ${after}, down from ${before}.`, 'goal-counted-without-step');
  return true;
}

export function goalProgressDetail(S, g) {
  const r = goalProgressRaw(S, g);
  /* v399 FIX. A goal that is not done never shows 100%: when the raw figure says 100 but a step is still open (three close bonds but no
     marriage on the family goal), show the share of steps done instead. */
  if (!goalIsComplete(S, g) && r.pct >= 100) { const st = goalStageProgress(S, g); const open = st.filter(x => x.state !== 'done').length; if (open && st.length) return { ...r, pct: Math.round(((st.length - open) / st.length) * 100) }; }
  return r;
}
function goalProgressRaw(S, g) {
  const cObj = getCountry(S.country);
  const netWorth = computeNetWorthLocal(S);
  const closeCircle = closeBondCount(S);
  /* The screen reads the save, not the tick: a goal whose stages are not done is not done,
     and the school goal keeps its earned line rather than a bare word. */
  if (goalIsComplete(S, g) && g.id !== 'g_grad') return { pct: 100, text: 'Done' };
  /* v2.12 item 1 — a save-for-this goal is measured against live liquid
     funds (cash + savings) versus the listing price it was set for. */
  if (g.kind === 'save_property') {
    const saved = liquidFundsLocal(S);
    const target = Math.max(1, g.target || 1);
    const pct = Math.min(100, Math.round((saved / target) * 100));
    return {
      pct,
      text: saved >= (g.target || 0)
        ? `Saved ${formatMoney(saved, S.country)}, enough to buy it`
        : `Saved ${formatMoney(saved, S.country)} of ${formatMoney(g.target || 0, S.country)}`
    };
  }
  if (g.id === 'g_grad') {
    if (S.education.degrees.length > 0) return { pct: 100, text: 'Degree earned' };
    if (S.education.highSchoolScore != null) return { pct: goalIsComplete(S, g) ? 100 : Math.round(S.education.highSchoolScore), text: S.education.university ? `Exam score ${S.education.highSchoolScore}%, passed, and you are studying at ${S.education.university.name}` : `Exam score ${S.education.highSchoolScore}%, secondary school is complete` };
    /* Progress is the share of the school years (6 to 18) actually lived: nothing before school starts, never an invented flat figure. */
    if (S.player.age < 6) return { pct: 0, text: 'Not in school yet. It starts at six' };
    /* v399 FIX: an adult with no exam score no longer reads "Still in school (infancy), age 29 of 18". */
    if (S.player.age >= 18) return { pct: 0, text: `Secondary exams not taken yet, age ${S.player.age}` };
    return { pct: Math.max(0, Math.min(90, Math.round(((S.player.age - 6) / 12) * 100))), text: `Still in school (${S.education.stage.replace('_', ' ')}), age ${S.player.age} of 18` };
  }
  if (g.id === 'g_income') {
    const gross = S.career.job?.monthlyGross || 0;
    if (gross > 0) return { pct: 70, text: `Earning ${formatMoney(gross, S.country)}/mo, keep the job to make it self-sustaining` };
    return { pct: 0, text: 'No income yet, find work or start a business' };
  }
  if (g.id === 'g_home') {
    if (S.housing.properties.length > 0) return { pct: 100, text: `${S.housing.properties.length} ${S.housing.properties.length === 1 ? 'home' : 'homes'} owned` };
    if (S.housing.mode === 'rent') return { pct: 100, text: 'Renting a home of your own' };
    return { pct: 0, text: ((S.player?.age ?? 0) < 18 ? 'No home of your own yet. You live with your family until you are 18' : 'No home of your own yet. Rent or buy on the Real Estate tab') };
  }
  if (g.id === 'g_family') {
    const spouse = isMarried(S);
    return { pct: Math.min(100, Math.round((closeCircle / 3) * 100)), text: spouse ? `Married · ${Math.min(3, closeCircle)}/3 close bonds` : `${Math.min(3, closeCircle)}/3 close bonds, marry or build deep friendships` };
  }
  if (g.id === 'g_ambition') {
    const a=ambitionStatus(S);return{pct:a.pct,text:a.reason};
  }
  return { pct: 0, text: 'In progress' };
}

/* v2.10 — evaluate one goal stage against live state. `check` is the key
   stored on the stage in buildStarterGoals; the done-rules in gameLoop.js
   are untouched — this only reads the same live state for display. */
export function goalStageProgress(S, g) { return goalStageEval(S, g, false); }
/* The live truth of each stage's condition, ignoring latches: what latchGoalStages records. */
function goalStageLiveChecks(S, g) {
  const out = {};
  for (const st of goalStageEval(S, { ...g, latched: {} }, true)) out[st.check] = st.done;
  return out;
}
function goalStageEval(S, g, live) {
  const cObj = getCountry(S.country);
  const netWorth = computeNetWorthLocal(S);
  const closeCircle = closeBondCount(S);
  const annualBenchmark = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year);
  const furnished = (S.housing.properties || []).some(p => p.furnishedRooms && Object.keys(p.furnishedRooms).length > 0);
  /* v2.12 item 1 — save-goal stages read the same live liquid funds. */
  const liquid = liquidFundsLocal(S);
  const saveTarget = Math.max(1, g.target || 1);
  const check = (key) => {
    switch (key) {
      case 'balanced_work': return ['g_grad','g_income'].every(id=>goalIsComplete(S, S.goals.find(g=>g.id===id)));
      case 'balanced_home': return goalIsComplete(S, S.goals.find(g=>g.id==='g_home'));
      case 'balanced_circle': return goalIsComplete(S, S.goals.find(g=>g.id==='g_family'));
      case 'save_quarter': return liquid >= saveTarget * 0.25;
      case 'save_half': return liquid >= saveTarget * 0.5;
      case 'save_full': return liquid >= saveTarget;
      case 'in_school': return S.player.age >= 6 && !!S.education.schoolId;
      case 'exams_taken': return S.education.highSchoolScore != null;
      case 'has_degree': return S.education.degrees.length > 0 || (S.education.highSchoolScore != null && S.education.stage !== 'high');
      case 'has_work': return !!(S.career.employed || S.career.job || S.career.business || (S.career.yearsExperience || 0) > 0 || S.career.retired);
      case 'earning_income': return (S.career.job?.monthlyGross || 0) > 0 || !!S.career.business;
      case 'family_circle': return isMarried(S) || (closeCircle >= 3 && (S.player?.age ?? 0) >= 18);
      case 'has_pay': return (S.career.job?.monthlyGross || 0) > 0 || !!S.career.business || (S.career.yearsExperience || 0) > 0;
      case 'year_in_work': return (S.career.yearsExperience || 0) >= 1 || (S.career.job?.monthsInRole || 0) >= 12;
      case 'has_savings': return (S.money.savings || 0) > 0;
      case 'has_own_home': return ['rent', 'owned'].includes(S.housing.mode) || S.housing.properties.length > 0 || !!S.housing.currentHomeId;
      case 'owns_home': return ['rent', 'owned'].includes(S.housing.mode) || (S.housing.properties || []).some(p => !(S.housing.mode === 'rent' && p.id === S.housing.currentHomeId));
      case 'home_furnished': return furnished;
      case 'one_close_bond': return closeCircle >= 1;
      case 'married_or_three_bonds': return isMarried(S) || closeCircle >= 3;
      case 'married_and_three_bonds': return isMarried(S) && closeCircle >= 3;
      case 'has_passport': return (S.legal.passports || []).length > 0;
      case 'living_abroad': return S.country !== S.homeCountry;
      case 'second_passport': return hasSecondStatusAbroad(S);
      case 'has_business': return (S.career.businesses || []).some(b => b && !b.dead) || !!(S.career.business && !S.career.business.dead);
      case 'team_of_six': return Math.max(0, ...(S.career.businesses || []).filter(b => b && !b.dead).map(b => b.employees || (b.staff || []).length || 0), S.career.business && !S.career.business.dead ? (S.career.business.employees || 0) : 0) >= 6;
      case 'is_married': return isMarried(S);
      case 'married_or_widowed': return isMarried(S) || (S.relations.widowedSpouseIds || []).length > 0;
      case 'honored_parents': return hasHonoredParents(S);
      case 'has_child': return S.relations.childIds.length > 0;
      case 'top_of_career_track': return (careerRankPct(S) ?? 0) >= 100;
      case 'worth_3x_salary': return netWorth >= annualBenchmark * 3;
      case 'worth_6x_salary': return netWorth >= annualBenchmark * 6;
      default: return false;
    }
  };
  /* A stage is done when its own condition holds, not because the goal around it closed: a finished goal used to tick every step, so a single man read "A married household with three close bonds" as done. */
  const latched = (g && g.latched && typeof g.latched === 'object') ? g.latched : {};
  /* Some facts leave a permanent record: a child stays in childIds, a degree
     stays earned, an exam score stays taken. A latch claiming one of those
     while the record holds none is false evidence (an old stamp latched
     every stage, so a married man with no children read "Have a child"
     done), and the record wins. Reversible facts (a home sold, a team let
     go) keep their latch, as before. */
  const PERMANENT_CHECKS = new Set(['has_child', 'has_degree', 'exams_taken']);
  const stages = (g.stages || []).map(st => ({ ...st,
    done: PERMANENT_CHECKS.has(st.check) ? check(st.check) : (!!latched[st.check] || check(st.check)),
    latchedYear: PERMANENT_CHECKS.has(st.check) && !check(st.check) ? undefined : latched[st.check] }));
  let currentSeen = false;
  for (const st of stages) {
    if (st.done) st.state = 'done';
    else if (!currentSeen) { st.state = 'current'; currentSeen = true; }
    else st.state = 'locked';
  }
  return stages;
}

export function refreshGoalsProgress(S) {
  if (!S || !Array.isArray(S.goals)) return;
  const cObj = getCountry(S.country);
  const netWorth = computeNetWorthLocal(S);
  const annualBenchmark = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year);

  for (const g of S.goals) {
    /* The passport ambition was once stamped done by living abroad alone. A stamp the citizenships do not back, and no latch records, is cleared, for this ambition only. */
    if (g.id === 'g_ambition' && S.ambition === 'global_passport' && g.done && !hasSecondStatusAbroad(S) && !(g.latched && g.latched.second_passport)) {
      g.done = false; delete g.doneYear; delete g.doneAge;
      const held = (S.legal?.citizenships || []).map(c => getCountry(c).name);
      recordJournal(S, `Your ambition was recorded as reached under a rule that counted living abroad. It now needs permanent residency or a second citizenship, and ${held.length === 1 ? `your only citizenship is ${held[0]}` : held.length ? `you hold ${held.join(' and ')}` : 'you hold none recorded'}.`, 'life');
    }
    /* Latch what is true now, then the goal is done when every stage is. The stamp below only records when. */
    latchGoalStages(S, g);
    /* A stamp its stages do not back is not a finished goal: clear it, so
       the count, the card and the Legacy Score all read the same truth. */
    if (g.done && isStagedGoal(g) && !goalIsComplete(S, g)) {
      g.done = false; delete g.doneYear; delete g.doneAge; delete g.doneMonth;
    }
    if (g.done) continue;
    if (isStagedGoal(g) && goalIsComplete(S, g)) g.done = true;
    /* v2.12 item 1 — a save-for-this goal is done when the money is saved:
       liquid funds (cash + savings) reach the goal's target price. */
    if (g.kind === 'save_property' && !g.done && liquidFundsLocal(S) >= (g.target || 0)) {
      g.done = true;
    }
    /* v2.13 — stamp WHEN a goal completed, on the transition only (goals
       already done keep no stamp, so nothing is ever backdated or guessed).
       The progress system needs the stamp: a goal that completes at age 0
       is birth circumstance (g_family completes on the first advance
       because a newborn's family already counts as a trusted circle), not
       something the player did, and must not earn the Goal Completed
       milestone. */
    if (g.done) { g.doneYear = S.year; g.doneAge = S.player ? S.player.age : 0; }
  }
}