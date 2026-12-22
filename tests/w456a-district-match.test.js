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

/* The rule: a district figure is taken when the listing's name carries that district AND the
   figure agrees with the listing's own catalog price within 2x. The Egypt numbers themselves are
   pinned by w456b; this file pins the rule. */
const maadi = (NEIGHBORHOODS_BY_COUNTRY.egy || []).find(r => r.name === 'Maadi');
assert.ok(maadi, 'the Egypt table has no Maadi district row');
const maadiListing = { name: 'Maadi', areaM2: 130, price2026: 4200000 };
assert.equal(districtPpmFor('egy', maadiListing), maadi.ppm2026, 'a listing named Maadi must take the Maadi district row');
/* A street flat in a district still takes its district price (the v2.45 rule, pinned in v245). */
const gbr = NEIGHBORHOODS_BY_COUNTRY.gbr || [];
const nth = gbr.find(r => r.name === 'Notting Hill');
assert.ok(nth, 'the UK table has no Notting Hill district row');
assert.equal(districtPpmFor('gbr', { name: 'Notting Hill Garden Flat', areaM2: 140, price2026: 140 * 18000 }), nth.ppm2026,
  'a street flat named for its district must keep the district price');
/* A district row that contradicts the listing's own catalog by more than 2x is refused. */
assert.equal(districtPpmFor('usa', { name: 'Round Rock Suburban', areaM2: 110, price2026: 110 * 3400 }), 0,
  'a placeholder district row must not override the catalog');
assert.equal(districtPpmFor('sau', { name: 'Al Malaz Apartment', areaM2: 100, price2026: 100 * 6400 }), 0,
  'a placeholder Saudi district row must not override the catalog');
assert.equal(districtPpmFor('uae', { name: 'Palm Jumeirah Frond Villas (Dubai)', areaM2: 130, price2026: 130 * 52000 }), 0,
  'a compound must not be valued at its district ordinary-building price');
/* The city fallback is gone: a listing in Cairo with no district in its name matches nothing.
   v461: this used to use "Cairo Helwan: Flat" as the example, but Helwan is now a real district row,
   so that listing matches on its own name and the assertion passed for the wrong reason. Abbassia has
   no district row, so it is the honest example of a Cairo flat with nothing to match. */
assert.equal(districtPpmFor('egy', { name: 'Cairo Abbassia: Flat', areaM2: 120, price2026: 120 * 45000 }), 0, 'the city fallback must be gone');
assert.equal(districtPpmFor('egy', { name: '', areaM2: 100, price2026: 100 }), 0, 'an unnamed listing must not match anything');
assert.equal(districtPpmFor('zzz', { name: 'Maadi', areaM2: 100, price2026: 100 }), 0, 'a country with no district table must not match');

/* A listing whose district figure is refused keeps its own catalog price per m2, to the pound. */
/* Weak3 slice B: lm_seattle_capitol_hill left this list the way Ain Shams
   did at v461. Its district row was the flat 25000 placeholder, refused
   against a 9500 catalog; repriced to a modelled 7000 it agrees within
   2x, so the flat takes its district price below. */
for (const [cc, id] of [['uae', 'comp_uae_palm_jumeirah_villas'], ['sau', 'std_sau_0'], ['usa', 'std_usa_0']]) {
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

/* v461: Ain Shams used to sit in the list above, because Egypt had no Ain Shams district row and the
   flat was priced from its own catalog figure. The row exists now, so the flat takes its district,
   which is the v2.45 rule for a street flat named for its street's district. */
const ainShams = (HOUSING_CATALOG.egy || []).find(x => x.id === 'lm_ain_shams');
assert.ok(ainShams, 'egy lm_ain_shams missing from the catalog');
const ainShamsRow = (NEIGHBORHOODS_BY_COUNTRY.egy || []).find(r => r.name === 'Ain Shams');
assert.ok(ainShamsRow, 'the Egypt table has no Ain Shams district row');
assert.equal(districtPpmFor('egy', ainShams), ainShamsRow.ppm2026, 'the Ain Shams flat must take the Ain Shams district row');
const capitolHill = (HOUSING_CATALOG.usa || []).find(x => x.id === 'lm_seattle_capitol_hill');
assert.ok(capitolHill, 'usa lm_seattle_capitol_hill missing from the catalog');
const capitolHillRow = (NEIGHBORHOODS_BY_COUNTRY.usa || []).find(r => r.name === 'Capitol Hill' && r.city === 'Seattle');
assert.ok(capitolHillRow, 'the USA table has no Seattle Capitol Hill district row');
assert.equal(districtPpmFor('usa', capitolHill), capitolHillRow.ppm2026, 'the Capitol Hill flat must take its repriced district row');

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
