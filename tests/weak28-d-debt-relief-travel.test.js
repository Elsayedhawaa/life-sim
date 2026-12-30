/* Weak28 slice D: personal debt relief + travel disruption.
   Before (base weak27 4a994eda): one generic relief door cleared
   negative cash free in every country/era, loans/cards/assets
   untouched, no fee/eligibility/asset sale/income order/job bar/
   repeat/recent-debt guard; Egypt/Gulf got a UK-style clean slate.
   Travel: no delay compensation, refund-vs-voucher, care, or
   travel insurance beyond card perk text. All figures modelled. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const dr = await import('../src/systems/debtReliefTravel.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = 6; S.country = country;
  S.money.cash = opts.cash ?? 0; S.money.savings = opts.savings ?? 0; S.pacing = 'monthly';
  return S;
};
const ukDebtor = () => {
  const S = mk('gbr', { cash: -2000, savings: 5000 });
  S.career.job = { monthlyGross: 3000 }; S.career.employed = true;
  S.money.loans = [
    { id: 'l1', label: 'Personal loan', balance: 60000, monthlyPayment: 900, annualRate: .15, remainingMonths: 84, country: 'gbr', missedMonths: 3 },
    { id: 'l2', label: 'Recent loan', balance: 5000, monthlyPayment: 100, annualRate: .15, remainingMonths: 60, country: 'gbr', missedMonths: 0, takenAbs: S.year * 12 + S.month - 2 },
    { id: 'l3', label: 'Student loan', balance: 9000, monthlyPayment: 0, annualRate: .06, remainingMonths: 60, country: 'gbr', narrativeKind: 'student' }];
  S.creditCards = [{ id: 'c1', name: 'Card', balance: 3000, limit: 5000, country: 'gbr', openedYear: 2020, openedMonth: 1 }];
  S.cars = [{ id: 'car1', name: 'Old hatch', valueLocal: 4000, country: 'gbr' }];
  return S;
};

/* 1. UK bankruptcy: eligibility, fee quote=charge, asset sale,
      recent/student debt excluded, income order, discharge, bars. */
{
  const S = ukDebtor();
  const inv = dr.debtInventory(S);
  assert.equal(inv.includedLocal, 65000);
  assert.equal(inv.recentLocal, 5000);
  const q = dr.debtReliefQuote(S, 'bankruptcy');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.feeLocal, 1098);
  assert.equal(q.assetSaleLocal, 6570); /* savings over exempt + car at 85% */
  assert.equal(q.monthlyLocal, 683); /* 50% of spare income */
  assert.equal(q.totalDueLocal, 24588);
  assert.equal(q.dischargedLocal, 65000 - 6570 - 24588);
  assert.match(q.words, /5,000 GBP borrowed in the last 6 months is NOT included/);
  assert.match(q.words, /barred from company-director and regulated finance roles/);
  const cashBefore = S.money.cash;
  const r = dr.applyDebtRelief(S, 'bankruptcy');
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.chargedLocal, q.feeLocal, 'quote is the charge');
  assert.equal(S.money.cash, cashBefore - q.feeLocal + 2000, 'fee out, included overdraft cleared, exact');
  assert.equal(S.money.savings, 1830, 'exempt savings kept');
  assert.equal(S.cars.length, 0, 'car sold');
  assert.deepEqual(S.money.loans.map(l => l.label), ['Recent loan', 'Student loan']);
  assert.equal(S.creditCards[0].balance, 0);
  assert.equal(S.money.bankruptUntilYear, 2031);
  assert.equal(S.money.creditScore, 410);
  assert.match(dr.debtReliefJobBar(S), /Barred from company-director/);
  assert.equal(dr.applyDebtRelief(S, 'arrangement').ok, false, 'no second route while one runs');
  /* Income order pays exact and discharges at term. */
  S.money.cash = 100000;
  let paid = 0;
  for (let i = 0; i < 40 && S.debtRelief.active; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    paid += dr.tickDebtReliefMonth(S)?.paid || 0;
  }
  assert.equal(paid, q.totalDueLocal, 'income order settles exact');
  assert.equal(S.debtRelief.active, null);
  assert.equal(S.debtRelief.history[0].status, 'discharged');
  assert.ok(S.journal.some(j => /discharged \(modelled\)/.test(j.text)));
  /* Repeat wait bites. */
  S.money.cash = -20000;
  assert.match(dr.debtReliefQuote(S, 'bankruptcy').words, /repeat wait is 6 years/);
}

/* 2. DRO: low debt/assets/income only, era gate, no payments. */
{
  const S = mk('gbr', { cash: -3000 });
  S.career.job = null;
  const q = dr.debtReliefQuote(S, 'dro');
  assert.equal(q.words, 'Debt relief order, low-debt (modelled): 3,000 GBP of unsecured debt is included. Fee 137 GBP (modelled), charged exactly as quoted. No payments: after 12 months (modelled) the included debt is discharged. Credit record carries it about 6 years, no new credit until 2032 (modelled).');
  const r = dr.applyDebtRelief(S, 'dro');
  assert.equal(S.money.cash, -137, 'fee stands, overdraft included');
  for (let i = 0; i < 13; i++) { S.month++; if (S.month > 12) { S.month = 1; S.year++; } dr.tickDebtReliefMonth(S); }
  assert.equal(S.debtRelief.history[0].status, 'discharged');
  const rich = ukDebtor();
  assert.match(dr.debtReliefQuote(rich, 'dro').words, /above the modelled low-debt cap/);
  const assetRich = mk('gbr', { cash: -3000, savings: 20000 }); assetRich.career.job = null;
  assert.match(dr.debtReliefQuote(assetRich, 'dro').words, /above the modelled low-asset cap/);
  const old = mk('gbr', { cash: -3000, year: 2000 }); old.career.job = null;
  assert.match(dr.debtReliefQuote(old, 'dro').words, /does not exist here in 2000/);
  const ivaOld = ukDebtor(); ivaOld.year = 1980;
  assert.match(dr.debtReliefQuote(ivaOld, 'arrangement').words, /does not exist here in 1980/);
}

/* 3. Egypt/Gulf honest thin: no clean slate, DMP freezes interest
      and repays in full; Gulf formal route is recent only. */
{
  const S = mk('egy', { cash: -50000 });
  S.career.job = { monthlyGross: 20000 };
  assert.match(dr.debtReliefQuote(S, 'bankruptcy').words, /Egypt has no personal bankruptcy discharge/);
  assert.equal(dr.debtReliefQuote(S, 'dro').ok, false);
  const q = dr.debtReliefQuote(S, 'dmp');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.dischargedLocal, 0);
  const r = dr.applyDebtRelief(S, 'dmp');
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, -q.feeLocal, 'fee exact, overdraft folded into plan');
  const loan = S.money.loans.find(l => l.purpose === 'debt_management_plan');
  assert.equal(loan.balance, 50000);
  assert.equal(loan.annualRate, 0, 'interest frozen');
  assert.equal(loan.monthlyPayment, q.monthlyLocal);
  loan.balance = 0;
  assert.equal(dr.tickDebtReliefMonth(S).completed, true);
  const gulfOld = mk('uae', { cash: -50000, year: 2010 });
  assert.match(dr.debtReliefQuote(gulfOld, 'bankruptcy').words, /does not exist here in 2010/);
  assert.match(dr.debtReliefQuote(gulfOld, 'bankruptcy').words, /thin and recent/);
  const india = mk('ind', { cash: -50000 });
  assert.match(dr.debtReliefQuote(india, 'bankruptcy').words, /no working personal insolvency discharge/);
}

/* 4. Arrangement keeps assets, pays % of spare, rest discharged;
      assets covering debt block bankruptcy (no keep-and-drop). */
{
  const S = ukDebtor();
  const q = dr.debtReliefQuote(S, 'arrangement');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.assetSaleLocal, 0);
  assert.equal(q.monthlyLocal, 683);
  assert.equal(q.totalDueLocal, 40980);
  assert.equal(q.dischargedLocal, 65000 - 40980);
  const covered = mk('gbr', { cash: -2000, savings: 50000 });
  assert.match(dr.debtReliefQuote(covered, 'bankruptcy').words, /sellable assets cover the debt/);
  const broke = mk('gbr', { cash: -20000 });
  broke.career.job = null;
  assert.match(dr.debtReliefQuote(broke, 'dmp').words, /spare income/);
}

/* 5. Flight disruption: EU bands/era, extraordinary, USA honest,
      refund vs voucher exact, care/hotel, Canada era. */
{
  const S = mk('deu', { cash: 1000 });
  const q = dr.flightDisruptionQuote(S, { distanceKm: 2000, delayHours: 4, fareLocal: 300 });
  assert.equal(q.compensationLocal, 400);
  assert.equal(q.careLocal, 24);
  assert.equal(dr.flightDisruptionQuote(S, { distanceKm: 800, delayHours: 3 }).compensationLocal, 250);
  assert.equal(dr.flightDisruptionQuote(S, { distanceKm: 6000, delayHours: 3 }).compensationLocal, 600);
  assert.equal(dr.flightDisruptionQuote(S, { distanceKm: 2000, delayHours: 2 }).compensationLocal, 0);
  assert.equal(dr.flightDisruptionQuote(S, { distanceKm: 2000, delayHours: 9, extraordinary: true }).compensationLocal, 0);
  const r = dr.settleFlightDisruption(S, { distanceKm: 2000, cancelled: true, fareLocal: 300, overnight: true }, 'voucher');
  assert.equal(r.msg, 'Flight disruption settled (modelled): 400 EUR compensation, 360 EUR travel voucher instead of the 300 EUR refund, airline care worth about 145 EUR. 400 EUR landed in cash.');
  assert.equal(S.money.cash, 1400);
  assert.equal(S.travelProtection.creditLocal, 360);
  const r2 = dr.settleFlightDisruption(S, { distanceKm: 800, cancelled: true, fareLocal: 200 }, 'refund');
  assert.equal(r2.cashLocal, 450);
  assert.equal(S.money.cash, 1850);
  const usa = mk('usa', { cash: 0 });
  assert.match(dr.flightDisruptionQuote(usa, { delayHours: 5, fareLocal: 300 }).words, /no fixed delay compensation/);
  assert.equal(dr.flightDisruptionQuote(usa, { cancelled: true, fareLocal: 300 }).refundLocal, 300);
  const old = mk('deu', { cash: 0, year: 1995 });
  assert.match(dr.flightDisruptionQuote(old, { delayHours: 5 }).words, /No fixed EU compensation right yet in 1995/);
  const egy = mk('egy', { cash: 0 });
  assert.match(dr.flightDisruptionQuote(egy, { delayHours: 9, overnight: true }).words, /no fixed delay-compensation right/);
  assert.ok(dr.flightDisruptionQuote(egy, { delayHours: 9, overnight: true }).careLocal > 0, 'hotel care still owed');
  const canOld = mk('can', { cash: 0, year: 2010 });
  assert.match(dr.flightDisruptionQuote(canOld, { delayHours: 9 }).words, /starts around 2019/);
}

/* 6. Travel insurance: premium quote=charge, caps/excess exact,
      one claim per kind, expiry, age loading. */
{
  const S = mk('gbr', { cash: 10000, age: 65 });
  const q = dr.travelInsuranceQuote(S, { tripCostLocal: 2000, tier: 'standard' });
  assert.equal(q.premiumLocal, 192);
  const before = S.money.cash;
  const r = dr.buyTravelInsurance(S, { tripCostLocal: 2000, tier: 'standard' });
  assert.equal(before - S.money.cash, q.premiumLocal, 'quote is the charge');
  const c = dr.claimTravelInsurance(S, 'baggage', 5000);
  assert.equal(c.msg, 'Travel insurance baggage claim (modelled): loss 5,000 GBP, cap 9,150 GBP, excess 137 GBP, paid 4,863 GBP exactly.');
  assert.equal(S.money.cash, before - 192 + 4863);
  assert.equal(dr.claimTravelInsurance(S, 'baggage', 100).ok, false, 'no double claim');
  assert.equal(dr.claimTravelInsurance(S, 'cancel', 99999).payoutLocal, 2000 - 137, 'cancel cap is trip cost');
  const young = mk('gbr', { cash: 10000, age: 30 });
  assert.ok(dr.travelInsuranceQuote(young, { tripCostLocal: 2000 }).premiumLocal < q.premiumLocal, 'age loading');
  const noPolicy = mk('gbr', { cash: 100 });
  assert.equal(dr.claimTravelInsurance(noPolicy, 'medical', 100).ok, false);
}

/* 7. Finance panel renders routes, rights and insurance. */
{
  const S = ukDebtor();
  const text = strip(views.renderFinanceTabHtml(S, {}));
  assert.match(text, /Debt relief & travel protection/);
  assert.match(text, /Bankruptcy \(modelled\)/);
  assert.match(text, /EU\/UK-style fixed compensation \(modelled\)/);
  assert.match(text, /Travel insurance, standard \(modelled\)/);
  const egy = mk('egy', { cash: -50000 });
  egy.career.job = { monthlyGross: 20000 };
  assert.match(strip(views.renderFinanceTabHtml(egy, {})), /Egypt has no personal bankruptcy discharge/);
}
console.log('PASS weak28-d-debt-relief-travel');
