import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

/* v223 S15 - the shelf drew "Family Years / 0 pages" on a life that never had a family chapter. */
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.journal = [];
S.year = 1975; S.player.age = 5; recordJournal(S, 'You learned to ride a bike.', 'life');
S.year = 1988; recordJournal(S, 'A new chapter begins: Building a Life. You started work.', 'milestone');
S.year = 2020; S.player.age = 50; recordJournal(S, 'A new chapter begins: The Long Middle. The years ahead.', 'milestone');
S.relations.spouseIds = []; S.relations.childIds = []; S.career.employed = true; S.career.job = { title: 'Teacher', employer: 'School' };
const row = renderLifeTabHtml(S).split('shelf-row')[1].split('shelf-board')[0];
const spine = n => row.split('shelf-spine').slice(1).find(x => x.includes('>' + n + '<'));
assert.ok(spine('Family Years'), 'the Family Years spine is still on the shelf');
assert.ok(!/page/.test(spine('Family Years')), 'a chapter this life never had carries no page count: ' + spine('Family Years').replace(/\s+/g, ' ').slice(0, 160));
assert.match(spine('Building a Life'), /\d+ pages?/, 'a chapter with pages keeps its count');
assert.match(spine('The Long Middle'), /\d+ pages?/, 'the current chapter keeps its count');
console.log('v223 S15: skipped chapter has no "0 pages", lived ones keep their counts - OK');
