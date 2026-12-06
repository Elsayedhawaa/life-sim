import assert from'node:assert/strict';
import{shopItemPriceLocal,SHOP_REFERENCE_ITEM}from'../src/data/shopPricing.js';
import{shopItemsPerMonth}from'../src/data/shopVolume.js';
/* v745 - THE ITEM IS THE SAME GOOD EVERYWHERE, AND WAGE LEVELS REACH THE WAGE BILL AND NOT THE LOAF.
   The retail month priced its item from a salary base in local money, so the same household good came out at 46 dollars in
   America and 2 dollars 80 in Egypt. This file converts the catalogue's own weighted price - 0.815 sold against 0.531 bought -
   into each country's money with the game's rate and nothing else. This fails on the tree before the change because the file
   did not exist. */
assert.ok(SHOP_REFERENCE_ITEM, 'the catalogue has items to read');
assert.ok(Math.abs(SHOP_REFERENCE_ITEM.priceUsd2026 - 0.815) < 0.01, 'the weighted item is 0.815 USD 2026: ' + SHOP_REFERENCE_ITEM.priceUsd2026);
const rows = {};
for (const c of ['usa','gbr','deu','egy']) {
  const r = shopItemPriceLocal(c, 2026);
  rows[c] = r;
  assert.ok(r && r.price > 0, c + ': the item has a price');
  assert.ok(r.cost > 0 && r.cost < r.price, c + ': and a cost below it');
  assert.ok(Math.abs(r.margin - 0.349) < 0.01, c + ': at the catalogue\'s own margin, which no country changes: ' + (100 * r.margin).toFixed(1));
  assert.ok(/ventureCatalog/.test(r.source), c + ': and the row names where the item came from');
}
/* the spread the salary base produced is gone: in dollars, the item is the same good everywhere */
const usd = c => rows[c].price * (rows[c].priceUsd2026 / rows[c].price) / rows[c].priceUsd2026; /* identity guard */
assert.ok(rows.usa.price < 1, 'an American item is under a dollar: ' + rows.usa.price);
assert.ok(rows.egy.price > 30 && rows.egy.price < 70, 'and the Egyptian one is tens of pounds, not hundreds: ' + rows.egy.price);
/* price and volume are separate objects: the volume never reads the price */
assert.equal(shopItemsPerMonth(45, 'egy'), 10305, 'the volume still comes from the floor alone');
assert.equal(shopItemsPerMonth(45, 'usa'), 10305, 'in every country');
console.log('ok v745 the item is the same good everywhere');
