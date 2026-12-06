import assert from 'node:assert/strict';
import { COUNTRIES } from '../src/data/countries.js';
import { RESIDENTIAL_YIELD_ANCHORS, residentialYieldFor } from '../src/data/residentialYields.js';
import { residentialMarketRentNative, lateChanceFor } from '../src/systems/propertyLandlord.js';
const counts = { measured: 0, derived: 0, estimate: 0 };
for (const id of Object.keys(COUNTRIES)) {
  const rows = RESIDENTIAL_YIELD_ANCHORS[id];
  assert.deepEqual(rows.map(r => r.year), [1990, 2000, 2010, 2020, 2026]);
  for (const r of rows) {
    assert.ok(r.pct > 0 && r.pct < 25);
    assert.ok(r.reason && r.source && r.source.title);
    assert.ok(r.kind in counts); counts[r.kind]++;
    if (r.kind === 'measured') assert.ok(r.source.url);
    if (r.kind === 'derived') assert.ok(r.proxyCountry);
    assert.equal(residentialYieldFor(id, r.year).pct, r.pct);
  }
  const expected = (rows[0].pct + rows[1].pct) / 2;
  assert.ok(Math.abs(residentialYieldFor(id, 1995).pct - expected) < 1e-10);
}
assert.deepEqual(counts, { measured: 6, derived: 0, estimate: 84 });
assert.equal(residentialYieldFor('egy', 1990).kind, 'estimate');
assert.equal(lateChanceFor(65), 0.0525);
assert.equal(lateChanceFor(100), 0);
assert.equal(lateChanceFor(0), 0.15);
const S = { country: 'gbr', year: 2000 };
const prop = { country: 'gbr', nativeValue: 300000 };
assert.equal(residentialMarketRentNative(S, prop), Math.round(300000 * .0813 / 12));
assert.equal(prop.nativeValue, 300000, 'rent never rewrites property value');
console.log('v507 recovered yields:', counts);

const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { normalizeLandlordState, landlordRentForMonth, effectiveMonthlyRentNative, tenantArrearsLocal } = await import('../src/systems/propertyLandlord.js');
const life = createNewLifeState({ country: 'gbr', seed: 82 }); ensureExtendedState(life);
life.year = 1997; life.month = 4; life.housing.currentHomeId = null;
life.propertyMarket = { gbr: { state: 'stable', rentIndex: 1, priceIndex: 1, history: [] } };
const home = { id: 'fixture-flat', name: 'Fixture flat', country: 'gbr', nativeValue: 300000, valueLocal: 300000, nativeMonthlyRent: 5000, conditionPct: 80, rentedOut: true, tenantMode: 'long_term' };
life.housing.properties = [home];
const L = normalizeLandlordState(life, home);
L.tenant = { personId: 'fixture-tenant', name: 'Fixture tenant', reliability: 65, relationship: 70, lateMonths: 0, arrearsLocal: 0 };
assert.equal(effectiveMonthlyRentNative(life, home), 1851);
let late = 0;
for (let m = 0; m < 200; m++) { const r = landlordRentForMonth(life, home); if (r.late || r.amount === 0) late++; }
assert.equal(late, 11, 'same-seed 200-month tenancy, 5.5% late');
/* The estate patch (deploy 24) made the catch-up a decision: a tenant of reliability 70 or below clears arrears only on an
   agreed payment plan. This test used to assert that every tenant catches up on their own, which would have overridden that
   decision, so it now pins the decision: without the plan the arrears stand, and with the plan they clear. */
assert.ok(tenantArrearsLocal(life, home, L.tenant) > 0, 'a tenant of reliability 65 does not clear arrears without a payment plan');
L.tenant.paymentPlan = true;
for (let m = 0; m < 200 && L.tenant.arrearsLocal > 0; m++) landlordRentForMonth(life, home);
assert.equal(L.tenant.arrearsLocal, 0, 'on a payment plan the arrears clear');
assert.equal(home.nativeValue, 300000);
/* THE TENANT'S PAY IS THE BOARD'S, AT THE LOWEST RUNG WHOSE PAY KEEPS THE RENT NEAR A THIRD OF IT, never lifted to fit the rent.
   This replaces the estate patch's rule (rent <= wage x 1.7 x 0.45, a threshold under which rent can be 76.5% of one wage). */
{
  const { findTenant } = await import('../src/systems/propertyLandlord.js');
  const mk = (value) => { const S = createNewLifeState({ country: 'gbr', seed: 83 }); ensureExtendedState(S); S.year = 1997; S.month = 4; S.housing.currentHomeId = null;
    const p = { id: 'f', name: 'Fixture flat', country: 'gbr', nativeValue: value, valueLocal: value, nativeMonthlyRent: 1, conditionPct: 100, rentedOut: true, tenantMode: 'long_term' };
    S.housing.properties = [p]; return { S, p }; };
  { const { S, p } = mk(120000); const rent = effectiveMonthlyRentNative(S, p);
    {const _r=findTenant(S, p);assert.ok(_r.ok,"findTenant(S, p) refused: "+_r.msg);} const t = normalizeLandlordState(S, p).tenant; const pay = S.people[t.personId].career.monthlyIncomeNative;
    assert.ok(pay >= rent * 3, `a rent of ${rent} is carried by a pay of ${pay}: a third of it or less`);
    /* v676y - the pool now runs to senior titles and the pay carries an employer/person premium on the rung, so the ceiling on
       "not the top of the board" is the board's own top rather than five times the rent. What must hold is the rule itself. */
    assert.ok(pay >= rent / 0.4, 'the pay clears the 40% line: ' + pay + ' against a rent of ' + rent);
    assert.ok(pay <= 400000, 'and it is a board wage, not one invented to fit the rent'); }
  { const { S, p } = mk(30000000); const rent = effectiveMonthlyRentNative(S, p);
    const found = findTenant(S, p);
    if (!found.ok) { assert.ok(true, 'once rentAffordability exists (0085) a rent nobody can carry is refused before any tenant is drawn'); }
    else { const t = normalizeLandlordState(S, p).tenant; const pay = S.people[t.personId].career.monthlyIncomeNative;
    assert.ok(pay > 0 && pay < rent, `pay ${pay} is not lifted to fit a rent of ${rent} that nobody could carry`); } }
}
console.log('200-month fixture: 11 late, arrears stand without a plan and clear on one');
