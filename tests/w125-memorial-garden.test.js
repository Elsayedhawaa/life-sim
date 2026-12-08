import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal, createPerson } from '../src/core/schema.js';
import { renderPeopleTabHtml, renderMemorialGardenHtml, memorialGardenLine } from '../src/ui/views.js';

/* W125 — The Memorial Garden: the departed as framed stones with one
   verbatim recorded line each; never a word the record does not hold. */
const s = createNewLifeState({ seed: 21, country: 'usa', birthYear: 1960, gender: 'm' });
ensureExtendedState(s);
s.year = 2030; s.player.age = 70;

// a departed mother with a recorded death line
s.people.mom = {
  id: 'mom', fullName: 'Martha Brooks', firstName: 'Martha', relationLabel: 'Mother',
  role: 'parent', alive: false, birthYear: 1935, deathYear: 2028, gender: 'f',
  appearance: { seed: 11, skinToneIdx: 0, faceShapeIdx: 0, hairStyleIdx: 0, hairColorIdx: 0 },
  rel: { affection: 80, trust: 70, respect: 75, chemistry: 0, lastContactYear: 2028 }
};
// a departed uncle with NO journal line at all
s.people.unc = {
  id: 'unc', fullName: 'Robert Brooks', firstName: 'Robert', relationLabel: 'Friend',
  role: 'friend', alive: false, birthYear: 1930, deathYear: 2019, gender: 'm',
  appearance: { seed: 12, skinToneIdx: 0, faceShapeIdx: 0, hairStyleIdx: 0, hairColorIdx: 0 },
  rel: { affection: 40, trust: 40, respect: 40, chemistry: 0 }
};
s.relations.motherId = 'mom';
s.relations.friendIds = ['unc'];
s.journal = [];
recordJournal(s, 'Martha Brooks (Mother) passed away at age 93.', 'milestone');
recordJournal(s, 'You planted a tree in the yard.', 'life');

const html = renderPeopleTabHtml(s, {});

assert.ok(html.includes('mg-garden'), 'garden renders');
assert.ok(html.includes('People who have died'), 'garden heading');
assert.ok(html.includes('2 remembered'), 'count of the departed');
assert.ok(!html.includes('In Memoriam ('), 'old flat list gone');
assert.ok(html.includes('Martha Brooks'), 'departed mother named');
assert.ok(html.includes('1935–2028'), 'recorded years shown');
assert.ok(html.includes('Martha Brooks (Mother) passed away at age 93.'), 'verbatim death line under the stone');
assert.ok(html.includes('Robert Brooks'), 'departed uncle named');
assert.ok(html.includes('1930–2019'), 'uncle years shown');

// the uncle has no recorded line: no mg-line near his stone, no invented words
const uncStone = html.split('Robert Brooks')[1] || '';
assert.ok(!uncStone.includes('mg-line'), 'no line where the record holds none');

// line picker: death record beats unrelated mentions; empty when unnamed
assert.equal(memorialGardenLine(s, s.people.mom), 'Martha Brooks (Mother) passed away at age 93.');
assert.equal(memorialGardenLine(s, s.people.unc), '');
assert.equal(memorialGardenLine(s, null), '');

// living people never enter the garden
const wife = createPerson(s, { gender: 'f', age: 68, role: 'spouse', relationLabel: 'Wife' });
wife.alive = true;
s.people[wife.id] = wife;
s.relations.spouseIds = [wife.id];
const html2 = renderPeopleTabHtml(s, {});
const garden2 = html2.split('mg-garden')[1] || '';
assert.ok(!garden2.includes(wife.fullName), 'the living stay on the wall, not in the garden');
assert.ok(renderMemorialGardenHtml(s, []) === '', 'no departed, no garden');

console.log('w125 memorial garden: ok');
