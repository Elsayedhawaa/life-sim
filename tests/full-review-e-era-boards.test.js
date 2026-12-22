import assert from 'node:assert/strict';
const schema = await import('../src/core/schema.js');
const career = await import('../src/systems/careerEducationEngine.js');
const founded = await import('../src/data/employerFounded.js');
const mega = await import('../src/data/megaCareerEduMedical.js');

function board(country, year) {
  const S = schema.createNewLifeState({ seed: 3, country, birthYear: year - 30 });
  schema.ensureExtendedState(S);
  S.player.age = 30; S.year = year;
  S.education.degrees = ['cs', 'medicine', 'business', 'engineering', 'law'].map(field => ({ field }));
  return career.listAvailableJobs(S);
}
const names = rows => rows.map(r => r.employer);

// Board rows by country and era (measured on this tree; ranges keep the
// test about era honesty, not about one exact seed row).
const measured = {
  egy: [24, 31, 56, 75], che: [25, 31, 45, 55], swe: [28, 33, 45, 55],
  tur: [16, 30, 45, 55], uae: [7, 10, 49, 71] /* weak2 parity repin: uae 1990 board 42->49 */, usa: [31, 37, 53, 70],
};
for (const [country, counts] of Object.entries(measured)) {
  [1960, 1970, 1990, 2025].forEach((year, i) => {
    const rows = board(country, year);
    assert.ok(rows.length >= counts[i] - 4 && rows.length <= counts[i] + 4,
      `${country} ${year} board has ${rows.length} rows, expected about ${counts[i]}`);
  });
}

// Named anachronisms: none of these may print on a 1960 Egyptian board.
const egy1960 = names(board('egy', 1960));
for (const banned of ['Metro', 'Siemens Egypt', 'PepsiCo Egypt', 'As-Salam International', 'As-Salam International Hospital']) {
  assert.ok(!egy1960.includes(banned), `${banned} must not appear on the 1960 Egypt board`);
}
assert.ok(!board('egy', 1960).some(r => r.track === 'qa_engineering'), 'no QA Engineer row in 1960');
assert.ok(board('egy', 2025).some(r => r.track === 'qa_engineering'), 'QA Engineer exists by 2025');
// Spinneys is dated 1924 in Alexandria by its own report, so it may appear.
assert.equal(founded.employerFoundedYear('Spinneys Egypt'), 1924, 'Spinneys Egypt keeps its sourced 1924 founding');
assert.equal(founded.employerFoundedYear('Metro'), 1998, 'Metro is dated 1998 (modelled safe-later gate)');
// Modelled era gates are not founding claims.
assert.equal(founded.employerFoundedYear('Siemens Egypt'), null, 'Siemens Egypt has no invented founding year');
assert.equal(founded.employerEraFrom('Siemens Egypt'), 1990, 'Siemens Egypt is era-gated to 1990, modelled');
assert.equal(founded.employerEraFrom('PepsiCo Egypt'), 1990, 'PepsiCo Egypt is era-gated to 1990, modelled');
assert.equal(founded.employerEraFrom('As-Salam International Hospital'), 1990, 'As-Salam is era-gated to 1990, modelled');

// Placeholder employers never print, in any country, in any era.
for (const country of ['egy', 'usa', 'gbr', 'deu', 'che', 'swe', 'tur', 'sau', 'uae', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind']) {
  for (const year of [1960, 2025]) {
    for (const name of names(board(country, year))) {
      assert.ok(!founded.isPlaceholderEmployer(name), `${country} ${year} board printed placeholder employer "${name}"`);
    }
  }
}
assert.ok(founded.isPlaceholderEmployer('Regional Computing Firm'), 'Regional Computing Firm is a placeholder');
assert.ok(founded.isPlaceholderEmployer('Independent Consulting Practice'), 'Independent Consulting Practice is a placeholder');
assert.ok(founded.isPlaceholderEmployer('Marketplace Operations Team'), 'Marketplace Operations Team is a placeholder');
assert.ok(founded.isPlaceholderEmployer('AI Automation Consultancy'), 'AI Automation Consultancy is a placeholder');
assert.ok(!founded.isPlaceholderEmployer('Spotify'), 'Spotify is a real employer name');
assert.ok(!founded.isPlaceholderEmployer('National Bank of Egypt'), 'National Bank of Egypt is a real employer name');

// Industry pairing sanity: a music streamer does not hire chip designers,
// a watchmaker does not hire farm-technology staff.
const swe2025 = board('swe', 2025);
assert.ok(!swe2025.some(r => r.track === 'semiconductor_vlsi' && r.employer === 'Spotify'),
  'Spotify does not hire semiconductor engineers');
assert.ok(!board('che', 2025).some(r => r.track === 'agritech_food' && /swatch/i.test(r.employer)),
  'Swatch does not hire agritech staff');
assert.ok(swe2025.filter(r => r.employer === 'Spotify').length <= 5,
  `Spotify holds ${swe2025.filter(r => r.employer === 'Spotify').length} of ${swe2025.length} Swedish rows, not 9 of 23`);

// Every track carries explicit era fields.
const allTracks = new Set(Object.keys(career.TRACK_ERA_FIELDS));
assert.ok(allTracks.size > 40, `career tracks merged: ${allTracks.size}`);
for (const track of allTracks) {
  const era = career.TRACK_ERA_FIELDS[track];
  assert.ok(era && Number.isFinite(era.availableFrom), `track ${track} has an explicit availableFrom`);
}
assert.equal(career.TRACK_ERA_FIELDS.qa_engineering.availableFrom, 1995, 'QA engineering starts in 1995, modelled');

// Cash jobs: explicit era fields, slur label renamed.
for (const job of mega.V1_CASH_JOBS) {
  assert.ok(Number.isFinite(job.from) && Number.isFinite(job.until), `cash job ${job.id} has explicit era fields`);
  assert.ok(!/gypsy/i.test(job.label || job.title || ''), `cash job ${job.id} label carries no slur`);
}
assert.ok(mega.V1_CASH_JOBS.some(j => j.label === 'Unlicensed cab driving'), 'the cab job is renamed "Unlicensed cab driving"');

console.log('full-review-e era boards ok');
