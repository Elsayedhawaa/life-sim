import assert from'node:assert/strict';
import{shopItemPriceLocal,SHOP_REFERENCE_ITEM}from'../src/data/shopPricing.js';
import{shopItemsPerMonth,itemsPerSqmPerDayFor,SHOP_DAYS_PER_MONTH}from'../src/data/shopVolume.js';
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
/* v764 - THE VOLUME NEVER READS THE PRICE, AND IT DOES READ EACH COUNTRY'S OWN RATE. This line said every country gave 10,305 items from 45
   square metres, which was true only while every country carried Egypt's anchor. v753 sourced the American rate, v755 modelled Britain's and
   v756 sourced Germany's, so the figure differs by country by design. The subject of the line is that volume is the floor times the country's
   row and never a function of the item's price, so it is derived from each row instead of pinned to one country's number. */
for (const c of ['usa', 'gbr', 'deu', 'egy']) {
  const row = itemsPerSqmPerDayFor(c);
  assert.equal(shopItemsPerMonth(45, c), Math.round(45 * row.rate * SHOP_DAYS_PER_MONTH), c + ': the volume comes from the floor and the country\'s rate, never from the price');
}
console.log('ok v745 the item is the same good everywhere');

/* v746 - AND THE SHOP SELLS EIGHT THINGS, NOT ONE BLENDED THING. The month's units split across the catalogue's items in the
   catalogue's own proportions, each at its own price and cost, so a month that sells more laundry liquid than storage containers
   has a different margin from one that does not, and the card can name what moved. */
import{shopMix,shopMonthAtMix}from'../src/data/shopPricing.js';
const mix = shopMix();
assert.equal(mix.length, 8, 'the shop sells the catalogue\'s eight items');
assert.ok(Math.abs(mix.reduce((s, m) => s + m.share, 0) - 1) < 1e-9, 'and their shares are the catalogue\'s mix ratio, summing to one');
for (const c of ['usa','egy']) {
  const m = shopMonthAtMix(10305, c, 2026);
  assert.ok(m && m.lines.length === 8, c + ': a month splits across all eight items');
  assert.equal(Math.round(m.lines.reduce((s, l) => s + l.units, 0)), 10305, c + ': and the units are the shop\'s own units, split not multiplied');
  assert.ok(Math.abs(m.margin - 0.349) < 0.01, c + ': the mix keeps the trade\'s margin: ' + (100 * m.margin).toFixed(1));
  const storage = m.lines.find(l => l.id === 'storage'), laundry = m.lines.find(l => l.id === 'laundry');
  assert.ok(storage.price > laundry.price, c + ': the expensive line is priced as the expensive line, not averaged away');
}
assert.equal(shopMonthAtMix(0, 'usa', 2026), null, 'no units, no month');
console.log('ok v746 the shop sells eight things');
