// w491: the property market data. Sourced figures only, city before country, rent stored per unit and derived per sqm.
import assert from 'node:assert/strict';
import { PROPERTY_MARKET, UNIT_TYPES, PROJECT_TYPES, AMENITY_SETS, getMarket, unitRentPerMonth, rentPerSqm } from '../src/data/propertyMarket.js';
const egy = getMarket('egypt', 2026, 'alexandria');
assert.equal(egy.salePricePerSqm, 38462, 'Alexandria sale price per sqm from the sheet');
assert.equal(egy.referenceUnit.rentPerMonth, 19000, 'Alexandria reference unit rent');
assert.equal(egy.referenceUnit.sizeSqm, 120);
assert.equal(Math.round(rentPerSqm(egy.referenceUnit.rentPerMonth, egy.referenceUnit.sizeSqm)), 158, 'about E£158 per sqm a month');
assert.ok(Math.abs(egy.grossYieldPct - 4.94) < 0.001);
assert.equal(egy.fromCity, true);
assert.equal(getMarket('egypt', 2026).salePricePerSqm, 39491, 'country fallback when no city is named');
for (const key of ['usa_2026', 'japan_2026', 'india_2026']) {
  const m = PROPERTY_MARKET[key];
  assert.ok(m.country.source && m.country.constructionCostPerSqm > 0, key + ' has a sourced construction cost');
  assert.equal(m.verifiedRent, false, key + ' rent is unverified until v2');
  const derived = rentPerSqm(m.country.referenceUnit.rentPerMonth, m.country.referenceUnit.sizeSqm);
  assert.ok(Math.abs(derived - m.country.salePricePerSqm * m.country.grossYieldPct / 100 / 12) < 2, key + ' rent agrees with price x yield');
}
assert.equal(getMarket('uk', 2010), null, 'no sourced UK 2010 figures, so it stays unwired');
assert.equal(getMarket('japan', 1999), null, 'no sourced Japan 1999 figures, so it stays unwired');
for (const m of Object.values(PROPERTY_MARKET)) for (const c of Object.values(m.cities)) assert.ok(c.source, 'city carries its source');
const unitIds = new Set(UNIT_TYPES.map(u => u.id));
for (const p of PROJECT_TYPES) {
  for (const u of p.units) assert.ok(unitIds.has(u), p.id + ' uses a real unit type: ' + u);
  assert.ok(AMENITY_SETS[p.amenitySet], p.id + ' amenity set exists');
}
assert.equal(unitRentPerMonth(egy, 'apartment'), 19000, 'a 120 sqm flat rents at the reference figure');
assert.ok(unitRentPerMonth(egy, 'villa') > unitRentPerMonth(egy, 'apartment'), 'a bigger unit rents higher');
console.log('w491 ok - alexandria', egy.salePricePerSqm, 'per sqm, rent', egy.referenceUnit.rentPerMonth, 'per', egy.referenceUnit.sizeSqm, 'sqm');
