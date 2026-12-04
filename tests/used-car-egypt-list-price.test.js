// In Egypt the showroom charges a sourced Egyptian list price (src/data/egyCarListPrices.js), but the
// used lot converted the catalogue's dollar figure at the modelled rate, so a young Peugeot 405
// that lists at 74,900 EGP new was priced at 89,500 used, dearer than new.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { egyPriceForYear, egyPriceEgp } from '../src/data/egyCarListPrices.js';
import { carDepreciationPct } from '../src/systems/economyEngine.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { usedListingAt, usedPriceNote } = await import('../src/systems/usedCars.js');
const mk = (country, year) => { const S = createNewLifeState({ country, seed: 11 }); ensureExtendedState(S); S.year = year; S.month = 4; return S; };

const car = CARS_MEGA_CATALOG.find(c => c.id === 'car_649');
const S = mk('egy', 1998);
const list = egyPriceEgp(egyPriceForYear('car_649', 1998));
assert.equal(list, 74900, 'the 405 has an Egyptian 1998 list price');
let seen = 0;
for (let slot = 0; slot < 400; slot++) {
  const li = usedListingAt(S, car, slot);
  if (!li || li.age > 2) continue;
  seen++;
  const dep = carDepreciationPct(car) / 100;
  const book = list * Math.pow(1 - dep, li.age);
  assert.ok(li.priceLocal <= list, `a used 405 never costs more than the ${list} showroom price: ${li.priceLocal}`);
  assert.ok(li.priceLocal >= Math.round(book * 0.5) - 1, `a ${li.age}-year-old 405 starts from the Egyptian list price, not a converted dollar figure: ${li.priceLocal} vs book ${Math.round(book)}`);
  assert.match(usedPriceNote(S, li), /lists in Egypt at 74,900/, 'the price note names the Egyptian list price');
}
assert.ok(seen > 0, 'the search found young 405s to check');

// A country with no Egyptian table is unchanged: the dollar figure is converted as before.
const U = mk('usa', 1998);
const toy = CARS_MEGA_CATALOG.find(c => c.id === 'car_649');
const liU = usedListingAt(U, toy, 0);
if (liU) assert.doesNotMatch(usedPriceNote(U, liU), /lists in Egypt/, 'no Egyptian wording outside Egypt');
