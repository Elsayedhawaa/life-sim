import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { SCHOLARSHIPS } from '../src/data/educationExtras.js';
import { getUniversitiesFor } from '../src/data/institutions.js';
import { applyScholarship, applyToUniversity } from '../src/systems/careerEducationEngine.js';
import { enrollPostgraduateProgram, postgradScholarshipAward } from '../src/systems/completeLifeSystems.js';
import { applyOverseasScholarship, applyStudyAbroad } from '../src/systems/visaMigrationEngine.js';
import { studyAbroadQuote, studyAwardKey } from '../src/systems/studyAbroadPlanning.js';
import {
  awardPeriod, awardPeriodLabel, heldNamedAward, namedAwardUsable,
  overseasAwardFor, overseasAwardDesk, syncScholarshipAwardExpiry,
} from '../src/systems/scholarshipAwards.js';
import { buildDeedCallbacks } from '../src/systems/deedCallbacks.js';
import { renderEducationTabHtml } from '../src/ui/views.js';

const journalWith = (S, re) => (S.journal || []).filter(e => re.test(e.text || ''));
function grad(country, year = 2026, month = 6, seed = 7) {
  const S = createNewLifeState({ seed, country, birthYear: year - 24, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = 24;
  S.education.degrees = ['cs']; S.education.stage = 'completed';
  S.education.academicSkill = 99;
  S.education.languages = ['English (C1)', 'German (B2)', 'French (B2)'];
  S.career.yearsExperience = 3; S.money.cash = 0;
  return S;
}
function winNamed(country, schId, year = 2026, month = 6) {
  for (let seed = 1; seed < 400; seed++) {
    const S = grad(country, year, month, seed);
    const r = applyScholarship(S, schId);
    if (r.ok) return { S, r };
  }
  throw new Error('never won ' + schId);
}

/* 18 countries, each with a named route whose award expires on the same
   record rule; the journal names that country's own scholarship. */
assert.equal(COUNTRY_IDS.length, 18);
for (const c of COUNTRY_IDS) {
  const sch = SCHOLARSHIPS.find(s => s.country === c);
  assert.ok(sch, c + ' has a named scholarship');
  const S = grad(c, 2026, 6);
  const deadline = awardPeriod(S) + 11;
  S.education.awardedScholarship = { schId: sch.id, coverage: sch.coverage, country: c, awardedPeriod: awardPeriod(S), deadlinePeriod: deadline, status: 'awarded' };
  S.education.scholarships = [{ id: sch.id, status: 'awarded', year: 2026, awardedPeriod: awardPeriod(S), deadlinePeriod: deadline }];
  assert.ok(namedAwardUsable(S), c + ' usable in award month');
  S.year = 2027; S.month = 5; /* deadline month itself still pays */
  assert.ok(namedAwardUsable(S), c + ' usable in deadline month');
  assert.equal(syncScholarshipAwardExpiry(S).length, 0, c + ' not expired in deadline month');
  S.month = 6; /* first month past the deadline */
  assert.equal(namedAwardUsable(S), false, c + ' unusable past deadline');
  assert.equal(syncScholarshipAwardExpiry(S).length, 1, c + ' expires once');
  assert.equal(S.education.awardedScholarship, null);
  assert.equal(S.education.scholarships[0].status, 'expired');
  assert.equal(journalWith(S, /expired unused/).length, 1, c + ' one expiry journal line');
  assert.equal(syncScholarshipAwardExpiry(S).length, 0, c + ' second sync writes nothing');
  assert.equal(journalWith(S, /expired unused/).length, 1, c + ' still one line');
}

/* A won award carries its deadline on both records and says so. */
{
  const { S, r } = winNamed('che', 'eth_esop', 2026, 6);
  const held = heldNamedAward(S);
  assert.equal(held.held.awardedPeriod, 2026 * 12 + 6);
  assert.equal(held.deadlinePeriod, 2026 * 12 + 6 + 11);
  assert.equal(awardPeriodLabel(held.deadlinePeriod), 'May 2027');
  assert.match(r.msg, /Take it up by May 2027 or it expires/);
  assert.equal(S.education.scholarships.at(-1).deadlinePeriod, held.deadlinePeriod);
  assert.equal(S.education.scholarships.at(-1).country, 'che');
  /* Desk line shows the deadline. */
  assert.match(renderEducationTabHtml(S, {}), /Awarded · use by May 2027/);
  /* A second award cannot overwrite the held one in silence. */
  const second = applyScholarship(S, 'swiss_excellence');
  assert.equal(second.ok, false);
  assert.match(second.msg, /already hold the ETH Excellence/);
  assert.equal(S.education.awardedScholarship.schId, 'eth_esop');
  /* Used in the deadline month: pays as before, cash untouched, spent. */
  S.year = 2027; S.month = 5;
  assert.ok(postgradScholarshipAward(S));
  const cash = S.money.cash;
  const e = enrollPostgraduateProgram(S, 'masters_mba', 'scholarship');
  assert.ok(e.ok, e.msg);
  assert.equal(S.money.cash, cash);
  assert.equal(S.education.awardedScholarship, null);
  assert.equal(S.education.scholarships.at(-1).status, 'used');
  /* No double use, and a used award never expires afterwards. */
  S.postgrad.active = null;
  assert.equal(enrollPostgraduateProgram(S, 'masters_mba', 'scholarship').ok, false);
  S.year = 2028;
  assert.equal(syncScholarshipAwardExpiry(S).length, 0);
  assert.equal(journalWith(S, /expired unused/).length, 0);
}

/* Unused past the deadline: the use attempt itself records the expiry
   and refuses in plain words; applying again next year is open. */
{
  const { S } = winNamed('che', 'eth_esop', 2026, 6);
  S.year = 2027; S.month = 6;
  assert.equal(postgradScholarshipAward(S), null, 'reader never pays past deadline');
  const e = enrollPostgraduateProgram(S, 'masters_mba', 'scholarship');
  assert.equal(e.ok, false);
  assert.match(e.msg, /expired unused: it had to be taken up by May 2027/);
  assert.equal(journalWith(S, /expired unused/).length, 1);
  assert.match(renderEducationTabHtml(S, {}), /Expired unused \(had to be taken up by May 2027\)/);
  const before = S.education.scholarships.length;
  const again = applyScholarship(S, 'eth_esop');
  assert.ok(!/already hold/.test(again.msg), again.msg);
  assert.equal(S.education.scholarships.length, before + 1, 'reapplication recorded');
}

/* Undergraduate use spends the award; winning while already enrolled
   takes it up at once instead of leaving it to expire. */
{
  const S = grad('jpn', 2026, 6);
  S.education.degrees = []; S.education.stage = 'graduated_high'; S.education.highSchoolScore = 99; S.player.age = 18;
  S.education.awardedScholarship = { schId: 'mext', coverage: 'full', awardedPeriod: awardPeriod(S), deadlinePeriod: awardPeriod(S) + 11, status: 'awarded' };
  S.education.scholarships = [{ id: 'mext', status: 'awarded', year: 2026, deadlinePeriod: awardPeriod(S) + 11 }];
  const r = applyToUniversity(S, getUniversitiesFor('jpn', 2026)[0].id, 'cs', 'scholarship');
  assert.ok(r.ok, r.msg);
  assert.equal(S.education.university.fundingSource, 'scholarship');
  assert.equal(S.education.scholarships.at(-1).status, 'used');
  assert.equal(S.education.awardedScholarship, null);
}
{
  let done = false;
  for (let seed = 1; seed < 400 && !done; seed++) {
    const S = grad('jpn', 2026, 6, seed);
    S.education.degrees = []; S.education.stage = 'university'; S.player.age = 19;
    const uni = getUniversitiesFor('jpn', 2026)[0];
    S.education.university = { id: uni.id, name: uni.name, country: 'jpn', majorId: 'cs', fundingSource: 'self', scholarshipPct: 0 };
    const r = applyScholarship(S, 'mext');
    if (!r.ok) continue;
    done = true;
    assert.equal(S.education.university.fundingSource, 'scholarship');
    assert.equal(S.education.scholarships.at(-1).status, 'used');
    assert.equal(S.education.awardedScholarship, null);
    assert.ok(!/expires/.test(r.msg), r.msg);
  }
  assert.ok(done, 'mext winnable while enrolled');
}

/* Era name at expiry: the Dutch award won as Holland in 2022 expires
   under its 2023 name. */
{
  const S = grad('nld', 2022, 6);
  S.education.awardedScholarship = { schId: 'nl_scholarship', coverage: 'partial', awardedPeriod: awardPeriod(S), deadlinePeriod: awardPeriod(S) + 11, status: 'awarded' };
  S.education.scholarships = [{ id: 'nl_scholarship', status: 'awarded', year: 2022, deadlinePeriod: awardPeriod(S) + 11 }];
  S.year = 2023; S.month = 6;
  syncScholarshipAwardExpiry(S);
  assert.equal(journalWith(S, /NL Scholarship expired unused/).length, 1);
}

/* Legacy saves: history year only -> latest deadline that year allows;
   no history at all -> no guessed deadline. */
{
  const S = grad('che', 2021, 12);
  S.education.awardedScholarship = { schId: 'eth_esop', coverage: 'full' };
  S.education.scholarships = [{ id: 'eth_esop', status: 'awarded', year: 2020 }];
  assert.equal(heldNamedAward(S).deadlinePeriod, 2021 * 12 + 12);
  assert.ok(namedAwardUsable(S));
  S.year = 2022; S.month = 1;
  assert.equal(syncScholarshipAwardExpiry(S).length, 1);
  const T = grad('che', 2046, 6);
  T.education.awardedScholarship = { schId: 'eth_esop', coverage: 'full' };
  T.education.scholarships = [];
  assert.equal(heldNamedAward(T).deadlinePeriod, null);
  assert.ok(namedAwardUsable(T), 'no record, no invented deadline');
}

/* Deed callback: a used award is called back a year on; an expired
   unused one is not. */
{
  const used = grad('che', 2027, 7);
  used.education.scholarships = [{ id: 'eth_esop', status: 'used', year: 2026, awardedPeriod: 2026 * 12 + 6 }];
  assert.ok(buildDeedCallbacks(used).some(([k]) => k === 'cb_scholarship'));
  const expired = grad('che', 2027, 7);
  expired.education.scholarships = [{ id: 'eth_esop', status: 'expired', year: 2026, awardedPeriod: 2026 * 12 + 6 }];
  assert.ok(!buildDeedCallbacks(expired).some(([k]) => k === 'cb_scholarship'));
}

/* Overseas award: same twelve months, across the year boundary where it
   used to die silently; then expiry, journal, and reapplication. */
function abroadBase(seed = 55, year = 2026, month = 2) {
  const s = createNewLifeState({ country: 'egy', seed, birthYear: year - 18 });
  ensureExtendedState(s);
  s.year = year; s.month = month; s.player.age = 18;
  s.education.stage = 'graduated_high'; s.education.highSchoolScore = 99;
  s.education.languages = ['English (IELTS 8.0)']; s.player.vitals.smarts = 95;
  s.money.cash = 1e9; s.money.savings = 0;
  s.legal.military.travelPermitted = true; s.legal.passports[0].expiresYear = year + 10;
  return s;
}
function winOverseas() {
  for (let seed = 1; seed < 200; seed++) {
    const s = abroadBase(seed);
    const r = applyOverseasScholarship(s, 'gbr', 'bachelor');
    if (r.ok) return { s, r };
  }
  throw new Error('overseas award never won');
}
{
  const { s, r } = winOverseas();
  const record = s.education.studyAwards[studyAwardKey(s, 'gbr', 'bachelor')];
  assert.equal(record.status, 'awarded');
  assert.equal(record.deadlinePeriod, 2026 * 12 + 2 + 11);
  assert.match(r.msg, /Take it up by Jan 2027 or it expires/);
  assert.equal(overseasAwardDesk(s, 'gbr', 'bachelor').status, 'awarded');
  /* Still pays in Jan 2027, the month after the old silent cut-off. */
  s.year = 2027; s.month = 1;
  assert.equal(studyAbroadQuote(s, 'gbr', { funding: 'scholarship' }).scholarshipPct, 1);
  /* Applying again while held is refused, not a second award. */
  assert.match(applyOverseasScholarship(s, 'gbr', 'bachelor').msg, /already hold/);
  /* Past the deadline it stops paying and says why. */
  s.month = 2;
  const q = studyAbroadQuote(s, 'gbr', { funding: 'scholarship' });
  assert.equal(q.scholarshipPct, 0);
  assert.match(q.reason, /expired unused: it had to be taken up by Jan 2027/);
  assert.equal(syncScholarshipAwardExpiry(s).length, 1);
  assert.equal(record.status, 'expired');
  assert.equal(journalWith(s, /overseas tuition award for bachelor's study in United Kingdom expired unused/).length, 1);
  assert.equal(syncScholarshipAwardExpiry(s).length, 0);
  const again = applyOverseasScholarship(s, 'gbr', 'bachelor');
  assert.ok(!/already hold|Already reviewed/.test(again.msg), again.msg);
}
{
  /* Used overseas award pays as before and cannot pay twice. */
  const { s } = winOverseas();
  const r = applyStudyAbroad(s, 'gbr', 'cs', { funding: 'scholarship' });
  assert.ok(r.ok, r.msg);
  assert.equal(s.education.university.fundingSource, 'scholarship');
  const record = Object.values(s.education.studyAwards)[0];
  assert.equal(record.status, 'used');
  assert.equal(overseasAwardFor(s, 'gbr', 'bachelor'), null);
  assert.equal(overseasAwardDesk(s, 'gbr', 'bachelor').status, 'used');
  s.year = 2028;
  assert.equal(syncScholarshipAwardExpiry(s).length, 0);
  assert.equal(journalWith(s, /expired unused/).length, 0);
}
{
  /* Legacy overseas record keeps its old meaning: its award year only. */
  const s = abroadBase(55, 2026, 12);
  s.education.studyAwards = { [studyAwardKey(s, 'gbr', 'bachelor')]: { awarded: true, year: 2026, dest: 'gbr', level: 'bachelor' } };
  assert.equal(studyAbroadQuote(s, 'gbr', { funding: 'scholarship' }).scholarshipPct, 1);
  s.year = 2027; s.month = 1;
  assert.equal(studyAbroadQuote(s, 'gbr', { funding: 'scholarship' }).scholarshipPct, 0);
  assert.equal(syncScholarshipAwardExpiry(s).length, 1);
}

{
  /* Won at 17 on yearly pacing: the deadline runs from the 18th
     birthday, so the turn that turns him 18 cannot expire it first. */
  const S = grad('jpn', 2026, 9);
  S.player.age = 17; S.player.birthYear = 2009; S.player.birthMonth = 9;
  S.education.degrees = []; S.education.stage = 'high'; S.education.academicSkill = 99;
  let won = false;
  for (let seed = 1; seed < 400 && !won; seed++) {
    const T = grad('jpn', 2026, 9, seed);
    T.player.age = 17; T.player.birthYear = 2009; T.player.birthMonth = 9;
    T.education.degrees = []; T.education.stage = 'high'; T.education.academicSkill = 99;
    if (applyScholarship(T, 'mext').ok) {
      won = true;
      assert.equal(T.education.awardedScholarship.deadlinePeriod, 2027 * 12 + 9 + 11);
      T.year = 2027; T.month = 9; T.player.age = 18;
      assert.ok(namedAwardUsable(T));
      assert.equal(syncScholarshipAwardExpiry(T).length, 0);
    }
  }
  assert.ok(won, 'mext winnable at 17');
}

console.log('scholarship-award-expiry ok: 18 countries, deadline month pays, unused expires once with journal/desk line, used pays once and never expires, legacy and overseas rules held');
