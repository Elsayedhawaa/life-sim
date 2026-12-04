/* The campus developer club carries the name it had in the player's year, and does not exist before September 2019.
   Months: https://sites.google.com/view/gdeveloperskorea/gdg-on-campus (Egypt presence is unsourced, so no country gate). */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { CLUBS, clubInYear, clubsOpenIn } = await import('../src/data/educationExtras.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { joinClub } = await import('../src/systems/careerEducationEngine.js');
const club = CLUBS.find(c => c.id === 'uni_coding');
const name = (y, m) => clubInYear(club, y, m)?.label ?? null;
assert.equal(name(2017, 5), null, 'absent in 2017');
assert.equal(name(2019, 8), null, 'absent before September 2019');
assert.equal(name(2019, 9), 'Developer Student Club (DSC)');
assert.equal(name(2021, 8), 'Developer Student Club (DSC)');
assert.equal(name(2021, 9), 'Google Developer Student Club (GDSC)');
assert.equal(name(2024, 8), 'Google Developer Student Club (GDSC)');
assert.equal(name(2024, 9), 'Google Developer Group on Campus');
assert.equal(name(2030, 1), 'Google Developer Group on Campus');
assert.ok(!clubsOpenIn('university', 2017, 5).some(c => c.id === 'uni_coding'), 'the 2017 list has no such club');
assert.ok(clubsOpenIn('university', 2017, 5).some(c => c.id === 'student_union'), 'other clubs are untouched');
assert.ok(!/GDSC|Student Club/.test(clubInYear(club, 2024, 9).desc + clubInYear(club, 2024, 9).label), 'the 2024 text does not use the old name');
for (const country of ['egy', 'usa']) {
  const S = createNewLifeState({ seed: 3, country }); ensureExtendedState(S);
  S.year = 2017; S.month = 5; S.education.university = true; S.education.clubs = [];
  assert.equal(joinClub(S, 'uni_coding').ok, false, country + ': cannot join in 2017');
  S.year = 2022;
  const r = joinClub(S, 'uni_coding');
  assert.ok(r.ok && /Google Developer Student Club \(GDSC\)/.test(r.msg), country + ': joins under the 2022 name: ' + r.msg);
}
console.log('student developer club names ok');
