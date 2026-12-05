/* v461: the three Egypt catalogue prices that were pinned as stale now sit on
   their district medians.

   v456b sourced the Egypt districts from the same Aqarmap ordinary-building
   sample and pinned three listings whose catalogue price was more than 2x from
   the district figure: Agami (8,500 EGP/m2), Ain Shams and Helwan. Ain Shams
   and Helwan were worse than a stale number: neither district had a row at all,
   so both fell to the Cairo fallback, which is Zamalek's 83,333. This test holds
   the three prices to their districts, and holds the districts to the source
   figures quoted in the table's comment. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEIGHBORHOODS_BY_COUNTRY } from '../src/data/megaRealEstate.js';
import { districtPpmFor } from '../src/systems/familyFortune.js';

/* The yield each district's rent comes from: the report's published district
   yield where it has one (Helwan 5.5%, Ain Shams 5.9%), otherwise the city rule
   (Alexandria 3.8%). rentPpm2026 is derived from the sale figure, not quoted.
   v462a moved Ain Shams from the popular-Cairo 5.5% fallback to its own 5.9%;
   w462a guards that rule across every district with a published yield. */
/* v481: the district figures here are the sourced medians AFTER era-c1 0055's 0.5016 correction, which is what the
   rows carry: Agami 8,500 -> 4,264, Ain Shams 12,764 -> 6,402, Helwan 13,500 -> 6,772. The listings below were
   missed by that pass and sat at twice their own district; they are corrected in the same commit, so the ratio
   this test checks is 1.0 again rather than 2.0. */
const SOURCED = {
  Agami: { ppm: 4264, yieldPct: 0.038 },
  'Ain Shams': { ppm: 6402, yieldPct: 0.059 },
  Helwan: { ppm: 6772, yieldPct: 0.055 }
};

const listings = readFileSync(new URL('../src/data/institutions.js', import.meta.url), 'utf8');
const listingById = id => {
  const at = listings.indexOf(`"id": "${id}"`);
  assert.ok(at > 0, `${id} must exist in the catalogue`);
  const block = listings.slice(at, at + 900);
  const num = key => Number((block.match(new RegExp(`"${key}": (\\d+)`)) || [])[1]);
  return { areaM2: num('areaM2'), price2026: num('price2026'), monthlyRent2026: num('monthlyRent2026'), monthlyService2026: num('monthlyService2026') };
};

// 1. Both missing districts have a row, and every sourced figure is in the table.
for (const [name, { ppm, yieldPct }] of Object.entries(SOURCED)) {
  const row = NEIGHBORHOODS_BY_COUNTRY.egy.find(r => r.name === name);
  assert.ok(row, `egy needs a district row for ${name}`);
  assert.equal(row.ppm2026, ppm, `${name} must carry the sourced median ${ppm}`);
  const expectedRent = Math.round(ppm * yieldPct / 12);
  assert.ok(Math.abs(row.rentPpm2026 - expectedRent) <= 1,
    `${name} rent must follow the published yield: expected about ${expectedRent}, got ${row.rentPpm2026}`);
}

// 2. Each listing sits on its district figure, and districtPpmFor agrees.
const cases = [
  ['lm_agami', 'Agami'],
  ['lm_ain_shams', 'Ain Shams'],
  ['prop_11o-helwan', 'Helwan']
];
for (const [id, district] of cases) {
  const l = listingById(id);
  assert.ok(l.areaM2 > 0 && l.price2026 > 0, `${id} must keep its size and price`);
  const catalogPpm = l.price2026 / l.areaM2;
  const districtPpm = SOURCED[district].ppm;
  const ratio = districtPpm / catalogPpm;
  assert.ok(ratio >= 0.9 && ratio <= 1.1,
    `${id} must price at its district median: district ${districtPpm}/m2 against catalogue ${Math.round(catalogPpm)}/m2 is ${ratio.toFixed(2)}x`);
  const resolved = districtPpmFor('egy', { name: listings.slice(listings.indexOf(`"id": "${id}"`), listings.indexOf(`"id": "${id}"`) + 200).match(/"name": "([^"]+)"/)[1] });
  assert.equal(resolved, districtPpm, `${id}: districtPpmFor must resolve the district figure, not the Cairo fallback`);
}

// 3. The three listings are no longer pinned as stale in the ratchet, and the
//    pruned ids are gone rather than left in the map as dead entries.
const w451 = readFileSync(new URL('./w451-usa-listings.test.js', import.meta.url), 'utf8');
const pinnedLine = w451.split('\n').find(l => l.includes('const PINNED'));
assert.ok(pinnedLine, 'the ratchet map must still be there');
for (const id of ['egy:lm_agami', 'egy:lm_ain_shams', 'egy:prop_11o-helwan']) {
  assert.ok(!pinnedLine.includes(id), `${id} is fixed and must not stay pinned`);
}

// 4. The rent and service on each listing follow the same relationship the rest
//    of the Egypt catalogue uses, so the repricing did not leave them behind.
for (const [id] of cases) {
  const l = listingById(id);
  const grossYield = l.monthlyRent2026 * 12 / l.price2026;
  assert.ok(grossYield > 0.03 && grossYield < 0.06,
    `${id}: rent must stay a realistic yield on the new price, got ${(grossYield * 100).toFixed(2)}%`);
  const serviceShare = l.monthlyService2026 / l.monthlyRent2026;
  assert.ok(serviceShare > 0.03 && serviceShare < 0.07,
    `${id}: service charge must stay a small share of rent, got ${(serviceShare * 100).toFixed(1)}%`);
}

console.log('the three Egypt listings sit on their district medians, the two missing districts have sourced rows, and the stale pins are pruned');
