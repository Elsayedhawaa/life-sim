/* v676y - A CLOSED MONTH'S LINE IS STORED, NEVER RECOMPUTED.
   His 1996 line in the money-in / money-out chart read in 629,748 / out 738,756 EGP with Total out 3,980,444; one month later the
   same line read out 533,146 and Total out 3,855,344, because the sixteen 1996-11 lines (out 205,610) had left the 400-row ledger
   and 1998 had added 80,510 out. A year that is over must not change. */
import assert from 'node:assert/strict';
import { openSave, closeScene, answerRenewals, gl } from './fixtures/v676o-his-save.mjs';
import { renderFinanceTabHtml } from '../src/ui/views.js';

const strip = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const totals = (html) => {
  const m = html.match(/data-total-in="(-?\d+)"[^>]*data-total-out="(-?\d+)"/);
  assert.ok(m, 'the money-in / money-out chart prints its totals');
  return { in: Number(m[1]), out: Number(m[2]) };
};
const yearLine = (html, y) => {
  const m = strip(html).match(new RegExp(`${y}: in [\\d,]+ [A-Z]{3}, out [\\d,]+ [A-Z]{3}`));
  assert.ok(m, `the ${y} line prints`);
  return m[0];
};

const S = openSave(); closeScene(S);
assert.equal(S.ledger.length, 400, 'the ledger is at its cap, so the next month prunes the oldest lines');
const before = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const t0 = totals(before);
const l0 = yearLine(before, 1996);

closeScene(S); await answerRenewals(S); closeScene(S);
gl.advanceSingleTurn(S);
await answerRenewals(S); closeScene(S);

const after = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const t1 = totals(after);
const l1 = yearLine(after, 1996);

assert.ok(Object.keys(S.ledgerArchive?.months || {}).length > 0, 'the lines that left the cap are kept as stored month totals');
assert.equal(l1, l0, 'the 1996 line reads the same after the month closed as before it');
assert.ok(t1.out > t0.out, 'and the total out grew by the month that just closed instead of falling');
assert.ok(t1.in >= t0.in, 'nothing was taken out of the total in');
console.log(`closed-month line held: "${l0}"; total out ${t0.out} -> ${t1.out}`);
