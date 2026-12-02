// w491: the property market data. City before country, rent stored per unit and derived per sqm, sourced figures
// only, and a null market for eras the sheet has no sourced figures for.
import assert from 'node:assert/strict';
import { PROPERTY_MARKET, UNIT_TYPES, PROJECT_TYPES, AMENITY_SETS, LAND_PRICE_PER_SQM, getMarket, unitRentPerMonth, unitSizeFor, rentPerSqm } from '../src/data/propertyMarket.js';
const egy = getMarket('egypt', 2026, 'alexandria');
assert.equal(egy.salePricePerSqm, 38462, 'Alexandria sale price per sqm');
assert.equal(egy.referenceUnit.sizeSqm, 150);
assert.equal(egy.referenceUnit.rentPerMonth, 22750, 'Alexandria reference unit rent, midpoint of the listings');
assert.equal(Math.round(rentPerSqm(egy.referenceUnit.rentPerMonth, egy.referenceUnit.sizeSqm)), 152, 'E£152 per sqm a month');
assert.ok(Math.abs(egy.grossYieldPct - 4.73) < 0.001);
assert.equal(egy.fromCity, true);
assert.equal(egy.verifiedRent, true, 'Alexandria rent was checked against listings');
/* one path that proves the country block and the city both carry what a build needs */
assert.equal(egy.constructionCostPerSqm, 6500, 'city lookup still carries the construction cost');
assert.ok(egy.referenceUnit && egy.referenceUnit.rentPerMonth > 0, 'city lookup carries a reference unit');
const fallback = getMarket('egypt', 2026);
assert.equal(fallback.constructionCostPerSqm, 6500);
assert.ok(fallback.referenceUnit && fallback.referenceUnit.rentPerMonth > 0, 'country fallback can rent');
assert.equal(fallback.fromCity, false);
/* every country in the table carries construction cost, HOA and a reference unit */
for (const [key, m] of Object.entries(PROPERTY_MARKET)) {
  assert.ok(m.country.constructionCostPerSqm > 0, key + ' construction cost');
  assert.ok(m.country.hoaPerUnitMonth && m.country.hoaPerUnitMonth.low > 0, key + ' HOA');
  assert.ok(m.country.referenceUnit && m.country.referenceUnit.rentPerMonth > 0, key + ' reference unit');
  assert.ok(m.country.source, key + ' source');
  const derived = rentPerSqm(m.country.referenceUnit.rentPerMonth, m.country.referenceUnit.sizeSqm);
  const implied = m.country.salePricePerSqm * m.country.grossYieldPct / 100 / 12;
  /* rent is the softer figure: a warning band, not an equality, so a measured rent replacing a derived one passes */
  assert.ok(derived > implied * 0.5 && derived < implied * 2, key + ' rent within a factor of two of price x yield');
}
assert.equal(getMarket('uk', 2010), null, 'no sourced UK 2010 figures, so it stays unwired');
assert.equal(getMarket('japan', 1999), null, 'no sourced Japan 1999 figures, so it stays unwired');
for (const m of Object.values(PROPERTY_MARKET)) for (const c of Object.values(m.cities)) assert.ok(c.source, 'city carries its source');
/* unit sizes are per city where measured, global default elsewhere */
assert.equal(unitSizeFor('tokyo', 'apartment'), 75.05);
assert.equal(unitSizeFor('new_york', 'apartment'), 105.4);
assert.equal(unitSizeFor('london', 'apartment'), 96.1);
assert.equal(unitSizeFor('cairo', 'apartment'), 150);
assert.equal(unitSizeFor('alexandria', 'apartment'), 150);
assert.equal(unitSizeFor('somewhere_else', 'apartment'), UNIT_TYPES.find(u => u.id === 'apartment').sizeSqm, 'global default elsewhere');
assert.equal(unitSizeFor('tokyo', 'villa'), UNIT_TYPES.find(u => u.id === 'villa').sizeSqm, 'city size only overrides the city-sized kind');
const unitIds = new Set(UNIT_TYPES.map(u => u.id));
assert.ok(unitIds.has('office'), 'office is a unit kind');
for (const p of PROJECT_TYPES) {
  for (const u of p.units) assert.ok(unitIds.has(u), p.id + ' uses a real unit kind: ' + u);
  assert.ok(AMENITY_SETS[p.amenitySet], p.id + ' amenity set exists');
}
assert.ok(PROJECT_TYPES.find(p => p.id === 'office_building').units.includes('office'), 'an office building can hold offices');
for (const set of Object.values(AMENITY_SETS)) assert.ok(!set.includes('retail_units'), 'retail units are a unit kind, not an amenity');
assert.equal(LAND_PRICE_PER_SQM.cairo.value, 25000, 'Cairo land figure is the sourced working number');
assert.equal(unitRentPerMonth(egy, 'apartment', 'alexandria'), 22750, 'a 150 sqm flat rents at the reference figure');
assert.ok(unitRentPerMonth(egy, 'villa', 'alexandria') > unitRentPerMonth(egy, 'apartment', 'alexandria'), 'a bigger unit rents higher');
assert.equal(unitRentPerMonth(null, 'apartment'), null, 'a null market returns null rent rather than throwing');
console.log('w491 ok - alexandria', egy.salePricePerSqm, 'per sqm, rent', egy.referenceUnit.rentPerMonth, 'per', egy.referenceUnit.sizeSqm, 'sqm');
