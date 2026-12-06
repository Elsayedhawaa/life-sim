import assert from'node:assert/strict';
import{unitPriceFor,unitPriceRows}from'../src/data/unitPrices.js';
/* v741 - A SHOP'S UNIT IS AN ITEM, AND TWO COUNTRIES HAVE PUBLISHED WHAT ONE IS WORTH.
   Retail had no unit row at all, so its price came from a fraction of a salary base - a number that sits near a price rather than
   being one. Britain and America have a published basket with a published item count, so the item is the basket divided by its
   own count from the same report and the same year. Egypt and Germany have no published basket and are left out: the row is
   absent and the caller says the price is unsourced, rather than the model inventing a figure and printing it as a fact. */
const five = r => ['unit', 'price', 'basis', 'source', 'minutes'].every(k => r[k] !== undefined && r[k] !== '' && r[k] !== null);
const gbr = unitPriceFor('retail', 'gbr');
assert.ok(gbr, 'Britain has a retail unit row');
assert.equal(gbr.unit, 'item', 'the unit is an item');
assert.equal(gbr.price, 4.22, 'and one item is 13.09 over 3.1 items');
assert.ok(/ACS Forecourt/.test(gbr.source), 'sourced from the ACS forecourt report: ' + gbr.source);
assert.ok(five(gbr), 'and the row carries all five things that make it a fact');
const usa = unitPriceFor('retail', 'usa');
assert.ok(usa, 'America has a retail unit row');
assert.equal(usa.price, 3.66, 'one item is 7.69 over about 2.1 items');
assert.ok(/NACS/.test(usa.source), 'sourced from NACS: ' + usa.source);
assert.equal(unitPriceFor('retail', 'egy'), null, 'Egypt has no published basket, so it has no row rather than a guess');
assert.equal(unitPriceFor('retail', 'deu'), null, 'and neither does Germany');
for (const row of unitPriceRows()) assert.ok(five(row), 'every unit price row carries its five facts: ' + row.sector + ' ' + row.country);
console.log('ok v741 retail unit rows');

/* v743 - AND THE ROW IS THE WRONG POPULATION FOR THIS SHOP, WHICH IS WHY IT IS NOT WIRED.
   The retail venture's catalogue sells eight household consumables at a weighted 0.815 an item against a 0.531 cost, a 34.9 per
   cent gross margin. A convenience basket's average item is four to five times that, so the sourced row documents a different
   trade rather than this one's price, and the catalogue stays the model. */
import{VENTURE_CATALOG}from'../src/data/ventureCatalog.js';
const retail = (VENTURE_CATALOG || []).find(v => v && v.ventureId === 'retail');
assert.ok(retail && Array.isArray(retail.items) && retail.items.length > 0, 'the retail venture carries its own item catalogue');
const units = retail.items.reduce((n, it) => n + (Number(it.baselineUnitsPerMonth) || 0), 0);
const meanPrice = retail.items.reduce((n, it) => n + it.priceUsd2026 * it.baselineUnitsPerMonth, 0) / units;
const meanCost = retail.items.reduce((n, it) => n + it.unitCostUsd2026 * it.baselineUnitsPerMonth, 0) / units;
assert.ok(meanPrice > 0.7 && meanPrice < 0.95, 'the catalogue item averages under a dollar: ' + meanPrice.toFixed(3));
assert.ok(1 - meanCost / meanPrice > 0.3, 'at a gross margin above thirty per cent: ' + (100 * (1 - meanCost / meanPrice)).toFixed(1));
for (const c of ['gbr', 'usa']) {
  const row = unitPriceFor('retail', c);
  assert.ok(row.price > meanPrice * 3, c + ': and the sourced basket item is several times this shop\'s item, so the row is a different trade (' + row.price + ' against ' + meanPrice.toFixed(2) + ')');
  assert.equal(row.wired, false, c + ': which is why it is not wired');
}
