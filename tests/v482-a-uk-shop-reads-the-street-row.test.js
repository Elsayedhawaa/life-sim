/* v482 - A SHOP IN A COUNTRY WITH NO COMMERCIAL SHEET READS ITS SOURCED SHOP ROW.

   The premises desk priced a new shop from COMMERCIAL_MARKET, which carries Egypt and no UK sheet, so a Manchester and an
   Edinburgh 45 m2 unit both fell to the same source-less USD baseline: 300 USD a month over 45 m2, converted and
   era-scaled, 315 pounds in both cities. Its own rentBasis string said so. The sourced row is shopRentFor's: Manchester
   18.07 and Edinburgh 16.75 GBP a square metre a month, the median asking rent on 153 and 22 Boxpod listings, December
   2026, and the property screens already read it.

   The guard this test also pins: a business with no city of its own reads the PLAYER's city here while keeping its own
   country, so before the country tag a UK shop took Cairo's 1,286 EGP a square metre read as pounds. v225 caught it. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { listCommercialPremises, commercialRentPerSqm } = await import('../src/systems/businessPremises.js');
const { shopRentFor, eraFactor, commercialFor } = await import('../src/data/propertyMarket.js');

const bare = (country, city) => ({ country, city, year: 1998, month: 5, housing: { properties: [] }, career: { businesses: [] }, money: { cash: 1e9 } });
const shop45 = (S, city, countryId) => listCommercialPremises(S, city, countryId, countryId, null, null)
  .find(u => u.typeKind === 'shop' && u.areaM2 === 45);

/* 1. Manchester and Edinburgh read their own rows, and they no longer quote the same number. */
const man = shop45(bare('gbr', 'Manchester'), 'Manchester', 'gbr');
const edi = shop45(bare('gbr', 'Edinburgh'), 'Edinburgh', 'gbr');
const era = eraFactor('gbr', 1998);
assert.equal(man.rentPerSqm, Math.round(18.07 * era * 100) / 100, `Manchester reads 18.07 GBP a m2 moved to 1998: ${man.rentPerSqm}`);
assert.equal(man.monthlyRentLocal, Math.round(man.rentPerSqm * 45), `Manchester 45 m2: ${man.monthlyRentLocal}`);
assert.equal(edi.rentPerSqm, Math.round(16.75 * era * 100) / 100, `Edinburgh reads 16.75 GBP a m2 moved to 1998: ${edi.rentPerSqm}`);
assert.equal(edi.monthlyRentLocal, Math.round(edi.rentPerSqm * 45), `Edinburgh 45 m2: ${edi.monthlyRentLocal}`);
assert.notEqual(man.monthlyRentLocal, edi.monthlyRentLocal, 'two cities no longer quote one city-blind baseline');
assert.match(man.rentBasis, /Boxpod/, `the basis names the row it read: ${man.rentBasis}`);
assert.match(man.rentBasis, /153 Manchester/, 'and the listing count behind it');
assert.match(edi.rentBasis, /22 Edinburgh/, 'Edinburgh names its own sample');
/* The figures the desk held before this change, so the movement is on the record: 315 in both cities. */
assert.ok(man.monthlyRentLocal > 315 && edi.monthlyRentLocal > 315, 'both read dearer than the source-less 315 baseline');

/* 2. v691: a shop in ANY city with a sourced row pays that row, converted by the same era factor every property figure uses, Egypt included.
   The Egyptian commercial sheet no longer answers first for a shop (it gave a 45 m2 shop a pitch's rate per square metre). The rate is read
   from shopRentFor and eraFactor, the way the Manchester and Edinburgh lines above read them; no figure is written into the test. */
const rowCities = [['gbr', 'Manchester'], ['gbr', 'Edinburgh'], ['egy', 'Cairo'], ['egy', 'Alexandria']];
const noRow = [];
for (const [country, city] of rowCities) {
  const row = shopRentFor(city);
  const u = shop45(bare(country, city), city, country);
  if (!row || row.country !== country) { noRow.push(city); continue; }
  const f = eraFactor(country, 1998);
  assert.equal(u.rentPerSqm, Math.round(row.perSqmMonth * f * 100) / 100, `${city} shop pays its sourced row (${row.perSqmMonth} a m2) through the era factor: ${u.rentPerSqm}`);
  assert.equal(u.monthlyRentLocal, Math.round(u.rentPerSqm * 45), `${city} 45 m2: ${u.monthlyRentLocal}`);
  assert.equal(u.rentBasis, row.source + '. The source figure is a 2026 asking rent, scaled to this year by the general price index', `${city} names the source it read and says the 2026 figure was era-scaled`);
}
assert.deepEqual(noRow, [], 'every city asserted above has a sourced row; a city that loses its row belongs in the no-row group, which is read from the data, not listed by hand');
/* 2b. A pitch is not a shop: a stall trade's 6 m2 pitch keeps the commercial sheet's rate and is priced off it, not off the city's shop row.
   (There is no separate pitch-fee figure in the desk: the pitch is the sheet rate times its own small area.) */
{ const S = bare('egy', 'Cairo'); const units = listCommercialPremises(S, 'Cairo', 'egy', 'egy', { typeId: 'fruit_stall' }, null);
  const shop = units.find(u => u.family === 'shop' && u.areaM2 === 45), pitch = units.find(u => u.family === 'stall');
  assert.ok(shop && pitch, 'a stall trade is offered a shop and a pitch');
  assert.equal(pitch.rentPerSqm, commercialRentPerSqm(S, 'Cairo', 'egy', 'shop').perSqm, 'the pitch reads the commercial sheet rate');
  assert.notEqual(pitch.rentPerSqm, shop.rentPerSqm, 'and not the shop row');
  assert.equal(pitch.monthlyRentLocal, Math.round(pitch.rentPerSqm * pitch.areaM2), 'its rent is its own rate over its own area');
  assert.ok(pitch.monthlyRentLocal < shop.monthlyRentLocal, 'a 6 m2 pitch costs less a month than a 45 m2 shop'); }
/* PLANTED: the rule is not vacuous. A desk that let the sheet answer first for a shop would give Cairo's shop the sheet rate, which differs from the sourced row. */
assert.notEqual(commercialRentPerSqm(bare('egy', 'Cairo'), 'Cairo', 'egy', 'shop').perSqm, cai0().rentPerSqm, 'the sheet rate and the shop the desk quotes are different numbers, so reading the sheet for a shop would be caught');
function cai0() { return shop45(bare('egy', 'Cairo'), 'Cairo', 'egy'); }

/* 3. A row from another country is not a price. A UK business with no city of its own reads the player's Cairo, and
   before the country tag that gave it Cairo's 1,286 a square metre in pounds. */
const noCity = { country: 'gbr', year: 1998, month: 5, city: 'Cairo', housing: { properties: [] }, career: { businesses: [] }, money: { cash: 1e9 } };
const homeless = listCommercialPremises(noCity, null, 'gbr', 'gbr', null, null).find(u => u.typeKind === 'shop' && u.areaM2 === 45);
assert.ok(homeless.rentPerSqm < 100, `a UK shop with no city must not take a Cairo row: ${homeless.rentPerSqm} a m2`);
/* test updated for v702, not a fault fixed: the United Kingdom now has a national shop row, so a UK shop with no city of its own
   reads that row moved to the year by the era factor. The relationship is pinned, not a figure, so the next sourced UK index
   does not turn this red for no reason: the quoted rate is the national row at the era, and the row says it is national. */
const ukNational = commercialFor('gbr', 'Cairo', 'shop');
assert.ok(ukNational && ukNational.national === true, 'a UK city the sheet does not name reads the national row');
assert.equal(homeless.rentPerSqm, Math.max(1, Math.round(ukNational.rentPerSqm * eraFactor('gbr', 1998))), `a UK shop with no city reads the UK national shop row at the era: ${homeless.rentPerSqm}`);

/* 4. shopRentFor says which country a row belongs to, so a caller can refuse it. */
assert.equal(shopRentFor('Manchester').country, 'gbr');
assert.equal(shopRentFor('Cairo').country, 'egy');
assert.equal(shopRentFor('Nowhere'), null, 'a city with no row returns null, not a neighbour figure');

/* 5. A Cairo shop rents from Cairo listings, not New Cairo's median. Cairo reads its governorate row, New Cairo
   reads its own, and a Cairo district with no row of its own falls back to Cairo, labelled as a fallback. */
assert.equal(shopRentFor('Cairo').perSqmMonth, 1017, 'Cairo shop rent is the Cairo governorate median');
assert.equal(shopRentFor('New Cairo').perSqmMonth, 1379, 'New Cairo shop rent is its own row');
const zamalek = shopRentFor('Zamalek');
assert.equal(zamalek.perSqmMonth, 1017, 'Zamalek falls back to Cairo, not New Cairo');
assert.equal(zamalek.fallback, true, 'and the fallback says so');

console.log(`v482 desk: Manchester ${man.monthlyRentLocal}, Edinburgh ${edi.monthlyRentLocal}, Cairo ${cai0().monthlyRentLocal}, no-city UK ${homeless.monthlyRentLocal}`);
