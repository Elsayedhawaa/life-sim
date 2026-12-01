// w451: USA home listings. Names must be honest (one place, matching the listing's city) and the quick rental list puts the player's own city first.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { getHousingFor, HOUSING_CATALOG } = await import('../src/data/institutions.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { NEIGHBORHOODS_BY_COUNTRY, COMPOUNDS_BY_COUNTRY } = await import('../src/data/megaRealEstate.js');
const { giftedHomeEraPrice } = await import('../src/systems/familyFortune.js');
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

/* A compound's city is a single place too, for the same reason as a listing's. */
let compoundsChecked = 0;
for (const [cc, list] of Object.entries(COMPOUNDS_BY_COUNTRY || {})) for (const c of list) {
  compoundsChecked++;
  assert.ok(!String(c.city || '').includes('/'), `${cc} ${c.id}: compound city "${c.city}" joins two places with a slash`);
}
assert.ok(compoundsChecked > 100, `only ${compoundsChecked} compounds checked`);

/* A gifted home is priced from the district row whose name appears in the listing name, then from the city
   fallback. When a listing's city changes, that match can land on a district three times its own price:
   std_uae_0 was priced at the Al Majaz row (25,000 ppm) instead of its own 8,267. Its gift price must stay
   near its catalogue value. The ids below already diverged when this rule was written (one city fallback row
   is shared by every listing in that city, and the catalogue prices and the district table disagree); they
   are a ratchet, not an approval. A NEW offender fails this test. */
const KNOWN_DIVERGENT = new Set(`egy:comp_egy_madinaty,egy:comp_egy_rehab,egy:comp_egy_fourteen_golf,egy:comp_egy_al_rabwa,egy:lm_mahatet_el_raml,egy:lm_fouad_street,egy:lm_saad_zaghloul,egy:lm_corniche_stanley,egy:lm_tahrir_downtown,egy:lm_heliopolis_korba,egy:lm_gleem,egy:lm_kafr_elabdo,egy:lm_sporting,egy:lm_miami,egy:lm_zamalek,egy:lm_garden_city,egy:lm_maadi_degla,egy:lm_heliopolis,egy:lm_mohandessin,egy:lm_sheikh_zayed,egy:lm_new_cairo_5th,egy:prop_11h-uptown-cairo,egy:prop_11h-helio-lake,egy:prop_11h-zamalek-gezira,egy:prop_11h-smouha-villa,egy:prop_11o-new-maadi,egy:prop_11o-zizenia,sau:std_sau_0,sau:std_sau_1,sau:std_sau_2,sau:std_sau_3,sau:comp_sau_roshn_sedra,sau:comp_sau_shams_ar_riyadh,sau:comp_sau_emaar_riyadh_gate,sau:comp_sau_nhc_riyadh_residential,sau:comp_sau_qiddiya_residences,sau:comp_sau_riyadh_kafd,sau:lm_olaya_riyadh,sau:lm_malqa_riyadh,sau:lm_shati_jeddah,sau:prop_11h-malqa,sau:prop_11h-rawdah,sau:prop_11o-sulimaniyah,uae:std_uae_2,uae:std_uae_3,uae:comp_uae_palm_jumeirah_villas,uae:comp_uae_damac_hills,uae:comp_uae_damac_lagoons,uae:comp_uae_emaar_valley_uae,uae:lm_sharjah_al_majaz,uae:prop_11h-arjan,uae:prop_11o-deira,gbr:std_gbr_0,gbr:std_gbr_2,gbr:comp_gbr_one_hyde_park,gbr:comp_gbr_chelsea_barracks,usa:std_usa_0,usa:std_usa_2,usa:comp_usa_estates_at_westwood,usa:comp_usa_the_independent,usa:comp_usa_44_east_ave,usa:comp_usa_spire_seattle,usa:lm_queens_astoria,usa:lm_austin_east,usa:lm_miami_wynwood,usa:lm_seattle_capitol_hill,usa:lm_round_rock,usa:lm_jersey_city,usa:lm_austin_south_congress,usa:lm_brooklyn_bushwick,usa:prop_11h-capitol-hill,usa:prop_11h-south-end,usa:prop_11o-lic,usa:prop_11o-coral-gables,deu:std_deu_0,deu:comp_deu_hafen_city,deu:prop_11h-ehrenfeld,can:std_can_0,can:std_can_1,can:prop_11o-beltline,sgp:std_sgp_modest,sgp:std_sgp_standard,sgp:std_sgp_upscale,tur:std_tur_modest`.split(','));
const catalogPpm = h => (Number(h.price2026) || 0) / Math.max(30, Number(h.areaM2) || 100);
const districtPpm = (cc, h) => {
  const rows = NEIGHBORHOODS_BY_COUNTRY[cc] || [];
  const match = rows.find(r => h.name && h.name.includes(r.name)) || rows.find(r => r.city === h.city);
  return match?.ppm2026 || catalogPpm(h);
};
const offenders = [];
for (const [cc, list] of Object.entries(HOUSING_CATALOG || {})) for (const h of list) {
  const cat = catalogPpm(h);
  const ratio = cat > 0 ? districtPpm(cc, h) / cat : 1;
  if (ratio > 2 || ratio < 0.5) offenders.push(`${cc}:${h.id}`);
}
const fresh = offenders.filter(id => !KNOWN_DIVERGENT.has(id));
assert.deepEqual(fresh, [], `listings priced more than 2x off their own catalogue value: ${fresh.join(', ')}`);
const alNahda = HOUSING_CATALOG.uae.find(h => h.id === 'std_uae_0');
const gift2026 = giftedHomeEraPrice('uae', 2026, alNahda);
const giftRatio = gift2026 / Number(alNahda.price2026);
assert.ok(giftRatio > 0.95 && giftRatio < 1.25, `std_uae_0 gift price ${gift2026} is ${giftRatio.toFixed(2)}x its catalogue ${alNahda.price2026}`);
assert.ok(NEIGHBORHOODS_BY_COUNTRY.uae.some(r => r.name === 'Al Nahda'), 'the Al Nahda district row is gone, so the city fallback prices it again');

console.log(`w451 usa listings: ok (${checked} listings)`);
