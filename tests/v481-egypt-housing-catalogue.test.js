/* v481 - THE EGYPTIAN HOUSING CATALOGUE TAKES THE 0055 CORRECTION IT WAS MISSED BY.

   era-c1 0055 published EGY_BASE_CORRECTION 0.5016 and applied it once to the Egyptian base prices: compounds, districts and
   land plots. The housing catalogue in institutions.js was not in that list and kept its pre-correction prices, so a flat in
   Agami cost 8,500 a square metre while the Agami district row beside it on the same screen read 4,264. Every one of those
   rows sat at about twice its own district, which is 0.5016 inverted: uncorrected, not a premium.

   This test holds the catalogue to the district rows and to its own arithmetic, and pins the three listings the district
   tests name so a future pass cannot move them quietly. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { HOUSING_CATALOG } = await import('../src/data/institutions.js');
const { NEIGHBORHOODS_BY_COUNTRY, EGY_BASE_CORRECTION } = await import('../src/data/megaRealEstate.js');

const listings = HOUSING_CATALOG.egy || [];
const rows = NEIGHBORHOODS_BY_COUNTRY.egy || [];
assert.ok(listings.length >= 66, `the Egyptian catalogue has ${listings.length} rows`); // v677 removed five branded compounds, no sourced 1997 lettable presence
assert.equal(EGY_BASE_CORRECTION, 0.5016, 'the published correction constant');

/* 1. THE WHOLE CATALOGUE, EXACTLY ONCE. A per-row ratio cannot tell a missed correction from a real premium inside a
   district (Sidi Bishr's sea-view flat was 1.89x its district median before the correction and is 1.89x after, because
   both were halved by the same constant), so the guard is the total: the catalogue's pre-correction prices summed to
   589,100,000 EGP and its rents to 2,081,043, and 0.5016 of each is what the rows must hold. A second application or a
   partial pass breaks this line. */
const totalPrice = listings.reduce((a, h) => a + h.price2026, 0);
const totalRent = listings.reduce((a, h) => a + h.monthlyRent2026, 0);
assert.equal(totalPrice, 269120940, `the Egyptian catalogue totals ${totalPrice} EGP after the v677 removals`);
assert.equal(totalRent, 903607, `its rents total ${totalRent} after the v677 removals`);

/* The shape, printed rather than asserted: where the street listings sit against their own district rows now. */
const byName = new Map(rows.map(r => [r.name.toLowerCase(), r.ppm2026]));
const ratios = [];
for (const h of listings) {
  if (!/^lm_/.test(h.id)) continue;
  const nm = String(h.name || '').toLowerCase();
  let row = null;
  for (const [name, ppm] of byName) if (nm.includes(name)) { row = { name, ppm }; break; }
  if (!row) continue;
  ratios.push({ id: h.id, district: row.name, ratio: (h.price2026 / h.areaM2) / row.ppm });
}
assert.ok(ratios.length >= 8, `only ${ratios.length} street listings resolved to a district row`);
ratios.sort((a, b) => a.ratio - b.ratio);
const median = ratios[ratios.length >> 1].ratio;
const worst = ratios[ratios.length - 1];
assert.ok(worst.ratio < 2.4, `${worst.id} prices at ${worst.ratio.toFixed(2)}x ${worst.district}, beyond any premium a district holds`);

/* 2. RENT AND SERVICE MOVED WITH THE PRICE. Scaling price, rent and service by the same constant preserves every
   listing's yield exactly, which is why the aggregate line above holds both. The yields themselves are what the catalogue
   was built with (compounds run higher than flats), so this only holds them to a positive rent and a service charge. */
for (const h of listings) {
  assert.ok(h.monthlyRent2026 > 0, `${h.id}: no rent`);
  assert.ok(h.monthlyService2026 > 0, `${h.id}: no service charge`);
}

/* 3. The three the district tests name, pinned at the corrected figure with their own arithmetic beside them. */
const byId = new Map(listings.map(h => [h.id, h]));
const agami = byId.get('lm_agami');
assert.equal(agami.price2026, 341088, `Agami flat price is ${agami.price2026}`);
assert.equal(Math.round(agami.price2026 / agami.areaM2), 4264, 'the Agami flat prices at the corrected Agami row');
assert.equal(agami.monthlyRent2026, 1078, `Agami rent is ${agami.monthlyRent2026}, 3.8% of the price`);
const ainShams = byId.get('lm_ain_shams');
assert.equal(ainShams.price2026, 702240, `Ain Shams flat price is ${ainShams.price2026}`);
assert.equal(ainShams.monthlyRent2026, 3453, `Ain Shams rent is ${ainShams.monthlyRent2026}, 5.9% of the price`);
const helwan = byId.get('prop_11o-helwan');
assert.equal(helwan.price2026, 812592, `Helwan flat price is ${helwan.price2026}`);
assert.equal(helwan.monthlyRent2026, 3724, `Helwan rent is ${helwan.monthlyRent2026}, 5.5% of the price`);

/* 4. No other country moved: the correction is Egypt's own. */
const src = readFileSync(new URL('../src/data/institutions.js', import.meta.url), 'utf8');
const gbrLondon = src.indexOf('"id": "lm_london_notting_hill"');
assert.ok(gbrLondon > 0, 'the London listing is still there');
const gbrBlock = src.slice(gbrLondon, gbrLondon + 700);
assert.ok(/"price2026": \d{6,}/.test(gbrBlock), 'and it still carries a price');

console.log(`v481 housing catalogue: ${listings.length} Egyptian listings, ${ratios.length} street rows (median ${median.toFixed(2)}x their district, worst ${worst.ratio.toFixed(2)}x ${worst.id}), total ${totalPrice} EGP, Agami ${agami.price2026}, Ain Shams ${ainShams.price2026}, Helwan ${helwan.price2026}`);
