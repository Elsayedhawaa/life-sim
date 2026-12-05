/* v676q3: the slip's total plus the money it names as moving outside the bill equals the cash the month actually moved,
   month by month, for every month his save holds. The note is a reconciliation, not a caption: every figure in it is a stored
   named amount, the month's own rows are the only source, and the cash movement is read independently off the ledger's
   balance-after chain so the test cannot agree with itself. A month where the two do not meet fails here rather than
   printing a sentence that sounds right. */
import assert from 'node:assert/strict';
import { gl, hs, docs, openSave, closeScene, answerRenewals } from './fixtures/v676o-his-save.mjs';
import { convertCurrency } from '../src/data/economy.js';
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
/* v676z - THE MONTH THE SAVE OPENS ON WAS THE ONE MONTH THE SWEEP NEVER SAW. It is not held yet (the store starts with the month
   that closes), and its rows carry no settlement tag (a save from before v676q), so its "outside" list names nothing and the
   identity above cannot be read off the tagged rows. The identity for a month like that is the same rule from the other end: the
   slip's total is the settlement's own rows, each read once in the household's money; the printed lines above it add up to that
   total; the business row is the sum of its own lines; and the tax line is the tax that was posted. 5/1998 is the month that
   failed: its two shops abroad posted their own book figures, the slip converted the revenue and not the costs, and
   "Other settled items -16,318" carried the difference between the two. */
{
  const live = docs.computeMonthlyStatement(S);
  const key = live.month + '/' + live.year;
  assert.equal(key, S.month + '/' + S.year, 'the live statement is the month the save is in');
  const shops = (S.career && Array.isArray(S.career.businesses) ? S.career.businesses : []).filter(b => b && !b.dead);
  const plain = (s) => String(s || '').replace(/ — /g, ', ').trim();
  const bookOf = (label) => {
    const core = String(label || '')
      .replace(/^Business (revenue: |costs, )/, '')
      .replace(/ \(\d+\/\d+\)$/, '')
      .split(' (rent')[0];
    const shop = shops.find(b => plain(b.name) === plain(core));
    return shop ? (shop.figuresCurrency || shop.country || S.country) : null;
  };
  const settlementRows = (S.ledger || []).filter(r => r.account === 'cash' && r.month === live.month && r.year === live.year && r.category === 'monthly_settlement');
  assert.ok(settlementRows.length > 0, `${key}: the settlement's rows are on the ledger`);
  const homeOf = (r) => {
    const amount = Number(r.delta) || 0;
    const book = bookOf(r.label);
    /* the slip converts each line and rounds it there, so this reads a row the way the slip does, once */
    return book && book !== S.country ? Math.round(convertCurrency(amount, book, S.country, S.year)) : amount;
  };
  const rowsHome = r2(settlementRows.reduce((n, r) => n + homeOf(r), 0));
  assert.equal(r2(live.remainder), 0, `${key}: no balancing line is left over`);
  assert.equal(r2(live.netTotal), rowsHome, `${key}: the total is the settlement's rows read in household money`);
  const lines = r2(live.incomeTotal + (Number(live.depositHeld) || 0)
    - (Number(live.businessTax) || 0) - (Number(live.housing) || 0) - (live.household ? live.household.hh : 0)
    - (live.businesses ? live.businesses.total : 0) - (Number(live.support) || 0) - (Number(live.debt) || 0) - (Number(live.serviceCharge) || 0));
  assert.equal(lines, r2(live.netTotal), `${key}: the printed lines add up to the total`);
  if (live.businesses) {
    assert.equal(r2(live.businesses.lines.reduce((n, l) => n + l.amount, 0)), r2(live.businesses.total), `${key}: the business row is the sum of its lines`);
  }
  /* the rows are outflows (negative); the slip prints the tax as a positive figure on its own line */
  const taxRows = Math.abs(r2(settlementRows.filter(r => /^Business tax/.test(String(r.label || ''))).reduce((n, r) => n + homeOf(r), 0)));
  assert.equal(r2(live.businessTax), taxRows, `${key}: the tax line is the tax that was posted, once`);
  /* v676q4 - the note names what the bill does not: the money the settlement did not post, and the difference between what its
     rows posted and what the bill counts for a month whose shops were booked in their own money. The total plus the note is the
     cash his balance moved, and the note prints once. */
  const cashRows = (S.ledger || []).filter(r => r.account === 'cash' && r.month === live.month && r.year === live.year);
  const chron = cashRows.slice().reverse();
  const movedLive = r2(chron[chron.length - 1].balanceAfter - (chron[0].balanceAfter - Number(chron[0].delta)));
  const outside = Array.isArray(live.outside) ? live.outside : [];
  const outsideSum = r2(outside.reduce((n, i) => n + (Number(i.amount) || 0), 0));
  assert.equal(r2(live.netTotal + outsideSum), movedLive, `${key}: the total plus the note is the cash the month moved`);
  assert.ok(outside.some(i => /Shops' costs recorded in their own currency/.test(String(i.label))), `${key}: the difference is named in words`);
  const noted = views.renderStatementWithHistoryHtml(S, { stmtMonth: key });
  assert.equal((noted.match(/Your cash also moved/g) || []).length, 1, `${key}: the note prints once`);
  console.log(`${key} slip identities: ok (income ${live.incomeTotal}, out ${r2(live.incomeTotal - live.netTotal)}, total ${live.netTotal}, note +${outsideSum})`);
}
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
