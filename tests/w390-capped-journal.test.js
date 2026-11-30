// v387: a recurring note is written from several wordings, in turn, at most 3 times per life.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournalCapped } from '../src/core/schema.js';
import { FAMILY_TIERS } from '../src/core/schema.js';
const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
const base = S.journal.length;
for (let i = 0; i < 10; i++) recordJournalCapped(S, 'k', ['a one', 'b two', 'c three', 'd four'], 'life', 3);
const lines = S.journal.slice(0, 10).map(e => e.text).filter(t => /^[abcd] /.test(t));
assert.equal(lines.length, 3, 'max 3 per life');
assert.equal(new Set(lines).size, 3, 'three different wordings');
// every family tier reads "a ... household/family" without doubling the noun
for (const [k, t] of Object.entries(FAMILY_TIERS)) assert.ok(!/(household|family) (household|family)/i.test(`what ${t.birth} can give`), k);
console.log('w390 ok');
