/* Weak9-C banking (2026-12-21). Audit findings fixed here:
   - Card APR was flat by score and era (catalogue figure for every
     applicant in every year); now priced in cardsOnOffer — the one
     list the apply screen quotes and openCreditCard books — by lender
     score and policy-rate era, floored over the best certificate.
   - Card approval ignored debt relief, collections, arrears and the
     catalogue reqIncome, and limits aggregated without a ceiling.
   - Certificate terms priced in two buckets (1-2y at cd1Yr, 3-10y at
     cd3Yr), handing long locks the short rate on inverted curves.
   - Personal-loan rate was flat by score; the loan-offer event quoted
     a second formula instead of the booked rate.
   - A missed loan month accrued no interest, only the late fee.
   - Card minimum was a flat 5% (catalogue minPaymentPct unread) and
     could sit under monthly interest; fee/minimum floors were flat
     10/25 in every currency and era.
   - Clearing a card paid +8 score every time, farmable in a loop.
   - Foreign-card spending converted at mid-rate with no fee; a loan
     converted on a country move kept the origin country's cheap rate;
     certificates broke at par on a move.
   - Approval/headroom/affordability read foreign loan payments and
     balances unconverted against local ceilings. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { cardsOnOffer, pricedCardApr } = await import('../src/data/cardEra.js');
const { V1_CREDIT_CARDS } = await import('../src/data/megaFinanceAndMarkets.js');
const { openCreditCard, payCreditCard } = await import('../src/systems/completeLifeSystems.js');
const EE = await import('../src/systems/economyEngine.js');
const { convertCurrency, eraDepositRates } = await import('../src/data/economy.js');

const mk = (country, year, score = 700) => {
  const S = createNewLifeState({ country, seed: 7, birthYear: year - 30 });
  ensureExtendedState(S); S.year = year; S.month = 6; S.player.age = 30;
  S.money.creditScore = score; S.money.bankruptUntilYear = 0; S.money.creditBlocked = false;
  return S;
};
const employed = (S, gross) => { S.career.employed = true; S.career.job = { monthlyGross: gross, salaryLocal: gross, track: 'finance', title: 'Analyst', employer: 'Bank' }; return S; };

/* --- Card APR: score and era move it, catalogue untouched --- */
{
  const aprAt = score => cardsOnOffer(mk('egy', 2025, score), V1_CREDIT_CARDS).find(c => c.id === 'cib_classic').apr;
  assert.ok(aprAt(580) > aprAt(700) && aprAt(700) > aprAt(850), `score prices APR: ${aprAt(580)} > ${aprAt(700)} > ${aprAt(850)}`);
  assert.equal(V1_CREDIT_CARDS.egy.find(c => c.id === 'cib_classic').apr, 0.38, 'catalogue row never mutated');
  const usa1981 = cardsOnOffer(mk('usa', 1981), V1_CREDIT_CARDS)[0].apr;
  const usa2012 = cardsOnOffer(mk('usa', 2012), V1_CREDIT_CARDS)[0].apr;
  assert.ok(usa1981 > usa2012 + 0.1, `era prices APR: 1981 ${usa1981} over 2012 ${usa2012}`);
  /* Floored over the best certificate the country can pay. */
  for (const [c, y] of [['egy', 2024], ['egy', 2025], ['tur', 2024], ['bra', 2015], ['ind', 1980]]) {
    const S = mk(c, y, 850);
    const dep = eraDepositRates(c, y);
    const floor = Math.max(dep.cd1Yr, dep.cd3Yr) * 1.4 + 0.02;
    for (const spec of cardsOnOffer(S, V1_CREDIT_CARDS)) {
      assert.ok(spec.apr >= Math.min(0.65, floor) - 1e-9, `${c} ${y} ${spec.id} APR ${spec.apr} over cert floor ${floor}`);
    }
  }
  assert.equal(pricedCardApr({ country: 'usa', year: 9999 }, V1_CREDIT_CARDS.usa[0]), V1_CREDIT_CARDS.usa[0].apr, 'no applicant, no pricing');
}

/* --- Quote equals booked; approval gates; aggregate ceiling --- */
{
  const S = employed(mk('usa', 2025, 760), 9000);
  S.money.cash = 20000; S.money.savings = 0;
  const quoted = cardsOnOffer(S, V1_CREDIT_CARDS).find(c => c.id === 'citi_double') || cardsOnOffer(S, V1_CREDIT_CARDS)[0];
  const r = openCreditCard(S, quoted.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.creditCards[0].apr, quoted.apr, 'booked APR is the quoted APR');
  assert.equal(S.creditCards[0].minPaymentPct, quoted.minPaymentPct, 'minimum share travels with the record');

  const broke = employed(mk('usa', 2025, 760), 9000); broke.money.bankruptUntilYear = 2030;
  assert.equal(openCreditCard(broke, quoted.id).ok, false, 'no card inside debt relief');
  const coll = employed(mk('usa', 2025, 760), 9000);
  coll.money.loans = [{ id: 'l1', label: 'Old loan', balance: 100, monthlyPayment: 10, annualRate: 0.1, remainingMonths: 12, country: 'usa', missedMonths: 3, inCollections: true }];
  assert.equal(openCreditCard(coll, quoted.id).ok, false, 'no card with a loan in collections');
  const noIncome = mk('usa', 2025, 760); noIncome.money.cash = 100; noIncome.money.savings = 0;
  noIncome.career.employed = false; noIncome.career.job = null;
  const denied = openCreditCard(noIncome, quoted.id);
  assert.equal(denied.ok, false, 'no income, no card');
  assert.match(denied.msg, /needs .* a year of income/, denied.msg);

  /* Opening every card cannot multiply one income into many limits. */
  const S2 = employed(mk('egy', 2025, 850), 30000);
  S2.money.cash = 50000; S2.money.savings = 0;
  for (const spec of cardsOnOffer(S2, V1_CREDIT_CARDS)) openCreditCard(S2, spec.id);
  const totalLimit = S2.creditCards.reduce((n, c) => n + c.limit, 0);
  assert.ok(S2.creditCards.length >= 1, 'at least one card opened');
  assert.ok(totalLimit <= Math.max(30000 * 6, 25000) + 1, `aggregate limit ${totalLimit} inside the wallet ceiling`);
}

/* --- Certificate curve: every term priced, no free long lock --- */
{
  const egy = mk('egy', 2024);
  const terms = [1, 2, 3, 5, 10].map(t => EE.bankEffectiveCdRate(egy, t));
  for (let i = 1; i < terms.length; i++) assert.ok(terms[i] < terms[i - 1], `inverted Egypt curve falls by term: ${terms.join('/')}`);
  const usa = mk('usa', 2025);
  const uTerms = [1, 2, 3, 5, 10].map(t => EE.bankEffectiveCdRate(usa, t));
  for (let i = 1; i < uTerms.length; i++) assert.ok(uTerms[i] > uTerms[i - 1], `rising USA curve rises by term: ${uTerms.join('/')}`);
  for (const S of [egy, usa, mk('tur', 2024), mk('ind', 2015)]) {
    for (const t of [1, 2, 3, 5, 10]) {
      assert.ok(EE.bestBankCdRate(S) >= EE.bankEffectiveCdRate(S, t) - 1e-9, 'best rate covers every term sold');
    }
    assert.ok(EE.personalLoanRate(S) >= EE.bestBankCdRate(S) + 0.015 - 1e-9, 'personal loan floors over best certificate');
  }
  const lo = EE.personalLoanRate(mk('usa', 2025, 580));
  const hi = EE.personalLoanRate(mk('usa', 2025, 850));
  assert.ok(lo > hi, `personal rate priced by score: ${lo} over ${hi}`);
}

/* --- Missed loan month accrues interest plus fee, one ledger --- */
{
  const S = mk('usa', 2025); S.money.cash = -100000; S.money.savings = 0;
  S.career.employed = false; S.career.job = null; S.money.parentalAllowanceActive = false;
  S.money.loans = [{ id: 'l1', label: 'Test loan', balance: 120000, monthlyPayment: 10000, annualRate: 0.12, remainingMonths: 12, country: 'usa', missedMonths: 0 }];
  EE.settleHouseholdMonth(S);
  const loan = S.money.loans.find(l => l.id === 'l1');
  assert.ok(loan, 'loan still on the books');
  /* interest 1,200 + fee max($10 floor, 5% of 10,000 = 500) */
  assert.equal(loan.balance, 120000 + 1200 + 500, 'missed month capitalises interest and fee');
  assert.ok(S.ledger.some(e => /Interest on Test loan/.test(e.label)), 'interest is a ledger line');
  assert.ok(S.ledger.some(e => /Late fee on Test loan/.test(e.label)), 'fee is a ledger line');
}

/* --- Card minimum covers interest; fee floors priced by era --- */
{
  const S = mk('usa', 2025); S.money.cash = 1000000; S.money.savings = 0;
  S.creditCards = [{ id: 'cc1', catalogId: 'x', name: 'Test Card', tier: 'classic', limit: 100000, balance: 10000, apr: 0.36, minPaymentPct: 0.02, cashbackRate: 0, country: 'usa', missedMonths: 0, openedYear: 2024, lastLimitReviewYear: 2025 }];
  EE.settleHouseholdMonth(S);
  const cc = S.creditCards[0];
  /* interest 300 added, minimum max(2% , interest + 1%) = 403 paid */
  assert.equal(cc.balance, 10000 + 300 - 403, `minimum amortises: balance ${cc.balance}`);
  assert.ok(EE.feeFloorLocal(mk('jpn', 2025), 'jpn', 25) > 1000, 'Tokyo fee floor is not 25 yen');
  assert.ok(EE.feeFloorLocal(mk('egy', 1970), 'egy', 25) <= 1, '1965-era Cairo floor is not 25 EGP');
}

/* --- Score gain from clearing a card: once a month, not a farm --- */
{
  const S = employed(mk('usa', 2025, 600), 9000); S.money.cash = 100000;
  S.creditCards = [{ id: 'cc1', catalogId: 'x', name: 'Test Card', tier: 'classic', limit: 100000, balance: 100, apr: 0.2, minPaymentPct: 0.02, cashbackRate: 0, country: 'usa', missedMonths: 0 }];
  payCreditCard(S, 'cc1', true);
  assert.equal(S.money.creditScore, 603, 'one payoff, +3');
  S.creditCards[0].balance = 100;
  payCreditCard(S, 'cc1', true);
  assert.equal(S.money.creditScore, 603, 'second payoff same month pays nothing');
}

/* --- Foreign card fee; move repricing and break penalty --- */
{
  const S = mk('egy', 2025); S.money.cash = 1000000;
  const card = { id: 'cc1', catalogId: 'x', name: 'US Card', tier: 'classic', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'usa', missedMonths: 0 };
  S.creditCards = [card];
  const r = EE.purchase(S, 49200, 'A purchase', 'card', { card });
  assert.equal(r.ok, true, r.msg);
  const amtCard = Math.round(convertCurrency(49200, 'egy', 'usa', 2025));
  assert.equal(card.balance, amtCard + Math.round(amtCard * 0.015), 'foreign fee rides on the balance');
  assert.ok(S.ledger.some(e => /Foreign transaction fee/.test(e.label)), 'fee named in the ledger');

  const M = mk('usa', 2025, 700); M.money.cash = 10000; M.money.savings = 0;
  M.money.loans = [{ id: 'l1', label: 'Cheap loan', balance: 10000, monthlyPayment: 300, annualRate: 0.05, remainingMonths: 36, country: 'usa', missedMonths: 0 }];
  M.money.certificates = [{ id: 'cd1', bankName: 'Bank', principal: 10000, annualRate: 0.04, openedYear: 2025, openedMonth: 6, maturityYear: 2030, maturityMonth: 6, country: 'usa' }];
  EE.convertFinancesOnCountryMove(M, 'usa', 'egy');
  const loan = M.money.loans[0];
  assert.equal(loan.country, 'egy');
  assert.ok(loan.annualRate > 0.05, `loan repriced to destination rate ${loan.annualRate}`);
  assert.equal(M.money.certificates.length, 0, 'certificate broken on move');
  const savingsNoPenalty = Math.round(convertCurrency(10000, 'usa', 'egy', 2025));
  assert.ok(M.money.savings < savingsNoPenalty, `break penalty taken: savings ${M.money.savings} under par ${savingsNoPenalty}`);
  assert.ok(M.ledger.some(e => /early-break penalty/.test(e.label)), 'penalty named in the ledger');
}

/* --- Foreign debt read converted in approval and headroom --- */
{
  const S = employed(mk('egy', 2025, 760), 100000);
  S.money.loans = [{ id: 'l1', label: 'USD loan', balance: 10000, monthlyPayment: 500, annualRate: 0.08, remainingMonths: 24, country: 'usa', missedMonths: 0 }];
  const a = EE.bankLoanApproval(S, { monthlyLocal: 1000, amountLocal: 10000 });
  assert.equal(a.alreadyLocal, Math.round(convertCurrency(500, 'usa', 'egy', 2025)), 'payment converted, not relabelled');
  const headroom = EE.personalLoanHeadroomLocal(S);
  assert.equal(headroom, Math.max(0, EE.personalLoanCeilingLocal(S) - Math.round(convertCurrency(10000, 'usa', 'egy', 2025))), 'headroom reads converted balance');
}

console.log('weak9-c banking ok');
