/* v711 A NEWBORN KNOWS HIS AGE. A fresh life born today listed a school, a teacher and a
   bank in "Your world" and printed a studies line in the timeline, because the seed gave a
   newborn a school preference and a bank. The seed now follows the person:
     - no school before the school decision can be taken, so no school and no teacher row;
     - a child's bank row says whose account it is, in those words;
     - the studies line prints only for a pupil who is actually in school. */
import assert from 'node:assert/strict';
import { createNewLifeState } from '../src/core/schema.js';
import { castMembers } from '../src/systems/worldRoster.js';
import { storyLines } from '../src/systems/lifeStory.js';
import { getSchoolsFor } from '../src/data/institutions.js';

const baby = createNewLifeState({ seed: 7, country: 'egy', birthYear: 2026 });
assert.equal(baby.player.age, 0);
assert.equal(baby.education.schoolId, null, 'a newborn must not be enrolled anywhere');

const cast = castMembers(baby);
assert.ok(!cast.some(c => /Your school/.test(c.role)), 'a newborn must not list a school');
assert.ok(!cast.some(c => /teacher/i.test(c.role)), 'a newborn must not list a teacher');
const bank = cast.find(c => /Your bank/.test(c.role));
assert.ok(bank, 'the family account row should still exist');
assert.equal(bank.state, "Held in a parent's name", 'a child account must say whose it is');

const lines = (storyLines(baby) || []).map(l => l.text).join(' ');
assert.ok(!/studies are growing/.test(lines), 'a newborn must not accrue studies');

/* A pupil in school still gets the line, and an adult bank row is his own. */
const pupil = createNewLifeState({ seed: 7, country: 'egy', birthYear: 2016 });
pupil.player.age = 10; pupil.year = 2026;
pupil.education.schoolId = getSchoolsFor('egy', 2026)[0].id;
pupil.education.stage = 'primary';
assert.ok(/studies are growing/.test((storyLines(pupil) || []).map(l => l.text).join(' ')), 'a pupil in school keeps the studies line');

const adult = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1996 });
adult.player.age = 30; adult.year = 2026;
const adultBank = castMembers(adult).find(c => /Your bank/.test(c.role));
assert.ok(adultBank && !adultBank.state, 'an adult bank row is his own account');
console.log('w711 ok');
