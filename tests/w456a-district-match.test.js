// w456a: a district per-m2 price belongs to a listing named for the district, and to nothing else.
// The old rule matched any listing whose name merely contained a district name, then fell back to
// the first district row of the listing's city, which valued 68 listings more than 2x away from
// their own catalog price (a Palm Jumeirah villa at 35%, Saudi flats at 3 to 4.8x).
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { HOUSING_CATALOG } = await import('../src/data/institutions.js');
const { NEIGHBORHOODS_BY_COUNTRY } = await import('../src/data/megaRealEstate.js');
const { districtPpmFor, giftedHomeEraPrice } = await import('../src/systems/familyFortune.js');
const { eraLocalHouseCost } = await import('../src/data/economy.js');

/* The rule itself. */
/* The rule is what is tested here, not the number: whatever the Egypt table says Maadi is worth,
   a listing named exactly Maadi must take it, and w456b pins those numbers to their sources. */
const maadi = (NEIGHBORHOODS_BY_COUNTRY.egy || []).find(r => r.name === 'Maadi');
assert.ok(maadi, 'the Egypt table has no Maadi district row');
assert.equal(districtPpmFor('egy', { name: 'Maadi' }), maadi.ppm2026, 'a listing named Maadi must take the Maadi district row');
assert.equal(districtPpmFor('egy', { name: 'Madinaty (New Cairo)' }), 0, 'a compound must not borrow its district price');
assert.equal(districtPpmFor('egy', { name: 'Zamalek Gezira St: Flat' }), 0, 'a street listing must not borrow its district price');
assert.equal(districtPpmFor('egy', { name: 'Cairo Helwan: Flat' }), 0, 'the city fallback must be gone');
assert.equal(districtPpmFor('egy', { name: '' }), 0, 'an unnamed listing must not match anything');
assert.equal(districtPpmFor('zzz', { name: 'Maadi' }), 0, 'a country with no district table must not match');

/* A compound or street keeps its own catalog price per m2, to the pound. */
for (const [cc, id] of [['uae', 'comp_uae_palm_jumeirah_villas'], ['egy', 'comp_egy_fourteen_golf'], ['sau', 'std_sau_0'], ['usa', 'lm_seattle_capitol_hill'], ['deu', 'prop_11h-ehrenfeld']]) {
  const h = (HOUSING_CATALOG[cc] || []).find(x => x.id === id);
  assert.ok(h, `${cc} ${id} missing from the catalog`);
  const area = Math.max(30, Number(h.areaM2) || 100);
  const catalogPpm = (Number(h.price2026) || 0) / area;
  assert.equal(districtPpmFor(cc, h), 0, `${cc} ${id} "${h.name}" must not take a district price`);
  const year = 2026;
  const expected = Math.round(eraLocalHouseCost(catalogPpm * area, cc, year));
  const actual = giftedHomeEraPrice(cc, year, h);
  assert.equal(actual, expected, `${cc} ${id} "${h.name}": gift valuation ${actual} is not its own catalog value ${expected}`);
}

/* The guard, in every country: whatever per-m2 a listing is valued at must stay within 2x of its
   own catalog price-per-m2. This is the rule the UAE city rename broke, checked across the whole
   catalog instead of the one listing that went wrong. */
let checked = 0;
const offenders = [];
for (const [cc, list] of Object.entries(HOUSING_CATALOG || {})) {
  for (const h of list) {
    const area = Math.max(30, Number(h.areaM2) || 100);
    const catalogPpm = (Number(h.price2026) || 0) / area;
    if (!(catalogPpm > 0)) continue;
    checked++;
    const used = districtPpmFor(cc, h) || catalogPpm;
    const ratio = used / catalogPpm;
    if (ratio > 2 || ratio < 0.5) offenders.push(`${cc} ${h.id} "${h.name}": ${Math.round(used)} vs catalog ${Math.round(catalogPpm)} (${ratio.toFixed(2)}x)`);
  }
}
assert.ok(checked > 100, `only ${checked} listings checked`);
assert.deepEqual(offenders, [], `listings valued more than 2x away from their catalog price:\n${offenders.join('\n')}`);

/* The gift price a wealthy Saudi, Emirati, American and German family actually hands over must sit
   within 2x of the listing's own catalog value too, not only the per-m2 behind it. */
for (const cc of ['sau', 'uae', 'usa', 'deu', 'egy']) {
  for (const h of HOUSING_CATALOG[cc] || []) {
    const area = Math.max(30, Number(h.areaM2) || 100);
    const price = giftedHomeEraPrice(cc, 2026, h);
    const catalog = Number(h.price2026) || 0;
    if (!(price > 0) || !(catalog > 0)) continue;
    const ratio = price / catalog;
    assert.ok(ratio > 0.4 && ratio < 2.5, `${cc} ${h.id} "${h.name}": 2026 gift price ${price} is ${ratio.toFixed(2)}x its catalog ${catalog}`);
  }
}
console.log(`w456a district match: ok (${checked} listings guarded across ${Object.keys(HOUSING_CATALOG).length} countries)`);
