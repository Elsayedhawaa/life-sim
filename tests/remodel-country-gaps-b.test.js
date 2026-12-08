import assert from 'node:assert/strict';
import { RESIDENTIAL_YIELD_ANCHORS, MODELLED_YIELD_COUNTRIES } from '../src/data/residentialYields.js';
import { POLICY_RATE_ANCHORS } from '../src/data/worldEvents.js';
import { COUNTRIES } from '../src/data/countries.js';
import {
  PROPERTY_MARKET, COMMERCIAL_MARKET, MODELLED_PROPERTY_COUNTRIES, MODELLED_COMMERCIAL_COUNTRIES,
  getMarket, commercialFor
} from '../src/data/propertyMarket.js';
import { FULL_MARRIAGE_PROFILES_7875 } from '../src/data/megaCareerEduMedical.js';
import { MARRIAGE_PROFILES } from '../src/data/visasAndMarriage.js';

const ALL18 = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
assert.deepEqual(Object.keys(COUNTRIES).sort(), [...ALL18].sort(), 'still exactly the existing 18 countries');

/* Yields: egy/gbr/usa/jpn/ind exact and untouched. */
const kept = {
  egy: [3.5, 3.5, 4, 5, 5], gbr: [7, 8.13, 6.1, 5.8, 5.8], usa: [8.4, 8.4, 8.4, 8.4, 8.4],
  jpn: [5.69, 5.69, 5.69, 2.66, 2.66], ind: [3.59, 3.59, 3.59, 3.59, 3.59]
};
for (const [c, pcts] of Object.entries(kept)) {
  assert.deepEqual(RESIDENTIAL_YIELD_ANCHORS[c].map(r => r.pct), pcts, `${c} yield untouched`);
}
/* The 13 copied/flat series now follow the stated formula, recomputed here from
   the policy anchors independently of the data file's own helper. */
assert.deepEqual([...MODELLED_YIELD_COUNTRIES].sort(),
  ['aus', 'bra', 'can', 'che', 'deu', 'fra', 'ita', 'nld', 'sau', 'sgp', 'swe', 'tur', 'uae']);
const policyPct = (c, y) => {
  const a = POLICY_RATE_ANCHORS[c];
  if (y <= a[0][0]) return a[0][1] * 100;
  if (y >= a.at(-1)[0]) return a.at(-1)[1] * 100;
  for (let i = 1; i < a.length; i++) if (y <= a[i][0]) {
    const [y0, r0] = a[i - 1], [y1, r1] = a[i];
    return (r0 + (r1 - r0) * (y - y0) / (y1 - y0)) * 100;
  }
};
for (const c of MODELLED_YIELD_COUNTRIES) {
  const rows = RESIDENTIAL_YIELD_ANCHORS[c];
  assert.deepEqual(rows.map(r => r.year), [1990, 2000, 2010, 2020, 2026], `${c} anchor years`);
  for (const r of rows) {
    const want = Math.round(Math.min(8.0, Math.max(2.8, 5.8 + (policyPct(c, r.year) - 4.5) * 0.5)) * 100) / 100;
    assert.equal(r.pct, want, `${c} ${r.year} modelled yield`);
    assert.equal(r.kind, 'estimate', `${c} ${r.year} kind`);
    assert.equal(r.source.title, 'Estimate, no published source', `${c} ${r.year} source title`);
    assert.equal(r.source.url, null, `${c} ${r.year} no invented source url`);
    assert.match(r.reason, /clamp\(5\.8 \+ \(policyRatePct /, `${c} ${r.year} reason states formula`);
    assert.ok(!('proxyCountry' in r), `${c} ${r.year} no donor copy left`);
  }
}
assert.deepEqual(Object.keys(RESIDENTIAL_YIELD_ANCHORS).sort(), [...ALL18].sort(), 'yields cover 18');

/* Property: existing 4 untouched, 14 modelled rows from own basket + yield, no land. */
assert.equal(PROPERTY_MARKET.egy_2026.country.salePricePerSqm, 39491, 'egy property untouched');
assert.equal(PROPERTY_MARKET.usa_2026.country.salePricePerSqm, 2098, 'usa property untouched');
assert.equal(PROPERTY_MARKET.jpn_2026.country.salePricePerSqm, 881867, 'jpn property untouched');
assert.equal(PROPERTY_MARKET.ind_2026.country.salePricePerSqm, 538211, 'ind property untouched');
assert.equal(MODELLED_PROPERTY_COUNTRIES.length, 14);
for (const c of MODELLED_PROPERTY_COUNTRIES) {
  const m = PROPERTY_MARKET[c + '_2026'];
  assert.ok(m, `${c} property row exists`);
  assert.equal(m.currency, COUNTRIES[c].currency, `${c} currency`);
  const rent = COUNTRIES[c].monthlyBasket2026.rentStandard;
  const y = RESIDENTIAL_YIELD_ANCHORS[c].at(-1).pct;
  const sale = Math.round(rent * 12 / (y / 100) / 90);
  const cons = Math.round(sale * 0.55);
  assert.deepEqual(m.country.referenceUnit, { sizeSqm: 90, rentPerMonth: rent }, `${c} reference unit`);
  assert.equal(m.country.grossYieldPct, y, `${c} gross yield is 2026 yield`);
  assert.equal(m.country.salePricePerSqm, sale, `${c} sale per m2`);
  assert.equal(m.country.newBuildPricePerSqm, sale, `${c} new-build per m2`);
  assert.equal(m.country.constructionCostPerSqm, cons, `${c} construction per m2`);
  assert.deepEqual(m.country.constructionRange,
    { low: Math.round(cons * 0.8), high: Math.round(cons * 1.2) }, `${c} construction range +-20%`);
  assert.equal(m.country.countryUnitSizeSqm, 90, `${c} unit size`);
  assert.equal(m.country.verifiedRent, false, `${c} rent unverified`);
  assert.equal(m.country.basis, 'modelled', `${c} basis modelled`);
  assert.match(m.country.source, /^Estimate, no published source:/, `${c} source derivation`);
  assert.ok(!('landPricePerSqm' in m.country), `${c} carries no land price`);
  assert.deepEqual(m.cities, {}, `${c} no invented city rows`);
}
assert.equal(Object.keys(PROPERTY_MARKET).length, 18, 'property market covers 18');
assert.equal(getMarket('che', 2010).landPricePerSqm, null, 'modelled country land stays refused off-anchor');
assert.ok(getMarket('che', 2026).salePricePerSqm > 0, 'che market resolves');

/* Commercial: existing sourced rows untouched, 11 modelled _national rows. */
assert.equal(COMMERCIAL_MARKET.egy_2026.new_cairo.shop.rentPerSqm, 1286, 'egy commercial untouched');
assert.equal(COMMERCIAL_MARKET.usa_2026._national.shop.rentPerSqm, 22.4, 'usa commercial untouched');
assert.equal(COMMERCIAL_MARKET.jpn_2026.tokyo.shop.rentPerSqm, 7783, 'jpn commercial untouched');
assert.equal(COMMERCIAL_MARKET.fra_2026.paris.shop.rentPerSqm, 43.62, 'fra commercial untouched');
assert.equal(COMMERCIAL_MARKET.swe_2026.stockholm.shop.rentPerSqm, 248.5, 'swe commercial untouched');
assert.equal(COMMERCIAL_MARKET.deu_2026.berlin.shop.rentPerSqm, 25, 'deu commercial untouched');
assert.equal(COMMERCIAL_MARKET.gbr_2026._national.shop.rentPerSqm, 15.66, 'gbr commercial untouched');
assert.equal(commercialFor('deu', 'frankfurt', 'shop'), null,
  'no modelled national row under a sourced city sheet: Frankfurt shop still refused');
assert.equal(MODELLED_COMMERCIAL_COUNTRIES.length, 11);
const round2 = v => Math.round(v * 100) / 100;
for (const c of MODELLED_COMMERCIAL_COUNTRIES) {
  const rent = COUNTRIES[c].monthlyBasket2026.rentStandard;
  const shop = round2(rent / 50);
  const row = COMMERCIAL_MARKET[c + '_2026']._national;
  assert.equal(row.shop.rentPerSqm, shop, `${c} shop rent`);
  assert.equal(row.office.rentPerSqm, round2(shop * 1.1), `${c} office rent`);
  assert.equal(row.industrial.rentPerSqm, round2(shop * 0.4), `${c} industrial rent`);
  for (const use of ['shop', 'office', 'industrial']) {
    assert.equal(row[use].basis, 'modelled', `${c} ${use} basis modelled`);
    assert.match(row[use].source, /^Estimate, no published source:/, `${c} ${use} source derivation`);
  }
  const found = commercialFor(c, 'anywhere', 'shop');
  assert.equal(found.rentPerSqm, shop, `${c} commercialFor reads national row`);
  assert.equal(found.national, true, `${c} national flag`);
}
assert.equal(Object.keys(COMMERCIAL_MARKET).length, 18, 'commercial market covers 18');

/* Wedding: every mega venue leaf stays modelled; sau leaves unchanged, uae leaves
   differentiated by the standard-rent basket ratio 7800/4800 = 1.625; flat
   profiles (the engine's venue prices) and Egypt unchanged. */
for (const c of ALL18) {
  const prof = FULL_MARRIAGE_PROFILES_7875[c];
  const venueSets = [prof.common?.costs?.venues, ...Object.values(prof.eras || {}).map(e => e.costs?.venues)].filter(Boolean);
  assert.ok(venueSets.length > 0, `${c} has venue leaves`);
  for (const set of venueSets) for (const [id, leaf] of Object.entries(set)) {
    assert.equal(leaf.modelled, true, `${c} ${id} venue leaf modelled, none sourced`);
  }
}
const sauVenues = FULL_MARRIAGE_PROFILES_7875.sau.common.costs.venues;
const uaeVenues = FULL_MARRIAGE_PROFILES_7875.uae.common.costs.venues;
assert.equal(sauVenues.hotel_5star.v, 180000, 'sau venue leaf unchanged');
for (const [id, leaf] of Object.entries(sauVenues)) {
  assert.equal(uaeVenues[id].v, Math.round(leaf.v * 7800 / 4800), `uae ${id} = sau x basket ratio`);
  assert.match(uaeVenues[id].src, /7800\/4800 = 1\.625/, `uae ${id} src states ratio`);
  assert.notEqual(uaeVenues[id].v, leaf.v, `uae ${id} no longer an identical copy`);
}
assert.deepEqual(MARRIAGE_PROFILES.egy.venues2026.map(v => v.cost), [35000, 145000, 520000], 'egy flat venues unchanged');
assert.deepEqual(MARRIAGE_PROFILES.sau.venues2026.map(v => v.cost), [28000, 85000, 240000], 'sau flat venues unchanged');
assert.deepEqual(MARRIAGE_PROFILES.uae.venues2026.map(v => v.cost), [18000, 95000, 290000], 'uae flat venues unchanged');

console.log('PASS remodel-country-gaps-b');
