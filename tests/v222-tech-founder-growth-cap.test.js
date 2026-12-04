import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js');
const ts = await import('../src/systems/techStartup.js'); const g = await import('../src/core/gameLoop.js');
/* DESIGN CALL (the owner's): a tech founder launches in the Home studio at rent 0, capped at level 2, and the refusal names the next
   room up, read from the startup's own office ladder. This asserts the sentence the Overview prints, built from TECH_OFFICES, so it
   cannot drift from the ladder. */
const S = sc.createNewLifeState({ country: 'usa', seed: 7, birthYear: 1990 }); sc.ensureExtendedState(S);
S.player.age = 35; S.year = 2026; S.month = 1; S.money.cash = 5e8;
const biz = be.createBusiness(S, 'tech_founder', 'Hawaa Labs', { mode: 'full_time' }).biz;
S.activeScene = null; g.advanceSingleTurn(S);
assert.equal(biz.premises.kind, 'home', 'the founder is still in the Home studio after a settlement');
biz.level = 2;
const home = ts.TECH_OFFICES[0], up = ts.TECH_OFFICES[1];
assert.equal(home.label, 'Home studio'); assert.equal(up.label, 'Coworking studio');
assert.equal(be.expandCapBlocker(biz).msg, 'Hawaa Labs works from the Home studio and cannot grow past level 2. The Coworking studio is the next room up.');
assert.equal(be.expandBlocker(S, biz).msg, be.expandCapBlocker(biz).msg, 'the growth path prints the same sentence');
biz.level = 1;
assert.equal(be.expandCapBlocker(biz), null, 'below the cap there is nothing to refuse');
console.log('Passed v222 tech founder growth cap');
