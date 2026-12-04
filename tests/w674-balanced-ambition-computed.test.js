// The balanced ambition counts goals the save still holds, not ticks stamped when they closed.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, ambitionProgress } = await import('../src/core/schema.js');
const { goalIsComplete } = await import('../src/systems/goalFacts.js');

const S = createNewLifeState({ country: 'egy', seed: 674, birthYear: 1971 });
ensureExtendedState(S);
S.ambition = 'balanced'; S.player.age = 40; S.year = 2011;
S.housing.properties = []; S.housing.currentHomeId = null; S.housing.mode = 'parents';
S.relations.spouseIds = []; S.relations.childIds = [];
for (const g of S.goals) g.done = true;
const computed = ['g_grad', 'g_income', 'g_home', 'g_family'].filter(id => { const g = S.goals.find(x => x.id === id); return !!g && goalIsComplete(S, g); }).length;
assert.ok(computed < 4, 'the fixture has ticks with nothing behind them');
const a = ambitionProgress(S, null);
assert.equal(a.pct, computed * 25, 'the ambition reads the computed count: ' + a.reason);
assert.equal(a.complete, computed === 4);
assert.ok(a.reason.startsWith(`${computed}/4 `), 'the reason names the computed count: ' + a.reason);
console.log('ok w674 balanced ambition computed', a.reason);
