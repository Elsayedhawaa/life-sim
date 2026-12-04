import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js');
const bp = await import('../src/systems/businessPremises.js'); const g = await import('../src/core/gameLoop.js');
/* DESIGN CALL (the owner's): a tech founder launches in the Home studio at rent 0, capped at level 2. The startup's office ladder
   opens at rent 0 (TECH_OFFICES), so the trade is one a home may hold and the premises must survive settlement: this test settles
   twelve months and reads the premises, the rent charged and the refusal every month. */
const S = sc.createNewLifeState({ country: 'usa', seed: 7, birthYear: 1990 }); sc.ensureExtendedState(S);
S.player.age = 35; S.year = 2026; S.month = 1; S.money.cash = 5e8;
const biz = be.createBusiness(S, 'tech_founder', 'Hawaa Labs', { mode: 'full_time' }).biz;
assert.equal(biz.premises.kind, 'home', 'a tech founder launches in the Home studio');
assert.equal(biz.premises.label, 'Home studio');
assert.equal(Number(biz.premises.monthlyRentLocal) || 0, 0, 'the Home studio costs no rent');
for (let m = 1; m <= 12; m++) {
  S.activeScene = null; g.advanceSingleTurn(S);
  assert.equal(biz.premises.kind, 'home', `month ${m}: the founder is still in the Home studio`);
  assert.equal(biz.premises.label, 'Home studio', `month ${m}: the label is the Home studio`);
  assert.equal(Number(biz.premises.monthlyRentLocal) || 0, 0, `month ${m}: no rent is charged`);
  assert.equal(bp.premisesMonthlyRentLocal(biz), 0, `month ${m}: the P&L charges no rent`);
  assert.equal(bp.businessLevelCap(biz), 2, `month ${m}: the Home studio caps the business at level 2`);
}
biz.level = 2;
const blocker = be.expandCapBlocker(biz);
assert.ok(blocker && /cannot grow past level 2/.test(blocker.msg), `the refusal names the cap: ${blocker && blocker.msg}`);
assert.ok(be.expandBlocker(S, biz), 'growth is refused at the cap');
console.log('Passed v222 tech founder keeps the Home studio');
