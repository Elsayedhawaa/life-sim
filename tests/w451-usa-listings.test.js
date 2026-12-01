// w451: USA home listings. Names must be honest (one place, matching the listing's city) and the quick rental list puts the player's own city first.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { getHousingFor, HOUSING_CATALOG } = await import('../src/data/institutions.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
/* every listing name that carries a slash-joined pair of places names two cities: refuse it, in every country */
let checked = 0;
for (const [cc, list] of Object.entries(HOUSING_CATALOG || {})) for (const h of list) {
  checked++;
  assert.ok(!/\b\w[\w .'-]* \/ [\w .'-]*\b(1BR|Condo|Flat|Apartment|House|Townhouse)\b/.test(h.name), `${cc} ${h.id}: "${h.name}" joins two places in one name`);
}
assert.ok(checked > 100, `only ${checked} listings checked`);
const usa = getHousingFor('usa', 2026);
assert.ok(!usa.some(h => /Queens \/ Austin|Bay Area Condo/.test(h.name)), 'old mashed names are back');
assert.ok(usa.find(h => h.id === 'std_usa_0').name === 'Austin 1BR Apartment' && usa.find(h => h.id === 'std_usa_0').city === 'Austin');
assert.ok(usa.find(h => h.id === 'std_usa_2').name === 'Brooklyn Condo' && usa.find(h => h.id === 'std_usa_2').city === 'New York');
/* the rendered quick rental list, first listed lease belongs to the player's city */
for (const city of ['New York', 'Chicago', 'Austin']) {
  const S = createNewLifeState({ country: 'usa', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.city = city;
  const html = renderRealEstateTabHtml(S, {});
  const names = [...html.matchAll(/Lease: ([^<]+?) \(\d+ rooms\)/g)].map(m => m[1].trim());
  assert.equal(names.length, 4, `${city}: expected 4 quick rentals, got ${names.length}`);
  const first = usa.find(h => h.name === names[0]);
  assert.equal(first.city, city, `${city} save: first quick rental "${names[0]}" is in ${first.city}`);
}
console.log(`w451 usa listings: ok (${checked} listings)`);
