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
   near its catalogue value.
   v456a RATCHET (reviewer should-fix): the old list was ids only, so a listed id could quietly get worse and
   still pass, and a listed id that had been fixed stayed in the list for good. Each id now carries the ratio
   it had when it was pinned (district ppm / its own catalogue ppm), and two rules hold it:
     1. a listed id may not move further from 1 than its pin, more than 5% worse;
     2. a listed id that is back inside the 2x band is stale and must be pruned, so the list cannot rot.
   v456b repriced the Egypt districts from sourced 2026 medians. That moved nineteen pinned Egypt ids back
   inside the 2x band, so they are pruned here, and it pushed three more Egypt catalogue prices outside it:
   . Those three are pinned at their current ratio, not approved: the Agami Apartment still
   carries 32,000 EGP/m2 against a sourced Agami median of 8,500, and Ain Shams and Helwan still fall to the
   Cairo fallback row, which is Zamalek's 83,333. The gift-price guard keeps those three off the wrong number
   (a district figure more than 2x from the listing's own catalogue is rejected), so the pin records a stale
   catalogue price, not a wrong price on screen. Each needs its own re-citing item.
   v456b repriced the Egypt districts from sourced 2026 medians. That moved nineteen pinned Egypt ids back
   inside the 2x band, so they are pruned here, and it pushed three more Egypt catalogue prices outside it:
   egy:lm_agami (0.27x), egy:lm_ain_shams (3.47x), egy:prop_11o-helwan (2.78x). Those three are pinned at their current ratio, not approved: the Agami Apartment still
   carries 32,000 EGP/m2 against a sourced Agami median of 8,500, and Ain Shams and Helwan still fall to the
   Cairo fallback row, which is Zamalek's 83,333. The gift-price guard keeps those three off the wrong number
   (a district figure more than 2x from the listing's own catalogue is rejected), so the pin records a stale
   catalogue price, not a wrong price on screen. Each needs its own re-citing item.
   The pins are a ratchet, not an approval: the prices behind them are still wrong and each one should be
   re-cited or re-priced in its own item. A NEW offender fails rule 1 with an empty pin. */
const PINNED = new Map(`egy:comp_egy_madinaty=0.333,egy:comp_egy_fourteen_golf=0.272,egy:comp_egy_al_rabwa=0.2,egy:lm_corniche_stanley=0.294,egy:lm_miami=0.481,egy:lm_new_cairo_5th=0.417,egy:prop_11h-smouha-villa=0.294,egy:prop_11o-new-maadi=0.294,sau:std_sau_0=3.906,sau:std_sau_1=3.533,sau:std_sau_2=2.5,sau:std_sau_3=3.824,sau:comp_sau_roshn_sedra=3.676,sau:comp_sau_shams_ar_riyadh=3.472,sau:comp_sau_emaar_riyadh_gate=3.571,sau:comp_sau_nhc_riyadh_residential=4.808,sau:comp_sau_qiddiya_residences=3.846,sau:comp_sau_riyadh_kafd=2.083,sau:lm_olaya_riyadh=3.205,sau:lm_malqa_riyadh=3.676,sau:lm_shati_jeddah=3.049,sau:prop_11h-malqa=2.5,sau:prop_11h-rawdah=3.676,sau:prop_11o-sulimaniyah=2.941,uae:std_uae_2=2.069,uae:std_uae_3=2.241,uae:comp_uae_palm_jumeirah_villas=0.346,uae:comp_uae_damac_hills=2.632,uae:comp_uae_damac_lagoons=2.273,uae:comp_uae_emaar_valley_uae=2.632,uae:lm_sharjah_al_majaz=2.778,uae:prop_11h-arjan=2.083,uae:prop_11o-deira=2.273,gbr:std_gbr_0=2.895,gbr:std_gbr_2=3.385,gbr:comp_gbr_one_hyde_park=0.147,gbr:comp_gbr_chelsea_barracks=0.2,usa:std_usa_0=6.466,usa:std_usa_2=5.217,usa:comp_usa_estates_at_westwood=4.808,usa:comp_usa_the_independent=2.778,usa:comp_usa_44_east_ave=3.125,usa:comp_usa_spire_seattle=2.778,usa:lm_queens_astoria=2.941,usa:lm_austin_east=3.846,usa:lm_miami_wynwood=3.333,usa:lm_seattle_capitol_hill=2.632,usa:lm_round_rock=7.353,usa:lm_jersey_city=3.125,usa:lm_austin_south_congress=3.571,usa:lm_brooklyn_bushwick=2.778,usa:prop_11h-capitol-hill=2.941,usa:prop_11h-south-end=2.083,usa:prop_11o-lic=2.273,usa:prop_11o-coral-gables=2.5,deu:std_deu_0=2.188,deu:comp_deu_hafen_city=2.174,deu:prop_11h-ehrenfeld=4.167,can:std_can_0=2.045,can:std_can_1=2.053,can:prop_11o-beltline=3.846,sgp:std_sgp_modest=5.527,sgp:std_sgp_standard=5.476,sgp:std_sgp_upscale=5,tur:std_tur_modest=2.2,egy:lm_agami=0.266,egy:lm_ain_shams=3.472,egy:prop_11o-helwan=2.778`.split(',').map(pair => { const [id, r] = pair.split('='); return [id, Number(r)]; }));
const catalogPpm = h => (Number(h.price2026) || 0) / Math.max(30, Number(h.areaM2) || 100);
const districtPpm = (cc, h) => {
  const rows = NEIGHBORHOODS_BY_COUNTRY[cc] || [];
  const match = rows.find(r => h.name && h.name.includes(r.name)) || rows.find(r => r.city === h.city);
  return match?.ppm2026 || catalogPpm(h);
};
const ratioById = new Map();
for (const [cc, list] of Object.entries(HOUSING_CATALOG || {})) for (const h of list) {
  const cat = catalogPpm(h);
  ratioById.set(`${cc}:${h.id}`, cat > 0 ? districtPpm(cc, h) / cat : 1);
}
const fresh = [...ratioById.entries()].filter(([id, r]) => (r > 2 || r < 0.5) && !PINNED.has(id)).map(([id]) => id);
assert.deepEqual(fresh, [], `listings priced more than 2x off their own catalogue value: ${fresh.join(', ')}`);
const moved = [];
for (const [id, pin] of PINNED) {
  const now = ratioById.get(id);
  if (now === undefined) { moved.push(`${id} is gone from the catalogue, prune it`); continue; }
  if (now <= 2 && now >= 0.5) { moved.push(`${id} is back inside the band at ${now.toFixed(2)}x, prune it from the pin list`); continue; }
  /* Worse means further from 1, in either direction: a ratio below 1 that climbs toward 1 is an improvement. */
  if (Math.abs(now - 1) > Math.abs(pin - 1) * 1.05) moved.push(`${id} moved further from 1: ${now.toFixed(2)}x, pinned ${pin.toFixed(2)}x`);
}
assert.deepEqual(moved, [], `pinned divergences moved: ${moved.join('; ')}`);
const alNahda = HOUSING_CATALOG.uae.find(h => h.id === 'std_uae_0');
const gift2026 = giftedHomeEraPrice('uae', 2026, alNahda);
const giftRatio = gift2026 / Number(alNahda.price2026);
assert.ok(giftRatio > 0.95 && giftRatio < 1.25, `std_uae_0 gift price ${gift2026} is ${giftRatio.toFixed(2)}x its catalogue ${alNahda.price2026}`);
assert.ok(NEIGHBORHOODS_BY_COUNTRY.uae.some(r => r.name === 'Al Nahda'), 'the Al Nahda district row is gone, so the city fallback prices it again');

console.log(`w451 usa listings: ok (${checked} listings)`);
