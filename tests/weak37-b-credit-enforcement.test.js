/* Weak37 slice B: consumer credit file & enforcement.
   Before (base weak36 bddfc361): "credit report", "bailiff",
   "enforcement agent", "attachment of earnings", "breathing space",
   "debt advice", "hire purchase", "guarantor loan", "logbook loan",
   "doorstep loan", "buy now pay later", "direct debit" and
   "returned payment" in ZERO files under src/. The score moved with
   no visible record, collections garnished with no ladder, and
   BNPL misses left no file entry. Now one owner
   (creditEnforcement) beside collectionsDebt / debtReliefTravel /
   weak29-D credit products / redress: visible file with retention
   and dispute, breathing-space freeze, attachment capped with the
   protected floor exact and no double recovery, agent stage fees
   once, controlled goods, vulnerability pause, hire purchase with
   protected fraction, guarantor pays exact, logbook/doorstep caps
   and honest locks, BNPL reporting era, direct-debit guarantee and
   bounded returned fee. All modelled, 18 countries, old saves heal.
   Run: node tests/weak37-b-credit-enforcement.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const CE = await import('../src/systems/creditEnforcement.js');
const EE = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const mk = (country = 'gbr', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = 6; S.country = country;
  S.money.cash = opts.cash ?? 0; S.money.savings = opts.savings ?? 0;
  S.money.creditScore = opts.score ?? 750; S.money.bankruptUntilYear = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  if (opts.income != null) { S.career.employed = true; S.career.job = { monthlyGross: opts.income, salaryLocal: opts.income, track: 'finance', title: 'Analyst', employer: 'Bank' }; }
  return S;
};
const collectionsLoan = (over = {}) => ({ id: 'l1', label: 'Old loan', balance: 6000,
  monthlyPayment: 500, annualRate: 0, remainingMonths: 12, country: 'gbr',
  missedMonths: 1, inCollections: true, collectionsMonths: 1, ...over });

/* 1. The file is visible, named, era-gated, with retention. */
{
  const S = mk('gbr', { cash: 5000, income: 3000 });
  S.creditCards = [{ id: 'c1', name: 'Card One', balance: 2000, limit: 4000, country: 'gbr', apr: 0.24, missedMonths: 0 }];
  const rep = CE.creditFileReport(S);
  assert.equal(rep.ok, true);
  assert.equal(rep.utilisation.pct, 50);
  assert.ok(rep.words.includes('Card use: 2,000 GBP of 4,000 GBP of limit, 50% (modelled; lenders read high use against you).'), rep.words);
  assert.ok(rep.words.includes('Defaults and judgments stay about 6 years and 6 years here, insolvency about 6 years, then fall off'), rep.words);
  const old = mk('gbr', { year: 1965, income: 300 });
  assert.equal(CE.creditFileReport(old).ok, false);
  assert.ok(CE.creditFileReport(old).words.includes('There is no credit file to read in United Kingdom in 1965 (modelled; credit reference agencies (modelled) starts around 1970).'), CE.creditFileReport(old).words);
  assert.equal(CE.recordCreditEntry(old, { kind: 'missed', label: 'X', scoreDelta: -12, refId: 'x' }), null,
    'no file before the bureau era, so nothing is recorded');
  const fra = mk('fra', { income: 3000 });
  assert.ok(CE.creditFileReport(fra).words.includes('This file records incidents only, not good payments (modelled).'), CE.creditFileReport(fra).words);
  /* Entry expiry by country retention. */
  CE.recordCreditEntry(S, { kind: 'default', label: 'Old default', amountLocal: 900, country: 'gbr', scoreDelta: -30, refId: 'gone' });
  assert.equal(CE.creditFileReport(S).entries.length, 1);
  S.year += 6; S.month = 7;
  assert.equal(CE.creditFileReport(S).entries.length, 0, 'default falls off after 6 years in gbr');
  assert.equal(CE.creditFileReport(S).expired, 1);
}

/* 2. Score moves are explained by named entries from the settlement. */
{
  const S = mk('gbr', { cash: 0 });
  S.money.loans = [{ id: 'l9', label: 'Bank loan', balance: 2400, monthlyPayment: 200, annualRate: 0, remainingMonths: 12, country: 'gbr', missedMonths: 0 }];
  const scoreBefore = S.money.creditScore;
  EE.settleHouseholdMonth(S);
  assert.equal(S.money.loans[0].missedMonths, 1);
  const e = S.creditFile.entries.find(x => x.refId === 'l9');
  assert.ok(e, 'missed loan payment wrote a file entry');
  assert.equal(e.scoreDelta, -12);
  assert.ok(CE.creditFileReport(S).words.includes('Bank loan payment missed'), CE.creditFileReport(S).words);
  assert.ok(S.money.creditScore < scoreBefore, 'score fell with the named entry');
}

/* 3. Dispute: wrong entry removed with points back, true entry stands. */
{
  const S = mk('gbr', { cash: 1000, income: 3000 });
  CE.recordCreditEntry(S, { kind: 'default', label: 'Ghost loan default', amountLocal: 999, country: 'gbr', scoreDelta: -30, refId: 'ghost' });
  S.money.creditScore = 720;
  const e = S.creditFile.entries[0];
  assert.equal(CE.disputeCreditEntry(S, e.id).ok, true);
  S.month = 7; CE.tickCreditEnforcementMonth(S);
  assert.equal(e.status, 'removed');
  assert.equal(S.money.creditScore, 750, 'exact points returned');
  S.money.loans = [{ id: 'l9', label: 'Real loan', balance: 2000, monthlyPayment: 100, annualRate: 0, remainingMonths: 20, country: 'gbr', missedMonths: 1 }];
  CE.recordCreditEntry(S, { kind: 'missed', label: 'Real loan payment missed', amountLocal: 2000, country: 'gbr', scoreDelta: -12, refId: 'l9' });
  const e2 = S.creditFile.entries.find(x => x.refId === 'l9');
  CE.disputeCreditEntry(S, e2.id);
  S.month = 8; CE.tickCreditEnforcementMonth(S);
  assert.equal(e2.status, 'standing', 'a true entry stands after dispute');
  assert.equal(S.creditFile.disputes.at(-1).status, 'upheld');
  assert.equal(CE.addNoticeOfCorrection(S, e2.id, 'I was in hospital that month.').ok, true);
  assert.ok(CE.creditFileReport(S).words.includes('your note stands beside it: "I was in hospital that month."'), CE.creditFileReport(S).words);
}

/* 4. Debt advice opens breathing space; the freeze is real in the
      settlement, once per period, and honest where it does not exist. */
{
  const S = mk('gbr', { cash: 5000, income: 3000 });
  S.money.loans = [collectionsLoan({ balance: 3000, monthlyPayment: 150, collectionsMonths: 2 })];
  assert.equal(CE.breathingQuote(S).ok, false, 'advice first');
  assert.ok(CE.breathingQuote(S).words.includes('opens through a debt adviser (modelled)'), CE.breathingQuote(S).words);
  assert.equal(CE.takeDebtAdvice(S).ok, true);
  const q = CE.breathingQuote(S);
  assert.equal(q.ok, true, q.words);
  assert.ok(q.words.includes('2 months where interest, late fees and enforcement on your consumer debts are frozen (modelled)'), q.words);
  assert.equal(CE.startBreathingSpace(S).ok, true);
  EE.settleHouseholdMonth(S);
  assert.equal(S.money.loans[0].balance, 3000, 'frozen: no payment, no fee');
  assert.equal(S.money.loans[0].collectionsMonths, 2, 'enforcement clock frozen');
  assert.equal(S.money.lastMonthSummary.debt, 0, 'no debt payment in the frozen month');
  S.month = 8;
  assert.equal(CE.breathingActive(S), false);
  EE.settleHouseholdMonth(S);
  assert.equal(S.money.loans[0].balance, 2850, 'payments resume where they left off, no stage fee in a paid month');
  assert.equal(CE.breathingQuote(S).ok, false, 'once per 12 months');
  const egy = mk('egy', { cash: 0, income: 3000 });
  egy.money.loans = [{ id: 'l1', label: 'Loan', balance: 1000, monthlyPayment: 50, annualRate: 0, remainingMonths: 20, country: 'egy', missedMonths: 1 }];
  assert.ok(CE.breathingQuote(egy).words.includes('There is no breathing-space pause in Egypt in this model'), CE.breathingQuote(egy).words);
  const gbr2020 = mk('gbr', { year: 2020, income: 3000 });
  assert.ok(CE.breathingQuote(gbr2020).words.includes('does not exist here in 2020 (modelled; from about 2021)'), CE.breathingQuote(gbr2020).words);
}

/* 5. Attachment of earnings: cap and protected floor exact, replaces
      the garnish, never both. */
{
  const S = mk('gbr', { cash: 0, income: 3000 });
  S.money.loans = [collectionsLoan()];
  const q = CE.attachmentQuote(S, 'l1');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.deductionLocal, 472, '20% of net pay 2,361, under the 500 due');
  assert.equal(q.floorLocal, 1240);
  assert.ok(q.words.includes('The floor is never touched, and in a month the deduction lands, collectors take no cash garnish beside it.'), q.words);
  assert.equal(CE.agreeAttachment(S, 'l1').ok, true);
  EE.settleHouseholdMonth(S);
  assert.equal(S.money.loans[0].balance, 6000 - 472, 'exact quoted deduction charged');
  assert.equal(S.money.lastMonthSummary.debt, 472, 'one recovery route only');
  assert.equal(S.money.loans[0].missedMonths, 0, 'paying by attachment is not a miss');
  const poor = mk('gbr', { cash: 0, income: 1200 });
  poor.money.loans = [collectionsLoan()];
  assert.equal(CE.attachmentQuote(poor, 'l1').deductionLocal, 0, 'protected floor kept whole');
  assert.ok(CE.attachmentQuote(poor, 'l1').words.includes('does not clear the protected floor'), CE.attachmentQuote(poor, 'l1').words);
}

/* 6. Enforcement ladder: stage fees once, controlled goods, sale
      exact, vulnerability pause, paid month stops the ladder. */
{
  const S = mk('gbr', { cash: 0 });
  S.money.loans = [collectionsLoan()];
  S.inventory = [{ id: 'i1', name: 'Gold watch', valueLocal: 3000 }, { id: 'i2', name: 'Old kettle', valueLocal: 20 }];
  const q = CE.enforcementQuote(S, 'l1');
  assert.ok(q.words.includes('Stage reached: compliance stage by the enforcement agent (bailiff), fee 73 GBP owed beside the frozen balance, once per stage.'), q.words);
  CE.tickCreditEnforcementMonth(S);
  assert.equal(S.money.loans[0].balance, 6000, 'collections balance stays frozen');
  assert.equal(S.money.loans[0].enforcementFeesLocal, 73, 'compliance fee exact, beside the balance');
  CE.tickCreditEnforcementMonth(S);
  assert.equal(S.money.loans[0].enforcementFeesLocal, 73, 'stage fee lands once, never twice');
  S.money.loans[0].collectionsMonths = 4;
  CE.tickCreditEnforcementMonth(S);
  assert.equal(S.money.loans[0].enforcementFeesLocal, 302, 'visit fee 229 exact');
  assert.deepEqual(S.money.loans[0].controlledGoods.map(g => g.name), ['Gold watch'],
    'basics under the exempt value are never listed');
  S.money.loans[0].collectionsMonths = 7;
  CE.tickCreditEnforcementMonth(S);
  assert.equal(S.money.loans[0].balance, 6000 - (2100 - 412), 'sale fee, then auction proceeds pay fees first, exact');
  assert.equal(S.money.loans[0].enforcementFeesLocal, 0, 'fees paid from proceeds');
  assert.deepEqual(S.inventory.map(i => i.name), ['Old kettle']);
  const vuln = mk('gbr', { cash: 0 });
  vuln.disabilityBenefit = { active: true, monthsPaid: 3 };
  vuln.money.loans = [collectionsLoan({ collectionsMonths: 5, missedMonths: 2 })];
  assert.ok(CE.enforcementQuote(vuln, 'l1').words.includes('Enforcement is paused: disability benefit stands (modelled).'), CE.enforcementQuote(vuln, 'l1').words);
  CE.tickCreditEnforcementMonth(vuln);
  assert.equal(vuln.money.loans[0].balance, 6000, 'vulnerability pause: no stage fees');
  const paid = mk('gbr', { cash: 0 });
  paid.money.loans = [collectionsLoan({ missedMonths: 0 })];
  CE.tickCreditEnforcementMonth(paid);
  assert.equal(paid.money.loans[0].balance, 6000, 'a month paid on the plan stops the ladder');
}

/* 7. Hire purchase: ownership until final payment, repossession
      before the protected fraction, court order past it. */
{
  const S = mk('gbr', { cash: 5000, income: 3000 });
  const q = CE.hirePurchaseQuote(S, { label: 'Sofa', priceLocal: 2000, months: 24 });
  assert.equal(q.ok, true, q.words);
  assert.equal(q.depositLocal, 200);
  assert.equal(q.monthlyLocal, 86);
  assert.equal(q.totalLocal, 2264);
  assert.ok(q.words.includes('The seller owns Sofa until the final payment: you cannot sell or pawn it.'), q.words);
  const scoreBefore = S.money.creditScore;
  const r = CE.startHirePurchase(S, { label: 'Sofa', priceLocal: 2000, months: 24 });
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, 4800, 'deposit charged exact');
  assert.equal(S.money.creditScore, scoreBefore - 5, 'hard search cost named and charged');
  assert.equal(S.inventory[0].hpPlanId, r.loan.id, 'item stands flagged as the seller\'s');
  assert.equal(EE.pawnQuote(S, S.inventory[0].id).ok, false, 'hire-purchase item cannot be pawned');
  S.money.cash = 0; S.career.employed = false; S.career.job = null;
  EE.settleHouseholdMonth(S);
  S.month = 7; EE.settleHouseholdMonth(S);
  assert.equal(S.inventory.length, 0, 'repossessed after 2 misses before the protected fraction');
  assert.equal(S.money.loans[0].inCollections, true, 'shortfall stays owed in collections');
  const prot = mk('gbr', { cash: 5000, income: 3000 });
  const pr = CE.startHirePurchase(prot, { label: 'Sofa', priceLocal: 2000, depositLocal: 1000, months: 12 });
  assert.equal(pr.ok, true, pr.msg);
  prot.money.cash = 0; prot.career.employed = false; prot.career.job = null;
  EE.settleHouseholdMonth(prot);
  prot.month = 7; EE.settleHouseholdMonth(prot);
  assert.equal(prot.inventory.length, 1, 'past the protected fraction the item stays');
  assert.equal(prot.money.loans[0].hpCourtOrder, true, 'court order instead of repossession');
}

/* 8. Guarantor loan: kin signs for the player, pays exact after
      2 misses, relationship cost, recovery claim back. */
{
  const S = mk('gbr', { cash: 0, income: 1500, score: 520 });
  const kin = CE.guarantorCandidates(S);
  assert.ok(kin.length >= 1, 'a kin guarantor with income stands');
  const gq = CE.guarantorLoanQuote(S, kin[0].person.id, 3000, 24);
  assert.equal(gq.ok, true, gq.words);
  assert.ok(gq.words.includes('miss 2 payments and Liam pays the exact balance left at once'), gq.words);
  const gr = CE.takeGuarantorLoan(S, kin[0].person.id, 3000, 24);
  assert.equal(gr.ok, true, gr.msg);
  assert.equal(S.money.cash, 3000, 'principal received exact');
  const savingsBefore = kin[0].person.career.savingsLocal;
  const affectionBefore = kin[0].person.rel.affection;
  S.money.cash = 0; S.career.employed = false; S.career.job = null;
  EE.settleHouseholdMonth(S);
  S.month = 7; EE.settleHouseholdMonth(S);
  assert.equal(S.money.loans.length, 0, 'guarantor loan ended by the call');
  assert.equal(savingsBefore - kin[0].person.career.savingsLocal, 3350,
    'guarantor paid the exact balance left (3,336 plus 2 returned fees of 7)');
  assert.ok(kin[0].person.rel.affection < affectionBefore, 'relationship took the hit');
  assert.ok((S.money.familyMoney?.loans || []).some(l => l.kind === 'recovery'),
    'what the guarantor paid is owed back over 24 months');
  assert.ok(S.creditFile.entries.some(e => e.kind === 'default'), 'default stands on the file');
}

/* 9. Logbook / doorstep: caps, total-cost cap, honest locks,
      anti-printer (borrow-to-clear loses every round). */
{
  const S = mk('gbr', { cash: 0, income: 3000 });
  S.cars = [{ id: 'car1', name: 'Test Car', valueLocal: 8000, country: 'gbr' }];
  const lq = CE.logbookLoanQuote(S, 'car1', 2000, 12);
  assert.equal(lq.ok, true, lq.words);
  assert.ok(lq.totalLocal <= 4000, 'total repayable capped at twice borrowed');
  assert.ok(lq.words.includes('miss 2 payments and the car is taken and auctioned, shortfall still owed, surplus returned.'), lq.words);
  const egy = mk('egy', { cash: 0, income: 3000 });
  egy.cars = [{ id: 'car1', name: 'Test Car', valueLocal: 8000, country: 'egy' }];
  assert.ok(CE.logbookLoanQuote(egy, 'car1', 2000, 12).words.includes('Logbook loans do not exist in Egypt in this model'), CE.logbookLoanQuote(egy, 'car1', 2000, 12).words);
  assert.ok(CE.doorstepLoanQuote(egy, 1000, 12).words.includes('Doorstep lending does not exist in Egypt in this model'), CE.doorstepLoanQuote(egy, 1000, 12).words);
  const d = mk('gbr', { cash: 0, income: 3000 });
  const dq = CE.doorstepLoanQuote(d, 1000, 12);
  assert.equal(dq.ok, true, dq.words);
  assert.equal(dq.totalLocal, 1620);
  assert.equal(CE.takeDoorstepLoan(d, 1000, 12).ok, true);
  assert.equal(d.money.cash, 1000);
  assert.ok(CE.doorstepLoanQuote(d, 1000, 12).words.includes('One at a time (modelled): high-cost loans never stack.'), CE.doorstepLoanQuote(d, 1000, 12).words);
  d.money.cash = 0; /* spent clearing another debt */
  assert.ok(d.money.loans[0].balance > 1000, 'borrow-to-clear loop loses: owed more than was borrowed');
  const usa = mk('usa', { cash: 0, income: 3000 });
  usa.cars = [{ id: 'car1', name: 'Test Car', valueLocal: 8000, country: 'usa' }];
  assert.equal(CE.logbookLoanQuote(usa, 'car1', 2000, 12).totalLocal, 4000,
    'even at a 300% cap the total never passes twice borrowed');
}

/* 10. BNPL reporting era and direct debit guarantee / returned fee. */
{
  for (const [year, entries] of [[2020, 0], [2025, 1]]) {
    const S = mk('gbr', { cash: 0, year });
    S.bnplPlans = [{ id: 'b1', label: 'Klarna plan', monthlyPay: 100, monthsLeft: 3, balanceRemaining: 300, country: 'gbr', missedMonths: 0 }];
    EE.settleHouseholdMonth(S);
    assert.equal(S.creditFile.entries.length, entries, `BNPL miss file entry in ${year}`);
    assert.equal(S.bnplPlans[0].balanceRemaining, 310, 'late fee lands in both eras');
  }
  assert.ok(CE.bnplReportingQuote(mk('gbr', { year: 2020 })).words.includes('not reported to a credit file here in 2020 (modelled; reporting starts around 2022)'), CE.bnplReportingQuote(mk('gbr', { year: 2020 })).words);
  const S = mk('gbr', { cash: 5000, income: 3000 });
  S.money.loans = [{ id: 'l1', label: 'Bank loan', balance: 2400, monthlyPayment: 200, annualRate: 0, remainingMonths: 12, country: 'gbr', missedMonths: 0 }];
  const ddq = CE.directDebitQuote(S, 'l1');
  assert.equal(ddq.returnedFeeLocal, 8);
  assert.ok(ddq.words.includes('The guarantee refunds any amount taken above the scheduled payment, exact, on claim.'), ddq.words);
  assert.equal(CE.setDirectDebit(S, 'l1', true).ok, true);
  EE.settleHouseholdMonth(S);
  assert.deepEqual(S.money.loans[0].lastDdTaken.amountLocal, 200);
  assert.equal(CE.claimDirectDebitGuarantee(S, 'l1').ok, false, 'exact take, nothing to refund');
  S.money.loans[0].lastDdTaken = { abs: 1, amountLocal: 260, scheduledLocal: 200 };
  const cashBefore = S.money.cash;
  const claim = CE.claimDirectDebitGuarantee(S, 'l1');
  assert.equal(claim.refundedLocal, 60, 'excess refunded exact');
  assert.equal(S.money.cash - cashBefore, 60);
  const ret = mk('gbr', { cash: 0 });
  ret.money.loans = [{ id: 'l1', label: 'Bank loan', balance: 2400, monthlyPayment: 200, annualRate: 0, remainingMonths: 12, country: 'gbr', missedMonths: 0, directDebit: true }];
  EE.settleHouseholdMonth(ret);
  assert.equal(ret.money.loans[0].balance, 2408, 'returned payment fee bounded at the modelled cap');
  assert.ok(ret.ledger.some(e => e.label === 'Returned payment fee on Bank loan (miss 1, modelled cap)'),
    'returned fee named on its own ledger line');
}

/* 11. Old saves heal once; all 18 countries render the panel. */
{
  const S = mk('usa', { cash: 0 });
  delete S.creditFile;
  S.money.loans = [{ id: 'l1', label: 'Old collections', balance: 5000, monthlyPayment: 100, annualRate: 0, remainingMonths: 50, country: 'usa', missedMonths: 3, inCollections: true }];
  S.money.bankruptUntilYear = 2027;
  assert.deepEqual(CE.creditFileReport(S).entries.map(e => e.label),
    ['Old collections sent to collections', 'Debt-relief order standing']);
  assert.equal(CE.creditFileReport(S).entries.length, 2, 'seeded once, never twice');
  S.creditFile = { entries: 'junk' };
  assert.equal(CE.ensureCreditFile(S).entries.length, 2, 'malformed file heals from real state');
  for (const c of COUNTRY_IDS) {
    const T = mk(c, { cash: 5000, income: 3000 });
    T.money.loans = [{ id: 'l1', label: 'Old loan', balance: 3000, monthlyPayment: 150, annualRate: 0, remainingMonths: 20, country: c, missedMonths: 1, inCollections: true, collectionsMonths: 2 }];
    const html = strip(views.renderFinanceTabHtml(T, { finSub: 'cashflow' }));
    assert.ok(html.includes('Credit file, debt advice & enforcement'), `${c} panel renders`);
    assert.ok(CE.creditFileReport(T).words.includes('(modelled)'), `${c} figures labelled modelled`);
    assert.ok(CE.breathingQuote(T).words.length > 40, `${c} breathing quote or honest lock`);
    assert.ok(CE.logbookLoanQuote(T, null, 1000, 12).words.length > 40, `${c} logbook quote or honest lock`);
    assert.ok(CE.doorstepLoanQuote(T, 1000, 12).words.length > 40, `${c} doorstep quote or honest lock`);
  }
}
console.log('weak37-b credit enforcement: all assertions passed');
