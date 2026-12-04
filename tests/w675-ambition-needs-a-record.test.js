// A reached ambition needs a record, not a tick. A hand-set done with no doneYear reads not-reached on the
// ambition row AND on the goals screen — the same state, the same answer, from both surfaces.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { refreshGoalsProgress } = await import('../src/core/gameLoop.js');
const { ambitionStatus } = await import('../src/systems/storyLibrary.js');
const { goalProgressDetail } = await import('../src/systems/goalFacts.js');

const S = createNewLifeState({ country: 'egy', seed: 675, birthYear: 1991 });
ensureExtendedState(S);
S.ambition = 'balanced'; S.player.age = 35; S.year = 2026;
S.education.degrees = []; S.education.highSchoolScore = null; S.education.stage = 'none'; S.education.schoolId = null;
S.career.job = null; S.career.yearsExperience = 0; S.career.business = null;
S.money.cash = 0; S.money.savings = 0;
S.housing.mode = 'parents'; S.housing.properties = []; S.housing.currentHomeId = null;
S.relations.spouseIds = []; S.relations.childIds = [];
for (const g of S.goals) { g.done = true; delete g.doneYear; }

const a = ambitionStatus(S);
assert.notEqual(a.state, 'achieved', 'a tick with no year behind it is not a reached ambition');
assert.ok(a.pct < 100, 'the ambition row does not print 100 from a bare tick: ' + a.pct);
assert.ok(!a.reason.includes('Reached earlier'), 'no earned-history caption without a record: ' + a.reason);

const goal = S.goals.find(g => g.id === 'g_ambition');
const row = goalProgressDetail(S, goal);
assert.ok(row.pct < 100, 'the goals screen agrees with the ambition row: ' + row.pct);
assert.ok(!String(row.text).includes('Reached earlier'), 'and it prints no earned-history caption either: ' + row.text);

/* The record path: refreshGoalsProgress stamps doneYear when it closes a goal itself, and then the badge is earned. */
const S2 = createNewLifeState({ country: 'egy', seed: 676, birthYear: 1991 });
ensureExtendedState(S2);
S2.ambition = 'balanced'; S2.player.age = 35; S2.year = 2026;
for (const g of S2.goals) { g.done = true; g.doneYear = 2024; }
assert.equal(ambitionStatus(S2).state, 'achieved', 'a recorded year is a record');
assert.equal(ambitionStatus(S2).pct, 100);
console.log('ok w675 ambition needs a record');
