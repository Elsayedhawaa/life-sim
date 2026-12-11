// Debt spiral root causes, played headless before the fix: a maxed card
// missed every month grew 10,000 -> 75,445 in 24 months (late fee was 5%
// of the whole balance monthly, the one-time limit cut reset the miss
// counter and after that no end state existed); new cards/BNPL/loans were
// approved while bankrupt, in collections or below zero; a foreign card
// was paid and charged 1:1 against household cash; the Pay-minimum button
// quoted 10% while settlement took 5%; converted debts were given a
// payment that could not amortise them; and a cleared score could not
// climb back to the lending line. Each case below pins one of those.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { settleHouseholdMonth, purchase, takePersonalLoan, personalLoanHeadroomLocal, cardMinimumDue, cardInterestDue, newCreditBlock } from '../src/systems/economyEngine.js';
import { openCreditCard, payCreditCard } from '../src/systems/completeLifeSystems.js';
import { cardsOnOffer } from '../src/data/cardEra.js';
import { V1_CREDIT_CARDS } from '../src/data/megaFinanceAndMarkets.js';

const base = (c = 'usa') => { const s = createNewLifeState({ country: c, seed: 7 }); ensureExtendedState(s); s.year = 2026; s.player.age = 32; s.housing.mode = 'parents'; return s; };

/* 1. Insolvent card: fee capped, freeze at 3, charge-off at 6, then the
      balance is frozen in collections instead of compounding. */
{
  const s = base(); s.money.cash = -5000; s.money.savings = 0; s.money.creditScore = 700;
  s.creditCards = [{ id: 'cc1', name: 'Test Card', limit: 10000, balance: 10000, apr: 0.38, country: 'usa', missedMonths: 0 }];
  for (let i = 0; i < 6; i++) { s.month = i + 1; s.money.cash = -5000; settleHouseholdMonth(s); }
  const cc = s.creditCards[0];
  assert.equal(cc.closed, true, 'card closes at six missed minimums');
  assert.equal(cc.balance, 0);
  const coll = s.money.loans.find(l => l.inCollections);
  assert.ok(coll, 'charged-off balance lands in collections');
  assert.ok(coll.balance > 10000 && coll.balance < 14000, `six months of interest+fee bite but do not spiral: owed ${coll.balance}`);
  const owed = coll.balance;
  for (let i = 0; i < 12; i++) { s.month = (i % 12) + 1; s.money.cash = -5000; settleHouseholdMonth(s); }
  assert.equal(coll.balance, owed, 'collections balance stays frozen while unpaid');
  assert.ok(coll.missedMonths >= 12, 'unpaid collections months are counted');
  assert.equal(purchase(s, 100, 'TV', 'card', { card: cc }).ok, false, 'closed card cannot be spent on');
}
/* 2. Legacy runaway save (missed counter already past six) ends on the
      next missed month instead of compounding for ever. */
{
  const s = base(); s.money.cash = -5000; s.money.savings = 0;
  s.creditCards = [{ id: 'cc1', name: 'Old Card', limit: 5000, balance: 40000, apr: 0.44, country: 'usa', missedMonths: 21, limitCutApplied: true }];
  settleHouseholdMonth(s);
  assert.equal(s.creditCards[0].closed, true);
  assert.ok(s.money.loans.some(l => l.inCollections && l.balance >= 40000));
}
/* 3. Minimum always covers interest plus principal, even at penalty APR,
      and paying only the minimum really does clear the card. */
{
  const cc = { balance: 10000, apr: 0.44 };
  assert.ok(cardMinimumDue(cc) > cardInterestDue(cc), 'minimum beats interest');
  const s = base(); s.money.cash = 1000000;
  s.creditCards = [{ id: 'cc1', name: 'Test', limit: 10000, balance: 10000, apr: 0.38, country: 'usa' }];
  let months = 0;
  while (s.creditCards[0].balance > 0 && months < 240) { s.month = (months % 12) + 1; settleHouseholdMonth(s); months++; }
  assert.equal(s.creditCards[0].balance, 0, `minimum-only clears in ${months} months`);
  assert.ok(months > 60, 'the trap still bites: minimum-only takes years');
}
/* 4. No new credit while bankrupt, in collections, behind, or below zero,
      on any product; credit reopens when the block clears. */
{
  const s = base(); s.money.cash = 100000; s.money.creditScore = 850; s.money.bankruptUntilYear = 2033;
  const offered = cardsOnOffer(s, V1_CREDIT_CARDS)[0];
  assert.equal(openCreditCard(s, offered.id).ok, false, 'no new card during debt relief');
  assert.equal(purchase(s, 1000, 'TV', 'bnpl', { bnpl: { providerName: 'X', markup: 1.1, months: 4 } }).ok, false, 'no BNPL during debt relief');
  s.money.bankruptUntilYear = 0;
  s.money.loans = [{ id: 'l1', label: 'old', balance: 5000, monthlyPayment: 100, annualRate: 0, remainingMonths: 12, country: 'usa', inCollections: true, missedMonths: 0 }];
  assert.equal(takePersonalLoan(s, 5000, 3).ok, false, 'no personal loan while in collections');
  s.money.loans = []; s.money.cash = -100; s.money.savings = 0;
  assert.match(newCreditBlock(s), /below zero/);
  s.money.cash = 100000;
  assert.equal(newCreditBlock(s), null, 'block clears with the cause');
  assert.equal(takePersonalLoan(s, 5000, 3).ok, true, 'lending resumes');
}
/* 5. Foreign card: spending and paying convert, never 1:1, and a manual
      minimum cures missed months and unfreezes. */
{
  const s = base('egy'); s.money.cash = 200000;
  s.creditCards = [{ id: 'cc9', name: 'UK Card', limit: 10000, balance: 1000, apr: 0.24, country: 'gbr', missedMonths: 2, frozen: true }];
  const cashBefore = s.money.cash;
  const r = payCreditCard(s, 'cc9', false);
  assert.equal(r.ok, true, r.msg);
  assert.ok(cashBefore - s.money.cash > 1000, 'minimum on a GBP card costs more than its face number in EGP');
  assert.equal(s.creditCards[0].missedMonths, 0, 'manual minimum cures the misses');
  assert.equal(s.creditCards[0].frozen, false);
  const balBefore = s.creditCards[0].balance;
  assert.equal(purchase(s, 71577, 'TV', 'card', { card: s.creditCards[0] }).ok, true);
  const charged = s.creditCards[0].balance - balBefore;
  assert.ok(charged > 900 && charged < 1100, `71,577 EGP charges about 1,000 GBP, not 71,577: ${charged}`);
  /* headroom counts a foreign loan in household money */
  const s2 = base('egy');
  s2.money.loans = [{ id: 'l9', label: 'GBP loan', balance: 10000, monthlyPayment: 500, country: 'gbr' }];
  assert.equal(personalLoanHeadroomLocal(s2), 0, '10,000 GBP owed eats the whole EGP ceiling');
}
/* 6. A loan payment below the interest no longer grows the balance while
      paying, and the final month settles the whole balance. */
{
  const s = base(); s.money.cash = 1000000;
  s.money.loans = [{ id: 'l1', label: 'mispriced', balance: 10000, monthlyPayment: 10, annualRate: 0.24, remainingMonths: 24, country: 'usa', missedMonths: 0 }];
  settleHouseholdMonth(s);
  assert.ok(s.money.loans[0].balance < 10000, `balance falls while paying: ${s.money.loans[0].balance}`);
  const s2 = base(); s2.money.cash = 1000000;
  s2.money.loans = [{ id: 'l2', label: 'ending', balance: 5000, monthlyPayment: 100, annualRate: 0.18, remainingMonths: 1, country: 'usa', missedMonths: 0 }];
  let guard = 0;
  while (s2.money.loans.length && guard++ < 120) { s2.month = (guard % 12) + 1; settleHouseholdMonth(s2); }
  assert.equal(s2.money.loans.length, 0, `residue past the term is paid down and clears (${guard} months), never grows`);
}
/* 7. Score recovery: clean months below the lending line rebuild it. */
{
  const s = base(); s.money.cash = 50000; s.money.creditScore = 300;
  for (let i = 0; i < 12; i++) { s.month = i + 1; settleHouseholdMonth(s); }
  assert.ok(s.money.creditScore >= 336, `a clean year rebuilds from the floor: ${s.money.creditScore}`);
}
console.log('debt spiral has an end: capped fee, freeze at 3, charge-off at 6, frozen collections, minimum beats interest, one new-credit gate, foreign cards convert, score rebuilds');
