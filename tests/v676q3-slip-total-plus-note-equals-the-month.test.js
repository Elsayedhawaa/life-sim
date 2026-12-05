/* v676q3: the slip's total plus the money it names as moving outside the bill equals the cash the month actually moved,
   month by month, for every month his save holds. The note is a reconciliation, not a caption: every figure in it is a stored
   named amount, the month's own rows are the only source, and the cash movement is read independently off the ledger's
   balance-after chain so the test cannot agree with itself. A month where the two do not meet fails here rather than
   printing a sentence that sounds right. */
import assert from 'node:assert/strict';
import { gl, hs, openSave, closeScene, answerRenewals } from './fixtures/v676o-his-save.mjs';
const views = await import('../src/ui/views.js');

const S = openSave();
const seen = new Set();
const r2 = (n) => Math.round(n * 100) / 100;
let months = 0;
let monthsWithOutside = 0;

function audit(st) {
  const key = st.month + '/' + st.year;
  const rows = (S.ledger || []).filter(r => r.account === 'cash' && r.month === st.month && r.year === st.year);
  const chron = rows.slice().reverse();
  const first = chron[0];
  const last = chron[chron.length - 1];
  assert.ok(first && last && first.balanceAfter != null && last.balanceAfter != null, `${key}: the month has a balance chain`);
  const moved = r2(last.balanceAfter - (first.balanceAfter - Number(first.delta)));
  const outside = Array.isArray(st.outside) ? st.outside : [];
  for (const item of outside) {
    assert.equal(typeof item.label, 'string', `${key}: every outside amount is named`);
    assert.ok(item.label.length > 0, `${key}: the name is not blank`);
    assert.ok(Number.isFinite(Number(item.amount)), `${key}: the amount is a number`);
  }
  const outsideSum = r2(outside.reduce((n, i) => n + (Number(i.amount) || 0), 0));
  const untagged = r2(rows.filter(r => r.settlement !== true).reduce((n, r) => n + (Number(r.delta) || 0), 0));
  assert.equal(outsideSum, untagged, `${key}: the note names every row the settlement did not post, and nothing else`);
  assert.equal(r2(st.netTotal + outsideSum), moved, `${key}: the total plus the note is the cash the month moved`);
  months += 1;
  if (outside.length) monthsWithOutside += 1;
}
function sweep() {
  for (const st of hs.heldStatements(S)) {
    const key = st.month + '/' + st.year;
    if (seen.has(key)) continue;
    seen.add(key);
    audit(st);
  }
}
sweep();
for (let i = 0; i < 120; i += 1) {
  gl.advanceSingleTurn(S);
  await answerRenewals(S);
  closeScene(S);
  sweep();
}
assert.ok(months >= 100, 'the run holds the whole save: ' + months);
assert.ok(monthsWithOutside >= 1, 'at least one held month moved cash outside the bill, so the note is exercised');

/* The note and the standing sentence never both print, and the sentence still prints for a month with nothing outside. */
const withOutside = hs.heldStatements(S).find(st => Array.isArray(st.outside) && st.outside.length);
const withoutOutside = hs.heldStatements(S).find(st => !Array.isArray(st.outside) || st.outside.length === 0);
assert.ok(withOutside && withoutOutside, 'the run holds both kinds of month');
const said = (st) => views.renderStatementWithHistoryHtml(S, { stmtMonth: `${st.month}/${st.year}` });
const noted = said(withOutside);
assert.ok(noted.includes('Your cash also moved'), 'the month with outside money names it');
assert.ok(!noted.includes('are in the ledger, not on this statement'), 'and does not also print the standing sentence');
assert.ok(noted.includes('Left over this month'), 'the total says what it is');
const plain = said(withoutOutside);
assert.ok(plain.includes('are in the ledger, not on this statement'), 'a month with nothing outside keeps the standing sentence');
assert.ok(!plain.includes('Your cash also moved'), 'and prints no note');
console.log('v676q3 slip reconciles to the month: ok,', months, 'months,', monthsWithOutside, 'with money outside the bill');
