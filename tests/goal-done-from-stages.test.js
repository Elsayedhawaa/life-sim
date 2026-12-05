// A goal is done when every one of its stages is, and a stage that has been true stays true for that goal. One migration, on load, once: it clears a stamp that nothing backs (the passport ambition without a second passport) and nothing else.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, buildStarterGoals } = await import('../src/core/schema.js');
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { SAVE_KEY } = await import('../src/core/saveSafety.js');
const gf = await import('../src/systems/goalFacts.js');
/* v676b (parent ruling, 5 Dec 2026): the load's own words are repairs, so they are kept in the repair log rather than the
   month feed. The guarantee each check below was written for is unchanged and is asserted against that log. Updated for that
   rule, not a fault fixed. */
const { computeLiveLegacyScore, legacyScoreReasons } = await import('../src/systems/healthDirectorEngine.js');

const lines = S => (S.repairLog || []).filter(e => String(e.text || '').includes('counted as finished without the step it needs'));
const mk = (seed, ambition) => { const S = createNewLifeState({ country: 'egy', seed, birthYear: 1970 }); ensureExtendedState(S); S.player.age = 27; S.year = 1997; S.ambition = ambition; S.goals = []; return S; };
const goal = (S, id) => S.goals.find(g => g.id === id);

/* 1. HIS SHAPE: every goal stamped under the old rules, the passport one with no second passport behind it */
{
  const S = createNewLifeState({ country: 'egy', seed: 783, birthYear: 1970 }); ensureExtendedState(S);
  S.player.age = 27; S.year = 1997; S.ambition = 'global_passport'; S.legal.citizenships = ['egy'];
  S.education.degrees = [{ id: 'd' }]; S.education.highSchoolScore = 88; S.education.stage = 'completed'; S.education.schoolId = null;
  S.career.employed = true; S.career.job = { monthlyGross: 9000 };
  S.housing.properties = [{ id: 'h', name: 'Flat', country: 'egy', nativeValue: 1e6, valueLocal: 1e6, valueYear: 1997 }]; S.housing.mode = 'owned';
  S.relations.spouseIds = ['sp'];
  for (const g of S.goals) { g.done = true; g.doneYear = 1989; g.doneAge = 18; }
  /* old stored stage lists, as an old save has them */
  goal(S, 'g_home').stages = [{ id: 's1', label: 'Save a deposit', check: 'has_savings' }, { id: 's2', label: 'Buy a home', check: 'owns_home' }, { id: 's3', label: 'Furnish a room in it', check: 'home_furnished' }];
  S.money.savings = 0;
  const stored = S.goals.filter(g => g.done).length;
  store.set(SAVE_KEY, JSON.stringify(S));
  const L = loadGameFromStorage();
  for (const id of ['g_grad', 'g_income', 'g_home', 'g_family']) assert.equal(gf.goalIsComplete(L, goal(L, id)), true, id + ' stays done');
  assert.equal(goal(L, 'g_ambition').done, false, 'the passport stamp had no second passport behind it');
  assert.equal(gf.completedGoalCount(L), stored - 1);
  const mine = lines(L); assert.equal(mine.length, 1, 'one journal line');
  const after = computeLiveLegacyScore(L);
  assert.ok(mine[0].text.includes(`Your Legacy Score is ${after}, down from ${after + 12}.`), mine[0].text);
  assert.ok(mine[0].text.includes('second passport'), 'it names the open step');
  assert.deepEqual(goal(L, 'g_home').stages.map(s => s.check), ['owns_home'], 'the card shows exactly the gate');
  assert.equal(lines(loadGameFromStorage()).length, 1, 'never twice');
  gf.refreshGoalsProgress(L); assert.equal(lines(L).length, 1); assert.equal(computeLiveLegacyScore(L), after);
}

/* 2. A GRADUATED PLAYER with no school id: school is not a gate, and the migration does not touch the goal */
{
  const S = mk(785, 'balanced'); S.player.age = 24;
  S.education.degrees = [{ id: 'd' }]; S.education.schoolId = null; S.education.stage = 'completed';
  S.goals = createNewLifeState({ country: 'egy', seed: 785, birthYear: 1970 }).goals;
  goal(S, 'g_grad').done = true; goal(S, 'g_grad').doneYear = 1993; goal(S, 'g_grad').doneAge = 22;
  store.set(SAVE_KEY, JSON.stringify(S)); const L = loadGameFromStorage();
  assert.equal(gf.goalIsComplete(L, goal(L, 'g_grad')), true); assert.equal(goal(L, 'g_grad').done, true); assert.equal(lines(L).length, 0);
}

/* 3. A PLAYER WHO MOVED HOME: the second passport latched while he held it; losing it later does not undo the goal, in play or on load */
{
  const S = createNewLifeState({ country: 'egy', seed: 786, birthYear: 1970 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 1999; S.ambition = 'global_passport'; S.goals = buildStarterGoals(S); S.legal.citizenships = ['egy', 'can'];
  gf.refreshGoalsProgress(S);
  assert.equal(goal(S, 'g_ambition').done, true, 'done when the second passport is held');
  assert.equal(goal(S, 'g_ambition').latched.second_passport, 1999, 'latched with the year');
  S.legal.citizenships = ['egy']; S.year = 2003; gf.refreshGoalsProgress(S);
  assert.equal(gf.goalIsComplete(S, goal(S, 'g_ambition')), true, 'it stays done');
  store.set(SAVE_KEY, JSON.stringify(S)); const L = loadGameFromStorage();
  assert.equal(goal(L, 'g_ambition').done, true, 'the load does not clear what the latch backs'); assert.equal(lines(L).length, 0);
}

/* 4. A reader switch needs a fixture where the flag and the computed fact disagree: a team of six let go; a home sold; no savings */
{
  const S = createNewLifeState({ country: 'egy', seed: 787, birthYear: 1970 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2000; S.ambition = 'entrepreneur'; S.goals = buildStarterGoals(S); S.career.business = { employees: 6 };
  S.housing.properties = [{ id: 'h', name: 'Flat', country: 'egy', nativeValue: 1e6, valueLocal: 1e6, valueYear: 2000 }];
  gf.refreshGoalsProgress(S);
  assert.equal(goal(S, 'g_ambition').done, true); assert.equal(goal(S, 'g_home').done, true);
  S.career.business = { employees: 2 }; S.housing.properties = []; S.money.savings = 0; S.year = 2004; gf.refreshGoalsProgress(S);
  assert.equal(gf.goalIsComplete(S, goal(S, 'g_ambition')), true, 'team let go, still done'); assert.equal(gf.goalIsComplete(S, goal(S, 'g_home')), true, 'home sold, still done');
  assert.equal(gf.completedGoalCount(S), S.goals.filter(g => g.done).length, 'one count');
  /* and the other direction: not done, all stages true live, no stamp yet: refresh stamps it once */
  const T = createNewLifeState({ country: 'egy', seed: 788, birthYear: 1970 }); ensureExtendedState(T); T.player.age = 30; T.year = 2000;
  T.housing.properties = [{ id: 'h', name: 'Flat', country: 'egy', nativeValue: 1e6, valueLocal: 1e6, valueYear: 2000 }];
  assert.equal(goal(T, 'g_home').done, false); gf.refreshGoalsProgress(T);
  assert.equal(goal(T, 'g_home').done, true); assert.equal(goal(T, 'g_home').doneYear, 2000);
}

/* 5. A save whose stamps and latches already agree is untouched and silent */
{
  const Q = createNewLifeState({ country: 'egy', seed: 784, birthYear: 1970 }); ensureExtendedState(Q); Q.player.age = 27; Q.year = 1997;
  store.set(SAVE_KEY, JSON.stringify(Q)); const QL = loadGameFromStorage();
  assert.equal(lines(QL).length, 0, 'nothing wrong, nothing said');
  assert.equal(QL.goals.filter(g => g.done).length, Q.goals.filter(g => g.done).length);
}
console.log('ok goal done from stages');
