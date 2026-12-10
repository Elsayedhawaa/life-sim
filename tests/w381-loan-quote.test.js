// v381: the Borrow card quote equals the loan that is booked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { takePersonalLoan, personalLoanRate, loanMonthlyPayment, personalLoanCeilingLocal } from '../src/systems/economyEngine.js';
const S = createNewLifeState({ seed: 5150, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2020; S.money.cash = 50000;
const rate = personalLoanRate(S);
const quote = loanMonthlyPayment(80000, rate, 3);
const before = S.money.loans.length;
/* 80,000, not 100,000: this fixture booked a loan above the ceiling the engine now enforces
   (80,300 in Egypt in 2020), and this test is about the quote, not about whether an
   unaffordable loan is allowed. The ceiling itself is pinned in the assertion below. */
assert.equal(personalLoanCeilingLocal(S), 80300, 'Egypt 2020: 18x that era\'s rent basket is 80,300, so a change to the basket cannot quietly move what a player could borrow in 1998');
const r = takePersonalLoan(S, 80000, 3);
assert.ok(r.ok, `loan booking succeeds in the fixture${r.ok ? '' : ': ' + r.msg}`);
const l = S.money.loans[S.money.loans.length - 1];
assert.equal(l.monthlyPayment, quote, 'quoted payment is the booked payment');
assert.equal(l.annualRate, rate, 'quoted rate is the booked rate');
assert.equal(S.money.loans.length, before + 1);
assert.ok(loanMonthlyPayment(12000, 0, 1) === 1000, 'zero rate divides evenly');
const v = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(v.includes("['MONTHLY', esc(formatMoney(loanMonthlyPayment(amt, personalLoanRate(S), 3), S.country))]"), 'v404: the quote is the card MONTHLY figure, same engine call');
assert.ok(v.includes('loanMonthlyPayment(amt, personalLoanRate(S), 3)'), 'card shows the quote');
console.log('w381 ok');
