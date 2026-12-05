/* era-c1 0056: Egypt had no furniture arriving in 2002. The eight rows that launched that year were West Elm and IKEA,
   and neither traded in Egypt then (IKEA's first Egyptian store opened 26 November 2013; West Elm has never had one),
   so the gate was right and the catalogue was short. This file holds the replacement: the Turkish makers that came to
   the Egyptian market in 2002, one Egyptian maker that was already there, and the house-brand rows that carry no date.
   The guarantee is that a shelf arrival is only ever a dated row whose brand the country actually stocked that year. */
import assert from 'node:assert/strict';
import { SHOP_MEGA_CATALOG as C, shopAvailableIn, shopLaunchedIn, brandStockedIn, SHOP_BRAND_PRESENCE, SHOP_PLACELESS_BRANDS } from '../src/data/megaCarsAndShop.js';

const furn = C.filter((i) => i.category === 'furniture' && !String(i.id).endsWith('_sig'));
const onShelf = (y) => furn.filter((i) => shopAvailableIn(i, y) && brandStockedIn(i.brand, 'egy', y));
const arrivals = (y) => onShelf(y).filter((i) => shopLaunchedIn(i, y));

/* 1. the 2002 Egyptian shelf now has an arrival, and it is the sourced one */
const a2002 = arrivals(2002).map((i) => i.id).sort();
assert.deepEqual(a2002, ['sh_hisar_rug', 'sh_kilim_bed', 'sh_kilim_sofa'], 'the 2002 Egyptian arrivals are Kilim and Hisar: ' + a2002.join(', '));

/* 2. the rows that used to launch there and never traded in Egypt still do not appear */
const westElm2002 = furn.filter((i) => i.brand === 'West Elm' && i.yearFrom === 2002);
assert.ok(westElm2002.length > 0, 'the West Elm 2002 rows are still in the catalogue');
assert.equal(westElm2002.filter((i) => brandStockedIn(i.brand, 'egy', 2002)).length, 0, 'West Elm is still not stocked in Egypt in 2002');
assert.equal(brandStockedIn('IKEA', 'egy', 2012), false, 'IKEA is not in Egypt the year before its first store');
assert.equal(brandStockedIn('IKEA', 'egy', 2013), true, 'IKEA is in Egypt from 2013, the year of the Cairo Festival City store');

/* 3. every new row carries its source, because the placement rests on it */
for (const id of ['sh_kilim_sofa', 'sh_kilim_bed', 'sh_hisar_rug', 'sh_shoulah_bed', 'sh_shoulah_dining']) {
  const row = C.find((i) => i.id === id);
  assert.ok(row && row.src && row.src.length > 40, id + ' carries its source on the row');
}

/* 4. the Egyptian maker is in Egypt from 1970 but publishes no line dates, so its rows stay off every shelf */
assert.equal(brandStockedIn('Shoulah', 'egy', 2002), true, 'Shoulah traded in Egypt in 2002');
for (const id of ['sh_shoulah_bed', 'sh_shoulah_dining']) {
  const row = C.find((i) => i.id === id);
  assert.equal(row.yearFrom, null, id + ' carries no year rather than a guessed one');
  assert.equal(row.noDate, true, id + ' is flagged noDate');
  assert.ok(row.noDateReason, id + ' says why');
  for (const y of [1998, 2002, 2026]) assert.equal(shopAvailableIn(row, y), false, id + ' is on no shelf in ' + y);
}

/* 5. the house-brand rows are placeless and undated, so they are on no shelf either */
for (const id of ['sh_homebasics_bed', 'sh_localgallery_salon']) {
  const row = C.find((i) => i.id === id);
  assert.ok(SHOP_PLACELESS_BRANDS.has(row.brand), id + ' uses a placeless house brand');
  assert.equal(row.noDate, true, id + ' is undated');
  assert.equal(shopAvailableIn(row, 2002), false, id + ' does not fake an arrival');
}

/* 6. the gap is recorded rather than papered over: the two Turkish makers are placed in Egypt only, because the
      2002 report says nothing about their home market */
assert.deepEqual(SHOP_BRAND_PRESENCE['Kilim'], { egy: [[2002, null]] }, 'Kilim is placed in Egypt from 2002 and nowhere else');
assert.equal(brandStockedIn('Kilim', 'tur', 2002), false, 'and a Turkish shelf does not stock it on a guess');
assert.equal(brandStockedIn('Hisar', 'egy', 2001), false, 'Hisar is not in Egypt before 2002');

/* 7. no dated row is left in the future, the guard the whole catalogue carries */
assert.equal(C.filter((i) => typeof i.yearFrom === 'number' && i.yearFrom > 2026).length, 0, 'no row carries a year after 2026');

console.log('era-c1 0056 pass: 2002 Egyptian arrivals ' + a2002.join(', ') + '; ' + onShelf(2002).length + ' furniture items on the Egyptian shelf');
