// w456b: Egypt district prices are the real 2026 medians for each district, not one flat placeholder.
// The matching rule and the cross-country 2x guard live in w456a.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { getPropertyUnits, NEIGHBORHOODS_BY_COUNTRY, EGY_BASE_CORRECTION } = await import('../src/data/megaRealEstate.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

/* Anchored: each figure is an observed 2026 asking median for that district in Egyptian pounds.
   Sources are listed district by district in the comment above the table. */
const SOURCED = {
  Zamalek: 83333, 'Garden City': 77051, Maadi: 36900, Heliopolis: 38324, 'Nasr City': 30556,
  Mohandessin: 37500, Dokki: 40965, Shubra: 18750, 'New Cairo': 28205, 'Sheikh Zayed': 37804,
  Smouha: 38462, Gleem: 36667, 'Sidi Gaber': 32857, Miami: 25000, Agami: 8500, 'Sidi Bishr': 25455,
  Mokattam: 45000,
  /* v461: the two districts that were missing, so the Agami, Ain Shams and Helwan flats had no row of
     their own to price from. Same Aqarmap ordinary-building sample as the rest (220 listings each). */
  'Ain Shams': 12764, Helwan: 13500
};
/* v480: THE ROWS ARE THE SOURCED MEDIAN AFTER 0055, NOT BEFORE IT. era-c1 0055 published EGY_BASE_CORRECTION
   because the Egyptian catalogue was priced at about twice what the homes sold for, and it halved every sale
   figure in this table. The figures above stay as they were sourced; the row is held to the sourced median
   times that constant, and the constant itself is pinned here so a change to it cannot pass quietly. */
const CORRECTION = 0.5016;
assert.equal(EGY_BASE_CORRECTION, CORRECTION, `the Egyptian base correction moved to ${EGY_BASE_CORRECTION}`);
const rows = NEIGHBORHOODS_BY_COUNTRY.egy || [];
/* Nineteen sourced districts, plus the Katameya row era-c1 0060 added so his own villa has a per-m2 basis. */
assert.equal(rows.length, 20, `expected 20 Egypt districts, got ${rows.length}`);
assert.ok(rows.some(r => r.id === 'nbh_egy_katameya' && r.name === 'Katameya / Eastern Cairo'),
  'the twentieth row is the Katameya row his villa is priced from');
assert.equal(rows.filter(r => !Object.prototype.hasOwnProperty.call(SOURCED, r.name)).length, 1,
  'Katameya is the only row beyond the nineteen sourced districts');
const byName = new Map(rows.map(r => [r.name, r]));
for (const [name, ppm] of Object.entries(SOURCED)) {
  const row = byName.get(name);
  assert.ok(row, `Egypt is missing the ${name} district row`);
  assert.equal(row.ppm2026, Math.round(ppm * CORRECTION),
    `${name}: per-m2 price is ${row.ppm2026}, expected the sourced ${ppm} after the ${CORRECTION} correction`);
  assert.ok(row.rentPpm2026 > 0, `${name}: no monthly rent per m2`);
  assert.ok(row.city === 'Cairo' || row.city === 'Alexandria', `${name}: city is ${row.city}`);
  assert.ok(row.launchYear >= 1900 && row.launchYear <= 2026, `${name}: launch year ${row.launchYear}`);
}
/* The placeholder is gone: 25,000 used to be every district's price. */
/* v480: rents are held to their own row's sale figure and published yield by w462a. */
const distinct = new Set(rows.map(r => r.ppm2026));
assert.ok(distinct.size >= 17, `only ${distinct.size} distinct district prices across 19 districts`);
const prices = rows.map(r => r.ppm2026);
assert.ok(Math.max(...prices) / Math.min(...prices) > 5, 'the spread between the dearest and cheapest district is not realistic');
/* Ordering any resident would notice. */
assert.ok(byName.get('Zamalek').ppm2026 > byName.get('Shubra').ppm2026, 'Zamalek must be dearer than Shubra');
assert.ok(byName.get('Maadi').ppm2026 > byName.get('Agami').ppm2026, 'Maadi must be dearer than Agami');
assert.ok(byName.get('Smouha').ppm2026 > byName.get('Miami').ppm2026, 'Smouha must be dearer than Miami');
assert.ok(byName.get('Dokki').ppm2026 > byName.get('Mohandessin').ppm2026, 'Dokki must be dearer than Mohandessin');
/* v461: the two newest rows sit where their own numbers put them. Ain Shams is the cheapest district in
   the table and Helwan is dearer than Ain Shams but still cheaper than Shubra, which is what an
   Egyptian buyer would say. */
assert.ok(byName.get('Ain Shams').ppm2026 < byName.get('Shubra').ppm2026, 'Ain Shams must be cheaper than Shubra');
assert.ok(byName.get('Helwan').ppm2026 > byName.get('Ain Shams').ppm2026, 'Helwan must be dearer than Ain Shams');
assert.ok(byName.get('Helwan').ppm2026 < byName.get('Shubra').ppm2026, 'Helwan must be cheaper than Shubra');
assert.equal(Math.min(...prices), byName.get('Agami').ppm2026, 'Agami is the cheapest district row');
assert.equal(Math.min(...rows.filter(r => r.city === 'Cairo').map(r => r.ppm2026)), byName.get('Ain Shams').ppm2026, 'Ain Shams is the cheapest Cairo district row');
/* Districts that did not exist in 1950 must not claim to. */
assert.ok(byName.get('New Cairo').launchYear >= 1995, `New Cairo cannot launch in ${byName.get('New Cairo').launchYear}`);
assert.ok(byName.get('Sheikh Zayed').launchYear >= 1990, `Sheikh Zayed cannot launch in ${byName.get('Sheikh Zayed').launchYear}`);

/* The real screen: the same studio in two Egypt districts must not quote the same price. */
const S = createNewLifeState({ country: 'egy', city: 'Cairo', year: 2026, playerName: 'Tester' });
ensureExtendedState(S);
S.year = 2026;
S.player.age = 30;
const unitId = (getPropertyUnits('egy')[0] || {}).id;
const priceOnScreen = (query) => {
  const html = renderRealEstateTabHtml(S, { reSub: 'compounds', reUnitId: unitId, reQuery: query });
  const m = html.match(/data-action="save-for-listing" data-kind="compound" data-ref="nbh_egy_[a-z_]+" data-name="[^"]+" data-full="(\d+)"/);
  assert.ok(m, `the Egypt compounds screen did not price ${query}`);
  return Number(m[1]);
};
const zamalekPrice = priceOnScreen('Zamalek');
const shubraPrice = priceOnScreen('Shubra');
assert.ok(zamalekPrice > shubraPrice * 2, `Zamalek ${zamalekPrice} is not priced well above Shubra ${shubraPrice} on the real screen`);
console.log(`w456b egypt districts: ok (${rows.length} districts, Zamalek ${zamalekPrice} vs Shubra ${shubraPrice} on screen)`);
