/* era-c1 0053: no shop row passes a year filter on the 1960 default any more.
   The catalogue carried 445 rows on yearFrom 1960 / yearTo 9999, the default sentinel, so a 1997 shelf showed
   a 2021 Cartier Tank Must and a 2018 Hamilton Khaki Field Mechanical. The review decided all 445 in nine files
   (154-171 sourced years, 220 timeless forms, 54 that did not exist in 1997 or had no defensible year):
   - a sourced row carries its real year;
   - a timeless form (bullion, plates, brooms, a mirror) carries yearFrom 1900 and the timeless flag, so it
     passes every year filter and never reads as a launch (shopLaunchedIn needs yearFrom === year);
   - a row with no defensible year, or one that did not exist in 1997, carries yearFrom 3000, so it fails
     every filter instead of passing on a default.
   On the base this test fails: 445 rows still read yearFrom 1960. */
import assert from 'node:assert/strict';
import { SHOP_MEGA_CATALOG, shopLaunchedIn } from '../src/data/megaCarsAndShop.js';

const sentinel = SHOP_MEGA_CATALOG.filter((i) => i.yearFrom === 1960);
assert.equal(sentinel.length, 0, 'no row sits on the 1960 default: ' + sentinel.slice(0, 3).map((i) => i.id).join(','));
const timeless = SHOP_MEGA_CATALOG.filter((i) => i.timeless === true);
assert.equal(timeless.length, 220, 'timeless rows: ' + timeless.length);
for (const i of timeless) {
  assert.equal(i.yearFrom, 1900, i.id + ' is timeless and must pass every year');
  assert.ok(!shopLaunchedIn(i, 1997) && !shopLaunchedIn(i, 1970), i.id + ' never reads as new this year');
}
const off = SHOP_MEGA_CATALOG.filter((i) => i.yearFrom === 3000);
assert.equal(off.length, 54, 'rows kept off the shelf: ' + off.length);
for (const y of [1970, 1997, 2026]) assert.equal(off.filter((i) => i.yearFrom <= y && i.yearTo >= y).length, 0, 'no off-shelf row passes ' + y);
/* the two the publisher named: both are modern revivals, both off a 1997 shelf */
for (const id of ['sh_211', 'sh_188']) {
  const row = SHOP_MEGA_CATALOG.find((i) => i.id === id);
  assert.ok(row.yearFrom > 1997, id + ' must not be on a 1997 shelf: ' + row.yearFrom);
}
const y97 = SHOP_MEGA_CATALOG.filter((i) => i.yearFrom <= 1997 && i.yearTo >= 1997);
assert.equal(y97.length, 486, '1997 shelf size: ' + y97.length);
const cats = new Set(y97.map((i) => i.category));
assert.equal(cats.size, 11, 'no category empties out: ' + [...cats].join(','));
console.log('shop sentinel ok');
