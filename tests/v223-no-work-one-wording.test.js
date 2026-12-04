import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as views from '../src/ui/views.js';
import * as lib from '../src/systems/storyLibrary.js';

/* v223 S14 - an adult with no work was "Seeking Next Step" on the chip, "No work right now" on the Today card, and
   "Decide what the next stretch of life is for" in the chapter. One wording. */
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2025; S.player.age = 55; S.career.employed = false; S.career.job = null; S.career.business = null; S.career.retired = false;
S.relations.spouseIds = ['sp1']; S.people.sp1 = { id: 'sp1', alive: true, age: 52 };
assert.equal(views.careerStatusWord(S), 'No work right now');
const ch = lib.getCurrentChapter(S);
assert.equal(ch.id, 'long_middle');
const said = JSON.stringify(ch.beats);
assert.ok(!/Decide what the next stretch/.test(said) && !/Decide what comes next/.test(said), 'no third phrasing for the same fact: ' + said);
S.career.employed = true; S.career.job = { title: 'Teacher', employer: 'School' };
assert.match(JSON.stringify(lib.getCurrentChapter(S).beats), /Decide what comes next/, 'with work there is still something to decide');
assert.doesNotMatch(JSON.stringify(lib.getCurrentChapter(S).beats), /next stretch of life is for/);
console.log('v223 S14: no work reads "No work right now" on the chip and nowhere else in the chapter - OK');
