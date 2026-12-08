// Stability: a non-converged enterprise_retail shop (no sourced/estimated
// shop-volume rate) trades on flat niche takings, so its default floor is
// the small shop its three production heads fit, not a 180 m2 lease sized
// for the six-head household roster. India was the measured case:
// 180 m2 at modelled 640 INR/m2 = 115,200/month on flat takings, margin
// -9.5%; on 45 m2 rent is 28,800 and margin about -1.8%.
// Converged countries keep the 250 m2 household floor. Egypt unchanged.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';

const opened = (country) => {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s);
  s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e10;
  const b = createBusiness(s, 'enterprise_retail', 'F', { mode: 'full_time' }).biz;
  assert.ok(b, `${country} retail business created`);
  const r = companyAction(s, b, 'niche', 0);
  assert.ok(r.ok, `${country} niche 0 chosen: ${r.msg}`);
  return b;
};

const ind = opened('ind');
assert.equal(ind.premises.areaM2, 45, 'India non-converged retail opens on the small shop');
assert.equal(ind.premises.monthlyRentLocal, 28800, 'India rent = modelled 640 INR/m2 x 45 m2');

for (const c of ['sau', 'can', 'che', 'bra']) {
  assert.equal(opened(c).premises.areaM2, 45, `${c} non-converged retail opens on the small shop`);
}
for (const c of ['egy', 'gbr', 'usa', 'deu']) {
  assert.equal(opened(c).premises.areaM2, 250, `${c} converged retail keeps the household floor`);
}
console.log('ok remodel stability retail floor');

// Unknown country yield is strict, not a silent flat 6%.
const { residentialYieldFor } = await import('../src/data/residentialYields.js');
assert.throws(() => residentialYieldFor('xxx', 2026), /no yield row/);
assert.equal(residentialYieldFor('che', 2026).pct, 3.8, 'Switzerland yield is its own modelled row');
console.log('ok remodel stability unknown-country yield');
