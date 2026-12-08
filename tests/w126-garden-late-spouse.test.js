import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

/* W126 — a late spouse leads the Memorial Garden (first stone);
   ex-spouses and unreferenced managers stay out. */
const s = createNewLifeState({ seed: 33, country: 'usa', birthYear: 1960, gender: 'm' });
ensureExtendedState(s);
s.year = 2060; s.player.age = 75;

s.people.wife = {
  id: 'wife', fullName: 'Victoria Bennett', firstName: 'Victoria', relationLabel: 'Late Spouse',
  role: 'widowed_spouse', alive: false, birthYear: 1962, deathYear: 2059, gender: 'f',
  appearance: { seed: 21, skinToneIdx: 0, faceShapeIdx: 0, hairStyleIdx: 0, hairColorIdx: 0 },
  rel: { affection: 95, trust: 90, respect: 88, chemistry: 80, lastContactYear: 2059 }
};
s.people.mom = {
  id: 'mom', fullName: 'Paige Collins', firstName: 'Paige', relationLabel: 'Mother',
  role: 'parent', alive: false, birthYear: 1935, deathYear: 2051, gender: 'f',
  appearance: { seed: 22, skinToneIdx: 0, faceShapeIdx: 0, hairStyleIdx: 0, hairColorIdx: 0 },
  rel: { affection: 80, trust: 70, respect: 75, chemistry: 0, lastContactYear: 2051 }
};
s.relations.motherId = 'mom';
s.relations.spouseIds = [];
s.relations.widowedSpouseIds = ['wife'];
s.journal = [];
recordJournal(s, 'Victoria Bennett, your wife, has died at 97.', 'milestone');
recordJournal(s, 'Paige Collins, your mother, has died at 80.', 'milestone');

const html = renderPeopleTabHtml(s, {});
assert.ok(html.includes('People who have died'), 'garden renders');
assert.ok(html.includes('2 remembered'), 'both departed counted');
assert.ok(html.includes('Victoria Bennett'), 'late spouse in the garden');
assert.ok(html.includes('Victoria Bennett, your wife, has died at 97.'), 'her verbatim death line');
assert.ok(html.indexOf('Victoria Bennett') < html.indexOf('Paige Collins'), 'late spouse is the first stone');
assert.ok(html.includes('1962–2059'), 'her recorded years');

// ex-spouses stay out (unchanged scope)
s.people.ex = {
  id: 'ex', fullName: 'Dana Reed', firstName: 'Dana', relationLabel: 'Ex-Spouse',
  role: 'ex_spouse', alive: false, birthYear: 1963, deathYear: 2055, gender: 'f',
  appearance: { seed: 23, skinToneIdx: 0, faceShapeIdx: 0, hairStyleIdx: 0, hairColorIdx: 0 },
  rel: { affection: 10, trust: 10, respect: 10, chemistry: 0 }
};
s.relations.exSpouseIds = ['ex'];
const html2 = renderPeopleTabHtml(s, {});
assert.ok(!html2.includes('Dana Reed'), 'ex-spouses do not enter the garden');
assert.ok(html2.includes('2 remembered'), 'count unchanged by ex');

// no widowedSpouseIds on an old save: garden unchanged, no crash
delete s.relations.widowedSpouseIds;
const html3 = renderPeopleTabHtml(s, {});
assert.ok(html3.includes('Paige Collins'), 'mother still remembered');
assert.ok(!html3.includes('mg-garden') || !html3.includes('Victoria Bennett'), 'no late spouse without the record');

console.log('w126 garden late spouse: ok');
