// Gaps3 slice A: the new-life wizard really sends city, family shape and
// Surprise me; Thanaweya scores can reach the real clinical cutoffs with
// sustained hard study (and cannot without it); a local master's is one
// named programme at a named institution in its real city.
import assert from 'node:assert/strict';
const { createNewLifeState, ensureExtendedState, randomStartOptions } = await import('../src/core/schema.js');
const { renderNewLifeModalHtml } = await import('../src/ui/views.js');
const { tickEducationYearly, tansikCutoffFor, eligibleMajorsFor } = await import('../src/systems/careerEducationEngine.js');
const { localPostgradQuote, enrollPostgraduateProgram, postgradFee } = await import('../src/systems/completeLifeSystems.js');
const { getUniversitiesFor, universityCity } = await import('../src/data/institutions.js');

/* 1. Wizard fields exist, carry the draft, and the engine honours them. */
{
  const html = renderNewLifeModalHtml({ country: 'egy', city: 'Mansoura', familyStructure: 'single_mother', randomizeAll: '1', step: 2 });
  assert.ok(html.includes('name="city"'), 'city field is rendered');
  assert.ok(html.includes('<option value="Mansoura" selected>Mansoura</option>'), 'chosen city stays chosen');
  assert.ok(html.includes('name="familyStructure" value="single_mother" checked'), 'chosen family shape stays chosen');
  assert.ok(html.includes('name="randomizeAll" value="1" checked'), 'Surprise me stays chosen');
  assert.ok(html.includes('Surprise me'), 'randomise is named in plain words');

  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, city: 'Alexandria', familyStructure: 'single_mother' });
  ensureExtendedState(S);
  assert.equal(S.city, 'Alexandria', 'chosen city is the home city');
  assert.equal(S.people[S.relations.fatherId].alive, false, 'mother only: father has died');
  assert.equal(S.people[S.relations.motherId].alive, true, 'mother only: mother raises you');

  const want = randomStartOptions(123);
  const R = createNewLifeState({ seed: 123, randomizeAll: true });
  assert.equal(R.country, want.country, 'Surprise me country is the drawn country');
  assert.equal(R.city, want.city, 'Surprise me city is in that country');
  assert.equal(R.familyStructure, want.familyStructure, 'Surprise me family shape is drawn');
  assert.equal(R.wealthClass, want.wealthClass, 'Surprise me wealth is drawn');
  console.log('wizard city/family/randomise wired OK');
}

/* 2. Scores vs cutoffs: twelve real school years through the engine. */
function pupil(effort, tutor, smarts) {
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2006, familyTier: 'struggling', city: 'Alexandria' });
  ensureExtendedState(S);
  S.player.vitals.smarts = smarts;
  for (let age = 6; age <= 18; age++) {
    S.year = 2006 + age; S.month = 9; S.player.age = age;
    S.education.studyEffort = effort;
    S.education.privateTutoring = tutor; S.education.tutorPaidYear = S.year;
    S.money.cash = 1e9;
    tickEducationYearly(S);
  }
  return S;
}
{
  const normal = pupil('normal', false, 55);
  const hard = pupil('hard', false, 65);
  const tutored = pupil('hard', true, 65);
  const coast = pupil('coasting', false, 55);
  assert.ok(normal.education.highSchoolScore >= 62 && normal.education.highSchoolScore <= 74,
    `normal effort lands in the sixties/low seventies, got ${normal.education.highSchoolScore}`);
  assert.ok(hard.education.highSchoolScore >= 82 && hard.education.highSchoolScore <= 90,
    `hard study alone lands in the eighties, got ${hard.education.highSchoolScore}`);
  assert.ok(coast.education.highSchoolScore < 55, `coasting fails to open university, got ${coast.education.highSchoolScore}`);

  /* The real 2024 public cutoffs, at the lowest public university in the
     table and at Cairo: a tutored hard worker clears every clinical major. */
  const unis = getUniversitiesFor('egy', 2024);
  const assiut = unis.find(u => u.name === 'Assiut University');
  const cairo = unis.find(u => u.name === 'Cairo University');
  for (const major of ['medicine', 'dentistry', 'pharmacy', 'physiotherapy']) {
    assert.ok(tutored.education.highSchoolScore >= tansikCutoffFor('egy', cairo, major, 2024).cutoff,
      `${major} at Cairo is reachable: score ${tutored.education.highSchoolScore} vs cutoff ${tansikCutoffFor('egy', cairo, major, 2024).cutoff}`);
    assert.ok(normal.education.highSchoolScore < tansikCutoffFor('egy', assiut, major, 2024).cutoff,
      `${major} stays shut to normal effort`);
  }
  tutored.year = 2024;
  const open = eligibleMajorsFor(tutored, cairo, tutored.education.highSchoolScore).map(m => m.id);
  assert.ok(open.includes('medicine'), 'medicine is an eligible major, not just a cleared number');
  console.log(`scores OK: normal ${normal.education.highSchoolScore}, hard ${hard.education.highSchoolScore}, hard+tutor ${tutored.education.highSchoolScore}, coast ${coast.education.highSchoolScore}`);
}

/* 3. Local master's: institution, subject, city, duration and fee agree. */
function grad(country, majorId, university) {
  const S = createNewLifeState({ seed: 7, country, birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 28; S.money.cash = 1e9;
  S.education.degrees = [majorId];
  S.education.degreeRecords = [{ majorId, university, country, year: 2022 }];
  return S;
}
{
  const egy = grad('egy', 'business', 'Alexandria University');
  const q = localPostgradQuote(egy, 'masters_mba');
  assert.equal(q.uniName, 'Alexandria University', 'master’s is at the degree university');
  assert.equal(q.city, 'Alexandria', 'city is that university’s real city');
  assert.equal(q.subject, 'Finance, Accounting & Business', 'subject is the degree subject');
  assert.equal(q.years, 2, 'Egyptian master’s is two years');
  assert.equal(q.fee, postgradFee(egy, 'masters_mba'), 'shown fee is the charged fee');
  assert.ok(q.feeLine.includes('Alexandria University, Alexandria'), 'fee line names institution and city once');
  assert.ok(q.feeLine.includes('estimate, not a fee quote'), 'fee is labelled an estimate');
  const cash0 = egy.money.cash;
  const r = enrollPostgraduateProgram(egy, 'masters_mba', 'cash');
  assert.ok(r.ok, r.msg);
  assert.equal(cash0 - egy.money.cash, q.fee, 'cash charged is the quoted fee');
  assert.equal(egy.postgrad.active.uniName, 'Alexandria University');
  assert.equal(egy.postgrad.active.city, 'Alexandria');
  assert.equal(egy.postgrad.active.totalMonths, 24);

  const gbr = grad('gbr', 'cs', 'UCL');
  const gq = localPostgradQuote(gbr, 'masters_mba');
  assert.equal(gq.city, 'London');
  assert.equal(gq.years, 1, 'UK taught master’s is one year');
  assert.ok(gq.label.includes('Computer Science'), 'subject follows the degree');

  const usa = grad('usa', 'business', 'Harvard');
  const uq = localPostgradQuote(usa, 'masters_mba');
  assert.equal(uq.city, 'Cambridge');
  assert.ok(uq.fee > q.fee / 10 && uq.fee >= 100000, 'an expensive institution costs its own budget, not a flat world price');

  /* Every listed university but the generic row has a real city on file. */
  for (const c of ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur']) {
    for (const u of getUniversitiesFor(c, 2026)) {
      if (u.id === 'usa_state') continue;
      assert.ok(universityCity(u), `${u.name} has a city`);
    }
  }
  console.log('local postgrad quote OK');
}
console.log('gaps3-start-scores-postgrad OK');
