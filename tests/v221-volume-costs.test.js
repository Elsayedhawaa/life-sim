// GAME DESIGN (v554, in businessMonthly.js): the volume cost is DELETED and is not to be replaced with a cousin.
// It charged 85% of the whole other-cost bill again for every multiple of assumed takings, so a shop that sold
// well was billed for selling well. A shop's costs are rent, wages and the goods it bought; goods already scale
// with units sold. This file used to assert that deleted line; it now asserts the design that replaced it:
// a lift does not ride over the anchored door's ceiling (v656), a cut lands on the door, and the goods line
// scales with what was sold. Measured on this fixture: revenueMult 0.6 / 1 / 2.5 settle 38,140 / 63,569 / 63,569.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
function run(mult) {
  const S = createNewLifeState({ country: 'usa', seed: 7, familyTier: 'wealthy', birthYear: 1995 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  const made = B.createBusiness(S, 'cafe', 'T', {}); assert.ok(made.ok, made.msg);
  const biz = S.career.businesses.at(-1); biz.monthEffects = { revenueMult: mult, notes: [] };
  S.month = 4; const pl = computeBusinessMonthFull(S, biz); return { pl, biz };
}
const a = run(1), b = run(2.5), lo = run(0.6);
assert.equal(b.pl.volumeCost, undefined, 'no volume-cost line is charged for selling well');
assert.ok(b.pl.revenue <= a.pl.revenue * 1.01, 'a lift does not ride over the anchored door ceiling: ' + b.pl.revenue + ' against ' + a.pl.revenue);
assert.ok(lo.pl.revenue < a.pl.revenue * 0.75, 'a cut lands on the door: ' + lo.pl.revenue + ' against ' + a.pl.revenue);
assert.ok(lo.pl.goods < a.pl.goods, 'goods scale with what was sold, down as well as up');
assert.ok(Math.abs(lo.pl.goods / lo.pl.revenue - a.pl.goods / a.pl.revenue) < 0.01, 'goods share is the catalogue share at either volume');
console.log('ok v221 volume costs');
