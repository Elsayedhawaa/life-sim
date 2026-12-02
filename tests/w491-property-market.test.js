// w491: the property market data. City before country, rent stored per unit and derived per sqm, sourced figures
// only, and a null market for eras the sheet has no sourced figures for.
import assert from 'node:assert/strict';
import { PROPERTY_MARKET, UNIT_TYPES, PROJECT_TYPES, AMENITY_SETS, getMarket, unitRentPerMonth, unitSizeFor, rentPerSqm, constructionFor, landIndexFor, marketPrices } from '../src/data/propertyMarket.js';
const egy = getMarket('egy', 2026, 'alexandria');
assert.equal(egy.newBuildPricePerSqm, 30300, 'Alexandria new-build price per sqm');
assert.equal(egy.landPricePerSqm, 5469, 'Alexandria land per sqm, median of the ordinary district rows');
assert.equal(egy.premiumNewBuildPerSqm, 45200, 'Smouha is carried as the premium tier');
assert.equal(egy.referenceUnit.sizeSqm, 150);
assert.equal(egy.referenceUnit.rentPerMonth, 22750, 'Alexandria reference unit rent, midpoint of the listings');
assert.equal(Math.round(rentPerSqm(egy.referenceUnit.rentPerMonth, egy.referenceUnit.sizeSqm)), 152, 'E£152 per sqm a month');
assert.ok(Math.abs(egy.rentalYieldPct - 4.73) < 0.001, 'rental yield is stated on the resale price');
assert.ok(Math.abs(egy.yieldOnNewBuildPct - 6.01) < 0.001, 'new-build yield is stated on the new-build price');
assert.ok(egy.newBuildPricePerSqm < egy.resalePricePerSqm, 'new build sits below resale in Alexandria, and the block says why');
assert.equal(egy.fromCity, true);
assert.equal(egy.verifiedRent, true, 'Alexandria rent was checked against listings');
/* one path that proves the country block and the city both carry what a build needs */
assert.equal(egy.constructionCostPerSqm, 9850, 'city lookup carries the measured construction cost');
assert.ok(egy.referenceUnit && egy.referenceUnit.rentPerMonth > 0, 'city lookup carries a reference unit');
const fallback = getMarket('egy', 2026);
assert.equal(fallback.constructionCostPerSqm, 9850);
assert.ok(fallback.referenceUnit && fallback.referenceUnit.rentPerMonth > 0, 'country fallback can rent');
assert.equal(fallback.fromCity, false);
/* every country in the table carries construction cost, HOA and a reference unit */
for (const [key, m] of Object.entries(PROPERTY_MARKET)) {
  assert.ok(m.country.constructionCostPerSqm > 0, key + ' construction cost');
  assert.ok(m.country.hoaPerUnitMonth && m.country.hoaPerUnitMonth.low > 0, key + ' HOA');
  assert.ok(m.country.referenceUnit && m.country.referenceUnit.rentPerMonth > 0, key + ' reference unit');
  assert.ok(m.country.source, key + ' source');
  /* every block must be self-consistent: rent per sqm x 12 / price within 10% of the yield it states */
  const blocks = [['country', m.country], ...Object.entries(m.cities)];
  for (const [name, b] of blocks) {
    if (!b.referenceUnit) continue;
    const perSqm = b.referenceUnit.rentPerMonth / b.referenceUnit.sizeSqm;
    /* each stated yield is checked against its own price */
    for (const [price, yieldPct, label] of [
      [b.resalePricePerSqm, b.rentalYieldPct, 'rental yield on resale'],
      [b.newBuildPricePerSqm, b.yieldOnNewBuildPct, 'yield on new build'],
      [b.salePricePerSqm, b.grossYieldPct, 'country yield']
    ]) {
      if (!price || !yieldPct) continue;
      const implied = perSqm * 12 / price * 100;
      assert.ok(Math.abs(implied - yieldPct) / yieldPct < 0.1,
        key + ' ' + name + ' ' + label + ': rent implies ' + implied.toFixed(2) + '% but states ' + yieldPct + '%');
    }
  }
}
/* years other than the anchor come from the price index, and gaps stay gaps */
const j99 = getMarket('jpn', 1999, 'tokyo');
assert.ok(j99 && j99.fromIndex, 'Japan 1999 is priced from the index');
assert.ok(j99.indexRatio > 0.9 && j99.indexRatio < 1.2, 'Japan 1999 sits near the 2025 basis, not smoothed');
assert.ok(j99.referenceUnit.rentPerMonth > 0, 'Japan 1999 carries a rent');
/* v495: Egypt has no sourced house-price series, so this market is now priced off the game's own general price index
   instead of being refused outright; that is what lets a 1987 company price a build at all. Land stays refused. */
{
  const m = getMarket('egy', 2010);
  assert.ok(m, 'Egypt 2010 is priced off the general index, not refused');
  assert.ok(m.constructionCostPerSqm > 0, 'the general-index market carries a construction cost');
  assert.equal(m.landPricePerSqm, null, 'land is still refused without a land index');
  assert.match(String(m.indexBasis), /general price index/, 'the market names its basis');
}
/* v495: a year before a country's own house-price series starts is now priced off the general price index rather than
   refused, the same basis Egypt gets. A country whose build is refused stays refused, and land stays refused. */
{
  const us = getMarket('usa', 1960);
  assert.ok(us && us.constructionCostPerSqm > 0, 'USA 1960 carries a construction cost off the general index');
  assert.ok(us.buildRefused, 'the US build refusal survives');
  assert.equal(us.landPricePerSqm, null, 'USA 1960 has no land price');
  const ind = getMarket('ind', 2005);
  assert.ok(ind && ind.constructionCostPerSqm > 0, 'India 2005 carries a construction cost off the general index');
}
assert.equal(getMarket('uk', 2010), null, 'no UK anchor block in the table yet, so UK stays unwired');
for (const m of Object.values(PROPERTY_MARKET)) for (const c of Object.values(m.cities)) assert.ok(c.source, 'city carries its source');
/* a market record holds a local price, a dollar price and the rate between them, per year */
{
  const mp = marketPrices(egy);
  assert.equal(mp.currency, 'EGP', 'the currency sits on the market record');
  assert.equal(mp.localPerSqm, 30300, 'the local price is the new-build figure');
  assert.equal(mp.usdPerSqm, null, 'no dollar price is filled until a rate is wired');
  assert.equal(mp.fxLocalPerUsd, null, 'and no rate is invented');
  assert.equal(marketPrices(getMarket('jpn', 2026, 'tokyo')).currency, 'JPY', 'each market carries its own currency');
}
/* construction cost belongs to the place: the city carries its own figure, band and source */
{
  const c = constructionFor(egy);
  assert.equal(c.perSqm, 9850, 'Alexandria carries the construction cost on the city block');
  assert.equal(c.fromCity, true);
  assert.ok(c.range && c.range.low < c.range.high, 'the city carries its construction band');
  assert.ok(/varnda.com, 26 Nov 2026/.test(c.source), 'and the sheet row it came from');
  const tok = constructionFor(getMarket('jpn', 2026, 'tokyo'));
  assert.equal(tok.perSqm, 391434, 'Tokyo carries its own construction cost');
  assert.equal(constructionFor({ currency: 'X' }), null, 'a market with no construction figure has none');
}
/* no land index exists, so no era but the anchor has a land price */
assert.equal(landIndexFor('jpn', 1999), null, 'there is no sourced land index to carry land back with');
/* unit sizes are per city where measured, the country size next, the global default last */
assert.equal(unitSizeFor(null, 'apartment', getMarket('jpn', 2026, 'tokyo')), 75.05, 'the country measured size carries a build with no city');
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
assert.equal(getMarket('egy', 2026, 'cairo').landPricePerSqm, 20176, 'New Cairo land is the sourced figure');
assert.equal(unitRentPerMonth(egy, 'apartment', 'alexandria'), 22750, 'a 150 sqm flat rents at the reference figure');
assert.ok(unitRentPerMonth(egy, 'villa', 'alexandria') > unitRentPerMonth(egy, 'apartment', 'alexandria'), 'a bigger unit rents higher');
assert.equal(unitRentPerMonth(null, 'apartment'), null, 'a null market returns null rent rather than throwing');
console.log('w491 ok - alexandria new build', egy.newBuildPricePerSqm, 'land', egy.landPricePerSqm, 'rent', egy.referenceUnit.rentPerMonth, 'per', egy.referenceUnit.sizeSqm, 'sqm');
