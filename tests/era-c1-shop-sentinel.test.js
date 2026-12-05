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
import { SHOP_MEGA_CATALOG, shopLaunchedIn, shopAvailableIn } from '../src/data/megaCarsAndShop.js';

const sentinel = SHOP_MEGA_CATALOG.filter((i) => i.yearFrom === 1960);
assert.equal(sentinel.length, 0, 'no row sits on the 1960 default: ' + sentinel.slice(0, 3).map((i) => i.id).join(','));
const timeless = SHOP_MEGA_CATALOG.filter((i) => i.timeless === true);
/* v674f re-derivation, not a fault fixed: the fifteen Home Centre rows became timeless in that commit, because a house brand has no
   launch date to invent and a plain leather sofa is not an anachronism in a 1990 flat. So 220 + 15 = 235. The loop below still
   requires every timeless row to carry yearFrom 1900 and never read as a launch; only the count moved, and it moved because the
   catalogue gained fifteen timeless forms. */
assert.equal(timeless.length, 235, 'timeless rows: ' + timeless.length);
for (const i of timeless) {
  assert.equal(i.yearFrom, 1900, i.id + ' is timeless and must pass every year');
  assert.ok(!shopLaunchedIn(i, 1997) && !shopLaunchedIn(i, 1970), i.id + ' never reads as new this year');
}
/* era-c1 0054: the rows kept off the shelf no longer carry yearFrom 3000, a sentinel pretending to be a year. They
   carry noDate with a null yearFrom, and era-c1-shop-nodate asserts their behaviour; here it is only the count. */
const off = SHOP_MEGA_CATALOG.filter((i) => i.noDate === true);
/* 58 rather than 54: era-c1 0056 added four furniture rows that are undated by design. The 0053 rows are still 54 of
   them, and the reason split in the nodate test still holds. */
assert.equal(off.length, 58, 'rows kept off the shelf: ' + off.length);
/* the two the publisher named: both are modern revivals, both off a 1997 shelf */
for (const id of ['sh_211', 'sh_188']) {
  const row = SHOP_MEGA_CATALOG.find((i) => i.id === id);
  assert.ok(row.yearFrom > 1997, id + ' must not be on a 1997 shelf: ' + row.yearFrom);
}
const y97 = SHOP_MEGA_CATALOG.filter((i) => shopAvailableIn(i, 1997));
assert.equal(y97.length, 486, '1997 shelf size: ' + y97.length);
const cats = new Set(y97.map((i) => i.category));
assert.equal(cats.size, 11, 'no category empties out: ' + [...cats].join(','));
console.log('shop sentinel ok');
