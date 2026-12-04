import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, rentNetOfManagement, effectiveMonthlyRentLocal, landlordSummary, landlordRentForMonth, MANAGEMENT_CUT_PCT } from '../src/systems/propertyLandlord.js';

/* v650 - the rent a landlord sees is one record: gross, the management cut, and what lands. The card's three figures add up,
   and the net is what the ledger pays. One let home in the player's own country and one abroad, so the currency step is covered. */
const S = createNewLifeState({ country: 'egy', seed: 82 }); ensureExtendedState(S);
S.year = 1997; S.month = 4; S.housing.currentHomeId = null;
S.propertyMarket = { egy: { state: 'stable', rentIndex: 1, priceIndex: 1, history: [] }, gbr: { state: 'stable', rentIndex: 1, priceIndex: 1, history: [] } };
const mk = (id, country, v, r) => ({ id, name: id, country, nativeValue: v, valueLocal: v, nativeMonthlyRent: r, conditionPct: 80, rentedOut: true, tenantMode: 'long_term' });
S.housing.properties = [mk('home-egy', 'egy', 5000000, 20000), mk('flat-gbr', 'gbr', 300000, 1500)];
let n = 0;
for (const prop of S.housing.properties) {
  const L = normalizeLandlordState(S, prop);
  L.tenant = { personId: 't' + prop.id, name: 'Tenant', reliability: 100, relationship: 70, lateMonths: 0, arrearsLocal: 0 };
  const r = rentNetOfManagement(S, prop);
  assert.equal(MANAGEMENT_CUT_PCT, 12);
  assert.equal(r.gross, effectiveMonthlyRentLocal(S, prop), 'gross is the one rent function');
  assert.equal(r.gross, r.fee + r.net, 'the card adds up: gross = fee + net');
  assert.ok(Math.abs(r.fee - r.gross * 0.12) <= 0.5, 'fee is 12% of gross to the unit');
  assert.ok(r.gross > 0 && r.net < r.gross);
  assert.deepEqual(landlordSummary(S, prop).rentNet, r, 'the card reads the same record');
  const paid = landlordRentForMonth(S, prop);
  assert.equal(paid.amount, r.net, 'the ledger pays the net the card prints');
  n++;
}
assert.equal(n, 2);
console.log('rent-net-of-management ok');
