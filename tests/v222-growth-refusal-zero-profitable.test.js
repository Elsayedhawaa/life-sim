import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, expandBlocker } = await import('../src/systems/businessEngine.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
/* The growth refusal at zero profitable months says there are none yet; "only 0 profitable months in a row" is not English. */
/* THE SCENE IS BUILT, NOT FOUND. This file is about the wording of the growth refusal when a shop has no profitable month. Earlier versions
   relied on an Egyptian cafe settling below its costs, which was true only while a phantom fixed cost sat in the catalogue (v686 removed it and the
   shop earned in two months). So the shop is made unprofitable on purpose: its premises cost a thousand times anything a cafe can take in a month,
   so the arithmetic says no month can profit, whatever the cost model or the era. That is proved below as SETUP, not as the test's claim. */
const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1986, gender: 'male', familyTier: 'wealthy' }); ensureExtendedState(S);
S.player.age = 40; S.year = 2026; S.month = 1; S.money.cash = 1e12;
const biz = createBusiness(S, 'cafe', 'Zero Cafe', { mode: 'full_time' }).biz;
const baseRev = Math.max(1, Number(biz.monthlyRev) || 1);
biz.premises = { ...(biz.premises || {}), monthlyRentLocal: Math.round(baseRev * 1000) };
for (let i = 0; i < 2; i++) { S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); }
assert.equal((biz.history || []).length, 2, 'SETUP: the shop traded two months');
assert.ok((biz.history || []).every(p => Number(p.net) <= 0), 'SETUP: no month of this shop is profitable (rent a thousand times its baseline takings): ' + JSON.stringify((biz.history || []).map(p => Math.round(p.net))));
const msg = expandBlocker(S, biz).msg;
assert.match(msg, /not ready to grow to level 2: Zero Cafe has only traded 2 months, growing to level 2 needs 6; /, 'the other clauses are unchanged: ' + msg);
assert.match(msg, /no profitable months yet, growing to level 2 needs 2 in a row\.$/, 'zero profitable months reads as none yet: ' + msg);
assert.ok(!/only 0 profitable/.test(msg), 'never "only 0": ' + msg);
/* one and two profitable months keep the old sentence, singular at one */
biz.history = [{ net: 5000 }];
const one = expandBlocker(S, biz); const oneMsg = one && one.msg;
if (oneMsg && /profitable/.test(oneMsg)) assert.ok(!/only 1 profitable months/.test(oneMsg) && !/no profitable months yet/.test(oneMsg), 'one profitable month: singular, not the zero wording: ' + oneMsg);
console.log('PASS v222-growth-refusal-zero-profitable');
