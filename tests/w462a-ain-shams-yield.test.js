// w462a: a district whose rent yield the Aqarmap report publishes uses that yield, not the city fallback.
// v461 derived the Ain Shams rent from the popular-Cairo 5.5% because the row was new, but the same
// report publishes 5.9% for Ain Shams, and the table's own rule is to use the published district yield
// where there is one. Nothing reads rentPpm2026 in play today; this keeps the column truthful anyway,
// and keeps the listing's own rent consistent with the row it is priced from.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { NEIGHBORHOODS_BY_COUNTRY } = await import('../src/data/megaRealEstate.js');
const { HOUSING_CATALOG } = await import('../src/data/institutions.js');

/* v480: this guard is what caught the rent column falling behind. 0055 halved every Egyptian sale figure in
   the district table and left each row's rent on its pre-correction sale, so the column implied 7.6% to
   12.5% against the 3.8% to 6.3% the report publishes. The loop below reads each row's own sale figure, so it
   is the guard that keeps a derived column tied to its source.

   Anchored: the gross rental yield each district publishes, from the same 30 October 2026 Aqarmap
   sample the sale prices come from (menadatareport.com/en/real-estate/egypt, section "gross a year").
   The report gives one figure for Alexandria as a whole (3.8%), which is the figure every Alexandria
   district row here uses. */
const PUBLISHED_YIELD = {
  Maadi: 0.038, Heliopolis: 0.043, 'New Cairo': 0.052, 'Nasr City': 0.063,
  Helwan: 0.055, 'Ain Shams': 0.059,
  Smouha: 0.038, Gleem: 0.038, 'Sidi Gaber': 0.038, Miami: 0.038, Agami: 0.038, 'Sidi Bishr': 0.038
};
const rows = NEIGHBORHOODS_BY_COUNTRY.egy || [];
const byName = new Map(rows.map(r => [r.name, r]));
for (const [name, yieldPct] of Object.entries(PUBLISHED_YIELD)) {
  const row = byName.get(name);
  assert.ok(row, `Egypt is missing the ${name} district row`);
  const expected = Math.round((row.ppm2026 * yieldPct) / 12);
  assert.equal(row.rentPpm2026, expected,
    `${name}: rent per m2 is ${row.rentPpm2026}, expected round(${row.ppm2026} x ${yieldPct} / 12) = ${expected}`);
}

/* The row this guard exists for: Ain Shams took the popular-Cairo 5.5% fallback in v461, which is the
   rule for districts with no published yield. It has one, so 5.9% decides. */
const ainShams = byName.get('Ain Shams');
/* v480: 12,764 is the sourced median and 6,402 is that median after era-c1 0055's 0.5016 correction, which is
   what the row carries. The rent follows the row's own sale figure, so it moved with it. */
assert.equal(ainShams.ppm2026, 6402, `the Ain Shams sale median moved to ${ainShams.ppm2026}`);
assert.equal(ainShams.rentPpm2026, 31, `Ain Shams rent per m2 is ${ainShams.rentPpm2026}, expected 31 (5.9% of 6,402)`);
assert.notEqual(ainShams.rentPpm2026, Math.round((6402 * 0.055) / 12), 'Ain Shams is back on the city fallback');

/* The listing priced from that row carries the same yield, and its service charge stays 5% of the rent. */
const flat = (HOUSING_CATALOG.egy || []).find(h => h.id === 'lm_ain_shams');
assert.ok(flat, 'egy lm_ain_shams missing from the catalog');
/* v481: 1,400,000 was the pre-correction price; era-c1 0055's 0.5016 gives 702,240, and the rent and service follow it. */
assert.equal(flat.price2026, 702240, `the Ain Shams flat price moved to ${flat.price2026}`);
const expectedRent = Math.round((flat.price2026 * 0.059) / 12);
assert.equal(flat.monthlyRent2026, expectedRent, `the Ain Shams flat rents at ${flat.monthlyRent2026}, expected ${expectedRent}`);
assert.equal(flat.monthlyService2026, Math.round(expectedRent * 0.05), `the Ain Shams service charge is ${flat.monthlyService2026}, expected 5% of the rent`);

/* Neighbours that must not move with it. */
const helwan = byName.get('Helwan');
assert.equal(helwan.rentPpm2026, 31, `Helwan rent per m2 is ${helwan.rentPpm2026}, expected 31 (5.5% of 6,772)`);
const agami = byName.get('Agami');
assert.equal(agami.rentPpm2026, 14, `Agami rent per m2 is ${agami.rentPpm2026}, expected 14 (3.8% of 4,264)`);
console.log(`w462a ain shams yield: ok (${Object.keys(PUBLISHED_YIELD).length} published-yield rows checked, Ain Shams 31, flat rent ${flat.monthlyRent2026} service ${flat.monthlyService2026})`);
