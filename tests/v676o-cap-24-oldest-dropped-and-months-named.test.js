/* v676o condition 4: 24 months at most, the oldest dropped, a month held once, and the screen's words name the months it
   holds so an empty or short list never reads as a bug. */
import assert from 'node:assert/strict';
import { gl, hs, openSave, closeScene } from './fixtures/v676o-his-save.mjs';

const S = openSave(); closeScene(S);
/* v676bj - the empty line now names the live statement it sits above, so this fixture string moved with it. */
const EMPTY = "No past months are held yet. The statement below is this month's, built as it closes; each closed month is then kept, so the first held one appears after the next month ends.";
assert.equal(hs.describeHeldMonths(S), EMPTY, 'empty: it says so and says when the first will appear');

/* a real statement to copy: roll once, then rewind the clock to build a long history before it */
const probe = openSave(); closeScene(probe); gl.advanceSingleTurn(probe);
const real = JSON.parse(JSON.stringify(hs.heldStatements(probe)[0]));
const at = (n) => { const i = 1996 * 12 + 3 + n; return { month: (i % 12) + 1, year: Math.floor(i / 12) }; }; /* n=0 is 4/1996 */
const history = [];
for (let n = 0; n < 26; n++) history.push({ ...JSON.parse(JSON.stringify(real)), ...at(n) }); /* 4/1996 .. 5/1998 */
assert.deepEqual(at(25), { month: 5, year: 1998 });
S.money.householdStatements = history;
assert.equal(hs.heldStatements(S).length, 26, 'a long history is readable as it stands');

gl.advanceSingleTurn(S); /* 6/1998: 27th month */
const held = hs.heldStatements(S);
assert.equal(held.length, 24, 'capped at 24');
assert.equal(`${held[0].month}/${held[0].year}`, '7/1996', 'the three oldest were dropped (4/1996, 5/1996, 6/1996)');
assert.equal(`${held[23].month}/${held[23].year}`, '6/1998', 'the newest is the month just closed');
assert.equal(hs.findHeldStatement(S, 4, 1996), null, 'a dropped month is gone');
assert.equal(hs.describeHeldMonths(S), 'Held: 7/1996 to 6/1998 (24 months). Earlier months were closed before statements were kept.');

/* a month is held once: closing the same month again replaces it */
assert.equal(hs.recordHouseholdStatement(S), true);
assert.equal(hs.recordHouseholdStatement(S), true);
assert.equal(hs.heldStatements(S).filter(x => x.month === 6 && x.year === 1998).length, 1, 'held once, however many times it is recorded');
assert.equal(hs.heldStatements(S).length, 24);

/* one month, and a gap, are named plainly */
const one = openSave(); closeScene(one); gl.advanceSingleTurn(one);
assert.equal(hs.describeHeldMonths(one), 'Held: 6/1998 (1 month). Earlier months were closed before statements were kept.');
const gap = openSave(); closeScene(gap); gap.money.householdStatements = [{ ...real, month: 2 }, { ...real, month: 4 }];
assert.equal(hs.describeHeldMonths(gap), 'Held: 2/1998, 4/1998 (2 months). Earlier months were closed before statements were kept.');
console.log('cap 24, oldest dropped, one entry per month, and the held months are named');
