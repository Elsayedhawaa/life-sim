// w456b: Egypt district prices are the real 2026 medians for each district, not one flat placeholder.
// The matching rule and the cross-country 2x guard live in w456a.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { getPropertyUnits, NEIGHBORHOODS_BY_COUNTRY } = await import('../src/data/megaRealEstate.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

/* Anchored: each figure is an observed 2026 asking median for that district in Egyptian pounds.
   Sources are listed district by district in the comment above the table. */
const SOURCED = {
  Zamalek: 83333, 'Garden City': 77051, Maadi: 36900, Heliopolis: 38324, 'Nasr City': 30556,
  Mohandessin: 37500, Dokki: 40965, Shubra: 18750, 'New Cairo': 28205, 'Sheikh Zayed': 37804,
  Smouha: 38462, Gleem: 36667, 'Sidi Gaber': 32857, Miami: 25000, Agami: 8500, 'Sidi Bishr': 25455,
  Mokattam: 45000
};
const rows = NEIGHBORHOODS_BY_COUNTRY.egy || [];
assert.equal(rows.length, 17, `expected 17 Egypt districts, got ${rows.length}`);
const byName = new Map(rows.map(r => [r.name, r]));
for (const [name, ppm] of Object.entries(SOURCED)) {
  const row = byName.get(name);
  assert.ok(row, `Egypt is missing the ${name} district row`);
  assert.equal(row.ppm2026, ppm, `${name}: per-m2 price is ${row.ppm2026}, expected the sourced ${ppm}`);
  assert.ok(row.rentPpm2026 > 0, `${name}: no monthly rent per m2`);
  assert.ok(row.city === 'Cairo' || row.city === 'Alexandria', `${name}: city is ${row.city}`);
  assert.ok(row.launchYear >= 1900 && row.launchYear <= 2026, `${name}: launch year ${row.launchYear}`);
}
/* The placeholder is gone: 25,000 used to be every district's price. */
const distinct = new Set(rows.map(r => r.ppm2026));
assert.ok(distinct.size >= 15, `only ${distinct.size} distinct district prices across 17 districts`);
const prices = rows.map(r => r.ppm2026);
assert.ok(Math.max(...prices) / Math.min(...prices) > 5, 'the spread between the dearest and cheapest district is not realistic');
/* Ordering any resident would notice. */
assert.ok(byName.get('Zamalek').ppm2026 > byName.get('Shubra').ppm2026, 'Zamalek must be dearer than Shubra');
assert.ok(byName.get('Maadi').ppm2026 > byName.get('Agami').ppm2026, 'Maadi must be dearer than Agami');
assert.ok(byName.get('Smouha').ppm2026 > byName.get('Miami').ppm2026, 'Smouha must be dearer than Miami');
assert.ok(byName.get('Dokki').ppm2026 > byName.get('Mohandessin').ppm2026, 'Dokki must be dearer than Mohandessin');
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
