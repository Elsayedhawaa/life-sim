/* Weak2 slice D (2026-12-20): country parity, second pass.
   Before (schools/hospitals/housing/employer-pool rows/industries/
   venues/developers): egy 15/9/66/40/19/3/22 stood over sau 6/5/23/22/9/3/6,
   uae 8/5/24/24/14/3/8, gbr 10/7/25/35/14/3/2, usa 11/8/39/42/14/3/7,
   deu 10/5/12/23/8/3/3, can 9/5/13/14/5/3/3, nld 5/4/7/38/11/11/3,
   fra 10/8/7/23/9/11/3, ita 6/4/7/33/12/11/3, che 7/6/7/74/23/11/5,
   swe 7/6/7/76/21/11/4, tur 7/6/7/74/21/11/5. The slice-B five
   (ind/bra/aus/sgp/jpn) were already lifted and are pinned by their
   own test; Egypt is not grown. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const inst = await import('../src/data/institutions.js');
const depth = await import('../src/data/countryDepth.js');
const mega = await import('../src/data/megaCareerEduMedical.js');
const realEstate = await import('../src/data/megaRealEstate.js');
const { COUNTRIES } = await import('../src/data/countries.js');
const { getMarriageProfile, MARRIAGE_PROFILES } = await import('../src/data/visasAndMarriage.js');

/* Exact after-counts: [schools, hospitals, housing, pool rows,
   industries, venues, developers]. */
/* Weak3 slice B repin: housing/developer counts moved by design
   (housing floor 24, developers floor 10); schools, hospitals, pool,
   industries and venues are this pack's own and unchanged. */
const AFTER = {
  sau: [15, 10, 29, 40, 25, 11, 11], uae: [14, 10, 28, 40, 27, 11, 12],
  gbr: [14, 11, 31, 46, 25, 11, 10], usa: [15, 11, 43, 51, 23, 11, 12],
  deu: [15, 10, 24, 40, 23, 11, 10], can: [14, 10, 24, 40, 22, 11, 10],
  nld: [15, 12, 30, 55, 22, 11, 14] /* weak19 thin parity */, fra: [14, 11, 24, 40, 22, 11, 10],
  ita: [13, 10, 24, 43, 22, 11, 10], che: [13, 10, 24, 74, 23, 11, 10],
  swe: [15, 12, 30, 82, 22, 11, 14] /* weak19 thin parity */, tur: [13, 11, 24, 74, 21, 11, 10],
};
const TARGETS = Object.keys(AFTER);
const poolOf = c => [...mega.EXTRA_REAL_COMPANIES, ...depth.EXTRA_COMPANIES_E].filter(x => x.country === c);

for (const c of TARGETS) {
  const pool = poolOf(c);
  const got = [inst.SCHOOLS[c].length, inst.HOSPITALS[c].length, inst.HOUSING_CATALOG[c].length,
    pool.length, new Set(pool.map(x => x.industry)).size,
    getMarriageProfile(c).venues2026.length, realEstate.DEVELOPERS[c].length];
  assert.deepEqual(got, AFTER[c], `${c} schools/hospitals/housing/pool/industries/venues/developers`);
  /* Parity floors against Egypt's 15/9/40 rows in 19 industries. */
  assert.ok(inst.SCHOOLS[c].length >= 13, `${c} schools near egy 15`);
  assert.ok(inst.HOSPITALS[c].length >= 10, `${c} hospitals past egy 9`);
  assert.ok(pool.length >= 40 && new Set(pool.map(x => x.industry)).size >= 19,
    `${c} employer pool at egy rows/industries or better`);
  /* No duplicate rows or ids in the three catalogues. */
  for (const [kind, rows] of [['school', inst.SCHOOLS[c]], ['hospital', inst.HOSPITALS[c]], ['housing', inst.HOUSING_CATALOG[c]]]) {
    const keys = rows.map(r => `${r.name}|${r.city}`);
    assert.equal(new Set(keys).size, keys.length, `${c} no duplicate ${kind} name+city`);
    const ids = rows.map(r => r.id);
    assert.equal(new Set(ids).size, ids.length, `${c} no duplicate ${kind} id`);
  }
  /* Named rows sit in the country's own cities (a named school in
     every listed city for the countries that were thinnest). */
  const schoolCities = new Set(inst.SCHOOLS[c].map(s => s.city).filter(Boolean));
  if (['sau', 'uae', 'can', 'nld', 'ita', 'che', 'swe', 'tur'].includes(c)) {
    for (const city of COUNTRIES[c].cities) {
      assert.ok(schoolCities.has(city), `${c} a named school in ${city}: ${[...schoolCities]}`);
    }
  }
  assert.ok(inst.HOSPITALS[c].some(h => h.sector === 'public')
    && inst.HOSPITALS[c].some(h => h.sector === 'private'), `${c} public and private hospitals`);
}

/* Egypt and the slice-B five are untouched by this pack. */
assert.deepEqual([inst.SCHOOLS.egy.length, inst.HOSPITALS.egy.length, inst.HOUSING_CATALOG.egy.length,
  poolOf('egy').length, getMarriageProfile('egy').venues2026.length], [15, 9, 66, 40, 3], 'egy unchanged');
for (const c of ['ind', 'bra', 'aus', 'sgp', 'jpn']) {
  assert.equal(inst.SCHOOLS[c].length, 15, `${c} schools 12 -> 15 weak19 thin parity`);
  assert.equal(getMarriageProfile(c).venues2026.length, 11, `${c} slice-B venues unchanged`);
  /* Their housing was the thinnest left at 7 and developers at 3. */
  assert.equal(inst.HOUSING_CATALOG[c].length, 30, `${c} housing 24 -> 30 weak19 thin parity`);
  assert.equal(realEstate.DEVELOPERS[c].length, 14, `${c} developers 10 -> 14 weak19 thin parity`);
}

/* Every added row is labelled modelled, priced in local money, and
   era-gated: undated rows carry eraFrom 1990 and are absent in 1960,
   dated rows appear only from their founding year. */
const addedSchools = depth.EXTRA_SCHOOLS_E.filter(r => r.id.startsWith('d_sch_'));
const addedHospitals = depth.EXTRA_HOSPITALS_E.filter(r => r.id.startsWith('d_hosp_'));
const addedHousing = depth.EXTRA_HOUSING_E.filter(r => r.id.startsWith('d_hous_'));
assert.equal(addedSchools.length, 70, '70 schools added');
assert.equal(addedHospitals.length, 55, '55 hospitals added');
assert.equal(addedHousing.length, 124, '124 housing rows added');
for (const r of [...addedSchools, ...addedHospitals]) {
  assert.equal(r.modelled, true, `${r.name} labelled modelled`);
  if (!r.founded) assert.equal(r.eraFrom, 1990, `${r.name} undated rows are era-gated, not invented-dated`);
}
for (const r of addedSchools.filter(s => s.tier !== 'state')) {
  assert.ok(r.annualTuition2026 > 0, `${r.name} modelled tuition priced`);
}
if (addedSchools.some(s => s.country === 'tur' && s.tier === 'private')) {
  assert.ok(addedSchools.filter(s => s.country === 'tur' && s.tier === 'private')
    .every(s => s.annualTuition2026 >= 100000), 'tur tuition in lira scale, not a flat euro figure');
}
for (const r of addedHousing) {
  assert.equal(r.modelled, true, `${r.name} labelled modelled`);
  assert.equal(r.priceBasis, 'modelled', `${r.name} price basis modelled`);
  assert.ok(r.price2026 > 0 && r.monthlyRent2026 > 0, `${r.name} priced`);
}
for (const c of TARGETS) {
  const names1960 = new Set(inst.getSchoolsFor(c, 1960).map(s => s.name));
  for (const s of addedSchools.filter(x => x.country === c && x.eraFrom === 1990)) {
    assert.ok(!names1960.has(s.name), `${c} ${s.name} absent in 1960`);
  }
  const hosp1960 = new Set(inst.getHospitalsFor(c, 1960).map(h => h.name));
  for (const h of addedHospitals.filter(x => x.country === c && x.eraFrom === 1990)) {
    assert.ok(!hosp1960.has(h.name), `${c} ${h.name} absent in 1960`);
  }
  /* A dated addition is present in 2026 and absent the year before
     its founding. */
  const dated = addedSchools.find(x => x.country === c && x.founded > 1960 && x.founded <= 2026);
  if (dated) {
    assert.ok(inst.getSchoolsFor(c, 2026).some(s => s.name === dated.name), `${c} ${dated.name} present in 2026`);
    assert.ok(!inst.getSchoolsFor(c, dated.founded - 1).some(s => s.name === dated.name),
      `${c} ${dated.name} absent before ${dated.founded}`);
  }
}

/* Venues: eleven tiers everywhere except Egypt, country-named, the
   explicit profiles' own three rows verbatim in their slots, leaf
   tiers labelled modelled, no duplicate ids (gbr flat row owns
   'registry'). */
const labelSets = TARGETS.map(c => getMarriageProfile(c).venues2026.map(v => v.label).join('|'));
assert.equal(new Set(labelSets).size, TARGETS.length, 'venue labels differ by country');
for (const c of TARGETS) {
  const venues = getMarriageProfile(c).venues2026;
  assert.equal(venues.length, 11, `${c} eleven venues`);
  assert.ok(venues.every(v => v.cost > 0 && v.label), `${c} venues priced and named`);
  assert.equal(new Set(venues.map(v => v.id)).size, 11, `${c} venue ids unique`);
}
for (const c of ['sau', 'uae', 'gbr', 'usa', 'deu', 'can']) {
  const venues = getMarriageProfile(c).venues2026;
  for (const flat of MARRIAGE_PROFILES[c].venues2026) {
    const kept = venues.find(v => v.id === flat.id);
    assert.ok(kept && kept.cost === flat.cost && kept.label === flat.label,
      `${c} flat venue ${flat.id} kept verbatim`);
  }
  assert.ok(venues.filter(v => v.modelled).length >= 8, `${c} leaf venue tiers labelled modelled`);
}
assert.ok(getMarriageProfile('tur').venues2026.some(v => /Düğün|Nikah/.test(v.label)), 'Turkey venues read Turkish');
assert.ok(getMarriageProfile('nld').venues2026.some(v => /Gemeentehuis/.test(v.label)), 'Netherlands venues read Dutch');
assert.ok(getMarriageProfile('fra').venues2026.some(v => /Mairie/.test(v.label)), 'France venues read French');
assert.ok(getMarriageProfile('sau').venues2026.some(v => /Walima|Istiraha/.test(v.label)), 'Saudi venues read Saudi');

console.log('weak2-d country parity ok');
