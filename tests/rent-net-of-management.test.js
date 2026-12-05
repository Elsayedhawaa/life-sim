import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, rentNetOfManagement, effectiveMonthlyRentLocal, landlordSummary, landlordRentForMonth, MANAGEMENT_CUT_PCT, tenantArrearsLocal } from '../src/systems/propertyLandlord.js';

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

/* v650 - arrears paid back are their own ledger line, and the rent line carries only rent. */
{
  const prop = S.housing.properties[0]; const L = normalizeLandlordState(S, prop);
  L.tenant.reliability = 100; L.tenant.arrearsLocal = 100000; L.tenant.lateMonths = 0;
  const net = rentNetOfManagement(S, prop).net;
  const r = landlordRentForMonth(S, prop);
  assert.equal(r.amount, net, 'the rent line is rent only');
  assert.equal(r.arrearsPaid, Math.round(net * 0.5), 'the catch-up is half a month of net rent');
  assert.ok(/^Rent from/.test(r.label) && !/rrears/.test(r.label));
  assert.ok(/^Arrears paid back/.test(r.arrearsLabel));
  /* a3 - read through the one reader: since the arrears became a receivable the tenancy keeps no copy, so the balance that
     falls is the receivable's. The guarantee is unchanged. */
  assert.equal(tenantArrearsLocal(S, prop, L.tenant), 100000 - r.arrearsPaid, 'arrears fall by exactly what the second line shows');
}
/* v676ad - THE FALSE "changes from X a month to Y" SENTENCE IS GONE. It announced a rent change on a home whose lease never moved,
   because the figure it quoted was a field the tick had just rewritten. Nothing replaces it: no correction line, no reworded line. */
{
  const { tickLandlordMonth } = await import('../src/systems/propertyLandlord.js');
  const prop = S.housing.properties[1]; const L = normalizeLandlordState(S, prop);
  L.deposit = { months: 1, amountLocal: 4308, rentAtSigningLocal: 4308 };
  prop.nativeMonthlyRent = 5902; L.rentSigningNoted = false; L.lastRentNative = 0;
  const before = S.journal.length;
  tickLandlordMonth(S, prop);
  const lines = S.journal.slice(0, S.journal.length - before).concat(S.journal.slice(0, 6)).map(j => j.text || j);
  assert.ok(!lines.some(t => /changes from/.test(t)), 'no rent-change sentence is written at all');
  assert.ok(!lines.some(t => /a month becomes|was being charged/.test(t)), 'and nothing stands in its place');
}
console.log('rent notice and arrears split ok');
