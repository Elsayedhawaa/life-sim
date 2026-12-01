// w451: USA home listings. Names must be honest (one place, matching the listing's city) and the quick rental list puts the player's own city first.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { getHousingFor, HOUSING_CATALOG } = await import('../src/data/institutions.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
/* A listing name must name ONE place. A slash in a name joins two places (or two unit types) at once,
   so it is refused outright: no keyword list of suffixes to keep up with, no ASCII-only \w boundaries,
   and the name is NFC-normalised first so a district spelled with a combining accent cannot slip past.
   This runs over every country's catalogue, not only the ones fixed today. */
let checked = 0;
for (const [cc, list] of Object.entries(HOUSING_CATALOG || {})) for (const h of list) {
  checked++;
  const name = String(h.name || '').normalize('NFC');
  assert.ok(!name.includes('/'), `${cc} ${h.id}: "${h.name}" joins two names with a slash`);
  assert.ok(!/^\s|\s$/.test(name), `${cc} ${h.id}: "${h.name}" has a dangling space`);
  /* the same rule for the city: one city per listing, never "Sharjah/Dubai". It is not printed on the lease card,
     but the quick-rental sort compares it to the player's city, so a glued value silently never counts as local. */
  assert.ok(!String(h.city || '').includes('/'), `${cc} ${h.id}: city "${h.city}" joins two places with a slash`);
}
assert.ok(checked > 100, `only ${checked} listings checked`);
/* The names that used to join two places, now one place each, with the stored ids kept so an existing
   save's home still resolves. std_deu_1 was a cross-city name: city Munich, Charlottenburg is in Berlin. */
const ONE_PLACE = [
  ['egy', 'std_egy_0', 'Shubra', 'Cairo'],
  ['egy', 'std_egy_1', 'Nasr City', 'Cairo'],
  ['egy', 'std_egy_2', 'Maadi', 'Cairo'],
  ['egy', 'lm_downtown_talaat_harb', 'Talaat Harb Flat', 'Cairo'],
  ['gbr', 'std_gbr_2', 'Kensington 2BR', 'London'],
  ['deu', 'std_deu_0', 'Wedding Altbau 1BR', 'Berlin'],
  ['deu', 'std_deu_1', 'Munich 3-Zimmer Apartment', 'Munich'],
  ['uae', 'std_uae_0', 'Al Nahda Flat', 'Sharjah'],
  ['can', 'std_can_0', 'Scarborough Basement Flat', 'Toronto'],
];
for (const [cc, id, name, city] of ONE_PLACE) {
  const row = (HOUSING_CATALOG[cc] || []).find(h => h.id === id);
  assert.ok(row, `${cc} ${id} is gone from the catalogue`);
  assert.equal(row.name, name, `${cc} ${id} name`);
  assert.equal(row.city, city, `${cc} ${id} city`);
}
assert.equal((HOUSING_CATALOG.deu.find(h => h.id === 'std_deu_1').name.match(/Charlottenburg/i)), null, 'Berlin district is back on the Munich listing');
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
