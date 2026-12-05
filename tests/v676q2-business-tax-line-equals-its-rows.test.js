/* v676q2: for every held month, the statement's Business income tax line equals the sum of that month's business tax rows.
   The rows are the money: the settlement posts a shop's tax converted at the month's rate, so the printed line must read what
   the row posted, never the shop's own book figure. Checked month by month while the rows are still inside the ledger cap,
   because a month whose lines have left the ledger cannot be read back. */
import assert from 'node:assert/strict';
import { gl, hs, openSave, closeScene, answerRenewals } from './fixtures/v676o-his-save.mjs';

const S = openSave();
const seen = new Set();
let months = 0;
let taxMonths = 0;

function check(st) {
  const rows = (S.ledger || []).filter(r => r.account === 'cash' && r.month === st.month && r.year === st.year
    && r.settlement === true && /Profit tax/.test(String(r.label)));
  const posted = Math.round(rows.reduce((n, r) => n + Math.abs(Number(r.delta) || 0), 0) * 100) / 100;
  const printed = Math.round(Number(st.businessTax) || 0);
  assert.equal(printed, posted, `${st.month}/${st.year}: the printed business tax line equals the tax rows posted`);
  months += 1;
  if (posted > 0) taxMonths += 1;
}
function sweep() {
  for (const st of hs.heldStatements(S)) {
    const key = st.month + '/' + st.year;
    if (seen.has(key)) continue;
    seen.add(key);
    check(st);
  }
}
sweep();
/* two years of his save: enough to walk months with two UK shops charging converted tax and months with none */
for (let i = 0; i < 24; i += 1) {
  gl.advanceSingleTurn(S);
  await answerRenewals(S);
  closeScene(S);
  sweep();
}
assert.ok(months >= 20, 'the run holds enough months to mean something: ' + months);
assert.ok(taxMonths >= 1, 'at least one held month charged a shop tax, so the identity is not vacuous');
/* 7/1998 is a month THIS RUN generates: his save stands at 5/1998 and holds no settled statement at all, so nothing stored
   moves when this figure moves. v486 re-cut it from 8,695 to 8,864. The shelf restatement now reaches shops that were
   already open, so the month stops charging twice for stock that had already expired: 7/1998's spoilage falls on all four
   shops (Manchester 688 -> 645, Edinburgh 657 -> 645, Hawaa Specialty 1,103 -> 927, Alexandria 428 -> 370), their nets
   rise and their taxes rise with them. The assertion above, that the printed line equals the sum of the posted rows, is
   untouched and still passes; only the characterisation of what the run produces moved. */
const july = hs.findHeldStatement(S, 7, 1998);
if (july) {
  assert.equal(Math.round(Number(july.businessTax) || 0), 8864, '7/1998 prints the tax that was charged');
  assert.equal(Math.round(Number(july.remainder) || 0), 0, 'and the statement has no balancing line left to carry');
}
console.log('v676q2 business tax line equals its rows: ok,', months, 'months,', taxMonths, 'with shop tax');
