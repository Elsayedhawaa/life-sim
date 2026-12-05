import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findTenant, tickLandlordMonth, endTenancy, effectiveMonthlyRentNative, normalizeLandlordState } from '../src/systems/propertyLandlord.js';

/* v645 - a tenant who leaves owing rent has the deposit set against it before any is returned (the eviction path's order), the
   journal says so and names the home by what it is, and the stored rent is the rent the tenancy charges. */
function scene(shape = 'villa') {
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.city = 'Cairo';
  /* v676w - the fixture home is one a tenant can carry: since the 40% rule a tenancy does not start on a rent above 40% of the
   tenant's pay, and an 8.9m EGP villa in 2026 lets for 34,930 EGP/mo against a 26,522 ceiling. The mechanics under test (rent,
   fee, net, arrears, the ceiling gating letting only) are unchanged by the figure. */
const v = 4000000;
  const p = { id: 'prop_t', name: 'Custom-Built Villa', country: 'egy', city: 'Cairo', shape, valueLocal: v, nativeValue: v, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, monthsLeft: 0, furnishedRooms: {}, upgrades: [] };
  S.housing.properties.push(p);
  assert.ok(findTenant(S, p, { postNow: true }).ok);
  return { S, p };
}
{ // one rent: after a tick the stored figure is the effective one
  const { S, p } = scene(); S.month++; tickLandlordMonth(S, p);
  assert.equal(p.nativeMonthlyRent, effectiveMonthlyRentNative(S, p));
}
{ // arrears above the deposit: deposit all kept, nothing returned, the rest still owed, the word is home
  const { S, p } = scene(); const L = normalizeLandlordState(S, p); const dep = L.deposit.amountLocal;
  L.tenant.arrearsLocal = dep + 5000; const cash = S.money.cash;
  endTenancy(S, p, 'test');
  assert.equal(S.money.cash, cash); assert.equal(L.tenant, null);
  const line = S.journal.map(j => j.text || j.message || j).join('\n');
  assert.ok(/The home was in good order/.test(line) && !/flat/.test(line.split('\n').slice(-3).join('\n')));
}
{ // arrears below the deposit: only the rest goes back
  const { S, p } = scene(); const L = normalizeLandlordState(S, p); const dep = L.deposit.amountLocal; const t = L.tenant;
  t.arrearsLocal = 10000; const cash = S.money.cash;
  endTenancy(S, p, 'test');
  assert.equal(Math.round(cash - S.money.cash), dep - 10000); assert.equal(t.arrearsLocal, 0);
}
{ // no arrears: unchanged, full deposit back
  const { S, p } = scene(); const L = normalizeLandlordState(S, p); const dep = L.deposit.amountLocal; const cash = S.money.cash;
  endTenancy(S, p, 'test'); assert.equal(Math.round(cash - S.money.cash), dep);
}
{ // a flat is still a flat
  const { S, p } = scene('apartment'); endTenancy(S, p, 'test');
  assert.ok(/The flat was in good order/.test(S.journal.map(j => j.text || j.message || j).join('\n')));
}
console.log('v645 ok');
console.log('v645 ok');
