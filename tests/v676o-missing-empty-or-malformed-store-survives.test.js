/* v676o condition 2: the game survives the held-statements array being missing, empty, or full of something malformed. Each
   case is a hand-edited save text, opened through the real loader, not a state built by the migration path: the array is
   deleted, emptied, replaced with the wrong type, or filled with damaged entries, then the save is loaded, its slip is
   rendered, and a month is rolled. */
import assert from 'node:assert/strict';
import { gl, hs, docs, openSave, closeScene, savedText } from './fixtures/v676o-his-save.mjs';

/* one good entry, taken from a real roll, to put among the damaged ones */
const seed = openSave(); closeScene(seed); gl.advanceSingleTurn(seed);
const good = JSON.parse(JSON.stringify(hs.heldStatements(seed)[0]));
assert.equal(`${good.month}/${good.year}`, '6/1998');
const earlier = { ...JSON.parse(JSON.stringify(good)), month: 5 };

const damaged = [
  null, 5, 'text', [], {}, { month: 13, year: 1998, country: 'egy' }, { month: 5, year: '1998', country: 'egy' },
  { ...earlier, incomeLines: 'not a list' },
  { ...earlier, household: null },
  { ...earlier, netTotal: 'lots' },
  { ...earlier, businesses: { total: 'x', lines: [] } },
  { ...earlier, feeCharges: {} }
];
const variants = {
  'array deleted': (m) => { delete m.householdStatements; delete m.householdStatementFailures; },
  'array empty': (m) => { m.householdStatements = []; },
  'wrong type, an object': (m) => { m.householdStatements = { 5: earlier }; },
  'wrong type, a string': (m) => { m.householdStatements = 'none'; },
  'wrong type, null': (m) => { m.householdStatements = null; },
  'only damaged entries': (m) => { m.householdStatements = damaged; },
  'damaged entries around a good one': (m) => { m.householdStatements = [...damaged.slice(0, 6), earlier, ...damaged.slice(6)]; },
  'counter damaged': (m) => { m.householdStatements = []; m.householdStatementFailures = 'many'; }
};

for (const [name, edit] of Object.entries(variants)) {
  const raw = JSON.parse(savedText);
  edit(raw.money);
  const S = openSave(JSON.stringify(raw));
  assert.ok(S, `${name}: the save opens`);
  assert.ok(Array.isArray(S.money.householdStatements), `${name}: the array is an array after load`);
  assert.ok(Number.isFinite(S.money.householdStatementFailures), `${name}: the counter is a number after load`);
  const readable = hs.heldStatements(S);
  assert.ok(readable.every(x => x.month === 5 && x.year === 1998), `${name}: only the good entry (if any) is readable`);
  assert.doesNotThrow(() => hs.describeHeldMonths(S), `${name}: the held-months line renders`);
  assert.doesNotThrow(() => docs.renderMonthlyCashflowSlipHtml(S), `${name}: the slip renders`);
  assert.equal(hs.findHeldStatement(S, 7, 2040), null, `${name}: a month that is not held is null, not an error`);
  closeScene(S);
  assert.doesNotThrow(() => gl.advanceSingleTurn(S), `${name}: a month rolls`);
  assert.equal(S.month, 6, `${name}: the month closed`);
  const after = hs.heldStatements(S);
  const keptGood = name.includes('good one');
  assert.deepEqual(after.map(x => `${x.month}/${x.year}`), keptGood ? ['5/1998', '6/1998'] : ['6/1998'], `${name}: the new month is held${keptGood ? ' beside the good one' : ''}`);
  assert.equal(S.money.householdStatementFailures >= 0, true);
  assert.doesNotThrow(() => hs.describeHeldMonths(S), `${name}: the line renders after the roll`);
}
console.log('a missing, empty or malformed store survives load, render and a rolled month (8 hand-edited saves)');
