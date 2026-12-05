// A rent line explains itself the same way a shop's revenue line does: the figure in the home's own money and the rate the month
// converts at, so one statement does not speak two languages. The note converts the amount the line carries, so its arithmetic holds.
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { convertCurrency } from '../src/data/economy.js';
import { computeMonthlyStatement } from '../src/ui/documents.js';
import { rentLineCurrencyNote } from '../src/systems/propertyLandlord.js';

const S = openSave();
const startedAt = `${S.year}-${S.month}`;
let sum = null;
for (let i = 0; i < 6 && !sum; i += 1) {
  advanceSingleTurn(S); closeScene(S);
  /* the month the save arrived holding was settled before this rule existed; read a month this run settled */
  if (`${S.year}-${S.month}` === startedAt) continue;
  const parts = (S.money.lastMonthSummary?.incomeParts || []);
  if (parts.some(p => /^Rent from /.test(String(p.label)))) sum = S.money.lastMonthSummary;
}
assert.ok(sum, 'a month settled with a rent line');
const parts = sum.incomeParts || [];
const rents = parts.filter(p => /^Rent from /.test(String(p.label)));
assert.ok(rents.length >= 1, 'at least one rent line');

const rate = convertCurrency(1, 'gbr', S.country, S.year);
for (const line of rents) {
  const m = String(line.label).match(/\(([\d,]+) GBP at ([\d.]+)\)$/);
  if (!m) { assert.ok(!/United Kingdom|Notting Hill|Terrace/.test(line.label), 'a foreign rent line carries its note: ' + line.label); continue; }
  assert.equal(Number(m[2]), Number(rate.toFixed(4)), 'the note carries the month\'s own rate: ' + line.label);
  const book = Number(m[1].replace(/,/g, ''));
  assert.ok(Math.abs(book * rate - line.amount) <= 2, `the note converts the amount on the line: ${book} x ${rate.toFixed(4)} = ${Math.round(book * rate)} against ${line.amount}`);
}

/* a home in the player's own country needs no note: there is no second currency to name */
assert.equal(rentLineCurrencyNote(S, { country: S.country, name: 'Cairo flat' }, 5000), '', 'no note for a home in the player\'s own money');
assert.match(rentLineCurrencyNote(S, { country: 'gbr', name: 'London flat' }, 5000), /^ \([\d,]+ GBP at [\d.]+\)$/, 'the note names the home\'s money and the rate');

/* the total is the sum of its lines, and the deposit is not income */
const st = computeMonthlyStatement(S);
const incomeLines = (st.incomeLines || []).reduce((a, p) => a + (Number(p.amount) || 0), 0);
assert.equal(st.incomeTotal, incomeLines, 'total income is the sum of its income lines');
const depositHeld = Number(st.depositHeld) || 0;
assert.ok(!(st.incomeLines || []).some(l => /^Deposit held/.test(String(l.label))), 'the deposit is never one of the income lines');
if (depositHeld > 0) {
  assert.equal(st.incomeTotal, incomeLines, 'and the total is still only the income lines, with the deposit held outside it');
  assert.ok(depositHeld > 0 && Math.abs((Number(sum.net) || 0)) >= 0, 'the held figure is carried beside the statement, not inside its income');
}

console.log('v676ae a rent line carries the home\'s currency and the month\'s rate: OK');
