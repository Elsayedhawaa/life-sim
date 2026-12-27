/* Weak19 slice D (2026-12-22): thin-country parity/era.
   Catalogue mentions ran egy 601 / usa 505 / sau 430 against ind 162,
   sgp 162, bra 165, aus 166, nld 172, jpn 173, swe 174. Distribution
   before this slice (egy first): schools 15 vs 12-13, hospitals 9 vs
   9-11, housing 66 vs 24, employer pool 40 rows/19 industries vs
   47-76/20-22 but with whole industries missing (architecture in
   ind/bra, oil_gas in sgp/aus/jpn/swe, both in aus/jpn), venues 3 vs
   11, developers 22 vs 10, banks 14 vs 5-7, land 45 vs 16, compounds
   84 vs 11-12, districts 20 vs 12-13, universities 18 vs 5-9. Era was
   worse than counts: Japan had no bank before 2001, India one before
   1985, the Netherlands two before 1991. After: the seven thin
   countries hold 15 schools, 12 hospitals, 30 housing rows, 22 employer
   industries, 11 named venues, 14 developers, 9-11 banks, 24 land
   plots, 17-18 compounds, 18-19 districts and 10-11 universities.
   Egypt is not grown; no country is added (18 only, Qatar/Kuwait out).
   Every added price is labelled modelled; a founding/launch year is
   the era gate. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const inst = await import('../src/data/institutions.js');
const depth = await import('../src/data/countryDepth.js');
const mega = await import('../src/data/megaCareerEduMedical.js');
const re = await import('../src/data/megaRealEstate.js');
const parity = await import('../src/data/realEstateParity.js');
const landParity = await import('../src/data/landParity.js');
const { COUNTRIES } = await import('../src/data/countries.js');
const { getMarriageProfile } = await import('../src/data/visasAndMarriage.js');
const ce = await import('../src/systems/careerEducationEngine.js');

const THIN = ['ind', 'sgp', 'bra', 'aus', 'nld', 'jpn', 'swe'];
assert.equal(Object.keys(COUNTRIES).length, 18, 'still 18 countries, none added');
assert.ok(!('qat' in COUNTRIES) && !('kwt' in COUNTRIES), 'Qatar and Kuwait stay out');

/* Egypt, the dominant catalogue, is not grown. */
const poolOf = c => [...mega.EXTRA_REAL_COMPANIES, ...depth.EXTRA_COMPANIES_E].filter(x => x.country === c);
assert.deepEqual(
  [inst.SCHOOLS.egy.length, inst.HOSPITALS.egy.length, inst.HOUSING_CATALOG.egy.length,
    poolOf('egy').length, getMarriageProfile('egy').venues2026.length, re.DEVELOPERS.egy.length,
    inst.BANKS.egy.length, re.LAND_PLOTS.filter(l => l.country === 'egy').length,
    re.COMPOUNDS_BY_COUNTRY.egy.length, re.NEIGHBORHOODS_BY_COUNTRY.egy.length,
    inst.UNIVERSITIES.egy.length],
  [15, 9, 66, 40, 3, 22, 14, 45, 84, 20, 18], 'egy unchanged');

/* Exact after-counts: [schools, hospitals, housing, pool rows,
   industries, venues, developers, banks, land, compounds, districts,
   universities]. */
const AFTER = {
  ind: [15, 12, 30, 58, 22, 11, 14, 11, 24, 18, 18, 10],
  sgp: [15, 12, 30, 54, 22, 11, 14, 10, 24, 18, 18, 10],
  bra: [15, 12, 30, 55, 22, 11, 14, 11, 24, 17, 19, 10],
  aus: [15, 12, 30, 53, 22, 11, 14, 11, 24, 18, 18, 11],
  nld: [15, 12, 30, 55, 22, 11, 14, 9, 24, 17, 19, 10],
  jpn: [15, 12, 30, 53, 22, 11, 14, 10, 24, 17, 19, 11],
  swe: [15, 12, 30, 82, 22, 11, 14, 10, 24, 17, 19, 11],
};
const GENERIC = /^(Local (private|international) school.*|(India|Singapore|Brazil|Australia|Netherlands|Japan|Sweden) Public School|.+ Private Academy|.+ International School \(IB\/IGCSE\)|.+ General Teaching Hospital|.+ Specialist Medical Center|.+ (Modest|Standard) Apartment|.+ Upscale Residence)$/;
const GENERIC_BEFORE = { ind: [8, 46], sgp: [7, 45], bra: [8, 46], aus: [8, 46], nld: [6, 47], jpn: [8, 47], swe: [4, 47] };

for (const c of THIN) {
  const pool = poolOf(c);
  const got = [inst.SCHOOLS[c].length, inst.HOSPITALS[c].length, inst.HOUSING_CATALOG[c].length,
    pool.length, new Set(pool.map(x => x.industry)).size,
    getMarriageProfile(c).venues2026.length, re.DEVELOPERS[c].length, inst.BANKS[c].length,
    re.LAND_PLOTS.filter(l => l.country === c).length, re.COMPOUNDS_BY_COUNTRY[c].length,
    re.NEIGHBORHOODS_BY_COUNTRY[c].length, inst.UNIVERSITIES[c].length];
  assert.deepEqual(got, AFTER[c], `${c} schools/hospitals/housing/pool/industries/venues/developers/banks/land/compounds/districts/universities`);
  /* No duplicate ids or name+city in any catalogue this slice touched. */
  for (const [kind, rows] of [['school', inst.SCHOOLS[c]], ['hospital', inst.HOSPITALS[c]],
    ['housing', inst.HOUSING_CATALOG[c]], ['bank', inst.BANKS[c]], ['university', inst.UNIVERSITIES[c]],
    ['developer', re.DEVELOPERS[c]], ['compound', re.COMPOUNDS_BY_COUNTRY[c]],
    ['district', re.NEIGHBORHOODS_BY_COUNTRY[c]],
    ['land', re.LAND_PLOTS.filter(l => l.country === c)]]) {
    const ids = rows.map(r => r.id);
    assert.equal(new Set(ids).size, ids.length, `${c} no duplicate ${kind} id`);
    const keys = rows.map(r => `${r.name}|${r.city || ''}`);
    assert.equal(new Set(keys).size, keys.length, `${c} no duplicate ${kind} name+city`);
  }
  /* No flat copy: no two land plots in one country share a per-m2 price. */
  const ppms = re.LAND_PLOTS.filter(l => l.country === c).map(l => l.ppm2026);
  assert.equal(new Set(ppms).size, ppms.length, `${c} no two plots at one flat ppm`);
  /* Generic placeholders are diluted, never grown: same count, bigger
     catalogue, so the generic share falls in every thin country. */
  const rows = [...inst.SCHOOLS[c], ...inst.HOSPITALS[c], ...inst.HOUSING_CATALOG[c]];
  const generic = rows.filter(r => GENERIC.test(r.name)).length;
  assert.equal(generic, GENERIC_BEFORE[c][0], `${c} generic rows not grown`);
  assert.ok(generic / rows.length < GENERIC_BEFORE[c][0] / GENERIC_BEFORE[c][1],
    `${c} generic share ${generic}/${rows.length} below before ${GENERIC_BEFORE[c][0]}/${GENERIC_BEFORE[c][1]}`);
  /* A bank stands in 1960 in every thin country. */
  assert.ok(inst.getBanksFor(c, 1960).length >= 3, `${c} banks in 1960: ${inst.getBanksFor(c, 1960).map(b => b.name)}`);
  assert.ok(inst.getSchoolsFor(c, 2026).length === 15 && inst.getHospitalsFor(c, 2026).length === 12,
    `${c} schools and hospitals all stand in 2026`);
}

/* The industries each pool never had now hold dated real firms, and the
   job board reads them (era-gated: no Hafeez Contractor in 1970). */
for (const c of ['ind', 'bra', 'aus', 'jpn']) {
  assert.ok(poolOf(c).some(x => x.industry === 'architecture' && x.founded),
    `${c} architecture employers dated`);
}
for (const c of ['sgp', 'aus', 'jpn', 'swe']) {
  assert.ok(poolOf(c).some(x => x.industry === 'oil_gas' && x.founded),
    `${c} oil_gas employers dated`);
}
assert.deepEqual(ce.employerCandidates('ind', 2026, 'architecture'),
  ['Hafeez Contractor', 'Morphogenesis'], 'India architecture board reads the new firms');
assert.deepEqual(ce.employerCandidates('ind', 1970, 'architecture'), [],
  'India architecture board is empty in 1970, before either firm was founded');
assert.deepEqual(ce.employerCandidates('sgp', 2026, 'oil_gas'),
  ['Singapore Petroleum Company'], 'Singapore oil and gas board reads the new firm');

/* Era names: merged banks trade under the name of the year. */
const bankNames = (c, y) => inst.getBanksFor(c, y).map(b => b.name);
assert.ok(bankNames('jpn', 1960).includes('Mitsubishi Bank'), 'Japan 1960 banks at Mitsubishi Bank');
assert.ok(bankNames('jpn', 1960).includes('Sumitomo Bank'), 'Japan 1960 banks at Sumitomo Bank');
assert.ok(bankNames('jpn', 1960).includes('Fuji Bank'), 'Japan 1960 banks at Fuji Bank');
assert.ok(bankNames('jpn', 1960).includes('Postal Savings'), 'Japan 1960 saves at the post office');
assert.ok(!bankNames('jpn', 1960).includes('MUFG Bank'), 'no MUFG Bank in 1960');
assert.ok(bankNames('jpn', 2026).includes('MUFG Bank'), 'Japan 2026 banks at MUFG Bank');
assert.ok(bankNames('ind', 2000).includes('UTI Bank'), 'India 2000 banks at UTI Bank');
assert.ok(bankNames('ind', 2026).includes('Axis Bank'), 'India 2026 banks at Axis Bank');
assert.ok(bankNames('nld', 1980).includes('Amro Bank'), 'Netherlands 1980 banks at Amro Bank');
assert.ok(bankNames('nld', 2026).includes('ABN AMRO'), 'Netherlands 2026 banks at ABN AMRO');
assert.ok(bankNames('bra', 1960).includes('Banco Itaú'), 'Brazil 1960 banks at Banco Itaú');
assert.ok(bankNames('aus', 1960).includes('Bank of New South Wales'), 'Australia 1960 banks at the Bank of New South Wales');
assert.ok(bankNames('sgp', 1980).includes('Development Bank of Singapore'), 'Singapore 1980 banks at the Development Bank of Singapore');

/* Added rows: modelled label, era gate, local-money price. */
const addedSchools = depth.EXTRA_SCHOOLS_E.filter(r => r.id.startsWith('w19_sch_'));
const addedHospitals = depth.EXTRA_HOSPITALS_E.filter(r => r.id.startsWith('w19_hosp_'));
assert.equal(addedSchools.length, 19, '19 schools added');
assert.equal(addedHospitals.length, 14, '14 hospitals added');
for (const r of [...addedSchools, ...addedHospitals]) {
  assert.equal(r.modelled, true, `${r.name} labelled modelled`);
  if (!r.founded) assert.equal(r.eraFrom, 1990, `${r.name} undated rows are era-gated, not invented-dated`);
}
for (const r of addedSchools.filter(s => s.tier !== 'state')) {
  assert.ok(r.annualTuition2026 > 0, `${r.name} modelled tuition priced`);
}
assert.ok(addedSchools.filter(s => s.country === 'jpn' && s.tier === 'private')
  .every(s => s.annualTuition2026 >= 500000), 'jpn tuition in yen scale, not a flat figure');
for (const c of THIN) {
  const names1960 = new Set(inst.getSchoolsFor(c, 1960).map(s => s.name));
  for (const s of addedSchools.filter(x => x.country === c && x.eraFrom === 1990)) {
    assert.ok(!names1960.has(s.name), `${c} ${s.name} absent in 1960`);
  }
  const dated = addedHospitals.find(x => x.country === c && x.founded > 1960 && x.founded <= 2026);
  if (dated) {
    assert.ok(inst.getHospitalsFor(c, 2026).some(h => h.name === dated.name), `${c} ${dated.name} present in 2026`);
    assert.ok(!inst.getHospitalsFor(c, dated.founded - 1).some(h => h.name === dated.name),
      `${c} ${dated.name} absent before ${dated.founded}`);
  }
}

/* Real estate: modelled ranges, charged ppm inside the range, housing
   quote = district ppm x area (the charged price for the same area),
   land rows carry no district key so quote = charge = deed value. */
assert.equal(parity.EXTRA_COMPOUNDS_W19.length, 42, '42 compounds added');
assert.equal(parity.EXTRA_DISTRICTS_W19.length, 42, '42 districts added');
assert.equal(parity.EXTRA_HOUSING_W19.length, 42, '42 housing rows added');
assert.equal(parity.EXTRA_DEVELOPERS_W19.length, 28, '28 developers added');
assert.equal(landParity.EXTRA_LAND_PLOTS_W19.length, 56, '56 land plots added');
for (const r of [...parity.EXTRA_COMPOUNDS_W19, ...parity.EXTRA_DISTRICTS_W19, ...landParity.EXTRA_LAND_PLOTS_W19]) {
  assert.equal(r.modelled, true, `${r.name} labelled modelled`);
  assert.equal(r.priceBasis, 'modelled', `${r.name} price basis modelled`);
  assert.ok(r.ppm2026 >= r.ppmRange2026[0] && r.ppm2026 <= r.ppmRange2026[1],
    `${r.name} charged ppm inside its modelled range`);
  assert.ok(r.launchYear >= 1960 && r.launchYear <= 2026, `${r.name} launch year sane`);
}
for (const l of landParity.EXTRA_LAND_PLOTS_W19) {
  assert.ok(re.LAND_PLOTS.includes(l), `${l.id} in LAND_PLOTS`);
  assert.ok(!('district' in l), `${l.id} no district key, so quote is the deed value`);
  if (l.launchYear > 1960) {
    assert.ok(!re.landPlotsOnMarket(l.country, l.launchYear - 1).some(x => x.id === l.id),
      `${l.id} absent before ${l.launchYear}`);
  }
}
/* Land stays below the built rate in its city (era-c1 ceiling). */
const builtRate = (country, city) => Math.max(0,
  ...(re.NEIGHBORHOODS_BY_COUNTRY[country] || []).filter(r => r.city === city || r.name === city).map(r => r.ppm2026 || 0),
  ...(re.COMPOUNDS_BY_COUNTRY[country] || []).filter(r => r.city === city).map(r => r.ppm2026 || 0));
for (const l of landParity.EXTRA_LAND_PLOTS_W19) {
  const built = builtRate(l.country, l.city);
  assert.ok(built > 0 && l.ppm2026 / built <= 0.2575,
    `${l.id} at ${(l.ppm2026 / built).toFixed(3)}x the built rate in ${l.city}`);
}
for (const h of parity.EXTRA_HOUSING_W19) {
  assert.equal(h.modelled, true, `${h.name} labelled modelled`);
  assert.equal(h.priceBasis, 'modelled', `${h.name} price basis modelled`);
  const district = re.NEIGHBORHOODS_BY_COUNTRY[h.country]
    .find(x => h.name === `${x.name} apartment` && x.city === h.city);
  assert.ok(district, `${h.name} has its district row`);
  assert.equal(h.price2026, Math.round(district.ppm2026 * h.areaM2),
    `${h.name} listing quote is its district price for the same area`);
  assert.ok(inst.getHousingFor(h.country, 2025).some(x => x.id === h.id), `${h.name} listed in 2025`);
  if (h.launchYear > 1960) {
    assert.ok(!inst.getHousingFor(h.country, h.launchYear - 1).some(x => x.id === h.id),
      `${h.name} absent before ${h.launchYear}`);
  }
}
for (const d of parity.EXTRA_DEVELOPERS_W19) {
  assert.equal(d.modelled, true, `${d.name} labelled modelled`);
  assert.ok(re.DEVELOPERS[d.country].some(x => x.name === d.name), `${d.name} in DEVELOPERS.${d.country}`);
  if (!d.founded) assert.equal(d.eraFrom, 1990, `${d.name} undated developers are era-gated`);
}

/* Banks and universities added: modelled label, era gate, city on record. */
for (const c of THIN) {
  const addedBanks = inst.BANKS[c].filter(b => b.id.startsWith('w19_'));
  assert.equal(addedBanks.length, 4, `${c} four banks added`);
  for (const b of addedBanks) {
    assert.equal(b.modelled, true, `${b.name} savings rate labelled modelled`);
    assert.ok(b.savingsRate > 0, `${b.name} savings rate priced`);
    assert.ok(!bankNames(c, b.founded - 1).includes(b.name), `${b.name} absent before ${b.founded}`);
  }
  const addedUnis = inst.UNIVERSITIES[c].filter(u => u.id.startsWith('w19-uni-'));
  assert.ok(addedUnis.length >= 2, `${c} universities added`);
  for (const u of addedUnis) {
    assert.equal(u.modelled, true, `${u.name} labelled modelled`);
    assert.ok(inst.UNIVERSITY_CITY[u.id], `${u.name} city on record`);
    assert.ok(inst.getUniversitiesFor(c, 2026).some(x => x.id === u.id), `${u.name} stands in 2026`);
    assert.ok(!inst.getUniversitiesFor(c, u.founded - 1).some(x => x.id === u.id),
      `${u.name} absent before ${u.founded}`);
  }
}
assert.ok(inst.getUniversitiesFor('nld', 1960).some(u => u.name === 'University of Groningen'),
  'Groningen stands in 1960');
assert.ok(!inst.getUniversitiesFor('nld', 1975).some(u => u.name === 'Maastricht University'),
  'Maastricht absent in 1975, founded 1976');

/* Venues: eleven tiers, country-named, top tier a real long-established
   house, modelled cost unchanged (quote = charge). */
const labelSets = THIN.map(c => getMarriageProfile(c).venues2026.map(v => v.label).join('|'));
assert.equal(new Set(labelSets).size, THIN.length, 'venue labels differ by country');
const TOP_VENUE = {
  ind: 'Gala at the Taj Mahal Palace, Mumbai',
  sgp: 'Gala at Raffles Hotel',
  bra: 'Gala no Copacabana Palace',
  aus: 'Gala at the Hotel Windsor, Melbourne',
  nld: 'Gala at the Amstel Hotel, Amsterdam',
  jpn: 'Gala at the Imperial Hotel, Tokyo',
  swe: 'Gala at the Grand Hôtel, Stockholm',
};
for (const c of THIN) {
  const venues = getMarriageProfile(c).venues2026;
  assert.equal(venues.length, 11, `${c} eleven venues`);
  assert.ok(venues.every(v => v.cost > 0 && v.label), `${c} venues priced and named`);
  assert.equal(venues.find(v => v.id === 'hotel_5star').label, TOP_VENUE[c], `${c} top venue named`);
}
assert.equal(getMarriageProfile('ind').venues2026.find(v => v.id === 'hotel_5star').cost, 1500000,
  'India top venue modelled cost unchanged');

console.log('weak19-d thin-country parity ok: ind/sgp/bra/aus/nld/jpn/swe at 15 schools, 12 hospitals, 30 housing, 22 industries, 14 developers, 24 land, 17-18 compounds; Japan banks in 1960 under era names');
