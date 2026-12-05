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
const { listCommercialPremises } = await import('../src/systems/businessPremises.js');
const { shopRentFor, eraFactor } = await import('../src/data/propertyMarket.js');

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

/* 2. Egypt is untouched: its own commercial sheet answers first, so the sourced-row path never runs there. */
const cai = shop45(bare('egy', 'Cairo'), 'Cairo', 'egy');
const alex = shop45(bare('egy', 'Alexandria'), 'Alexandria', 'egy');
assert.equal(cai.rentPerSqm, 75, `Cairo is still the New Cairo sheet at this era: ${cai.rentPerSqm}`);
assert.equal(cai.monthlyRentLocal, 3375, `Cairo 45 m2: ${cai.monthlyRentLocal}`);
assert.equal(alex.rentPerSqm, 27, `Alexandria is still its own sheet: ${alex.rentPerSqm}`);
assert.equal(alex.monthlyRentLocal, 1215, `Alexandria 45 m2: ${alex.monthlyRentLocal}`);

/* 3. A row from another country is not a price. A UK business with no city of its own reads the player's Cairo, and
   before the country tag that gave it Cairo's 1,286 a square metre in pounds. */
const noCity = { country: 'gbr', year: 1998, month: 5, city: 'Cairo', housing: { properties: [] }, career: { businesses: [] }, money: { cash: 1e9 } };
const homeless = listCommercialPremises(noCity, null, 'gbr', 'gbr', null, null).find(u => u.typeKind === 'shop' && u.areaM2 === 45);
assert.ok(homeless.rentPerSqm < 100, `a UK shop with no city must not take a Cairo row: ${homeless.rentPerSqm} a m2`);
assert.equal(homeless.rentPerSqm, 7, `it keeps the baseline it had before this change: ${homeless.rentPerSqm}`);

/* 4. shopRentFor says which country a row belongs to, so a caller can refuse it. */
assert.equal(shopRentFor('Manchester').country, 'gbr');
assert.equal(shopRentFor('Cairo').country, 'egy');
assert.equal(shopRentFor('Nowhere'), null, 'a city with no row returns null, not a neighbour figure');

console.log(`v482 desk: Manchester ${man.monthlyRentLocal}, Edinburgh ${edi.monthlyRentLocal}, Cairo ${cai.monthlyRentLocal} unchanged, no-city UK ${homeless.monthlyRentLocal}`);
