import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderSchoolFileHtml, renderEducationTabHtml } from '../src/ui/views.js';

/* W362 — The School File: the Education tab opens with the pupil's own file.
   Every row is a field the save keeps (stage, school and tier, academic skill,
   exam score, study effort, tutoring). It prints no degrees and no languages
   (the Credentials Wall on the same screen owns those) and the Education card
   below no longer repeats the skill or the score. */
const mk = () => {
  const s = createNewLifeState({ seed: 64, country: 'egy', birthYear: 2013, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 17;
  s.player.fullName = 'Youssef Hawaa';
  s.education.stage = 'high';
  s.education.schoolName = 'College de la Sainte Famille';
  s.education.schoolTier = 'private';
  s.education.academicSkill = 78;
  s.education.highSchoolScore = 84;
  s.education.studyEffort = 'high';
  s.education.privateTutoring = true;
  s.education.languages = ['Arabic', 'English (Basic)'];
  s.education.degrees = [];
  return s;
};

{
  const html = renderSchoolFileHtml(mk());
  assert.match(html, /School file/);
  assert.match(html, /Youssef Hawaa/);
  assert.match(html, /Secondary school/);
  assert.match(html, /College de la Sainte Famille/);
  assert.match(html, /Private/);
  assert.match(html, /78\/100/, 'academic skill comes from the record');
  assert.match(html, /84\/100/, 'exam score comes from the record');
  assert.match(html, /Heavy/);
  assert.match(html, /Paid for/);
}

{
  const html = renderSchoolFileHtml(mk());
  assert.ok(!/Degrees/.test(html), 'no degrees row on the file');
  assert.ok(!/Languages/.test(html), 'no languages row on the file');
}

{
  const s = mk();
  s.education.highSchoolScore = null;
  const html = renderSchoolFileHtml(s);
  assert.match(html, /not taken yet/);
}

{
  const s = mk();
  s.education.stage = 'infancy';
  s.education.schoolName = null;
  const html = renderSchoolFileHtml(s);
  assert.match(html, /Early years/);
  assert.match(html, /Not enrolled/);
}

{
  const html = renderEducationTabHtml(mk());
  const i = html.indexOf('sch-file');
  assert.ok(i >= 0, 'the school file renders on the Education tab');
  const after = html.slice(html.indexOf('Your progress'));
  assert.ok(!/Academic skill \d+\/100/.test(after), 'Education card must not reprint academic skill');
  assert.ok(!/Score: \d+%/.test(after), 'Education card must not reprint the exam score');
  assert.match(after, /Effort: heavy/, 'effort wording matches the file');
}
