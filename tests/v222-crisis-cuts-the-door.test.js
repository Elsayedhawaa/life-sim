import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js'); const bm = await import('../src/systems/businessMonthly.js');
/* DESIGN CALL (the owner's): a crisis cuts the number of customers who walk through the door, not the price of what they buy. The world
   multiplier acts on the door's demand, the sold item lines follow, and takings are those lines. Twin cafe in September 2008, same seed:
   takings at multiplier 0.85 are 0.850 of the no-crisis takings and at 0.90 are 0.900. At the parent of a06642e3 this ratio was 0.850;
   after v558 set takings to the sold lines it was 1.000 and a crisis cost a shop nothing. */
const month = (m) => {
  const S = sc.createNewLifeState({ country: 'usa', seed: 7, birthYear: 1970 }); sc.ensureExtendedState(S);
  S.player.age = 38; S.year = 2008; S.month = 9; S.money.cash = 5e7;
  const b = be.createBusiness(S, 'cafe', 'Twin', { mode: 'full_time' }).biz;
  return bm.computeBusinessMonthFull(S, b, { worldRevenueMult: m });
};
const calm = month(1);
for (const m of [0.85, 0.9]) {
  const pl = month(m);
  assert.ok(Math.abs(pl.revenue / calm.revenue - m) < 0.002, `crisis x${m}: takings ${pl.revenue} against ${calm.revenue} is ${(pl.revenue / calm.revenue).toFixed(3)}`);
  assert.equal(pl.revenue, Math.round(pl.items.reduce((n, i) => n + i.revenue, 0)), 'takings are still the sold item lines');
  assert.ok(pl.net < calm.net, `crisis x${m}: the shop earns less (${pl.net} against ${calm.net})`);
  assert.ok(!(pl.unsoldMoney < 0), 'no negative unsold money: the door was cut, not the price');
}
assert.equal(calm.revenue, month(1).revenue, 'a month with no crisis is the same month');
console.log('Passed v222 crisis cuts the door');
