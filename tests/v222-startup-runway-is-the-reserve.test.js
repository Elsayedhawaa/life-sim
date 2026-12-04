import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js');
const g = await import('../src/core/gameLoop.js'); const bg = await import('../src/systems/businessGrowth.js'); const ts = await import('../src/systems/techStartup.js');
/* A STARTUP'S RUNWAY IS ITS RESERVE. The banner and the tile measure the same money: with the reserve empty the tile reads
   0 months, and after the player funds it the tile reads the reserve over last month's loss. */
const S = sc.createNewLifeState({ country: 'usa', seed: 7, birthYear: 1990 }); sc.ensureExtendedState(S);
S.player.age = 35; S.year = 2026; S.month = 1; S.money.cash = 5e8;
const biz = be.createBusiness(S, 'tech_founder', 'Hawaa Labs', { mode: 'full_time' }).biz;
S.activeScene = null; g.advanceSingleTurn(S);
assert.ok(biz.lastPL.net < 0, 'the fixture startup loses money');
let rw = bg.businessRunway(S, biz);
assert.equal(rw.equity, 0, 'the runway reads the reserve, which is empty');
assert.equal(rw.months, 0, 'an empty reserve is 0 months, not months of sunk capital');
ts.techAction(S, biz, 'fund-runway', 50000);
rw = bg.businessRunway(S, biz);
assert.equal(rw.equity, biz.tech.reserve, 'after funding, the runway reads the reserve');
assert.equal(rw.months, Math.floor(biz.tech.reserve / Math.abs(biz.lastPL.net)), 'the countdown is the reserve over last month');
assert.ok(rw.months > 0, 'a funded startup has runway');
console.log('Passed v222 startup runway is the reserve');
