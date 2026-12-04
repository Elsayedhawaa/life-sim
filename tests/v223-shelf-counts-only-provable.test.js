import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';
/* v223 - his shelf read "Early Childhood 349 pages / School Years 0 / First Steps 0 / Building a Life 0": the journal has one begin line, so every older entry fell into the first bucket by the fallback. A past chapter prints a count only when the record proves it. */
function life(beginNames) {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.journal = [];
  S.year = 1975; S.player.age = 5; recordJournal(S, 'You learned to ride a bike.', 'life');
  beginNames.forEach((n, i) => { S.year = 1980 + i * 5; recordJournal(S, `A new chapter begins: ${n}. A line.`, 'milestone'); recordJournal(S, `Something in ${n}.`, 'life'); });
  S.year = 2020; S.player.age = 50; S.career.employed = true; S.career.job = { title: 'T', employer: 'E' };
  return S;
}
const spines = S => renderLifeTabHtml(S).split('shelf-row')[1].split('shelf-board')[0].split('shelf-spine').slice(1);
const pick = (sp, n) => sp.find(x => x.includes('>' + n + '<'));
/* his shape: the first begin line is for a late chapter */
let sp = spines(life(['Family Years']));
for (const n of ['Early Childhood', 'School Years', 'First Steps', 'Building a Life']) assert.ok(!/page/.test(pick(sp, n)), n + ' prints no count: ' + pick(sp, n).replace(/\s+/g, ' ').slice(0, 120));
assert.match(pick(sp, 'Family Years'), /\d+ pages?/, 'the chapter a begin line names keeps its count');
/* an ordinary life: the first begin line is School Years, so childhood is provable */
sp = spines(life(['School Years', 'First Steps']));
assert.match(pick(sp, 'Early Childhood'), /1 page/, 'childhood count is proved by the begin line after it');
assert.match(pick(sp, 'School Years'), /\d+ pages?/);
console.log('v223 shelf counts only what the record proves - OK');
