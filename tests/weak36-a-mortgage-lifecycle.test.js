/* Weak36 slice A: mortgage lifecycle depth.
   Before (measured on weak35 85d8a362, grep-verified): remortgage,
   product transfer, further advance, overpayment allowance, porting
   and bridging existed in zero files; early repayment of principal
   charged no early-repayment charge. All figures added are
   modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, propertyDebtPrincipalLocal } =
  await import('../src/core/schema.js');
const ml = await import('../src/systems/mortgageLifecycle.js');
const eco = await import('../src/systems/economyEngine.js');
const { formatMoney } = await import('../src/data/countries.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1985, seed: opts.seed ?? 7, familyTier: 'wealthy' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 40; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 200000; S.money.savings = opts.savings ?? 50000;
  S.career.job = { title: 'Manager', monthlyGross: opts.income ?? 8000 };
  S.pacing = 'monthly';
  return S;
};
const mortgageProp = (S, opts = {}) => {
  const country = opts.country || S.country;
  const principal = opts.principal ?? 240000;
  const prop = { id: opts.id || 'h1', name: opts.name || 'Test Flat', country,
    valueInPlayerMoney: opts.value ?? 400000, nativeValue: opts.value ?? 400000,
    installmentRemaining: 0, installmentMarkupShare: 0, monthsLeft: opts.months ?? 180,
    nativeInstallmentRemaining: 0, nativeMonthlyInstallment: 0, missedMonths: opts.missed ?? 0,
    bankLoan: { kind: 'mortgage', lender: opts.lender || 'Bank', annualRate: opts.rate ?? 0.05,
      months: opts.months ?? 180, titleHeld: true,
      product: { type: opts.type || 'fixed', rateAnnual: opts.rate ?? 0.05, margin: opts.margin ?? null,
        productMonthsLeft: opts.productMonths ?? 24, productMonthsTotal: opts.productMonths ?? 24,
        reversionRateAnnual: 0.065, repaymentType: opts.repaymentType || 'repayment',
        principalNative: principal, monthlyNative: null, termMonthsLeft: opts.months ?? 180,
        offsetNative: 0, offsetLinked: false, overpaidThisYearNative: 0,
        allowanceYearStartAbs: S.year * 12 + S.month, ercPctStart: opts.ercPct ?? 0.03,
        startedAbs: S.year * 12 + S.month, basis: 'modelled' } } };
  S.housing.properties = [...(S.housing.properties || []), prop];
  S.housing.mode = 'owned'; S.housing.currentHomeId = prop.id;
  ml.restateMortgage(S, prop);
  return prop;
};
const settle = (S, months = 1) => {
  for (let i = 0; i < months; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    eco.settleHouseholdMonth(S);
  }
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);

/* 1. Market table covers all 18 countries with honest locks. */
{
  assert.equal(Object.keys(ml.MORTGAGE_MARKETS).length, 18, 'all 18 countries carry a mortgage market rule');
  const egy = mk('egy'); const ep = mortgageProp(egy, { country: 'egy', type: 'variable', productMonths: 0 });
  assert.equal(ml.mortgageLockWords(egy, ep, 'fixed'),
    'A fixed-rate mortgage is not sold in Egypt (modelled): mortgages here are a variable rate linked to the central bank corridor (modelled), and moving lender or home means a new loan, not this product.');
  assert.ok(ml.mortgageLockWords(egy, ep, 'offset').startsWith('An offset mortgage is not sold in Egypt (modelled)'));
  assert.ok(ml.mortgageLockWords(egy, ep, 'porting').startsWith('Porting a mortgage to a new home is not sold in Egypt (modelled)'));
  const egyOld = mk('egy', { year: 1995 }); const eop = mortgageProp(egyOld, { country: 'egy', type: 'variable', productMonths: 0 });
  assert.equal(ml.mortgageLockWords(egyOld, eop, 'fixed'),
    'Egypt has no bank mortgage market before the 2001 mortgage law (modelled), so fixed does not exist here in 1995.');
  const gbrOld = mk('gbr', { year: 1975 }); const gp = mortgageProp(gbrOld, { type: 'variable', productMonths: 0 });
  assert.equal(ml.mortgageLockWords(gbrOld, gp, 'tracker'),
    "A tracker mortgage does not exist yet in United Kingdom in 1975 (modelled from 1995); mortgages here are the lender's standard variable rate (modelled) for now.");
  const nld = mk('nld'); const np = mortgageProp(nld);
  assert.ok(ml.mortgageLockWords(nld, np, 'interestOnly').includes('no longer sold to owner-occupiers in Netherlands in 2025 (modelled amortisation rules from 2013)'));
  assert.equal(ml.MORTGAGE_MARKETS.usa.ercPct, 0, 'USA modelled with no early-repayment charge');
  assert.equal(ml.MORTGAGE_MARKETS.deu.ercPct, 0.05, 'Germany modelled yield-maintenance charge');
}

/* 2. Product words name rate, reversion, allowance and ERC once. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  assert.equal(prop.nativeMonthlyInstallment, 1898, 'annuity on 240000 at 5% over 180 months');
  assert.equal(prop.nativeInstallmentRemaining, 341611, 'instalment total is the exact simulation sum');
  assert.equal(propertyDebtPrincipalLocal(prop), 240000, 'net worth reads the exact principal');
  assert.equal(ml.mortgageProductWords(S, prop),
    "Bank mortgage on Test Flat: 240,000 GBP owed, fixed at 5.0% a year for 24 more months (modelled), then it reverts to the lender's standard variable rate (modelled) at about 6.5% a year on today's modelled rate. The payment is 1,898 GBP a month with 180 months left. You may overpay 24,000 GBP more this product year with no charge (modelled 10% of the balance a year); overpaying or leaving beyond that inside the product period costs a modelled early-repayment charge of 3.0% of the excess.");
  /* Old-save null shape: no term or instalment recorded renders
     zeroes, never the word null (weak10-e shape-mortgage-null). */
  const nullProp = mortgageProp(S);
  nullProp.monthsLeft = null; nullProp.nativeMonthlyInstallment = null;
  const nullWords = ml.mortgageProductWords(S, nullProp);
  assert.ok(nullWords.includes('The payment is 0 GBP a month with 0 months left.'), nullWords);
  assert.ok(!nullWords.includes('null'), nullWords);
}

/* 3. Product transfer vs remortgage: fees, valuation, re-check, ERC,
      quote = charge exact, balance unchanged. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  const tq = ml.productTransferQuote(S, 'h1', 'fixed', 24);
  assert.equal(tq.ok, true);
  assert.equal(tq.ercLocal, 7200, 'ERC is 3% of the 240000 balance inside the fixed period');
  assert.equal(tq.valuationLocal, 0, 'a product transfer has no valuation');
  assert.equal(tq.approval, null, 'a product transfer has no affordability re-check');
  assert.ok(tq.words.includes('No valuation and no affordability re-check, because you borrow no more (modelled)'));
  assert.ok(tq.words.includes(`${formatMoney(tq.totalLocal, 'gbr')} in all, paid in cash now. The balance does not change.`));
  const rq = ml.remortgageQuote(S, 'h1', 'fixed', 24);
  assert.equal(rq.ok, true);
  assert.ok(rq.newLender && rq.newLender !== 'Bank', 'remortgage names a different era lender');
  assert.ok(rq.valuationLocal > 0 && rq.legalLocal > 0, 'remortgage carries valuation and legal fees');
  assert.ok(rq.words.includes('re-checked affordability and credit (credit score'));
  assert.ok(rq.totalLocal > tq.totalLocal, 'remortgaging costs more than transferring, as in life');
  const cash0 = S.money.cash;
  const r = ml.applyRemortgage(S, 'h1', 'fixed', 24);
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, rq.totalLocal, 'remortgage charge equals quote to the unit');
  assert.equal(prop.bankLoan.product.principalNative, 240000, 'balance unchanged by the switch');
  assert.equal(prop.bankLoan.lender, rq.newLender, 'lender moved');
  assert.equal(prop.nativeMonthlyInstallment, rq.sim.monthlyNative, 'payment is the quoted payment');
  assert.ok(journalHas(S, r.msg), 'remortgage journalled whole');
  /* Arrears and negative equity refuse whole. */
  const S2 = mk('gbr'); mortgageProp(S2, { missed: 1 });
  const refused = ml.remortgageQuote(S2, 'h1', 'fixed', 24);
  assert.equal(refused.ok, false);
  assert.ok(refused.msg.includes('has 1 missed instalment on it; a new lender will not take the loan until the arrears are cured. Nothing was charged.'));
  const S3 = mk('gbr'); mortgageProp(S3, { value: 250000 });
  assert.ok(ml.remortgageQuote(S3, 'h1', 'fixed', 24).msg.includes('over the modelled 90% loan-to-value cap'));
  const S4 = mk('gbr', { income: 1000 }); mortgageProp(S4);
  const poor = ml.remortgageQuote(S4, 'h1', 'fixed', 24);
  assert.equal(poor.ok, false);
  assert.ok(poor.msg.includes('refused the remortgage on affordability and credit'));
  assert.ok(poor.msg.includes('Nothing was charged and your current mortgage stands.'));
}

/* 4. Overpayment allowance and ERC beyond it; the old early-repay
      route cannot bypass the charge. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  const inside = ml.overpayQuote(S, 'h1', 24000);
  assert.equal(inside.ercLocal, 0, 'the full 10% allowance carries no charge');
  const beyond = ml.overpayQuote(S, 'h1', 30000);
  assert.equal(beyond.ercLocal, 180, 'ERC is 3% of the 6000 excess over the allowance');
  assert.ok(beyond.words.includes('the excess carries a modelled early-repayment charge of 180 GBP'));
  const cash0 = S.money.cash;
  const r = eco.repayPropertyDebtEarly(S, 'h1', 30000);
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, 30180, 'early repayment charges principal plus ERC exact');
  assert.equal(r.principalLeft, 210000);
  assert.equal(prop.bankLoan.product.principalNative, 210000);
  assert.equal(ml.overpayAllowanceNative(S, prop), 0, 'allowance spent for this product year');
  const redeem = ml.overpayQuote(S, 'h1', 210000);
  assert.equal(redeem.ercLocal, Math.round(210000 * 0.03), 'redeeming inside the period charges ERC on the excess');
  const S2 = mk('gbr', { cash: 500000 }); const p2 = mortgageProp(S2, { type: 'variable', productMonths: 0 });
  const free = ml.applyOverpay(S2, 'h1', 240000);
  assert.equal(free.ok, true);
  assert.equal(free.ercLocal, 0, 'variable product redeems with no charge');
  assert.equal(p2.bankLoan, null, 'redemption clears the loan record');
  assert.equal(p2.monthsLeft, 0);
}

/* 5. Further advance: equity cap, affordability on the rise, blended
      rate, cash lands once, fee exact. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  const q = ml.furtherAdvanceQuote(S, 'h1', 20000, 'extension');
  assert.equal(q.ok, true);
  assert.equal(q.newPrincipalLocal, 260000);
  assert.ok(q.words.includes('taking the balance from 240,000 GBP to 260,000 GBP inside the modelled 85% loan-to-value cap'));
  assert.ok(q.words.includes('Affordability and credit were re-checked'));
  const cash0 = S.money.cash;
  const r = ml.applyFurtherAdvance(S, 'h1', 20000, 'extension');
  assert.equal(r.ok, true);
  assert.equal(S.money.cash - cash0, 20000 - q.feeLocal, 'advance lands less the exact quoted fee');
  assert.equal(prop.bankLoan.product.principalNative, 260000, 'one balance grew, no second debt');
  assert.equal(S.money.loans.length, 0, 'no parallel loan record');
  const tooMuch = ml.furtherAdvanceQuote(S, 'h1', 200000);
  assert.equal(tooMuch.ok, false);
  assert.ok(tooMuch.msg.includes('can be at most'));
  assert.ok(tooMuch.msg.includes('modelled 85% loan-to-value cap'));
}

/* 6. Porting: ERC waived, partial repayment on a cheaper home,
      same-country and clear-title rules. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  const target = { id: 'h2', name: 'New House', country: 'gbr', valueInPlayerMoney: 500000,
    nativeValue: 500000, monthsLeft: 0, nativeInstallmentRemaining: 0, installmentRemaining: 0 };
  S.housing.properties.push(target);
  const q = ml.portingQuote(S, 'h1', 'h2');
  assert.equal(q.ok, true);
  assert.equal(q.ercWaivedLocal, 7200, 'porting waives the ERC leaving would have cost');
  assert.ok(q.words.includes('so no early-repayment charge is due, saving the modelled 7,200 GBP charge'));
  const cash0 = S.money.cash;
  const r = ml.applyPorting(S, 'h1', 'h2');
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, q.totalLocal, 'porting charge equals quote exact');
  assert.equal(prop.bankLoan, null, 'old home title clear');
  assert.equal(target.bankLoan.product.principalNative, 240000, 'the one balance moved');
  const S2 = mk('gbr'); mortgageProp(S2);
  S2.housing.properties.push({ id: 'h3', name: 'Cheaper Flat', country: 'gbr', valueInPlayerMoney: 200000,
    nativeValue: 200000, monthsLeft: 0, nativeInstallmentRemaining: 0, installmentRemaining: 0 });
  const partial = ml.portingQuote(S2, 'h1', 'h3');
  assert.equal(partial.partialLocal, 60000, 'partial repayment brings the loan inside 90% of the cheaper home');
  const egy = mk('egy'); mortgageProp(egy, { country: 'egy', type: 'variable', productMonths: 0 });
  egy.housing.properties.push({ id: 'h9', name: 'Other Flat', country: 'egy', valueInPlayerMoney: 900000,
    nativeValue: 900000, monthsLeft: 0, nativeInstallmentRemaining: 0, installmentRemaining: 0 });
  assert.ok(ml.portingQuote(egy, 'h1', 'h9').msg.startsWith('Porting a mortgage to a new home is not sold in Egypt (modelled)'));
}

/* 7. Term extension and shortening quote the exact interest change. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  const ext = ml.termChangeQuote(S, 'h1', 60);
  assert.equal(ext.ok, true);
  assert.ok(ext.newMonthlyLocal < ext.oldMonthlyLocal, 'extending lowers the payment');
  assert.ok(ext.interestDeltaLocal > 0, 'extending raises total interest');
  assert.ok(ext.words.includes(`total interest rises by ${formatMoney(ext.interestDeltaLocal, 'gbr')}`));
  const shr = ml.termChangeQuote(S, 'h1', -60);
  assert.ok(shr.newMonthlyLocal > shr.oldMonthlyLocal && shr.interestDeltaLocal < 0);
  const cash0 = S.money.cash;
  const r = ml.applyTermChange(S, 'h1', 60);
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, ext.feeLocal, 'term fee exact');
  assert.equal(prop.monthsLeft, 240);
  const old = mk('gbr', { age: 72 }); mortgageProp(old);
  assert.ok(ml.termChangeQuote(old, 'h1', 60).msg.includes('will not extend Test Flat past age 75 (modelled)'));
}

/* 8. Interest-only switch: vehicle named, warning whole, balloon
      settles exact in the final month. */
{
  const S = mk('gbr'); const prop = mortgageProp(S, { months: 24, productMonths: 24 });
  const noVehicle = ml.repaymentTypeQuote(S, 'h1', 'interestOnly', '');
  assert.equal(noVehicle.ok, false);
  assert.ok(noVehicle.msg.includes('needs a named repayment vehicle'));
  const q = ml.repaymentTypeQuote(S, 'h1', 'interestOnly', 'savings');
  assert.equal(q.ok, true);
  assert.equal(q.newMonthlyLocal, 1000, 'interest only on 240000 at 5% is 1000 a month');
  assert.ok(q.words.includes('the whole 240,000 GBP is still due at the end in 24 months (modelled)'));
  assert.ok(q.words.includes('if it does not cover 240,000 GBP at the end, the home must be sold'));
  assert.equal(ml.applyRepaymentType(S, 'h1', 'interestOnly', 'savings').ok, true);
  assert.equal(prop.nativeMonthlyInstallment, 1000);
  settle(S, 23);
  assert.equal(prop.bankLoan.product.principalNative, 240000, 'interest-only principal never falls');
  assert.equal(prop.monthsLeft, 1);
  S.money.cash += 300000;
  settle(S, 1);
  assert.equal(prop.monthsLeft, 0, 'the balloon month clears the loan');
  assert.equal(prop.nativeInstallmentRemaining, 0);
  assert.equal(prop.bankLoan.titleHeld, false, 'title released at the balloon');
  const sau = mk('sau'); mortgageProp(sau, { country: 'sau', type: 'variable', productMonths: 0 });
  assert.ok(ml.repaymentTypeQuote(sau, 'h1', 'interestOnly', 'sale').msg
    .startsWith('An interest-only mortgage is not sold in Saudi Arabia (modelled)'));
}

/* 9. Offset: interest on balance less savings, savings interest
      stopped on the linked part, no double gain. */
{
  const S = mk('gbr'); const prop = mortgageProp(S);
  const q = ml.offsetQuote(S, 'h1', true);
  assert.equal(q.ok, true);
  assert.equal(q.linkedLocal, 50000);
  assert.ok(q.words.includes('they earn no savings interest while linked, so the gain is the gap'));
  assert.equal(ml.applyOffset(S, 'h1', true).ok, true);
  assert.equal(ml.offsetLinkedLocal(S), 50000);
  const due = ml.mortgageDueNative(S, prop);
  assert.equal(due, 1898, 'payment unchanged, more of it is principal');
  const principal0 = prop.bankLoan.product.principalNative;
  settle(S, 1);
  const interestCharged = due - (principal0 - prop.bankLoan.product.principalNative);
  assert.equal(interestCharged, Math.round((240000 - 50000) * 0.05 / 12),
    'interest runs on the balance less linked savings exact');
  assert.ok(prop.monthsLeft < 179, 'offset shortens the term');
  const egy = mk('egy'); mortgageProp(egy, { country: 'egy', type: 'variable', productMonths: 0 });
  assert.ok(ml.offsetQuote(egy, 'h1', true).msg.startsWith('An offset mortgage is not sold in Egypt (modelled)'));
}

/* 10. Bridging: high rate, fees from the advance, exit named,
       bounded, remortgage exit works, balloon risk named. */
{
  const S = mk('gbr');
  const prop = { id: 'h1', name: 'Clear House', country: 'gbr', valueInPlayerMoney: 400000,
    nativeValue: 400000, monthsLeft: 0, nativeInstallmentRemaining: 0, installmentRemaining: 0, bankLoan: null };
  S.housing.properties = [prop]; S.housing.mode = 'owned'; S.housing.currentHomeId = 'h1';
  const noExit = ml.bridgingQuote(S, 'h1', 100000, '');
  assert.equal(noExit.ok, false);
  assert.ok(noExit.msg.includes('needs a named exit before it is signed (modelled)'));
  const q = ml.bridgingQuote(S, 'h1', 100000, 'sale');
  assert.equal(q.ok, true);
  assert.ok(q.rateAnnual > 0.1, 'bridging rate is mortgage rate plus 6 points');
  assert.equal(q.arrangementLocal, 2000, 'arrangement fee is 2% of the advance');
  assert.ok(q.words.includes('if the exit fails, missed balloon payments put the home at risk of auction'));
  const cash0 = S.money.cash;
  const r = ml.applyBridging(S, 'h1', 100000, 'sale');
  assert.equal(r.ok, true);
  assert.equal(S.money.cash - cash0, q.cashLandedLocal, 'cash lands net of exact quoted fees');
  assert.equal(prop.bankLoan.kind, 'bridging');
  assert.equal(prop.monthsLeft, 12);
  assert.equal(ml.furtherAdvanceQuote(S, 'h1', 10000).ok, false, 'no further advance on bridging');
  const exit = ml.remortgageQuote(S, 'h1', 'fixed', 24);
  assert.equal(exit.ok, true, 'remortgage exit is open');
  assert.ok(exit.words.includes('off the bridging loan onto a fresh modelled 15-year repayment term'));
  assert.equal(ml.applyRemortgage(S, 'h1', 'fixed', 24).ok, true);
  assert.equal(prop.bankLoan.kind, 'mortgage');
  assert.equal(prop.bankLoan.product.repaymentType, 'repayment');
  assert.equal(prop.monthsLeft, 180);
  const tooMuch = ml.bridgingQuote(mk('gbr'), 'nope', 1, 'sale');
  assert.equal(tooMuch.ok, false);
  const egy = mk('egy');
  egy.housing.properties = [{ id: 'e1', name: 'Cairo Flat', country: 'egy', valueInPlayerMoney: 4000000,
    nativeValue: 4000000, monthsLeft: 0, nativeInstallmentRemaining: 0, installmentRemaining: 0, bankLoan: null }];
  assert.ok(ml.bridgingQuote(egy, 'e1', 100000, 'sale').msg.startsWith('A bridging loan is not sold in Egypt (modelled)'));
}

/* 11. Monthly tick: reversion at product end, variable moves named,
       conservation of balance plus interest over a year. */
{
  const S = mk('gbr'); const prop = mortgageProp(S, { productMonths: 2 });
  settle(S, 2);
  assert.equal(prop.bankLoan.product.type, 'variable', 'fixed period reverts at its end');
  assert.ok((S.journal || []).some(j => j.text.includes('product period on Test Flat ended and the mortgage reverted to')),
    'reversion journalled with the named rate');
  const S2 = mk('gbr'); const p2 = mortgageProp(S2);
  const principal0 = p2.bankLoan.product.principalNative;
  const monthly = p2.nativeMonthlyInstallment;
  settle(S2, 12);
  const principalPaid = principal0 - p2.bankLoan.product.principalNative;
  const interestPaid = p2.bankLoan.product.totalInterestPaidNative;
  assert.equal(principalPaid + interestPaid, monthly * 12,
    'twelve payments conserve exactly as principal plus interest');
  assert.equal(p2.monthsLeft, 168);
  assert.equal(propertyDebtPrincipalLocal(p2), p2.bankLoan.product.principalNative,
    'net-worth principal tracks the product balance');
}

/* 12. No arbitrage: a switch loop only ever costs cash, the balance
       never moves, and cash never lands. */
{
  const S = mk('gbr', { cash: 500000 }); const prop = mortgageProp(S, { type: 'variable', productMonths: 0 });
  let lastCash = S.money.cash;
  for (let i = 0; i < 6; i++) {
    const r = i % 2 ? ml.applyProductTransfer(S, 'h1', 'variable', 0)
      : ml.applyRemortgage(S, 'h1', 'variable', 0);
    assert.equal(r.ok, true, `switch ${i} lands`);
    assert.ok(S.money.cash < lastCash, `switch ${i} costs cash, never prints it`);
    assert.equal(prop.bankLoan.product.principalNative, 240000, 'balance never moves in the loop');
    lastCash = S.money.cash;
  }
  const terms = ml.newProductTerms(S, prop, 'fixed', 24);
  assert.ok(terms.rateAnnual >= 0.005, 'new-product rate floors above zero');
}

/* 13. Old-save shapes load safe; Islamic and developer locks honest;
       a new purchase stamps the market product. */
{
  const S = mk('gbr');
  const legacy = { id: 'old1', name: 'Old Flat', country: 'gbr', valueInPlayerMoney: 300000,
    monthsLeft: '120', nativeInstallmentRemaining: '150000', nativeMonthlyInstallment: '1250',
    installmentRemaining: 150000, installmentMarkupShare: 0.2, bankLoan: 'Halifax' };
  S.housing.properties = [legacy];
  const p = ml.ensureMortgageProduct(S, legacy);
  assert.ok(p, 'string bankLoan heals to a product');
  assert.equal(legacy.bankLoan.lender, 'Halifax', 'the string was the lender name');
  assert.equal(p.principalNative, 120000, 'principal derived from deed total less markup share');
  const partial = { id: 'old2', name: 'Partial Flat', country: 'gbr', valueInPlayerMoney: 300000,
    monthsLeft: 120, nativeInstallmentRemaining: 150000, nativeMonthlyInstallment: 1250,
    installmentRemaining: 150000, installmentMarkupShare: 0.2, bankLoan: { lender: 'Bank' } };
  S.housing.properties.push(partial);
  assert.equal(ml.ensureMortgageProduct(S, partial), null,
    'a partial record with no kind carries no product terms to read');
  const isl = { id: 'i1', name: 'Murabaha Flat', country: 'egy', monthsLeft: 120,
    nativeInstallmentRemaining: 100000, bankLoan: { kind: 'murabaha', lender: 'Islamic bank',
      islamic: { kind: 'murabaha' } } };
  assert.ok(ml.mortgageKindLock(S, isl).includes('the price is fixed at signing, so there is no rate to switch'));
  const dev = { id: 'd1', name: 'Aqsat Flat', country: 'egy', monthsLeft: 84,
    nativeInstallmentRemaining: 100000, bankLoan: { kind: 'developer', lender: 'Developer' } };
  assert.ok(ml.mortgageKindLock(S, dev).includes("builder's instalment plan, not a bank mortgage"));
  const usa = mk('usa'); const up = mortgageProp(usa, { country: 'usa' });
  delete up.bankLoan.product;
  const stamped = ml.stampNewMortgageProduct(usa, up);
  assert.equal(stamped.type, 'fixed');
  assert.equal(stamped.productMonthsLeft, 180, 'USA fixed runs the whole term left');
  const egy = mk('egy'); const ep = mortgageProp(egy, { country: 'egy' });
  delete ep.bankLoan.product;
  assert.equal(ml.stampNewMortgageProduct(egy, ep).type, 'variable', 'Egypt signs variable');
}

/* 14. Panel renders product words and quoted buttons; dispatch works. */
{
  const S = mk('gbr'); mortgageProp(S);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = ml.renderMortgageHtml(S, esc);
  assert.ok(html.includes('<h3>Mortgage products</h3>'));
  assert.ok(html.includes('data-action="mortgage-life" data-kind="transfer"'));
  assert.ok(html.includes('data-kind="remortgage"'));
  assert.ok(html.includes('data-kind="overpay"'));
  assert.ok(html.includes('fixed at 5.0% a year for 24 more months (modelled)'));
  const cash0 = S.money.cash;
  const r = ml.mortgageLifecycleAction(S, 'overpay', 'h1', '10000');
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, 10000, 'dispatch charges the quoted overpayment exact');
}

console.log('weak36-a mortgage lifecycle: markets and locks, product words, transfer vs remortgage, allowance and ERC, further advance, porting, term change, interest-only balloon, offset, bridging, reversion and conservation, no-arbitrage loop, old-save shapes and panel all reconcile.');
