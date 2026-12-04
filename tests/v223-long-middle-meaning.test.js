import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as lib from '../src/systems/storyLibrary.js';

/* v223 S10 - the Long Middle chapter's meaning sentence ended on "Now it is about what the life you built is for." with nothing said. */
function life(kids) {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2025; S.player.age = 55; S.career.employed = true;
  S.relations.spouseIds = ['sp1']; S.people.sp1 = { id: 'sp1', alive: true, age: 52 };
  S.relations.childIds = [];
  for (let i = 0; i < kids; i++) { const id = 'k' + i; S.relations.childIds.push(id); S.people[id] = { id, alive: true, age: 25 }; }
  return S;
}
const withKids = lib.getCurrentChapter(life(2));
const noKids = lib.getCurrentChapter(life(0));
assert.equal(withKids.id, 'long_middle'); assert.equal(noKids.id, 'long_middle');
for (const c of [withKids, noKids]) assert.ok(!/is for\.|what the life you built/.test(c.meaning), 'no unfinished sentence: ' + c.meaning);
assert.equal(withKids.meaning, 'The children are grown or nearly grown, and the big building years are behind you. This stretch is for the family and health you built, and for deciding what comes next.');
assert.equal(noKids.meaning, 'The big building years are behind you. This stretch is for the life and health you built, and for deciding what comes next.');
assert.ok(!/child/i.test(noKids.meaning), 'the childless life never mentions children');
console.log('v223 S10: both Long Middle meanings finish their sentence, the childless one has no children - OK');
