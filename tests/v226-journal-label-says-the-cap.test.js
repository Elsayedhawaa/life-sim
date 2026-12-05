// v226: the Life Journal header said "350 moments recorded" every month because the journal keeps only the latest 350, and said nothing
// about it. A journal under the limit counts its moments; a full one says it is the latest N. The writer and the screen read one number.
// v676bg raised that number to 1000, so the fill here is JOURNAL_KEEP + 50 rather than a typed 400: the premise is "a full journal",
// and the count that fills it belongs to the constant, not to this file.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const V = await import('../src/ui/views.js');
const S = sc.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); sc.ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 28;
const head = () => (V.renderLifeTabHtml(S, {}).match(/<span class="muted mono">([^<]*moments[^<]*)<\/span>/) || [])[1];
S.journal.length = 0; for (let i = 0; i < 12; i++) sc.recordJournal(S, 'A thing happened number ' + i + '.', 'life');
assert.equal(head(), '12 moments recorded', 'under the limit it counts');
for (let i = 0; i < sc.JOURNAL_KEEP + 50; i++) sc.recordJournal(S, 'Another thing happened number ' + i + '.', 'life');
assert.equal(S.journal.length, sc.JOURNAL_KEEP, 'the writer keeps the limit');
assert.equal(head(), `The latest ${sc.JOURNAL_KEEP} moments`, 'a full journal says what it is: ' + head());
console.log('v226 journal label says the cap - OK');
