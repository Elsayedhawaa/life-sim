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
