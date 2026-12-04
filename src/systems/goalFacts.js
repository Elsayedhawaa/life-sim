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
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';
import { computeNetWorthLocal, liquidFundsLocal, hasHonoredParents, ambitionProgress, hasSecondStatusAbroad, recordJournal } from '../core/schema.js';
import { careerRankPct, ambitionStatus } from './storyLibrary.js';

export function goalIsComplete(S, g) {
  if (!g) return false;
  if (g.kind === 'save_property') return !!g.done;
  const stages = g.stages || [];
  if (!stages.length) return !!g.done;
  return goalStageProgress(S, g).every(st => st.state === 'done');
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
  const closeCircle = Object.values(S.people).filter(p => p && p.alive && p.id !== 'player' && p.rel?.affection >= 75).length;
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
    if (S.housing.mode === 'rent') return { pct: 50, text: 'Renting a home of your own. Buying would finish this goal' };
    return { pct: 0, text: ((S.player?.age ?? 0) < 18 ? 'No home of your own yet. You live with your family until you are 18' : 'No home of your own yet. Rent or buy on the Real Estate tab') };
  }
  if (g.id === 'g_family') {
    const spouse = S.relations.spouseIds.length > 0;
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
export function goalStageProgress(S, g) {
  const cObj = getCountry(S.country);
  const netWorth = computeNetWorthLocal(S);
  const closeCircle = Object.values(S.people).filter(p => p && p.alive && p.id !== 'player' && p.rel?.affection >= 75).length;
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
      case 'has_pay': return (S.career.job?.monthlyGross || 0) > 0 || !!S.career.business || (S.career.yearsExperience || 0) > 0;
      case 'year_in_work': return (S.career.yearsExperience || 0) >= 1 || (S.career.job?.monthsInRole || 0) >= 12;
      case 'has_savings': return (S.money.savings || 0) > 0;
      case 'has_own_home': return ['rent', 'owned'].includes(S.housing.mode) || S.housing.properties.length > 0 || !!S.housing.currentHomeId;
      case 'owns_home': return S.housing.properties.length > 0;
      case 'home_furnished': return furnished;
      case 'one_close_bond': return closeCircle >= 1;
      case 'married_or_three_bonds': return S.relations.spouseIds.length > 0 || closeCircle >= 3;
      case 'married_and_three_bonds': return S.relations.spouseIds.length > 0 && closeCircle >= 3;
      case 'has_passport': return (S.legal.passports || []).length > 0;
      case 'living_abroad': return S.country !== S.homeCountry;
      case 'second_passport': return hasSecondStatusAbroad(S);
      case 'has_business': return !!S.career.business;
      case 'team_of_six': return (S.career.business?.employees || 0) >= 6;
      case 'is_married': return S.relations.spouseIds.length > 0;
      case 'married_or_widowed': return S.relations.spouseIds.length > 0 || (S.relations.widowedSpouseIds || []).length > 0;
      case 'honored_parents': return hasHonoredParents(S);
      case 'has_child': return S.relations.childIds.length > 0;
      case 'top_of_career_track': return (careerRankPct(S) ?? 0) >= 100;
      case 'worth_3x_salary': return netWorth >= annualBenchmark * 3;
      case 'worth_6x_salary': return netWorth >= annualBenchmark * 6;
      default: return false;
    }
  };
  /* A stage is done when its own condition holds, not because the goal around it closed: a finished goal used to tick every step, so a single man read "A married household with three close bonds" as done. */
  const stages = (g.stages || []).map(st => ({ ...st, done: check(st.check) }));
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
    /* The passport ambition was once stamped done by living abroad alone. A stamp the citizenships do not back is cleared, for this ambition only. */
    if (g.id === 'g_ambition' && S.ambition === 'global_passport' && g.done && !hasSecondStatusAbroad(S)) {
      g.done = false; delete g.doneYear; delete g.doneAge;
      const held = (S.legal?.citizenships || []).map(c => getCountry(c).name);
      recordJournal(S, `Your ambition was recorded as reached under a rule that counted living abroad. It now needs permanent residency or a second citizenship, and ${held.length === 1 ? `your only citizenship is ${held[0]}` : held.length ? `you hold ${held.join(' and ')}` : 'you hold none recorded'}.`, 'life');
    }
    if (g.done) continue;
    if (g.id === 'g_grad' && (S.education.degrees.length > 0 || (S.education.highSchoolScore != null && S.education.stage !== 'high'))) { /* the recorded exam result and the recorded stage change (graduated_high) are what complete school, not an age */
      g.done = true;
    }
    if (g.id === 'g_income' && ((S.career.employed && (S.career.job?.monthlyGross || 0) > 0) || S.career.business)) {
      g.done = true;
    }
    if (g.id === 'g_home' && S.housing.properties.length > 0) {
      g.done = true;
    }
    const closeCircle = Object.values(S.people).filter(p => p && p.alive && p.id !== 'player' && p.rel?.affection >= 75).length;
    if (g.id === 'g_family' && (S.relations.spouseIds.length > 0 || (closeCircle >= 3 && (S.player?.age ?? 0) >= 18))) { /* opening pass: a child's close circle is the household they were born into, not a goal they finished; it completed at age 1 in about four lives in nine */
      g.done = true;
    }
    if (g.id === 'g_ambition') {
      if(ambitionProgress(S,careerRankPct(S)).complete)g.done=true;
    }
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