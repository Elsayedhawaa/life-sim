import assert from'node:assert/strict';
import{shopItemsPerMonth,itemsPerSqmPerDayFor,SHOP_ITEMS_PER_DAY_CEILING,SHOP_DAYS_PER_MONTH}from'../src/data/shopVolume.js';
/* v744 - A SHOP'S VOLUME COMES FROM ITS FLOOR, AND ONE MULTIPLIER MAY NOT MOVE PRICE AND VOLUME TOGETHER.
   The retail month carried a country scale that made an American shop twenty times an Egyptian one and priced its item sixteen
   times higher in real terms. This file owns volume only. The anchor is the catalogue's own reference month - 10,305 items over
   45 square metres - and a country with no sourced rate carries that anchor labelled unsourced rather than a reading chosen
   because it fitted. This fails on the tree before the change because the file did not exist. */
assert.equal(shopItemsPerMonth(45,'egy'), 10305, 'the Egyptian reference shop is the catalogue\'s own month');
assert.equal(Math.round(10305 / 45 / SHOP_DAYS_PER_MONTH * 10) / 10, 7.6, 'which is 7.6 items a square metre a day');
assert.equal(itemsPerSqmPerDayFor('egy').sourced, true, 'and Egypt is the sourced anchor');
assert.equal(shopItemsPerMonth(null,'egy'), null, 'a business with no floor has no shop volume');
/* the sanity test, as an assertion rather than a note: no country may sell more than a few thousand items a day from a 45 m2 shop */
for (const c of ['egy','gbr','usa','deu','jpn','fra']) {
  const month = shopItemsPerMonth(45, c);
  assert.ok(month / SHOP_DAYS_PER_MONTH <= SHOP_ITEMS_PER_DAY_CEILING, c + ': a 45 m2 shop does not sell ' + Math.round(month / 30) + ' items a day');
  const row = itemsPerSqmPerDayFor(c);
  assert.ok(row.basis && row.basis.length > 20, c + ': the rate carries its basis in words');
  /* v764 - A RATE THAT IS NOT SOURCED SAYS WHAT IT IS, IN WHATEVER WORD IT IS. This line required the word UNSOURCED, which was the only
     word the file had when it was written. v755 put Britain on a labelled estimate (one publisher's own range, the conservative end) and
     v763 let that row converge by its own flag, so Britain's row says MODELLED rather than UNSOURCED. The rule is unchanged - a rate that
     is not a measurement says so on its own row - so the assertion accepts either word rather than pinning one that only three countries
     used to need. */
  if (!row.sourced) assert.ok(/UNSOURCED|MODELLED|An estimate/i.test(row.basis), c + ': and a rate that is not sourced says so on the row');
}
/* the floor scales, and it scales linearly: a 90 m2 shop is two 45 m2 shops */
assert.equal(shopItemsPerMonth(90,'egy'), 2 * shopItemsPerMonth(45,'egy'), 'the volume follows the floor');
console.log('ok v744 shop volume comes from the floor');
