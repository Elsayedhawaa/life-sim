import assert from 'node:assert/strict';
/* A BOUGHT SHOP SAYS WHAT A LAUNCHED ONE SAYS. The purchase message named the part-time cut as "revenue x0.6" and left the wage
   side out, while the launch card says takings 60% and wages 45% of the full-time bill. This asserts the message buyBusiness
   returns, built from the same constants the launch card uses. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const acq = await import('../src/systems/businessAcquisitions.js');
const eng = await import('../src/systems/businessEngine.js');
function buy(mode) {
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990 }));
  S.player.age = 35; S.year = 2026; S.month = 3; S.money.cash = 5e8;
  const l = acq.addForSaleListing(S, {});
  assert.ok(l, 'a listing exists');
  return acq.buyBusiness(S, l.id, { mode, diligent: false });
}
const part = buy('part_time');
assert.ok(part.ok, `the purchase completes: ${part.msg}`);
const rev = Math.round(eng.BUSINESS_PART_TIME_REV_MULT * 100);
const wage = Math.round(eng.BUSINESS_PART_TIME_HOURS / eng.BUSINESS_FULL_TIME_HOURS * 100);
assert.ok(part.msg.includes(`part-time, ${eng.BUSINESS_PART_TIME_HOURS} hours a week: takings ${rev}% of full-time, wages ${wage}% of the full-time bill.`), `part-time message: ${part.msg}`);
assert.ok(!/×0\.6|x0\.6/.test(part.msg), 'no bare multiplier is printed');
const full = buy('full_time');
assert.ok(full.ok && full.msg.includes(`full-time, ${eng.BUSINESS_FULL_TIME_HOURS} hours a week.`), `full-time message: ${full.msg}`);
console.log('Passed v223 acquired shop hours wording');
