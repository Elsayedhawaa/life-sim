/* v676do: A DASH ALREADY IN THE DIARY IS A LINE THE PLAYER CAN STILL READ. No source string holds a dash any more (w389 passes on
   the whole source), but the lines the old writers wrote are in his save and print as written: eleven of them, in the bonus asks,
   the late-rent lines, the ad-spend lines, the overdue deadline, the stress line and the unfinished-scene line. The repair converts
   the spaced dash to a comma on load, the same conversion the names get, and it is idempotent: a second pass changes nothing.
   Fixture: his May 1998 save. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const C = await import('../src/core/schema.js');

/* the save as an older build left it: the load repairs on the way in, so the dashes are put back to prove the repair takes them */
const S = openSave();
const dashes = [
  'Yasser Soliman (Hawaa Tech) asks for a one-off bonus (one month\'s wage) — 878 EGP.',
  'Sophie Turner is late with the rent on her flat this month — 82,184 EGP not in.',
  'Spent 26,612 EGP on Radio & local paper — 53,224 EGP more revenue next month.',
];
S.journal.unshift(...dashes.map((text, i) => ({ id: 'j_d' + i, turn: 1, year: S.year, month: S.month, age: 27, category: 'money', text })));
assert.equal(S.journal.filter(e => String(e.text).includes(' — ')).length, 3, 'three lines carry a dash');
const changed = C.normaliseJournalDashes(S);
assert.equal(changed, 3, 'the repair names the three it changed');
assert.equal(S.journal[0].text, 'Yasser Soliman (Hawaa Tech) asks for a one-off bonus (one month\'s wage), 878 EGP.', 'the dash becomes a comma: ' + S.journal[0].text);
assert.equal(S.journal.filter(e => String(e.text).includes('—')).length, 0, 'no diary line carries one after the pass');
assert.equal(C.normaliseJournalDashes(S), 0, 'and a second pass changes nothing: the repair is idempotent');
assert.equal(S.journal[0].text, 'Yasser Soliman (Hawaa Tech) asks for a one-off bonus (one month\'s wage), 878 EGP.', 'with the text untouched by the second run');
/* a dash that is not a separator is left alone */
const S2 = openSave();
S2.journal.unshift({ id: 'j_x', turn: 1, year: S2.year, month: S2.month, age: 27, category: 'life', text: 'The sign read 1996—1998.' });
C.normaliseJournalDashes(S2);
assert.equal(S2.journal[0].text, 'The sign read 1996—1998.', 'a dash with no spaces around it is not a separator and stays');
console.log('PASS v676do-the-diary-dash-becomes-a-comma');
