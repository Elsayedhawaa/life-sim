// Weak11-A: collections/debt root cause. One plan per real overdraft
// debt (identity, not label+country), duplicates fold, quote = charge,
// journal once per real event with no cap hiding repeats, and a
// collections debt clears the same way down every path.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const eco = await import('../src/systems/economyEngine.js');
const { collectionsPlanQuote, consolidateOverdraftCollectionsPlans, isOverdraftCollectionsPlan, COURT_PLAN_SEVERE_MONTHS } = await import('../src/systems/collectionsDebt.js');
const { payRecordedDebt } = await import('../src/systems/recordedDebtPayments.js');
const { householdAmount } = await import('../src/systems/recordCountry.js');
const { formatMoney } = await import('../src/data/countries.js');

function adult(country = 'egy', seed = 11) {
  const S = createNewLifeState({ seed, country, birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 36;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.money.loans = []; S.money.savings = 0;
  return S;
}
const lines = (S, part) => (S.journal || []).filter(e => typeof e.text === 'string' && e.text.includes(part));
const plans = S => S.money.loans.filter(l => isOverdraftCollectionsPlan(l) && l.balance > 0);

// 1. Fresh plan: identity stamped, scene quote = charged figures,
//    credit hit once. Topups merge, quote the merged figures, journal
//    every real topup — an old save's exhausted journal caps silence
//    nothing, because repeats are prevented, not capped.
{
  const S = adult();
  S.money.cash = -60000; S.money.creditScore = 700;
  S.journalCaps = { collections_plan: 3, collections_plan_topup: 3, collections_cleared: 3 };
  const scene = eco.buildInsolvencyScene(S);
  const choice = scene.choices.find(c => c.label.startsWith('Collections plan'));
  assert.ok(choice, 'fresh plan offered');
  assert.ok(choice.label.includes(formatMoney(1000, 'egy')), `quote is 60000/60: ${choice.label}`);
  const r1 = eco.applyCollectionsPlan(S);
  assert.equal(r1.monthlyPayment, 1000, 'charged what the card quoted');
  assert.equal(plans(S).length, 1);
  assert.equal(plans(S)[0].purpose, 'overdraft_collections');
  assert.equal(S.money.creditScore, 580);
  assert.equal(lines(S, 'overdraft is now a collections debt').length, 1, 'journalled despite old cap');

  for (let i = 0; i < 4; i++) {
    S.money.cash = -10000;
    const sc = eco.buildInsolvencyScene(S);
    const ch = sc.choices.find(c => c.label.startsWith('Add to your collections plan'));
    assert.ok(ch, `topup ${i} offered as a topup, not a fresh plan: ${sc.choices.map(c => c.label)}`);
    const q = collectionsPlanQuote(S, 10000);
    assert.ok(ch.label.includes(formatMoney(q.monthlyPayment, 'egy')), 'label quotes merged payment');
    assert.ok(ch.label.includes(formatMoney(q.balance, 'egy')), 'label quotes merged balance');
    assert.ok(ch.label.includes('no new credit hit'));
    const r = eco.applyCollectionsPlan(S, { courtOrdered: i === 3 });
    assert.equal(r.merged, true);
    assert.equal(r.monthlyPayment, q.monthlyPayment, 'quote = charge on topup');
    assert.equal(r.balance, q.balance);
  }
  assert.equal(plans(S).length, 1, 'still one plan after 4 topups');
  assert.equal(plans(S)[0].balance, 100000, 'balance is the exact sum, no printer');
  assert.equal(S.money.cash, 0);
  assert.equal(S.money.creditScore, 580, 'credit hit once, not per topup');
  assert.equal(lines(S, 'added to your standing collections plan').length, 4, 'each real topup journalled');
  assert.ok(lines(S, 'court added this overdraft to your standing collections plan').length === 1, 'court topup named as a topup');
}

// 2. Old save: duplicate legacy plans, one in another country's money,
//    beside distinct collections debts. One fold, total preserved at
//    today's rate, distinct debts untouched, no second credit hit.
{
  const S = adult();
  S.money.creditScore = 500;
  S.money.loans = [
    { id: 'p1', label: 'Collections repayment plan', balance: 30000, monthlyPayment: 500, annualRate: 0, remainingMonths: 60, country: 'egy', missedMonths: 0, inCollections: true },
    { id: 'p2', label: 'Collections repayment plan', balance: 20000, monthlyPayment: 334, annualRate: 0, remainingMonths: 60, country: 'egy', missedMonths: 0, inCollections: true },
    { id: 'p3', label: 'Collections repayment plan', balance: 1000, monthlyPayment: 17, annualRate: 0, remainingMonths: 60, country: 'gbr', missedMonths: 0, inCollections: true },
    { id: 'biz', label: 'Business exit shortfall: Shop (closed 2025)', balance: 9000, monthlyPayment: 375, annualRate: 0, remainingMonths: 24, country: 'egy', missedMonths: 0, inCollections: true, purpose: 'business_exit' },
    { id: 'div', label: 'Divorce legal fees', balance: 7000, monthlyPayment: 292, annualRate: 0, remainingMonths: 24, country: 'egy', missedMonths: 0, inCollections: true, purpose: 'divorce_cost' },
  ];
  const expectedStanding = 30000 + 20000 + householdAmount(S, 1000, 'gbr');
  S.money.cash = -5000;
  const r = eco.applyCollectionsPlan(S);
  assert.equal(r.merged, true, 'foreign/duplicate plans are the standing plan, not a fresh one');
  assert.equal(plans(S).length, 1, 'duplicates folded into one');
  assert.equal(plans(S)[0].balance, expectedStanding + 5000, 'total owed preserved + new overdraft exactly');
  assert.equal(plans(S)[0].country, 'egy');
  assert.equal(S.money.creditScore, 500, 'no fresh credit hit for an old debt');
  assert.equal(S.money.loans.find(l => l.id === 'biz').balance, 9000, 'business-exit debt is its own debt');
  assert.equal(S.money.loans.find(l => l.id === 'div').balance, 7000, 'divorce debt is its own debt');
  assert.equal(lines(S, 'combined into one plan').length, 1, 'combination journalled once');
  assert.ok(lines(S, 'The total owed did not change').length === 1);
}

// 3. Settlement folds duplicates before billing: one payment leaves,
//    not one per duplicate, and the combination is said once.
{
  const S = adult();
  S.money.cash = 500000; S.money.creditScore = 600;
  S.money.loans = [1, 2, 3].map(i => ({ id: 'dup' + i, label: 'Collections repayment plan', balance: 6000, monthlyPayment: 100, annualRate: 0, remainingMonths: 60, country: 'egy', missedMonths: 0, inCollections: true }));
  eco.settleHouseholdMonth(S);
  assert.equal(plans(S).length, 1, 'one plan after settlement');
  assert.equal(plans(S)[0].balance, 18000 - plans(S)[0].monthlyPayment, 'billed once, not three times');
  assert.equal(lines(S, 'combined into one plan').length, 1);
  const bal = plans(S)[0].balance;
  S.month = 4; S.money.cash = 500000;
  eco.settleHouseholdMonth(S);
  assert.equal(lines(S, 'combined into one plan').length, 1, 'not re-journalled next month');
  assert.ok(plans(S)[0].balance < bal, 'keeps paying down');
  assert.equal(plans(S)[0].remainingMonths, Math.ceil(plans(S)[0].balance / plans(S)[0].monthlyPayment), 'term left is what the payment buys');
}

// 4. Clear count is driven by debts, not by path or a cap: four
//    collections debts clearing in one settlement say so four times.
{
  const S = adult();
  S.money.cash = 500000; S.money.creditScore = 600;
  S.journalCaps = { collections_cleared: 3 };
  S.money.loans = [1, 2, 3, 4].map(i => ({ id: 'c' + i, label: `Collections debt ${i}`, balance: 100, monthlyPayment: 100, annualRate: 0, remainingMonths: 1, country: 'egy', missedMonths: 0, inCollections: true }));
  eco.settleHouseholdMonth(S);
  assert.equal(S.money.loans.filter(l => l.inCollections).length, 0, 'all four cleared');
  assert.equal(lines(S, 'Cleared collections debt in full').length, 4, 'one line per real debt, past the old cap of 3');
  assert.equal((S.money.repaidLoans || []).length, 4);
}

// 5. A collections debt paid through a collector scene ends the same
//    way: said once, repaid record, +10 — not silent, not double.
{
  const S = adult();
  S.money.cash = 50000; S.money.creditScore = 600;
  S.money.loans = [{ id: 'col1', label: 'Corner loan shop, 20% one-time markup', balance: 4000, monthlyPayment: 4000, annualRate: 0, remainingMonths: 1, country: 'egy', missedMonths: 3, inCollections: true, narrativeKind: 'payday' }];
  const r = payRecordedDebt(S, 'loan', 'col1');
  assert.equal(r.ok, true);
  assert.equal(S.money.loans.length, 0);
  assert.equal(S.money.cash, 46000, 'paid exactly the balance');
  assert.equal(lines(S, 'Cleared collections debt in full: Corner loan shop').length, 1);
  assert.equal(S.money.creditScore, 610, 'same +10 as the settlement path');
  assert.equal((S.money.repaidLoans || []).length, 1);
}

// 6. A genuinely new plan after the old one cleared is a new real
//    event: journalled and credit-hit even with old caps exhausted.
{
  const S = adult();
  S.money.creditScore = 700;
  S.journalCaps = { collections_plan: 3, collections_cleared: 3 };
  S.money.cash = -12000;
  eco.applyCollectionsPlan(S);
  S.money.cash = 50000;
  payRecordedDebt(S, 'loan', plans(S)[0].id);
  assert.equal(plans(S).length, 0);
  const scoreAfterClear = S.money.creditScore;
  S.money.cash = -6000;
  const r = eco.applyCollectionsPlan(S);
  assert.equal(r.merged, false, 'no standing plan, so a fresh one is truthful');
  assert.equal(S.money.creditScore, scoreAfterClear - 120);
  assert.equal(lines(S, 'overdraft is now a collections debt').length, 2, 'both real openings journalled');
}

// 7. BNPL cancellation: the record matches the promise — collections,
//    frozen, no 24% interest quietly growing a "collections loan".
{
  const S = adult();
  S.money.cash = 0; S.money.savings = 0; S.money.creditScore = 600;
  S.bnplPlans = [{ id: 'bnpl1', label: 'Phone split', balanceRemaining: 12000, monthlyPay: 1000, monthsLeft: 12, missedMonths: 2, country: 'egy' }];
  eco.settleHouseholdMonth(S);
  const loan = S.money.loans.find(l => l.label === 'Cancelled BNPL balance: Phone split');
  assert.ok(loan, 'cancelled BNPL became a loan');
  assert.equal(loan.inCollections, true);
  assert.equal(loan.annualRate, 0, 'frozen, as collections promises');
  assert.ok(loan.balance >= 12000, 'balance carried over with its late fee');
  assert.equal(loan.monthlyPayment, Math.ceil(loan.balance / 12));
  assert.equal(S.bnplPlans.length, 0, 'plan itself ended, not duplicated');
  assert.equal(lines(S, 'became a collections loan').length, 1);
}

// 8. Court plan fires at the promised 24 severe months, not 6, and
//    folds into a standing plan instead of opening a second one.
{
  assert.equal(COURT_PLAN_SEVERE_MONTHS, 24);
  const S = adult();
  S.money.creditScore = 700; S.money.bankruptUntilYear = 2020;
  S.money.cash = -60000;
  eco.applyCollectionsPlan(S);
  const score = S.money.creditScore;
  S.money.cash = -1000000; S.money.insolventMonths = 22;
  eco.settleHouseholdMonth(S);
  assert.equal(plans(S).length, 1);
  assert.ok(!plans(S)[0].courtOrdered, 'no court order before 24 severe months');
  const scoreBeforeCourtMonth = S.money.creditScore;
  S.money.cash = -1000000; S.money.insolventMonths = 23;
  eco.settleHouseholdMonth(S);
  assert.equal(plans(S).length, 1, 'court order folds into the standing plan');
  assert.equal(plans(S)[0].courtOrdered, true);
  /* The month itself costs the usual -12 for cash below zero; the
     court topup adds no second -120 plan hit on top of it. */
  assert.equal(S.money.creditScore, scoreBeforeCourtMonth - 12, 'court topup takes no second credit hit');
  assert.equal(lines(S, 'court added this overdraft to your standing collections plan').length, 1);
}

// 9. Quote is pure; consolidation of a single same-country legacy plan
//    stamps identity without moving its figures or journaling.
{
  const S = adult();
  S.money.cash = -5000;
  S.money.loans = [{ id: 'legacy', label: 'Collections repayment plan', balance: 9000, monthlyPayment: 5000, annualRate: 0, remainingMonths: 60, country: 'egy', missedMonths: 0, inCollections: true }];
  const before = JSON.stringify(S.money.loans);
  const journalBefore = (S.journal || []).length;
  collectionsPlanQuote(S, 5000);
  assert.equal(JSON.stringify(S.money.loans), before, 'quote mutates nothing');
  const keeper = consolidateOverdraftCollectionsPlans(S);
  assert.equal(keeper.purpose, 'overdraft_collections');
  assert.equal(keeper.balance, 9000);
  assert.equal(keeper.monthlyPayment, 5000, 'figures untouched');
  assert.equal((S.journal || []).length, journalBefore, 'no journal for a stamp');
}

console.log('weak11-a-collections: one plan per debt, duplicates fold, quote=charge, clear by debt not path — pass');
