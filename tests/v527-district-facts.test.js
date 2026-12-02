import test from 'node:test';
import assert from 'node:assert/strict';
import { districtFacts } from '../src/systems/districtFacts.js';
import { supermarketDemand } from '../src/systems/supermarketDemand.js';
import { shopRentFor } from '../src/data/propertyMarket.js';
const S = { year: 2026, country: 'egy' };
test('the district facts are the demand the floor sells on, not a second copy', () => {
  const f = districtFacts(S, 'Sidi Gaber', 700), d = supermarketDemand({ district: 'Sidi Gaber', floorSqm: 700, year: 2026 });
  assert.equal(f.people, d.pop); assert.equal(f.spendPerHead, d.spendPerHead); assert.equal(f.rivalSqm, d.competingSqm); assert.equal(f.share, d.capture);
});
test('the shop rent is the district rent the build lets at', () => {
  const f = districtFacts(S, 'Sidi Gaber', 700);
  assert.equal(f.shopRentPerSqm, Math.round(shopRentFor('Sidi Gaber').perSqmMonth));
});
test('a district with no population refuses in words', () => {
  const f = districtFacts(S, 'Nowhere', 700); assert.equal(f.ok, false); assert.ok(f.refusal.length > 10);
});
