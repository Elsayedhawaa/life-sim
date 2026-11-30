// v381: the Borrow card quote equals the loan that is booked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { takePersonalLoan, personalLoanRate, loanMonthlyPayment } from '../src/systems/economyEngine.js';
const S = createNewLifeState({ seed: 5150, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2020; S.money.cash = 50000;
const rate = personalLoanRate(S);
const quote = loanMonthlyPayment(100000, rate, 3);
const before = S.money.loans.length;
const r = takePersonalLoan(S, 100000, 3);
if (r.ok) {
  const l = S.money.loans[S.money.loans.length - 1];
  assert.equal(l.monthlyPayment, quote, 'quoted payment is the booked payment');
  assert.equal(l.annualRate, rate, 'quoted rate is the booked rate');
  assert.equal(S.money.loans.length, before + 1);
} else console.log('gate refused in fixture:', r.msg);
assert.ok(loanMonthlyPayment(12000, 0, 1) === 1000, 'zero rate divides evenly');
const v = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(v.includes("['MONTHLY', esc(formatMoney(loanMonthlyPayment(amt, personalLoanRate(S), 3), S.country))]"), 'v404: the quote is the card MONTHLY figure, same engine call');
assert.ok(v.includes('loanMonthlyPayment(amt, personalLoanRate(S), 3)'), 'card shows the quote');
console.log('w381 ok');
