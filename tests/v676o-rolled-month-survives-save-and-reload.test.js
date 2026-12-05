/* v676o condition 3, the one that matters: it is exactly what he will do. Load his working save, roll a month, save, throw
   the state away, reload from the stored text, and the statement for that month is there and prints identically. Then roll
   another month on the reloaded life and both are held, in order. */
import assert from 'node:assert/strict';
import { gl, hs, docs, openSave, closeScene, upToNetWorth, SAVE_KEY } from './fixtures/v676o-his-save.mjs';

let S = openSave();
/* v676t: his save carries two standing lease renewals, which now hold the month like any decision; this test is not about them. */
closeScene(S);
assert.deepEqual(hs.heldStatements(S), [], 'his working save holds no month yet: nothing is rebuilt for the past');
gl.advanceSingleTurn(S);
assert.equal(`${S.month}/${S.year}`, '6/1998');
const printedOnScreen = upToNetWorth(docs.renderMonthlyCashflowSlipHtml(S)); /* what the slip showed him after the roll */
const heldBefore = hs.findHeldStatement(S, 6, 1998);
assert.ok(heldBefore, 'the rolled month is held');

gl.saveGameToStorage(S);
const stored = localStorage.getItem(SAVE_KEY);
assert.ok(stored.includes('householdStatements'), 'the store is in the saved text');
S = null;

const R = gl.loadGameFromStorage(); /* the reload */
assert.ok(R, 'the saved life reopens');
const heldAfter = hs.findHeldStatement(R, 6, 1998);
assert.ok(heldAfter, 'the statement for that month is there after the reload');
assert.deepEqual(heldAfter, heldBefore, 'and it is the same record, field for field');
const printedFromStore = upToNetWorth(docs.renderMonthlyStatementHtml(R, heldAfter));
assert.equal(printedFromStore, printedOnScreen, 'and it prints identically to what the screen showed after the roll');
assert.ok(/Left over this month/.test(printedFromStore) && /HOUSEHOLD STATEMENT/.test(printedFromStore) && printedFromStore.includes('6/1998'), 'it is a whole statement for 6/1998');

/* a second month on the reloaded life: both held, oldest first, and the first one is unchanged */
closeScene(R);
gl.advanceSingleTurn(R);
assert.equal(`${R.month}/${R.year}`, '7/1998');
assert.deepEqual(hs.heldStatements(R).map(x => `${x.month}/${x.year}`), ['6/1998', '7/1998']);
assert.deepEqual(hs.findHeldStatement(R, 6, 1998), heldBefore, 'the first month is untouched by the second');
gl.saveGameToStorage(R);
const R2 = gl.loadGameFromStorage();
assert.deepEqual(hs.heldStatements(R2), hs.heldStatements(R), 'both survive a second save and reload');
assert.equal(hs.describeHeldMonths(R2), 'Held: 6/1998 to 7/1998 (2 months). Earlier months were closed before statements were kept.');
console.log('a rolled month survives save and reload and prints identically');
