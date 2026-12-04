import assert from 'node:assert/strict';
/* A PERSON'S ROW MUST NOT CLAIM HE STILL WORKS WHERE HE LEFT. The label keeps the employer and the role (the relationship's
   record); the words on the People tab are derived from whether he holds that job now. Test 1: created while he holds the job,
   the row reads as a current colleague. Test 2: the same person, after career.job is cleared, reads as a former colleague. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { renderPeopleTabHtml, renderMemorialGardenHtml } = await import('../src/ui/views.js');
const plain = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = ensureExtendedState(createNewLifeState({ seed: 11, country: 'gbr', birthYear: 1985 }));
S.player.age = 34; S.year = 2020; S.month = 5;
S.career.employed = true;
S.career.job = { title: 'Engineer', employer: 'Arm Holdings', monthlyGross: 4200, weeklyHours: 40, track: 'business' };
const cast = [
  ['Colleague at Arm Holdings', 'colleague'],
  ['Senior colleague at Arm Holdings', 'colleague'],
  ['Colleague at Hawaa Group', 'colleague'],
  ['Manager at Hawaa Group', 'boss'],
];
const people = cast.map(([label, role], i) => {
  const p = createPerson(S, { age: 40 + i, role, relationLabel: label, nationality: 'gbr', residenceCountry: 'gbr', city: S.city, gender: i % 2 ? 'f' : 'm' });
  S.people[p.id] = p; return p;
});
S.relations.colleagueIds = people.slice(0, 3).map(p => p.id);
S.relations.bossId = people[3].id;

/* TEST 1 - while he holds the job, a colleague at that employer is a current colleague. */
const held = plain(renderPeopleTabHtml(S));
assert.ok(held.includes('Colleague at Arm Holdings'), 'a colleague at his current employer reads as a current colleague');
assert.ok(held.includes('Senior colleague at Arm Holdings'), 'a senior colleague at his current employer stays current');
assert.ok(!held.includes('Former colleague, Arm Holdings'), 'nothing reads as former while he is there');

/* TEST 2 - the same people, after he leaves: career.job cleared, as on his save. */
S.career.employed = false; S.career.job = null;
const left = plain(renderPeopleTabHtml(S));
assert.ok(left.includes('Former colleague, Arm Holdings'), 'Ruby Hall reads as a former colleague of Arm Holdings');
assert.ok(left.includes('Former senior colleague, Arm Holdings'), 'Jack Robinson reads as a former senior colleague of Arm Holdings');
assert.ok(left.includes('Former colleague, Hawaa Group'), 'Laila Mahmoud reads as a former colleague of Hawaa Group');
assert.ok(left.includes('Former manager, Hawaa Group'), 'the manager reads as a former manager of Hawaa Group');
assert.ok(!left.includes('Colleague at Arm Holdings') && !left.includes('Manager at Hawaa Group'), 'no row claims a current employer he has left');
assert.equal(people[0].relationLabel, 'Colleague at Arm Holdings', 'the stored label keeps the employer and the role');

/* TEST 3 - the Memorial Garden prints the same words as the tab: a departed colleague is a former colleague once he has left. */
const gone = createPerson(S, { age: 61, role: 'colleague', relationLabel: 'Colleague at Arm Holdings', nationality: 'gbr', residenceCountry: 'gbr', city: S.city });
gone.alive = false; gone.deathYear = 2019;
const gardenLeft = plain(renderMemorialGardenHtml(S, [gone]));
assert.ok(gardenLeft.includes('Former colleague, Arm Holdings'), 'a departed colleague reads as a former colleague in the garden');
S.career.employed = true; S.career.job = { title: 'Engineer', employer: 'Arm Holdings', monthlyGross: 4200, weeklyHours: 40, track: 'business' };
const gardenHeld = plain(renderMemorialGardenHtml(S, [gone]));
assert.ok(gardenHeld.includes('Colleague at Arm Holdings') && !gardenHeld.includes('Former colleague'), 'while he is there, the garden reads as a current colleague');
console.log('Passed v223 relation label reads former after the job is cleared');
