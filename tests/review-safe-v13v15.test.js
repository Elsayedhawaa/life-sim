// review-safe v13-v15 slice: behaviour taken from the manual stack (de4bcf47) onto main.
// Pins the real gates and wording the slice adds, each asserted as a whole sentence or
// a whole value, so a later wording pass has to change the pin on purpose.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { cityBelongsToCountry } from '../src/data/countries.js';
import { SCHOOLS } from '../src/data/institutions.js';
import { languageCertStatus } from '../src/data/languageQualifications.js';
import { relationshipOrJobSceneStale } from '../src/core/gameLoop.js';
import { stageSchoolFits, genericSchoolName, militaryTermMonths, settleWageArrears } from '../src/systems/careerEducationEngine.js';
import { pilotLicence, pilotLicenceFor, licenceById, licenceNeedText } from '../src/systems/professionalLicences.js';
import { licenceOk } from '../src/systems/commute.js';
import { universityCity } from '../src/systems/studyAbroadPlanning.js';
import { carResaleLocal } from '../src/systems/carResale.js';
import { schoolYearLine } from '../src/systems/schoolCalendar.js';

/* 1. a dateline never pairs a city with the wrong country */
assert.equal(cityBelongsToCountry('Oxford', 'gbr'), true, 'Oxford is a British university city');
assert.equal(cityBelongsToCountry('London', 'egy'), false, 'London is not in Egypt');
assert.equal(cityBelongsToCountry('Bochum', 'deu'), true, 'Bochum is in Germany');
assert.equal(cityBelongsToCountry('Bochum', 'gbr'), false, 'Bochum is not in Britain');
assert.equal(cityBelongsToCountry('', 'gbr'), false, 'no city belongs nowhere');
assert.equal(cityBelongsToCountry('Oxford', 'xxx'), false, 'an unknown country holds no cities');

/* 2. a university's city comes from the university, never the capital */
assert.equal(universityCity({ name: 'Ruhr University Bochum' }), 'Bochum');
assert.equal(universityCity({ name: 'University of Oxford' }), 'Oxford');
assert.equal(universityCity({ name: 'Some College', city: 'Leeds' }), 'Leeds', 'the record wins when it names a city');
assert.equal(universityCity({ name: 'American University' }), null, 'a name with no city in it stays unknown, not guessed');
assert.equal(universityCity(null), null);

/* 3. language certificates say plainly whether they still count */
{
  const S = { year: 2026, credentials: { languageCerts: [{ id: 'ielts', expiresYear: 2025 }, { id: 'ielts', expiresYear: 2027 }] } };
  const st = languageCertStatus(S, 'ielts');
  assert.equal(st.expiresYear, 2027, 'the latest sitting is the one that counts');
  assert.equal(st.expired, false);
  assert.equal(st.expiringSoon, true);
  assert.equal(st.warning, 'Expires in 2027. Plan a retake before you apply anywhere that needs it.');
  assert.equal(languageCertStatus(S, 'goethe'), null, 'no certificate, no status');
}
{
  const st = languageCertStatus({ year: 2026, credentials: { languageCerts: [{ id: 'goethe', expiresYear: 2026 }] } }, 'goethe');
  assert.equal(st.expired, true, 'expiring this year no longer counts');
  assert.equal(st.warning, 'Expired in 2026. It no longer counts for study, visa or scholarship applications; sit it again.');
  const ok = languageCertStatus({ year: 2026, credentials: { languageCerts: [{ id: 'x', expiresYear: 2030 }] } }, 'x');
  assert.equal(ok.warning, 'Valid until 2030.');
}

/* 4. cards about a marriage or a job die with that marriage or job */
{
  const idle = { people: {}, relations: { spouseIds: [] }, career: { employed: false, job: null } };
  const working = { people: {}, relations: { spouseIds: [] }, career: { employed: true, job: { id: 'j1' } } };
  assert.equal(relationshipOrJobSceneStale(idle, { key: 'promotion_interview' }), true, 'no job, no promotion card');
  assert.equal(relationshipOrJobSceneStale(working, { key: 'promotion_interview' }), false, 'the promotion card lives while the job does');
  assert.equal(relationshipOrJobSceneStale(working, { key: 'jobloss_reaction' }), true, 'new work kills the job-loss card');
  assert.equal(relationshipOrJobSceneStale(idle, { key: 'jobloss_reaction' }), false);
  assert.equal(relationshipOrJobSceneStale(idle, { key: 'marital_crisis_1' }), true, 'no spouse, no marital-crisis card');
  assert.equal(relationshipOrJobSceneStale(idle, { key: 'childhood_first_steps' }), false, 'other cards are untouched');
}

/* 5. a named high school does not hold a younger pupil, and a plain school stays plain */
assert.equal(stageSchoolFits('The Bronx High School of Science', 'middle'), false);
assert.equal(stageSchoolFits('The Bronx High School of Science', 'high'), true);
assert.equal(stageSchoolFits('Riverside Primary School', 'middle'), false);
assert.equal(stageSchoolFits('Riverside Primary School', 'primary'), true);
assert.equal(stageSchoolFits('', 'primary'), false);
assert.equal(genericSchoolName('state', 'primary'), 'The local primary school');
assert.equal(genericSchoolName('private', 'middle'), 'A private secondary school');
assert.equal(genericSchoolName('international', 'high'), 'An international secondary school');

/* 6. the four state schools the slice adds are free public places, one per country */
for (const [country, name] of [['usa', 'United States Public School'], ['deu', 'Germany Public School'], ['can', 'Canada Public School'], ['fra', 'France Public School']]) {
  const row = (SCHOOLS[country] || []).find(s => s.id === `${country}_state_sch`);
  assert.ok(row, `${country} has its state school row`);
  assert.equal(row.name, name);
  assert.equal(row.tier, 'state');
  assert.equal(row.annualTuition2026, 0, 'a public school charges no tuition');
}

/* 7. the pilot licence is one per country, needs no degree, and says where it works */
{
  const lic = pilotLicenceFor('gbr');
  assert.equal(lic.id, 'lic_pilot_gbr');
  assert.equal(lic.label, 'Commercial pilot licence in the United Kingdom');
  assert.equal(lic.reqDegree, null, 'the licence itself is the gate, not a degree');
  assert.equal(lic.scope, 'country');
  assert.equal(licenceById('lic_pilot_egy').label, 'Commercial pilot licence in Egypt', 'licenceById resolves a pilot licence');
  assert.equal(pilotLicence('lic_pilot_xx'), null, 'a two-letter country is not a pilot licence');
  assert.equal(pilotLicence('nope'), null);
  const S = createNewLifeState({ country: 'gbr', seed: 3 }); ensureExtendedState(S); S.year = 2026;
  assert.equal(licenceNeedText(S, lic), 'Only for work in the United Kingdom.', 'no empty "Needs ." before the scope');
}

/* 8. a driving licence counts only in its own country, and only while valid */
assert.equal(licenceOk({ country: 'gbr', year: 2026, drivingLicence: { valid: true, expiresYear: 2030, country: 'gbr' } }), true);
assert.equal(licenceOk({ country: 'gbr', year: 2026, drivingLicence: { valid: true, expiresYear: 2030, country: 'egy' } }), false, 'an Egyptian licence does not drive in Britain');
assert.equal(licenceOk({ country: 'gbr', year: 2026, drivingLicence: { valid: true, expiresYear: 2026, country: 'gbr' } }), false, 'expired this year is expired');
assert.equal(licenceOk({ country: 'egy', homeCountry: 'egy', year: 2026, drivingLicence: { valid: true, expiresYear: 2030 } }), true, 'an old save with no licence country reads as home');

/* 9. wartime Egypt kept men longer; the graduate split is real */
{
  const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S); S.year = 1970; S.education.degrees = [];
  assert.equal(militaryTermMonths(S), 36, 'a non-graduate in 1970 Egypt serves 36 months');
  S.education.degrees = ['medicine'];
  assert.equal(militaryTermMonths(S), 18, 'a graduate in 1970 Egypt serves 18 months');
}

/* 10. owed wages are paid once, in full, and then the record is clear */
{
  const S = createNewLifeState({ country: 'egy', seed: 9 }); ensureExtendedState(S); S.year = 2026; S.money.cash = 1000;
  S.career.wageArrears = { amount: 1234.6, months: 2, employer: 'Acme', country: 'egy' };
  assert.equal(settleWageArrears(S), 1235, 'the arrears are rounded and paid');
  assert.equal(S.money.cash, 2235);
  assert.deepEqual(S.career.wageArrears, { amount: 0, months: 0, employer: 'Acme', country: 'egy' });
  assert.ok(S.journal.some(j => j.text === 'Acme paid 1,235 EGP of owed wages in the final settlement.'), 'the journal says the whole sentence');
  assert.equal(settleWageArrears(S), 0, 'settling twice pays nothing the second time');
  assert.equal(S.money.cash, 2235);
}

/* 11. a car's book value is in its own country's money, never converted twice */
assert.deepEqual(carResaleLocal({ country: 'gbr' }, { country: 'gbr', nativeValue: 8000, valueLocal: 999999 }),
  { ok: true, value: 8000, source: 'book', label: 'book value', note: null },
  'nativeValue wins over the player-money copy');
assert.equal(carResaleLocal({ country: 'gbr' }, { country: 'gbr', valueLocal: 7000 }).value, 7000, 'an old save without nativeValue still prices');

/* 12. the school year line, whole */
assert.equal(schoolYearLine({ year: 2026, month: 6 }),
  'School starts in September and runs 3 terms. The next intake is September 2026, 3 months away; a child joins at the intake, not mid-term.');

console.log('review-safe v13-v15 ok');
