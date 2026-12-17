// Slice B education state truth: stage by age, filtered stable school
// list, selected name persists, IB track, pending university, IELTS/TOEFL,
// English one entry, children primary at 6.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const edu = await import('../src/systems/careerEducationEngine.js');
const { tickChildSchooling } = await import('../src/systems/educationFunding.js');
const { normalizeLanguages, schoolStageTruth } = await import('../src/core/stateTruth.js');
const v = await import('../src/ui/views.js');
const { getSchoolsFor } = await import('../src/data/institutions.js');

const life = (age, year) => {
  const S = createNewLifeState({ country: 'egy', seed: 11, gender: 'm', birthYear: year - age });
  ensureExtendedState(S); S.player.age = age; S.year = year;
  return S;
};

// One stage label by age + enrolment, stale stage field never wins.
for (const [age, label] of [[0, 'Not at school yet'], [5, 'Not at school yet'], [6, 'Primary school'],
  [12, 'Middle school'], [15, 'Secondary school'], [40, 'School years over']]) {
  const S = life(age, 1998 + age);
  S.education.stage = 'infancy'; S.education.schoolId = null; S.education.schoolName = null;
  assert.equal(schoolStageTruth(S).label, label);
  const h = v.renderEducationTabHtml(S, {});
  assert.ok(h.includes(label), `age ${age} shows ${label}`);
  assert.ok(!h.includes('Finished school'), `age ${age} never reads Finished school`);
  assert.ok(!/Tawfikia Secondary School|El Saidiya Secondary School/.test(h) || age >= 15,
    `age ${age} is not offered a secondary school`);
  assert.ok(!h.includes('Ramses College for Girls'), `age ${age} boy is not offered a girls' school`);
}

// School list stable across openings.
{
  const S = life(5, 2003); S.education.stage = 'infancy';
  const a = v.renderEducationTabHtml(S, {});
  const b = v.renderEducationTabHtml(S, {});
  assert.equal(a, b);
}

// Selected school name persists; IB school puts the pupil on the IB track.
{
  const S = life(5, 2003); S.education.stage = 'infancy'; S.money.cash = 10000000;
  const ib = getSchoolsFor('egy', 2003).find(x => /Egypt International School/.test(x.name));
  assert.ok(ib, 'Egypt International School (IB/IGCSE) is in the catalogue');
  const r = edu.chooseSchool(S, ib.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.education.schoolName, ib.name);
  assert.equal(S.education.trackId, 'egy_ib');
  const h = v.renderEducationTabHtml(S, {});
  assert.ok(h.includes(ib.name), 'selected school name persists on the tab');
  assert.ok(!h.includes('An international primary school'), 'no generic replacement');
  // Gender gate in the engine too.
  const girls = getSchoolsFor('egy', 2003).find(x => /Ramses College for Girls/.test(x.name));
  if (girls) {
    const refused = edu.chooseSchool(S, girls.id);
    assert.equal(refused.ok, false);
  }
}

// Pending university shown and blocks local enrolment.
{
  const S = life(19, 2017);
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 95;
  S.legal.pendingVisaApplications = [{ key: 'study_abroad', kind: 'study', label: 'Study abroad: University of Oxford', study: { uniName: 'University of Oxford' } }];
  const h = v.renderEducationTabHtml(S, {});
  assert.ok(h.includes('Your application to University of Oxford is waiting for a decision. Local enrolment opens once that decision lands.'));
  const unis = (await import('../src/data/institutions.js')).getUniversitiesFor('egy', 2017);
  const r = edu.applyToUniversity(S, unis[0].id, 'medicine', 'self');
  assert.equal(r.ok, false);
  assert.equal(r.msg, 'Your application to University of Oxford is still waiting for a decision. Local enrolment opens once that decision lands.');
  // Fee / requirements / chance on the choice face.
  assert.ok(/Entry index \d+\/100 · Your score 95\/100 (meets|is \d+ below) the entry index \d+\/100\./.test(h),
    'university rows show entry index and score-vs-bar chance line');
  assert.ok(/\/ year/.test(h), 'university rows show the yearly fee');
}

// IELTS is not TOEFL; English is one entry at its highest level.
{
  assert.deepEqual(normalizeLanguages(['Arabic', 'English (Basic)', 'English (Fluent)', 'English (C1)']),
    ['Arabic', 'English (Fluent)']);
  const S = life(25, 2023);
  S.education.languages = ['Arabic', 'English (Basic)', 'English (Fluent)', 'English (C1)'];
  ensureExtendedState(S);
  assert.deepEqual(S.education.languages, ['Arabic', 'English (Fluent)']);
  S.credentials.languageCerts = [{ id: 'ielts_academic', label: 'IELTS Academic', lang: 'English (C1)', expiresYear: 2027 }];
  const h = v.renderEducationTabHtml(S, {});
  const toeflAt = h.indexOf('TOEFL');
  assert.ok(toeflAt >= 0, 'TOEFL card renders');
  assert.ok(!h.slice(toeflAt, toeflAt + 600).includes('CERTIFIED'), 'IELTS pass does not certify TOEFL');
}

// Children start primary at 6, never a named secondary school.
{
  const S = life(34, 2024);
  const child = Object.values(S.people).find(p => p.role === 'child') || null;
  let ch = child;
  if (!ch) {
    const { createPerson } = await import('../src/core/schema.js');
    ch = createPerson(S, { gender: 'f', age: 6, role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy', city: S.city });
    S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  }
  ch.age = 6; ch.alive = true; ch.residenceCountry = 'egy'; delete ch.schoolEnrollment; delete ch.schooling;
  tickChildSchooling(S);
  assert.equal(ch.schooling.stage, 'primary');
  assert.equal(ch.schooling.stageLabel, 'primary school');
  assert.ok(!/secondary/i.test(ch.schooling.schoolName), `age 6 school is not secondary: ${ch.schooling.schoolName}`);
  const line = S.journal.find(j => j.text.includes('started primary school'));
  assert.ok(line, 'journal says primary school');
  assert.equal(line.text, `${ch.firstName} started primary school at ${ch.schooling.schoolName}.`);
}

// A secondary school refuses a primary-stage pupil who tries to move there:
// refused by name, and the pupil stays enrolled where he was.
{
  const S = life(7, 2020);
  S.education.stage = 'primary';
  S.education.schoolId = 'egy_state_primary';
  S.education.schoolName = 'Neighbourhood government primary school';
  S.money.cash = 10000000;
  const secondary = getSchoolsFor('egy', 2020).find(x => /Tawfikia Secondary School/.test(x.name));
  assert.ok(secondary, 'Tawfikia Secondary School is in the catalogue');
  const r = edu.changeSchool(S, secondary.id);
  assert.equal(r.ok, false);
  assert.equal(r.msg, 'Tawfikia Secondary School does not take pupils at your stage (primary school). Pick a school for your age.');
  assert.equal(S.education.schoolId, 'egy_state_primary', 'refused move leaves the pupil at his primary school');
  assert.equal(S.education.schoolName, 'Neighbourhood government primary school');
}

console.log('full-review-b education ok: stage, filtered stable list, name persists, IB track, pending uni, IELTS/TOEFL, English one entry, primary at 6, secondary refuses primary pupil');
