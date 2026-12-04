import assert from 'node:assert/strict';
/* v223 - EVERY LAND ROW NAMES ITS CITY. districtLandOffers wrote cityName twice in one object literal; the later one (land.cityName || null)
   won, so the 13 districts priced on their own land rows had cityName null and the company's "near your city" list, which filters on it,
   held only city-median rows (Alexandria: 1 row, Cairo: none). The first value was the intended one for own rows. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { districtLandOffers } = await import('../src/systems/propertyDev.js');
const offers = districtLandOffers('egy', 2026).filter(o => !o.premium);
const own = offers.filter(o => !o.cityFallback);
assert.ok(own.length >= 10, 'own-price rows exist: ' + own.length);
assert.deepEqual(own.filter(o => !o.cityName).map(o => o.district), [], 'every own-price row names a city');
const near = (city) => offers.filter(o => String(o.cityName || '').toLowerCase().includes(city.toLowerCase()));
assert.ok(near('Alexandria').filter(o => !o.cityFallback).length >= 3, 'Alexandria has its own-price districts near it: ' + near('Alexandria').length);
assert.ok(near('Cairo').filter(o => !o.cityFallback).length >= 3, 'Cairo has its own-price districts near it: ' + near('Cairo').length);
assert.ok(offers.filter(o => o.cityFallback).every(o => o.cityName), 'a fallback row still carries its city label');
console.log('Passed v223 land rows know their city');
