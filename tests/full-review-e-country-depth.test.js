import assert from 'node:assert/strict';
const depth = await import('../src/data/countryDepth.js');
const institutions = await import('../src/data/institutions.js');
const realEstate = await import('../src/data/megaRealEstate.js');
const career = await import('../src/systems/careerEducationEngine.js');

const ALL = ['egy', 'usa', 'gbr', 'deu', 'che', 'swe', 'tur', 'sau', 'uae', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind'];

// Every country now has developers (ten had none), hospitals, schools, housing.
for (const country of ALL) {
  assert.ok((realEstate.DEVELOPERS[country] || []).length >= 2, `${country} has at least two named developers`);
  assert.ok((institutions.HOSPITALS[country] || []).length >= 3, `${country} has at least three hospitals`);
  assert.ok((institutions.SCHOOLS[country] || []).length >= 4, `${country} has at least four schools`);
  assert.ok((institutions.HOUSING_CATALOG[country] || []).length >= 4, `${country} has at least four housing rows`);
}

// The thinnest three gained real named companies in many sectors.
for (const country of ['che', 'swe', 'tur']) {
  const rows = depth.EXTRA_COMPANIES_E.filter(r => r.country === country);
  assert.ok(rows.length >= 25, `${country} gained ${rows.length} real named companies`);
  const industries = new Set(rows.map(r => r.industry));
  assert.ok(industries.size >= 12, `${country} extra companies span ${industries.size} industries`);
}

// Modelled figures are labelled modelled; undated rows carry an era gate,
// never an invented founding year.
for (const row of depth.EXTRA_HOUSING_E) {
  assert.equal(row.modelled, true, `housing row ${row.name} is labelled modelled`);
  assert.equal(row.priceBasis, 'modelled', `housing row ${row.name} price basis is modelled`);
}
for (const row of [...depth.EXTRA_HOSPITALS_E, ...depth.EXTRA_SCHOOLS_E]) {
  assert.equal(row.modelled, true, `${row.name} figures are labelled modelled`);
  if (!row.founded) assert.equal(row.eraFrom, 1990, `${row.name} is era-gated, not given an invented founding year`);
}
for (const row of depth.EXTRA_DEVELOPERS_E) {
  {
    assert.equal(row.modelled, true, `developer ${row.name} is labelled modelled`);
    if (!row.founded) assert.equal(row.eraFrom, 1990, `developer ${row.name} is era-gated, not given an invented founding year`);
  }
}

// Era filters honour the gates: a 1990-gated hospital is absent in 1960.
const che1960 = institutions.getHospitalsFor('che', 1960).map(h => h.name);
assert.ok(!che1960.includes('Kantonsspital St. Gallen'), 'Kantonsspital St. Gallen (era-gated 1990) is absent in 1960');
const che2025 = institutions.getHospitalsFor('che', 2025).map(h => h.name);
assert.ok(che2025.includes('Kantonsspital St. Gallen'), 'Kantonsspital St. Gallen appears by 2025');

console.log('full-review-e country depth ok');
