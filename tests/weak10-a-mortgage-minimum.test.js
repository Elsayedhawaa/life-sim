/* Weak10-A mortgage / manual minimum (2026-12-22). Residual from
   Weak9-C: "mortgage rate and manual pay-minimum still flat in views".
   Audit findings fixed here:
   - The mortgage rate was the flat era base (policy + 2 points, plus a
     plan add-on) for every borrower: a 560 score and an 850 score were
     quoted and charged the same 6.5% in the USA in 2025, in three
     separately written copies of the formula (views, compound booking,
     catalogue booking) plus a fourth for construction loans.
     mortgageRateFor (worldEvents) is now the one owner, priced by
     era, country, plan add-on and the score the lender reads, and
     every quote and booking reads it. Approval already gated score,
     collections, arrears, debt relief and affordability; it now reads
     the monthly payment at the priced rate.
   - The manual Pay-minimum button and payCreditCard charged a flat
     10% of the balance with a flat 10-unit floor in every currency
     and era (10 yen in Tokyo), two to three times the minimum the
     settlement then charged again the same month, ignoring the
     card's own minPaymentPct and the interest-plus-1% rule. The
     missed-payment warning read a third formula (flat 5%).
     cardMinimumDue (economyEngine) is now the one owner for the
     settlement, the button, the manual charge and the warning; a
     minimum quoted before settlement equals the minimum a settled
     clone of the month charges, and never sits under the month's
     interest. Cash short of the minimum is named a part payment,
     not "the minimum". */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { mortgageRateFor, eraLoanRates, monthlyMortgagePayment, getMarketState } = await import('../src/systems/worldEvents.js');
const EE = await import('../src/systems/economyEngine.js');
const { buyCompoundOrDistrictUnit, payCreditCard } = await import('../src/systems/completeLifeSystems.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const { PAYMENT_PLANS, COMPOUNDS_BY_COUNTRY, PROPERTY_UNITS, compoundOnMarket, paymentPlanOnMarket } = await import('../src/data/megaRealEstate.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const { formatMoney } = await import('../src/data/countries.js');

const mk = (country, year, score = 700) => {
  const S = createNewLifeState({ country, seed: 7, birthYear: year - 30 });
  ensureExtendedState(S); S.year = year; S.month = 6; S.player.age = 30;
  S.money.creditScore = score; S.money.bankruptUntilYear = 0; S.money.creditBlocked = false;
  return S;
};
const employed = (S, gross) => { S.career.employed = true; S.career.job = { monthlyGross: gross, salaryLocal: gross, track: 'finance', title: 'Analyst', employer: 'Bank' }; return S; };

/* --- Mortgage rate: score, era, country and plan all price it --- */
{
  const at = score => mortgageRateFor(mk('usa', 2025, score), 'usa');
  assert.equal(at(700), eraLoanRates('usa', 2025).mortgageRate, '700 is the pivot: the era base, unchanged');
  assert.ok(at(560) > at(700) && at(700) > at(850), `score prices the mortgage: ${at(560)} > ${at(700)} > ${at(850)}`);
  assert.equal(at(560), 0.079, '560 pays 1.4 points over the 6.5% base');
  assert.equal(at(850), 0.05, '850 pays 1.5 points under it (the clamp)');
  assert.ok(monthlyMortgagePayment(300000, 30, at(560)) > monthlyMortgagePayment(300000, 30, at(850)),
    'the priced rate moves the monthly payment, not only the label');
  assert.ok(mortgageRateFor(mk('usa', 1981), 'usa') > mortgageRateFor(mk('usa', 2025), 'usa') + 0.1,
    'era prices it: 1981 America over 2025');
  assert.ok(mortgageRateFor(mk('egy', 2025), 'egy') > mortgageRateFor(mk('usa', 2025), 'usa') + 0.1,
    'country prices it: Egypt over the USA in the same year');
  const fha = PAYMENT_PLANS.find(p => p.id === 'usa_fha_30');
  assert.equal(mortgageRateFor(mk('usa', 2025), 'usa', fha), 0.0715, 'the FHA plan add-on rides on the priced rate');
  assert.equal(mortgageRateFor(null, 'usa'), eraLoanRates('usa', 2026).mortgageRate, 'no applicant, the era base');
  /* The market panel prints this borrower's rate, not the flat base. */
  assert.equal(getMarketState(mk('usa', 2025, 560), 'usa').mortgageRate, at(560),
    'panel rate is the rate this player would be charged');
}

/* --- Quote equals charge: catalogue mortgage, settled on a clone --- */
{
  const item = getHousingFor('usa', 2025).find(h => !h.offPlanAvailable);
  assert.ok(item, 'a catalogue home with a bank mortgage exists');
  for (const score of [560, 850]) {
    const S = employed(mk('usa', 2025, score), 100000);
    S.money.cash = 10000000; S.money.savings = 0;
    const quoted = mortgageRateFor(S, 'usa');
    const clone = structuredClone(S);
    const r = EE.buyProperty(clone, item.id, 'usa', true, true);
    assert.equal(r.ok, true, r.msg);
    assert.equal(r.prop.bankLoan.annualRate, quoted, `score ${score}: booked rate is the quoted rate`);
    assert.equal(r.prop.bankLoan.creditAtApproval, score, 'the bank record keeps the score it priced');
    assert.equal(r.prop.nativeInstallmentRemaining, r.prop.nativeMonthlyInstallment * r.prop.monthsLeft,
      'instalments total the monthly payment over the term');
  }
  /* Approval gates bite at the priced payment: score, collections. */
  const lowScore = employed(mk('usa', 2025, 559), 100000);
  lowScore.money.cash = 10000000;
  const refused = EE.buyProperty(lowScore, item.id, 'usa', true, true);
  assert.equal(refused.ok, false, 'a 559 score gets no mortgage');
  assert.match(refused.msg, /credit score 559 is under 560/, refused.msg);
  assert.equal(lowScore.housing.properties.length, 0, 'nothing was bought');
  assert.equal(lowScore.money.cash, 10000000, 'nothing was charged');
  const coll = employed(mk('usa', 2025, 760), 100000);
  coll.money.cash = 10000000;
  coll.money.loans = [{ id: 'l1', label: 'Old loan', balance: 100, monthlyPayment: 10, annualRate: 0.1, remainingMonths: 12, country: 'usa', missedMonths: 3, inCollections: true }];
  assert.equal(EE.buyProperty(coll, item.id, 'usa', true, true).ok, false, 'no mortgage with a loan in collections');
}

/* --- Quote equals charge: compound bank-mortgage plan --- */
{
  const plan = PAYMENT_PLANS.find(p => p.id === 'mortgage_bank');
  assert.ok(paymentPlanOnMarket(plan, 'usa', 2025), 'the bank-mortgage plan is on the USA market');
  const dev = (COMPOUNDS_BY_COUNTRY.usa || []).find(c => compoundOnMarket(c, 'usa', 2025));
  const unit = PROPERTY_UNITS.find(u => !u.countries || u.countries.includes('usa'));
  assert.ok(dev && unit, 'a USA development and unit exist');
  const S = employed(mk('usa', 2025, 580), 1000000);
  S.money.cash = 100000000; S.money.savings = 0;
  const quoted = mortgageRateFor(S, 'usa', plan);
  const clone = structuredClone(S);
  const r = buyCompoundOrDistrictUnit(clone, { country: 'usa', devId: dev.id, unitId: unit.id, planId: plan.id });
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.prop.bankLoan.annualRate, quoted, 'compound booking charges the quoted priced rate');
  assert.ok(quoted > eraLoanRates('usa', 2025).mortgageRate, 'a 580 borrower pays over the era base');
}

/* --- Manual minimum is the engine minimum, never under interest --- */
{
  for (const [balance, apr, pct, due] of [[10000, 0.36, 0.02, 403], [10000, 0.60, 0.02, 605],
                                          [100000, 0.24, 0.05, 5100], [500, 0.36, 0.02, 20]]) {
    const S = mk('usa', 2025); S.money.cash = 1000000; S.money.savings = 0;
    const cc = { id: 'cc1', catalogId: 'x', name: 'Test Card', tier: 'classic', limit: 1000000,
      balance, apr, minPaymentPct: pct, cashbackRate: 0, country: 'usa', missedMonths: 0,
      openedYear: 2024, lastLimitReviewYear: 2025 };
    S.creditCards = [cc];
    const interest = Math.round(balance * apr / 12);
    assert.equal(EE.cardMinimumDue(S, cc), due, `minimum on ${balance} at ${apr} is ${due}`);
    assert.ok(due > interest, `minimum ${due} covers the month's interest ${interest}`);
    /* Settled clone: the month charges exactly the quoted minimum. */
    const clone = structuredClone(S);
    EE.settleHouseholdMonth(clone);
    assert.equal(balance + interest - clone.creditCards[0].balance, due,
      'settlement charges the quoted minimum to the unit');
    /* Manual charge: cash and balance both move by the quoted figure. */
    const cash0 = S.money.cash;
    const r = payCreditCard(S, 'cc1', false);
    assert.equal(r.ok, true, r.msg);
    assert.equal(cash0 - S.money.cash, due, 'manual payment takes the quoted minimum');
    assert.equal(cc.balance, balance - due, 'manual payment reduces the balance by the minimum');
    assert.match(r.msg, new RegExp(`Paid the minimum on Test Card: ${formatMoney(due, 'usa').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), r.msg);
  }
  /* The floor is priced in the card's money: not 10 yen in Tokyo. */
  const jpn = mk('jpn', 2025);
  assert.ok(EE.cardMinimumDue(jpn, { balance: 1000, apr: 0.2, minPaymentPct: 0.02, country: 'jpn' }) > 100,
    'Tokyo minimum floor is priced in yen, not a flat 10');
  /* The button quotes the owner figure. */
  const S = mk('usa', 2025); S.money.cash = 100000;
  S.creditCards = [{ id: 'cc1', catalogId: 'x', name: 'Test Card', tier: 'classic', limit: 100000,
    balance: 10000, apr: 0.36, minPaymentPct: 0.02, cashbackRate: 0, country: 'usa', missedMonths: 0 }];
  const html = renderFinanceTabHtml(S, { finSub: 'cards' });
  assert.ok(html.includes(`Pay minimum (${formatMoney(403, 'usa')})`),
    'Pay-minimum button quotes the engine minimum, not a flat 10%');
  /* Cash short of the minimum is a part payment, named as one. */
  S.money.cash = 100;
  const part = payCreditCard(S, 'cc1', false);
  assert.equal(part.ok, true, part.msg);
  assert.match(part.msg, /under the .* minimum/, part.msg);
  assert.equal(S.creditCards[0].balance, 9900, 'the part payment still reduces the balance');
}

console.log('weak10-a mortgage/minimum ok');
