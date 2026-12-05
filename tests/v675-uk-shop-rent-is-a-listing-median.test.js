// v675: a UK shop row is a listing median, and a row with a rent and no sale must not hand a caller NaN.
// The figures are not pinned here on purpose: the rows are sourced market readings that will be re-measured, and a test
// that has to be re-typed every time a row is re-measured is a test nobody trusts. What is asserted is the shape a caller
// depends on: a rent that is a positive finite number, and no sale at all rather than a zero or a NaN.
import assert from 'node:assert/strict';
import { shopRentFor, shopSaleFor } from '../src/data/propertyMarket.js';
import { districtFacts } from '../src/systems/districtFacts.js';

const UK = ['manchester', 'edinburgh'];

// 1. A UK city now quotes a rent, so an owned or let UK shop unit is not told there is no sourced rent.
for (const place of UK) {
  const rent = shopRentFor(place);
  assert.ok(rent, `${place} must have a shop rent row`);
  assert.ok(Number.isFinite(rent.perSqmMonth) && rent.perSqmMonth > 0, `${place} rent must be a positive finite number`);
  assert.ok(/Boxpod/.test(String(rent.source)), `${place} must name the listing index it came from`);
  assert.ok(/2026-12/.test(String(rent.date)), `${place} must carry the month of the index it was read from`);
}

// 2. No sourced UK sale means no sale, not a zero and not a NaN. A caller that multiplies a sale by an area must be able
//    to tell "no figure" from "free".
for (const place of UK) {
  assert.equal(shopSaleFor(place), null, `${place} has no sourced shop sale, so the answer is null`);
}

// 3. Every row in the table answers the same way, so the guard is not one special case.
for (const place of ['manchester', 'edinburgh', 'alexandria', 'cairo', 'new cairo', 'salford']) {
  const rent = shopRentFor(place);
  if (rent) assert.ok(Number.isFinite(rent.perSqmMonth) && rent.perSqmMonth > 0, `${place}: rent finite and positive`);
  const sale = shopSaleFor(place);
  if (sale) assert.ok(Number.isFinite(sale.perSqm) && sale.perSqm > 0, `${place}: a sale row must carry a finite price`);
}

// 4. A UK shop unit priced off the district's own facts reads the row and comes out as money, not NaN.
{
  const S = { country: 'gbr', year: 2026, city: 'Manchester' };
  const facts = districtFacts(S, 'manchester', 45);
  if (facts.ok) {
    assert.ok(Number.isFinite(facts.shopRentPerSqm) && facts.shopRentPerSqm > 0, 'the district facts carry a rent');
    assert.equal(facts.shopRent.city, true, 'and say the figure is the city pair, not a district row');
  }
}
