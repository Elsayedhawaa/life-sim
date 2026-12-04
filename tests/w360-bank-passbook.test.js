import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderBankPassbookHeaderHtml, renderFinanceTabHtml } from '../src/ui/views.js';

/* W360 — The Passbook: the Bank & Debt subtab opens as a leather passbook
   whose ledger prints only figures the save actually holds (cash, savings,
   certificates, loans) and the movements it actually recorded. No account
   number is printed because the game has none, and the pages below the cover
   keep the same account rows and actions. */
const mk = () => {
  const s = createNewLifeState({ seed: 77, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40;
  s.player.fullName = 'Youssef Hawaa';
  s.city = 'Alexandria';
  s.money.bankName = 'Commercial International Bank';
  s.money.cash = 132500;
  s.money.savings = 48000;
  s.money.savingsDepositsTotal = 60000;
  s.money.savingsWithdrawalsTotal = 12000;
  s.money.savingsInterestTotal = 1475;
  s.money.certificates = [{ id: 'cd_1', bankName: s.money.bankName, principal: 40000, annualRate: 0.196, maturityYear: 2031, maturityMonth: 4, country: 'egy' }];
  s.money.loans = [{ id: 'loan_1', label: 'Small unsecured personal loan', balance: 18600, monthlyPayment: 620, annualRate: 0.18, remainingMonths: 30, country: 'egy', missedMonths: 0 }];
  return s;
};

{
  const html = renderBankPassbookHeaderHtml(mk());
  assert.match(html, /Commercial International Bank/);
  assert.match(html, /Youssef Hawaa/);
  assert.match(html, /Passbook/);
  assert.ok(!/Account\s*(No|Number)|IBAN/i.test(html), 'passbook must not invent an account number');
}

{
  const html = renderBankPassbookHeaderHtml(mk());
  assert.match(html, /Cash in hand/);
  assert.doesNotMatch(html, /Savings account/, 'the savings balance prints on the savings card, not the passbook');
  assert.match(html, /Bank certificates \(1\)/);
  assert.doesNotMatch(html, /Loans outstanding/, 'the loan figure prints under Loans, not the passbook');
  const numbers = (html.match(/132,500|48,000|40,000|18,600/g) || []);
  assert.ok(numbers.length >= 2, 'ledger should print the cash and certificate amounts, got: ' + numbers.join(','));
}

{
  const html = renderBankPassbookHeaderHtml(mk());
  assert.match(html, /Deposits/);
  assert.match(html, /Interest earned/);
  assert.match(html, /Withdrawals/);
  assert.match(html, /60,000/);
  assert.match(html, /1,475/);
  assert.match(html, /12,000/);
}

{
  const s = mk();
  s.money.savings = 0;
  s.money.savingsDepositsTotal = 0;
  s.money.savingsWithdrawalsTotal = 0;
  s.money.savingsInterestTotal = 0;
  const html = renderBankPassbookHeaderHtml(s);
  assert.match(html, /No movements posted yet/);
  assert.ok(!/Interest earned/.test(html), 'no interest line when none was recorded');
}

{
  const s = mk();
  const html = renderFinanceTabHtml(s, { finSub: 'banks' });
  const cover = html.indexOf('pbk-book');
  const deposits = html.indexOf('Deposits &amp; Certificates');
  assert.ok(cover >= 0 && deposits > cover, 'passbook cover should sit above the deposits card');
  assert.ok(!/Commercial International Bank — Deposits/.test(html), 'bank name should not be repeated in the card heading');
  assert.match(html, /data-action="bank-deposit"/, 'deposit action must survive the frame');
  assert.match(html, /data-action="bank-withdraw"/, 'withdraw action must survive the frame');
  assert.match(html, /data-action="buy-cd"/, 'certificate action must survive the frame');
}
