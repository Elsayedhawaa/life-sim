// The teacher record and the yearly school review: a real named teacher per
// school and stage, persisted on the education record; reviews read grades,
// attendance, behaviour and history, remember last year, and change hands on
// a school move, a stage change and graduation. No placeholder teacher.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, recordJournal } = await import('../src/core/schema.js');
const { tickEducationYearly, changeSchool, stageSchoolFits, schoolGenderFits } = await import('../src/systems/careerEducationEngine.js');
const { ensureTeacherRecord, latestSchoolReview } = await import('../src/systems/schoolReview.js');
const { syncWorld, castMembers } = await import('../src/systems/worldRoster.js');
const { renderEducationTabHtml, renderSchoolReviewHtml } = await import('../src/ui/views.js');
const { getSchoolsFor } = await import('../src/data/institutions.js');

function pupil(seed = 3) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 2013, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2019; S.month = 9; S.player.age = 6;
  tickEducationYearly(S); // enrols in primary
  return S;
}
function nextYear(S, age) {
  S.year += 1; S.month = 9; S.player.age = age;
  tickEducationYearly(S);
}

// 1. Enrolment names a real teacher on the record, stable across syncs and
//    save/load, and the cast card shows the same person.
{
  const S = pupil();
  const t = S.education.teacher;
  assert.ok(t && t.name && t.name.includes(' '), 'named teacher on the record at enrolment');
  assert.equal(t.schoolId, S.education.schoolId);
  assert.equal(t.stage, 'primary');
  assert.ok(t.temperament && t.traits.strictness > 0 && t.traits.warmth > 0, 'temperament and traits on record');
  assert.equal(S.education.schoolReviews.length, 0, 'no review before a year is taught');
  syncWorld(S); syncWorld(S);
  assert.equal(S.education.teacher.name, t.name, 'name stable across syncs');
  assert.equal(castMembers(S).find(c => c.role === 'Your teacher').name, t.name, 'cast reads the same record');
  const loaded = JSON.parse(JSON.stringify(S));
  assert.equal(ensureTeacherRecord(loaded).name, t.name, 'name persists through save/load');
}

// 2. Yearly reviews: written once a year by that teacher, grade from the
//    record, memory of last year in the second review.
{
  const S = pupil();
  const teacherName = S.education.teacher.name;
  nextYear(S, 7);
  const r1 = latestSchoolReview(S);
  assert.ok(r1, 'first review after the first school year');
  assert.equal(r1.teacherName, teacherName);
  assert.equal(r1.grade, Math.round(S.education.academicSkill), 'grade is the recorded academic skill');
  assert.ok(r1.attendancePct >= 55 && r1.attendancePct <= 99, 'attendance on the review');
  assert.ok(r1.behaviourScore >= 5 && r1.behaviourScore <= 100, 'behaviour on the review');
  assert.match(r1.comment, /First review on your file/);
  assert.ok(S.journal.some(j => j.category === 'school' && j.text.includes(teacherName)), 'journal names the teacher');
  tickEducationYearly(S); // same year again: no second review
  assert.equal(S.education.schoolReviews.length, 1, 'one review per year');
  S.education.academicSkill = Math.min(99, S.education.academicSkill + 10);
  nextYear(S, 8);
  const r2 = latestSchoolReview(S);
  assert.equal(S.education.schoolReviews.length, 2);
  assert.equal(r2.previousGrade, r1.grade, 'second review remembers the first mark');
  assert.match(r2.comment, new RegExp(`Last year I marked you at ${r1.grade}/100`), 'same teacher remembers last year');
  assert.equal(r1.grade, r2.previousGrade, 'the stored first review was not recomputed');
}

// 3. Attendance and behaviour read the year's recorded conduct and effort.
{
  const S = pupil();
  S.education.studyEffort = 'coasting';
  recordJournal(S, 'You served the detention quietly and kept your head down.', 'school');
  recordJournal(S, 'You apologised to the teacher after the scolding. It was accepted, quietly.', 'school');
  nextYear(S, 7);
  const r = latestSchoolReview(S);
  assert.ok(r.conduct.includes('detention'), 'detention from the journal is on the review');
  assert.ok(r.behaviourScore < 80, 'behaviour falls for a detention year');
  assert.ok(r.attendancePct < 97, 'coasting and detention lower attendance');
  assert.match(r.comment, /detention/);
  assert.match(r.comment, /coasting/i);
  assert.equal(r.concern, r.grade < 55 ? 'grades' : r.attendancePct < 90 ? 'attendance' : r.behaviourScore < 72 ? 'behaviour' : null);
}

// 4. Teacher traits shape the words, never the grade.
{
  const mk = temperament => {
    const S = pupil();
    S.education.teacher.temperament = temperament;
    S.education.teacher.traits = temperament === 'demanding' ? { strictness: 88, warmth: 40 } : { strictness: 45, warmth: 85 };
    S.education.academicSkill = 60;
    nextYear(S, 7);
    return latestSchoolReview(S);
  };
  const demanding = mk('demanding');
  const warm = mk('warm');
  assert.equal(demanding.grade, warm.grade, 'same record, same grade whoever teaches');
  assert.match(demanding.comment, /not the standard I set/);
  assert.ok(!/not the standard I set/.test(warm.comment), 'a warm teacher does not use the demanding line');
}

// 5. A school move archives the old teacher and names a new one at once; the
//    next review is the new teacher's and reads the file that came with him.
{
  const S = pupil();
  nextYear(S, 7);
  const old = S.education.teacher;
  assert.equal(S.education.stage, 'primary', 'the pupil moving school is primary-stage');
  const other = getSchoolsFor(S.country, S.year).find(sc => sc.id !== S.education.schoolId && sc.tier === 'state'
    && stageSchoolFits(sc.name, S.education.stage) && schoolGenderFits(sc.name, S.player.gender));
  assert.ok(other, 'another state school that takes primary-stage pupils exists to move to');
  const res = changeSchool(S, other.id);
  assert.ok(res.ok, res.msg);
  assert.notEqual(S.education.teacher.id, old.id, 'new teacher on the move');
  assert.equal(S.education.teacher.schoolId, other.id);
  assert.ok(S.education.teacherHistory.some(t => t.id === old.id && t.endedReason === 'school move'), 'old teacher archived with the reason');
  nextYear(S, 8);
  const r = latestSchoolReview(S);
  assert.equal(r.teacherId, S.education.teacher.id, 'review signed by the new teacher');
  assert.match(r.comment, /Your file came to me from/, 'new teacher reads the previous review');
  assert.ok(r.comment.includes(old.name), 'previous teacher named from the file');
}

// 6. Stage change: the primary teacher signs the last primary year, then a
//    middle-school teacher takes over. Graduation closes the record.
{
  const S = pupil();
  for (let age = 7; age <= 11; age++) nextYear(S, age);
  const primaryTeacher = S.education.teacher;
  nextYear(S, 12);
  assert.equal(S.education.stage, 'middle');
  const r12 = latestSchoolReview(S);
  assert.equal(r12.teacherId, primaryTeacher.id, 'last primary year signed by the primary teacher');
  assert.equal(r12.stage, 'primary');
  assert.equal(S.education.teacher.stage, 'middle', 'a middle-school teacher now');
  assert.ok(S.education.teacherHistory.some(t => t.id === primaryTeacher.id && t.endedReason === 'stage change'));
  for (let age = 13; age <= 17; age++) nextYear(S, age);
  const highTeacher = S.education.teacher;
  assert.equal(highTeacher.stage, 'high');
  nextYear(S, 18);
  assert.equal(S.education.stage, 'graduated_high');
  const final = latestSchoolReview(S);
  assert.equal(final.teacherId, highTeacher.id, 'final review signed before graduation');
  assert.equal(S.education.teacher, null, 'no current teacher after graduation');
  assert.ok(S.education.teacherHistory.some(t => t.id === highTeacher.id && t.endedReason === 'graduated'));
  assert.equal(ensureTeacherRecord(S), null, 'no placeholder teacher invented for an adult');
  const years = S.education.schoolReviews.map(r => r.year);
  assert.equal(new Set(years).size, years.length, 'one review per school year throughout');
  assert.ok(years.length >= 11, `reviews across the school years (got ${years.length})`);
}

// 7. A legacy save whose roster already named a teacher keeps that person.
{
  const S = pupil();
  const tid = `person:teacher:${S.education.schoolId}:primary`;
  S.world = { version: 1, entities: { [tid]: { id: tid, kind: 'person', standalone: true, generated: true, name: 'Legacy Teachername', gender: 'f', bornYear: 1980, temperament: 'warm', links: [] } } };
  delete S.education.teacher; delete S.education.teacherHistory; delete S.education.schoolReviews;
  const t = ensureTeacherRecord(S);
  assert.equal(t.name, 'Legacy Teachername', 'roster person adopted, not replaced');
  assert.equal(t.temperament, 'warm');
  assert.equal(t.bornYear, 1980);
}

// 8. Placement: Education tab, under the school file; no card before school.
{
  const S = pupil();
  nextYear(S, 7);
  const html = renderEducationTabHtml(S);
  assert.ok(html.indexOf('sch-file') >= 0 && html.indexOf('Your teacher') > html.indexOf('sch-file'), 'teacher card sits under the school file on the Education tab');
  assert.ok(html.includes(S.education.teacher.name), 'teacher named on the tab');
  assert.ok(html.includes(latestSchoolReview(S).comment.slice(0, 40)), 'latest review text on the tab');
  const baby = createNewLifeState({ seed: 5, country: 'egy', birthYear: 2020, gender: 'f' });
  ensureExtendedState(baby);
  assert.equal(renderSchoolReviewHtml(baby), '', 'no teacher card before school');
}

// 9. The journal line is a new record each year, not one sentence repeated:
//    keyed by which of this teacher's reviews it is, in words (digits are
//    stripped by the repeat cap), with no "(school year YYYY)" tail.
{
  const S = pupil();
  for (let age = 7; age <= 12; age++) nextYear(S, age);
  const lines = S.journal.filter(j => j.category === 'school' && /school review from/.test(j.text)).map(j => j.text);
  assert.ok(lines.length >= 5, `a review line per primary year (got ${lines.length})`);
  const keys = lines.map(t => t.replace(/[\d,.]+/g, '#').slice(0, 90));
  assert.equal(new Set(keys).size, keys.length, 'no two review lines share a digit-stripped key: ' + lines.join(' | '));
  assert.ok(lines.every(t => !/\(school year/.test(t)), 'no year tail in the prose; the entry carries the year');
  assert.deepEqual(S.education.schoolReviews.slice(0, 3).map(r => r.yearWithTeacher), [1, 2, 3], 'yearWithTeacher counted from the file');
  assert.ok(lines.some(t => t.startsWith('The first school review from')), 'first review named as the first');
}

console.log('teacher record + school review: all checks passed');
