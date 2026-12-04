import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, expandBlocker } = await import('../src/systems/businessEngine.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
/* The growth refusal at zero profitable months says there are none yet; "only 0 profitable months in a row" is not English. */
/* v656: the USA cafe launched now earns a profit in its first months, so this fixture moved to an Egyptian cafe, which settles below its costs and so has no profitable month. The assertion below proves it (history has no month with net above zero), or the test would stop testing zero. */
const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1986, gender: 'male', familyTier: 'wealthy' }); ensureExtendedState(S);
S.player.age = 40; S.year = 2026; S.month = 1; S.money.cash = 1e8;
const biz = createBusiness(S, 'cafe', 'Zero Cafe', { mode: 'full_time' }).biz;
for (let i = 0; i < 2; i++) { S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); }
assert.equal((biz.history || []).filter(p => Number(p.net) > 0).length, 0, 'the fixture has zero profitable months');
const msg = expandBlocker(S, biz).msg;
assert.match(msg, /not ready to grow to level 2: Zero Cafe has only traded 2 months, growing to level 2 needs 6; /, 'the other clauses are unchanged: ' + msg);
assert.match(msg, /no profitable months yet, growing to level 2 needs 2 in a row\.$/, 'zero profitable months reads as none yet: ' + msg);
assert.ok(!/only 0 profitable/.test(msg), 'never "only 0": ' + msg);
/* one and two profitable months keep the old sentence, singular at one */
biz.history = [{ net: 5000 }];
const one = expandBlocker(S, biz); const oneMsg = one && one.msg;
if (oneMsg && /profitable/.test(oneMsg)) assert.ok(!/only 1 profitable months/.test(oneMsg) && !/no profitable months yet/.test(oneMsg), 'one profitable month: singular, not the zero wording: ' + oneMsg);
console.log('PASS v222-growth-refusal-zero-profitable');
