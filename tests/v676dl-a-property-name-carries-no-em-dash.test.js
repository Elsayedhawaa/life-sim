/* v676dl: A PROPERTY NAME CARRIES NO EM DASH TO THE PLAYER. Names in his save read "New Town Georgian Terrace — Victorian
   Bay-Window Terrace", the separator the game used when that home was bought. Business names were repaired to a comma long ago;
   property names were not, so the dash printed on the tenant card and in the journal. w389 did not catch it because that lint reads
   SOURCE string literals: the dash arrives as save data, and no source line holds it. The repair runs on load, on the name and on
   the copies of the name already written into the diary. Fixture: his May 1998 save. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const C = await import('../src/core/schema.js');
const U = await import('../src/ui/propertyLandlord.js');

const S = openSave();
const prop = S.housing.properties.find(p => p.id === 'prop_84');
/* the name as an old save holds it: the loader repairs names on the way in, so the dash is put back to prove the repair takes it */
prop.name = 'New Town Georgian Terrace — Victorian Bay-Window Terrace';
assert.ok(prop.name.includes(' — '), 'the name as the old save holds it carries the dash: ' + prop.name);
/* a diary line that quotes the old name, the way the move-in line does */
S.journal.unshift({ id: 'j_test', turn: 1, year: S.year, month: S.month, age: 27, category: 'money', text: `You bought ${prop.name}.` });
const changed = C.normalisePropertyNameSeparators(S);
assert.ok(changed >= 1, 'the repair names what it changed');
assert.equal(prop.name, 'New Town Georgian Terrace, Victorian Bay-Window Terrace', 'the name takes the comma: ' + prop.name);
assert.ok(!/—/.test(prop.name), 'and no dash is left in it');
assert.equal(S.journal[0].text, 'You bought New Town Georgian Terrace, Victorian Bay-Window Terrace.', 'the diary line moves with it: ' + S.journal[0].text);
/* the card prints it without a dash, and the lint that missed it reads source, not data */
const card = String(U.renderLandlordSectionHtml(S));
assert.ok(card.includes('New Town Georgian Terrace, Victorian Bay-Window Terrace'), 'the card prints the comma');
assert.ok(!/Georgian Terrace —/.test(card), 'and no dash reaches the card');
const viewsSource = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(!/New Town Georgian Terrace —/.test(viewsSource), 'the dash is not in the source: it came in as data, which is why the source lint passed');
/* every property in the save is clean after one load, not only the one repaired above */
const S2 = openSave();
C.normalisePropertyNameSeparators(S2);
for (const p of S2.housing.properties) assert.ok(!/—/.test(String(p.name)), 'no property name carries a dash: ' + p.name);
console.log('PASS v676dl-a-property-name-carries-no-em-dash');
