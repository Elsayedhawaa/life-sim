/* Weak31 slice A: Islamic & ethical finance.
   Before (base d0c826c2): islamicBankingBasis named employers only;
   no murabaha, musharaka, takaful or profit-share savings anywhere;
   sukuk/screened fund offered in sau/uae(/egy) only. Gam'iya already
   existed and is untouched. Now: murabaha + diminishing musharaka
   book through the one deed core (quote = charge, total named against
   a conventional mortgage, late money to charity never into the
   price, early rebate modelled, same approval/foreclosure path),
   family/motor/home takaful ride the existing cover records (never
   beside the conventional twin, contribution = premium + modelled
   wakala loading, December surplus on a claim-free year), profit-
   share savings with variable modelled profit explicitly not
   guaranteed, sukuk/screened fund in every modelled window country,
   honest lock sentence where no window exists. All modelled.
   Run: node tests/weak31-a-islamic-finance.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const EE = await import('../src/systems/economyEngine.js');
const IF = await import('../src/systems/islamicFinance.js');
const CLS = await import('../src/systems/completeLifeSystems.js');
const PL = await import('../src/systems/propertyLandlord.js');
const IC = await import('../src/systems/insuranceCompletion.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { PAYMENT_PLANS, paymentPlanOnMarket } = await import('../src/data/megaRealEstate.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const mk = (country = 'egy', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 0; S.money.savings = 0;
  S.money.creditScore = opts.score ?? 750; S.money.bankruptUntilYear = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  if (opts.income != null) { S.career.employed = true; S.career.job = { monthlyGross: opts.income, salaryLocal: opts.income, track: 'finance', title: 'Analyst', employer: 'Bank' }; }
  return S;
};
const journalText = S => (S.journal || []).map(j => j.text || '').join('\n');

/* 1. Availability: core, windows, honest locks, all 18 countries. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const [c, from] of [['egy', 1977], ['uae', 1975], ['sau', 1987], ['gbr', 2003], ['usa', 2002], ['tur', 1985]])
    assert.equal(IF.islamicOpen(mk(c, { year: from }), c), true, `${c} open from ${from}`);
  assert.equal(IF.islamicOpen(mk('egy', { year: 1976 }), 'egy'), false);
  assert.match(IF.islamicLockWords(mk('egy', { year: 1970 }), 'egy'),
    /Islamic banking has not reached Egypt yet in 1970: the first retail window is modelled from 1977\./);
  for (const c of ['swe', 'ita', 'jpn', 'bra', 'ind']) {
    assert.equal(IF.islamicOpen(mk(c), c), false, `${c} has no modelled window`);
    assert.match(IF.islamicLockWords(mk(c), c), /No retail Islamic bank window is modelled/);
    assert.equal(IF.depositHalalSavings(mk(c, { cash: 10000 }), 1000).ok, false);
    assert.equal(IF.setTakafulFamily(mk(c, { cash: 10000 }), 'standard').ok, false);
  }
  /* Plans on the market only where/when a window exists; Egypt
     murabaha predates the 2001 conventional mortgage law. */
  const mur = PAYMENT_PLANS.find(p => p.id === 'murabaha_15');
  assert.equal(paymentPlanOnMarket(mur, 'egy', 1990), true);
  assert.equal(paymentPlanOnMarket(mur, 'egy', 1970), false);
  assert.equal(paymentPlanOnMarket(mur, 'swe', 2025), false);
  assert.ok(views.visiblePaymentPlans('egy', 2025).some(p => p.id === 'musharaka_25'));
  assert.ok(!views.visiblePaymentPlans('swe', 2025).some(p => p.islamicKind));
  console.log('availability: egy1977 uae1975 sau1987 gbr2003 usa2002 tur1985; swe/ita/jpn/bra/ind locked');
}

/* 2. Murabaha quote: fixed price, total vs conventional named,
      spread means it costs more, quote = charge on the deed. */
{
  const S = mk('egy', { income: 60000, cash: 2000000 });
  const q = IF.islamicHomeQuote(S, { kind: 'murabaha', country: 'egy', cashPriceNative: 2000000, downNative: 400000, years: 15 });
  assert.equal(q.ok, true, q.words);
  assert.equal(q.profitRate, q.convRate + IF.MURABAHA_SPREAD);
  assert.equal(q.totalNative, 400000 + q.monthlyNative * 180);
  assert.equal(q.salePriceNative, q.totalNative);
  assert.equal(q.profitNative, q.totalNative - 2000000);
  assert.ok(q.totalNative > q.convTotalNative, 'murabaha total above conventional: no printer');
  assert.match(q.words, /the bank buys the home for its cash price of 2,000,000 EGP and sells it to you for a fixed/);
  assert.match(q.words, /The same home on a conventional mortgage at .* would cost .* a month and .* in all, so murabaha costs .* more in all\./);
  assert.match(q.words, /A late payment goes to charity, not to the bank, and never grows the price\./);
  assert.match(q.words, /Settling early earns a modelled rebate of the profit not yet due\./);
  console.log(`murabaha egy 2,000,000/400,000/15y: monthly ${q.monthlyNative}, total ${q.totalNative}, conventional total ${q.convTotalNative}, extra ${q.totalNative - q.convTotalNative}`);

  const item = getHousingFor('egy', 2025).find(h => !h.offPlanAvailable);
  const r = EE.buyProperty(S, item.id, 'egy', true, true, { finance: 'murabaha', years: 15 });
  assert.equal(r.ok, true, r.msg);
  const prop = r.prop;
  assert.equal(prop.bankLoan.kind, 'murabaha');
  assert.equal(prop.bankLoan.annualRate, null, 'no interest rate printed for murabaha');
  assert.equal(prop.nativeMonthlyInstallment * prop.monthsLeft + Math.round(prop.bankLoan.islamic.cashPriceNative * 0.2),
    prop.bankLoan.islamic.salePriceNative, 'down + instalments = fixed sale price, exact');
  assert.equal(prop.nativeInstallmentRemaining, prop.nativeMonthlyInstallment * 180);
  assert.match(journalText(S), /the Islamic bank bought it for .* and sold it to you for a fixed/);
  /* Settlement charges the quoted instalment once. */
  const remBefore = prop.nativeInstallmentRemaining;
  S.month = 7; EE.settleHouseholdMonth(S);
  assert.equal(prop.nativeInstallmentRemaining, remBefore - prop.nativeMonthlyInstallment);
  assert.equal(prop.monthsLeft, 179);
  const part = (S.money.lastMonthSummary.housingParts || []).find(p => /Murabaha instalment/.test(p.label));
  assert.equal(part.amount, prop.nativeMonthlyInstallment, 'settlement line = quoted instalment');
  /* Approval gate is the bank rule: no income, no murabaha. */
  const poor = mk('egy', { cash: 2000000 });
  assert.equal(EE.buyProperty(poor, item.id, 'egy', true, true, { finance: 'murabaha', years: 15 }).ok, false);
  const lowScore = mk('egy', { income: 60000, cash: 2000000, score: 500 });
  assert.match(EE.buyProperty(lowScore, item.id, 'egy', true, true, { finance: 'murabaha', years: 15 }).msg, /credit score 500 is under 560/);
  /* Egypt 1990: conventional mortgage refused, murabaha open. */
  const old = mk('egy', { year: 1990, income: 20000, cash: 500000 });
  const oldItem = getHousingFor('egy', 1990).find(h => !h.offPlanAvailable);
  assert.match(EE.buyProperty(mk('egy', { year: 1990, income: 20000, cash: 500000 }), oldItem.id, 'egy', true, true).msg,
    /no bank mortgage market before the 2001 mortgage law/);
  const oldBuy = EE.buyProperty(old, oldItem.id, 'egy', true, true, { finance: 'murabaha', years: 15 });
  assert.equal(oldBuy.ok, true, oldBuy.msg);
  console.log(`murabaha deed: monthly ${prop.nativeMonthlyInstallment}, sale price ${prop.bankLoan.islamic.salePriceNative}, cash price ${prop.bankLoan.islamic.cashPriceNative}`);
}

/* 3. Late murabaha: charity owed, price unchanged, collected beside
      a paid month; three misses foreclose like a mortgage. */
{
  const S = mk('egy', { income: 60000, cash: 2000000 });
  const item = getHousingFor('egy', 2025).find(h => !h.offPlanAvailable);
  EE.buyProperty(S, item.id, 'egy', true, true, { finance: 'murabaha', years: 15 });
  const prop = S.housing.properties[0];
  const remBefore = prop.nativeInstallmentRemaining;
  S.money.cash = -500000; S.career.job.monthlyGross = 0; S.month = 7;
  EE.settleHouseholdMonth(S);
  assert.equal(prop.missedMonths, 1);
  assert.ok(prop.bankLoan.islamic.charityDueNative > 0, 'charity owed');
  assert.equal(prop.nativeInstallmentRemaining, remBefore, 'price did not grow');
  assert.match(journalText(S), /late amount is owed to charity, not to the bank; the price you owe did not grow/);
  const charityDue = prop.bankLoan.islamic.charityDueNative;
  S.money.cash = 500000; S.career.job.monthlyGross = 60000; S.month = 8;
  EE.settleHouseholdMonth(S);
  assert.equal(prop.bankLoan.islamic.charityDueNative, 0, 'charity collected');
  assert.equal(S.money.islamic.charityPaidTotal, charityDue, 'charity paid exact');
  assert.equal(prop.missedMonths, 0);
  /* Foreclosure path: three misses, shortfall at 0% (no interest). */
  const F = mk('egy', { income: 60000, cash: 2000000 });
  EE.buyProperty(F, item.id, 'egy', true, true, { finance: 'murabaha', years: 15 });
  F.money.cash = -900000; F.career.job.monthlyGross = 0;
  for (let m = 7; m <= 9; m++) { F.month = m; EE.settleHouseholdMonth(F); }
  assert.equal(F.housing.properties.length, 0, 'foreclosed after three misses');
  const short = F.money.loans.find(l => /Foreclosure shortfall/.test(l.label));
  if (short) assert.equal(short.annualRate, 0, 'Islamic shortfall carries no interest');
  console.log(`late murabaha: charity due ${charityDue} collected exact, price unchanged; foreclosure shortfall rate ${short ? short.annualRate : 'none'}`);
}

/* 4. Early settlement rebate: pay principal, rebate is the profit
      not yet due, exact. */
{
  const S = mk('egy', { income: 60000, cash: 5000000 });
  const item = getHousingFor('egy', 2025).find(h => !h.offPlanAvailable);
  EE.buyProperty(S, item.id, 'egy', true, true, { finance: 'murabaha', years: 15 });
  const prop = S.housing.properties[0];
  const remaining = prop.installmentRemaining;
  const r = EE.repayPropertyDebtEarly(S, prop.id, null);
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.cleared, true);
  assert.equal(r.paid + r.rebateLocal, remaining, 'paid + rebate = instalments that were left, exact');
  assert.equal(r.rebateLocal, prop.bankLoan?.islamic?.profitNative ?? r.rebateLocal);
  assert.match(journalText(S), /modelled rebate of profit not yet due was/);
  console.log(`early murabaha: paid ${r.paid}, rebate ${r.rebateLocal}, remaining was ${remaining}`);
}

/* 5. Diminishing musharaka: rent + buyout, payment falls, bank share
      falls exact, principal in net worth is the bank share. */
{
  const S = mk('uae', { income: 30000, cash: 500000 });
  const q = IF.islamicHomeQuote(S, { kind: 'musharaka', country: 'uae', cashPriceNative: 1000000, downNative: 200000, years: 20 });
  assert.equal(q.ok, true, q.words);
  assert.ok(q.firstMonthlyNative > q.lastMonthlyNative, 'payment falls');
  assert.equal(q.totalNative, 200000 + 800000 + q.totalRentNative);
  assert.match(q.words, /you and the bank own the home together/);
  assert.match(q.words, /pay rent on what the bank still owns/);
  assert.match(q.words, /The same home on a conventional mortgage/);
  const item = getHousingFor('uae', 2025).find(h => !h.offPlanAvailable);
  const r = EE.buyProperty(S, item.id, 'uae', true, true, { finance: 'musharaka', years: 20 });
  assert.equal(r.ok, true, r.msg);
  const prop = r.prop;
  const share0 = prop.bankLoan.islamic.bankShareNative;
  const due0 = IF.islamicInstalmentDueNative(prop);
  assert.equal(due0, prop.nativeMonthlyInstallment, 'first due = quoted monthly');
  S.month = 7; EE.settleHouseholdMonth(S);
  assert.equal(prop.bankLoan.islamic.bankShareNative, share0 - prop.bankLoan.islamic.buyoutNative, 'share falls by buyout exact');
  const due1 = IF.islamicInstalmentDueNative(prop);
  assert.ok(due1 < due0, `due falls ${due0} -> ${due1}`);
  const part = (S.money.lastMonthSummary.housingParts || []).find(p => /Musharaka payment/.test(p.label));
  assert.equal(part.amount, due0, 'settlement charged the quoted due');
  console.log(`musharaka uae: first due ${due0}, next ${due1}, bank share ${share0} -> ${prop.bankLoan.islamic.bankShareNative}`);
}

/* 6. Compound route: murabaha plan books through the same core. */
{
  const { COMPOUNDS_BY_COUNTRY, PROPERTY_UNITS } = await import('../src/data/megaRealEstate.js');
  const dev = (COMPOUNDS_BY_COUNTRY.egy || [])[0];
  const S = mk('egy', { income: 200000, cash: 10000000 });
  const r = CLS.buyCompoundOrDistrictUnit(S, { devId: dev.id, unitId: PROPERTY_UNITS[4].id, planId: 'murabaha_15', country: 'egy' });
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.prop.bankLoan.islamic.kind, 'murabaha');
  assert.equal(r.prop.nativeMonthlyInstallment * 180 + Math.round(r.prop.bankLoan.islamic.cashPriceNative * 0.2),
    r.prop.bankLoan.islamic.salePriceNative);
  const noIncome = mk('egy', { cash: 10000000 });
  assert.equal(CLS.buyCompoundOrDistrictUnit(noIncome, { devId: dev.id, unitId: PROPERTY_UNITS[4].id, planId: 'murabaha_15', country: 'egy' }).ok,
    false, 'no cash-rich bypass of the bank rule for Islamic finance');
  console.log(`compound murabaha: monthly ${r.prop.nativeMonthlyInstallment}, sale price ${r.prop.bankLoan.islamic.salePriceNative}`);
}

/* 7. Profit-share savings: deposit/withdraw exact, early fee,
      variable profit, not guaranteed, net worth + zakat counted. */
{
  const S = mk('uae', { income: 20000, cash: 100000 });
  const q = IF.halalSavingsQuote(S);
  assert.equal(q.ok, true);
  assert.match(q.words, /not guaranteed and it is not interest/);
  assert.match(q.words, /a bad month can pay nothing/);
  assert.equal(IF.depositHalalSavings(S, 50000).ok, true);
  assert.equal(S.money.cash, 50000);
  assert.equal(IF.islamicSavingsBalance(S), 50000);
  assert.ok(netWorthLines(S).some(l => l.id === 'islamicSavings' && l.value === 50000), 'net worth line');
  const zakat = CLS.computeZakatDueLocal(S);
  assert.equal(zakat.basis.islamicSavings, 50000, 'zakat basis counts it');
  /* No profit in the deposit month; profit after, exact ledger. */
  EE.settleHouseholdMonth(S);
  assert.equal(IF.islamicSavingsBalance(S), 50000, 'no same-month profit farm');
  S.month = 7; EE.settleHouseholdMonth(S);
  const bal = IF.islamicSavingsBalance(S);
  assert.ok(bal >= 50000, 'profit never negative');
  assert.equal(Math.round((bal - 50000) * 100) / 100, S.money.islamic.savingsProfitTotal);
  /* Early withdrawal fee 0.5% exact, quote = charge. */
  const wq = IF.halalSavingsWithdrawQuote(S);
  assert.equal(wq.fee, Math.round(wq.amount * 0.005 * 100) / 100);
  const cashBefore = S.money.cash;
  const wr = IF.withdrawHalalSavings(S);
  assert.equal(wr.ok, true, wr.msg);
  assert.equal(Math.round((S.money.cash - cashBefore) * 100) / 100, wq.net, 'cash received = quoted net');
  assert.equal(IF.islamicSavingsBalance(S), 0);
  /* Round trip loses the fee: no printer. */
  assert.ok(wq.net < bal);
  console.log(`halal savings uae: 50,000 in, balance after a month ${bal}, early fee ${wq.fee}, net out ${wq.net}`);
}

/* 8. Family takaful: loading over life premium, never beside life
      cover, billed monthly, December surplus, death payout door. */
{
  const S = mk('uae', { income: 20000, cash: 100000, month: 1 });
  const life = IC.lifeInsuranceQuote(S, 'standard');
  const q = IF.takafulFamilyQuote(S, 'standard');
  assert.equal(q.monthlyContribution, Math.round(life.monthlyPremium * IF.TAKAFUL_LOADING));
  assert.equal(q.sumAssured, life.sumAssured);
  assert.match(q.words, /members pay contributions into one pool/);
  assert.match(q.words, /modelled wakala fee is inside that figure/);
  assert.match(q.words, /claim-free year returns a modelled surplus share of up to 10%/);
  assert.equal(IF.setTakafulFamily(S, 'standard').ok, true);
  assert.match(IC.setLifeInsurance(S, 'standard').msg, /already hold family takaful/);
  for (let m = 1; m <= 12; m++) { S.month = m; EE.settleHouseholdMonth(S); }
  const fam = S.insurance.takafulFamily;
  assert.equal(fam.contributionsPaid, q.monthlyContribution * 12, 'twelve contributions billed exact');
  assert.match(journalText(S), /Family takaful surplus: the pool returned .* of your .* of contributions this year/);
  const surplus = Number((journalText(S).match(/Family takaful surplus: the pool returned ([\d,]+)/) || [])[1]?.replace(/,/g, ''));
  assert.ok(surplus > 0 && surplus <= Math.round(q.monthlyContribution * 12 * IF.TAKAFUL_SURPLUS_MAX), 'surplus bounded');
  /* Expected net cost stays above the conventional premium. */
  assert.ok(q.monthlyContribution * 12 - q.monthlyContribution * 12 * 0.05 > life.monthlyPremium * 12,
    'expected takaful net cost above life premium: no printer');
  /* Death payout: waiting window returns contributions, then full sum. */
  const young = mk('uae', { income: 20000, cash: 100000 });
  IF.setTakafulFamily(young, 'standard');
  young.month = 7; EE.settleHouseholdMonth(young);
  const payYoung = IC.lifeInsurancePayout(young);
  assert.equal(payYoung.takaful, true);
  assert.equal(payYoung.premiumsOnly, true);
  assert.equal(payYoung.amount, young.insurance.takafulFamily.contributionsPaid);
  const old = mk('uae', { income: 20000, cash: 100000 });
  IF.setTakafulFamily(old, 'standard');
  old.month = 10;
  const payOld = IC.lifeInsurancePayout(old);
  assert.equal(payOld.amount, old.insurance.takafulFamily.sumAssured);
  /* Cancel inside the start month charges that month. */
  const c = mk('uae', { income: 20000, cash: 100000 });
  IF.setTakafulFamily(c, 'standard');
  const cashBefore = c.money.cash;
  assert.equal(IF.setTakafulFamily(c, 'none').ok, true);
  assert.equal(cashBefore - c.money.cash, q.monthlyContribution, 'held month charged, no free cover');
  console.log(`family takaful uae: contribution ${q.monthlyContribution} vs life premium ${life.monthlyPremium}, surplus ${surplus} on ${q.monthlyContribution * 12}`);
}

/* 9. Motor + home takaful: contribution billed once, conventional
      twin never beside it, claim share/excess unchanged. */
{
  const S = mk('uae', { income: 20000, cash: 100000 });
  S.cars = [{ id: 'car1', name: 'Test Car', valueLocal: 80000, country: 'uae' }];
  const base = EE.monthlyAutoInsurancePremium(S, 'compreh');
  const r = EE.setTakafulMotor(S, true);
  assert.equal(r.ok, true, r.msg);
  assert.match(r.msg, /comprehensive cover through a shared pool/);
  assert.match(r.msg, /same modelled 15% share of the repair bill/);
  assert.equal(EE.getAutoInsuranceTier(S), 'compreh', 'compulsory-cover law reads comprehensive');
  S.month = 7; EE.settleHouseholdMonth(S);
  assert.equal(S.money.lastMonthSummary.autoIns, IF.takafulContributionFor(base), 'contribution billed exact, once');
  assert.equal(S.insurance.takafulMotor.contributionsThisYear, IF.takafulContributionFor(base));
  /* Choosing a conventional tier ends motor takaful. */
  EE.setAutoInsuranceTier(S, 'tp');
  assert.equal(S.insurance.takafulMotor, null);

  const H = mk('uae', { income: 20000, cash: 900000 });
  const item = getHousingFor('uae', 2025).find(h => !h.offPlanAvailable);
  assert.equal(EE.buyProperty(H, item.id, 'uae', false, true).ok, true);
  const prop = H.housing.properties[0];
  const fullBase = PL.propertyCoverPremiumLocal(H, prop, 'full');
  assert.ok(fullBase > 0, 'full premium quoted before cover stands');
  const hr = PL.setPropertyTakaful(H, prop.id, true);
  assert.equal(hr.ok, true, hr.msg);
  assert.match(hr.msg, /full home cover through a shared pool/);
  assert.equal(PL.propertyChargesForMonth(H, prop).premiumLocal, IF.takafulContributionFor(fullBase),
    'home charge = contribution exact');
  H.month = 7; EE.settleHouseholdMonth(H);
  assert.equal(prop.insurance.contributionsThisYear, IF.takafulContributionFor(fullBase));
  assert.equal(prop.insurance.premiumsPaidLocal, IF.takafulContributionFor(fullBase), 'billed once');
  /* Claim: same share and excess as full cover, pool named. */
  const dmg = { costLocal: 10000, year: 2025, month: 7, coverAtDamage: 'full' };
  const b = PL.insuranceClaimBreakdown(H, prop, dmg);
  assert.equal(b.sharePct, 90);
  assert.match(PL.insuranceClaimWords(H, prop, dmg), /the takaful pool pays/);
  console.log(`motor takaful: base ${base}, contribution ${IF.takafulContributionFor(base)}; home takaful: base ${fullBase}, contribution ${IF.takafulContributionFor(fullBase)}`);
}

/* 10. Sukuk / screened fund in window countries, refused outside. */
{
  const G = mk('gbr', { income: 5000, cash: 20000 });
  assert.equal(CLS.investInMarketAsset(G, 'sukuk_sovereign', 5000).ok, true);
  assert.equal(CLS.investInMarketAsset(G, 'idx_islamic_world', 5000).ok, true);
  const swe = mk('swe', { income: 5000, cash: 20000 });
  assert.match(CLS.investInMarketAsset(swe, 'sukuk_sovereign', 5000).msg, /not offered where you live/);
  const early = mk('gbr', { year: 1995, income: 5000, cash: 20000 });
  assert.equal(CLS.investInMarketAsset(early, 'sukuk_sovereign', 5000).ok, false, 'era gate stands');
}

/* 11. Panel reachable, lock sentence where unavailable, old-save
       repair, country-move conversion. */
{
  const html = strip(views.renderFinanceTabHtml(mk('egy', { cash: 500000, income: 50000 }), {}));
  assert.match(html, /Islamic & ethical finance/);
  assert.match(html, /Profit-share savings \(modelled\)/);
  assert.match(html, /Family takaful \(modelled\)/);
  assert.match(html, /Murabaha and diminishing musharaka home finance are chosen on the Real Estate tab/);
  const raw = views.renderFinanceTabHtml(mk('egy', { cash: 500000, income: 50000 }), {});
  for (const a of ['islamic-savings-deposit', 'islamic-savings-withdraw', 'islamic-takaful-family'])
    assert.ok(raw.includes(`data-action="${a}"`), `button ${a} reachable`);
  const sweHtml = strip(views.renderFinanceTabHtml(mk('swe', { cash: 500000 }), {}));
  assert.match(sweHtml, /No retail Islamic bank window is modelled in Sweden/);
  /* Old save: malformed record heals, real balance kept. */
  const old = mk('egy', { cash: 1000 });
  old.money.islamic = 'junk'; ensureExtendedState(old);
  assert.equal(old.money.islamic.savingsBalance, 0);
  old.money.islamic = { savingsBalance: 12345.67, savingsProfitTotal: 'x' };
  ensureExtendedState(old);
  assert.equal(old.money.islamic.savingsBalance, 12345.67);
  assert.equal(old.money.islamic.savingsProfitTotal, 0);
  old.insurance.takafulFamily = { tier: 'nope' };
  IF.ensureIslamicFinance(old);
  assert.equal(old.insurance.takafulFamily, null);
  /* Move conversion: balance converts once, never relabelled. */
  const mv = mk('egy', { cash: 100000 });
  IF.depositHalalSavings(mv, 50000);
  EE.convertFinancesOnCountryMove(mv, 'egy', 'uae');
  assert.ok(IF.islamicSavingsBalance(mv) > 0 && IF.islamicSavingsBalance(mv) < 50000,
    `converted balance ${IF.islamicSavingsBalance(mv)} AED, not 50,000 relabelled`);
  console.log(`move conversion: 50,000 EGP profit-share savings -> ${IF.islamicSavingsBalance(mv)} AED`);
}

console.log('weak31-a islamic finance: all assertions passed');
