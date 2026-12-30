/* Weak29 slice A: tax depth.
   Before (measured on weak28 d4424b0a): "capital gains", "stamp duty",
   "council tax", "self-assessment", "conveyancing" and "VAT
   registration" in zero files under src/. Property tax existed
   (propertyLandlord, monthly), closing costs were one flat percentage,
   investment gains were withheld with no allowance or loss relief,
   business and creator income were taxed monthly while gig pay and
   rent landed gross, and no yearly return ever reconciled any of it.
   All figures modelled and labelled. Quote = charge throughout. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const tax = await import('../src/systems/taxDepth.js');
const eco = await import('../src/systems/economyEngine.js');
const plm = await import('../src/systems/propertyLandlord.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { businessCostLines } = await import('../src/systems/businessCostLines.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 50000000; S.pacing = 'monthly';
  return S;
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);

/* 1. The table covers exactly the 18 countries, every figure modelled. */
{
  assert.deepEqual(Object.keys(tax.TAX_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'the modelled tax table covers the 18 countries and no others');
  for (const id of COUNTRY_IDS) {
    const p = tax.taxProfile(id);
    assert.ok(p.stamp >= 0 && p.legal > 0 && p.vatRate > 0 && p.vatThreshold2026 > 0,
      `${id} has stamp, legal, VAT rate and threshold`);
  }
  assert.equal(tax.taxProfile('sau').selfAssess, false, 'Saudi levies no personal income tax, so no return');
  assert.equal(tax.taxProfile('uae').cgt, 0, 'UAE levies no capital gains tax (modelled)');
}

/* 2. Stamp duty + conveyancing at completion, first-home relief,
      quote = charge in the one purchase core. */
{
  const S = mk('gbr', 35, 2025);
  const first = eco.closingCostsQuote(S, 400000, 'gbr');
  assert.equal(first.words,
    'stamp duty 0 GBP plus conveyancing and legal fees 4,000 GBP (modelled; first-home relief saved 8,000 GBP of stamp duty)',
    'first-home relief waives the stamp duty whole');
  assert.equal(first.native, 4000, 'the total is stamp plus legal');
  S.housing.properties.push({ id: 'old', name: 'Old flat', country: 'gbr', valueInPlayerMoney: 1 });
  const second = eco.closingCostsQuote(S, 400000, 'gbr');
  assert.equal(second.words,
    'stamp duty 8,000 GBP plus conveyancing and legal fees 4,000 GBP (modelled)',
    'a second home pays full stamp duty whole');
  assert.equal(second.native, 12000, 'second-home total unchanged from the old flat 3%');
  assert.equal(eco.closingCostsQuote(mk('egy', 35, 2025), 2000000, 'egy').native, 50000,
    'Egypt total unchanged from the old flat 2.5%');
  assert.equal(eco.closingCostsQuote(mk('sau', 35, 2025), 1000000, 'sau').words,
    'stamp duty 45,000 SAR plus conveyancing and legal fees 5,000 SAR (modelled)',
    'Saudi transfer tax plus legal fees whole');
  assert.equal(eco.closingCostsQuote(mk('gbr', 35, 2025), 600000, 'gbr').reliefNative, 0,
    'first-home relief stops over the modelled cap');
  /* Quote = charge: the purchase core takes price plus the quoted
     closing figure, and stamps the basis for a later gain. */
  const B = mk('gbr', 40, 2025);
  const before = B.money.cash;
  const r = eco.finalizePropertyPurchase(B, { catalogId: 'x', name: 'Test Flat', country: 'gbr',
    city: 'London', tier: 'standard', rooms: 3, shape: 'apartment', areaM2: 80,
    nativeValue: 300000, nativeMonthlyRent: 1500, downInPlayerLocal: 300000, happinessBoost: 4 },
    null, { moveIn: false });
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.closingCostsLocal, 3000, 'first-home closing is legal fees only');
  assert.equal(before - B.money.cash, 303000, 'charge is price plus quoted closing, to the unit');
  assert.equal(r.prop.taxBasisLocal, 303000, 'basis is price plus closing costs');
}

/* 3. Capital gains on a property sale: allowance, main-home exemption,
      no invented gain for an old save, quote = charge at closing. */
{
  const S = mk('gbr', 40, 2025);
  const r = eco.finalizePropertyPurchase(S, { catalogId: 'x', name: 'Test Flat', country: 'gbr',
    city: 'London', tier: 'standard', rooms: 3, shape: 'apartment', areaM2: 80,
    nativeValue: 300000, nativeMonthlyRent: 1500, downInPlayerLocal: 300000, happinessBoost: 4 },
    null, { moveIn: false });
  r.prop.nativeValue = 450000; r.prop.valueInPlayerMoney = 450000; r.prop.conditionPct = 100;
  const q = plm.homeSaleQuote(S, r.prop);
  assert.equal(q.gainWords,
    'Capital gains tax 34,586 GBP (modelled 24% on a gain of 147,000 GBP, after a 2,890 GBP yearly allowance).',
    'the gain quote is whole');
  assert.equal(q.netProceeds, 404164, 'net is gross less fee less capital gains tax');
  const before = S.money.cash;
  const sr = cls.sellOwnedProperty(S, r.prop.id, { complete: true });
  assert.equal(sr.ok, true, sr.msg);
  assert.equal(S.money.cash - before, q.netProceeds, 'closing pays the quoted net, to the unit');
  assert.ok(journalHas(S,
    'Closed the sale of Test Flat at 450,000 GBP, netting 404,164 GBP cash after 2.5% transfer fees and 34,586 GBP capital gains tax (modelled).'),
    'the journal names the tax whole');

  const H = mk('gbr', 40, 2025);
  const hr = eco.finalizePropertyPurchase(H, { catalogId: 'x', name: 'Home', country: 'gbr',
    city: 'London', tier: 'standard', rooms: 3, shape: 'apartment', areaM2: 80,
    nativeValue: 300000, nativeMonthlyRent: 1500, downInPlayerLocal: 300000, happinessBoost: 4 },
    null, { moveIn: true });
  hr.prop.nativeValue = 450000; hr.prop.valueInPlayerMoney = 450000;
  const hq = plm.homeSaleQuote(H, hr.prop);
  assert.equal(hq.capitalGainsTax, 0, 'the main home pays no capital gains tax');
  assert.equal(hq.gainWords,
    'No capital gains tax: this is the home you live in, and your main home is exempt (modelled).',
    'the exemption is plain and whole');

  const old = { id: 'old1', name: 'Old save flat', country: 'gbr', valueInPlayerMoney: 450000, conditionPct: 100 };
  const oq = plm.homeSaleQuote(mk('gbr', 40, 2025), old);
  assert.equal(oq.capitalGainsTax, 0, 'no basis recorded, no gain invented');
  assert.equal(oq.gainWords,
    'No capital gains tax is charged on this sale: what you paid for it was never recorded, so no gain is invented (modelled).',
    'the old-save words are whole');
  /* Egypt taxes the main home's gain in the modelled table. */
  assert.equal(tax.capitalGainsQuote(mk('egy', 40, 2025),
    { country: 'egy', gainLocal: 500000, mainHome: true }).words,
    'Capital gains tax 50,000 EGP (modelled 10% on a gain of 500,000 EGP).',
    'Egypt main-home gain taxed whole');
  /* Era shape: the same gain is taxed lighter in 1970. */
  const e70 = tax.capitalGainsQuote(mk('gbr', 40, 1970), { country: 'gbr', gainLocal: 50000 });
  const e25 = tax.capitalGainsQuote(mk('gbr', 40, 2025), { country: 'gbr', gainLocal: 50000 });
  assert.ok(e70.taxLocal < e25.taxLocal, `1970 tax ${e70.taxLocal} under 2025 tax ${e25.taxLocal} (modelled era)`);
}

/* 4. Investment gains: allowance and losses carried forward, quote =
      charge, Indian crypto losses shelter nothing. */
{
  const S = mk('gbr', 40, 2025);
  S.investments = [{ assetId: 'idx_global', name: 'Index', valueLocal: 80000, costBasisLocal: 100000, lots: [] }];
  const lq = cls.marketSellQuote(S, 'idx_global');
  assert.equal(lq.gainTax, 0, 'a loss pays no tax');
  assert.equal(cls.liquidateMarketAsset(S, 'idx_global').msg, 'Sold Index for 80,000 GBP!',
    'the loss sale result is whole');
  assert.equal(S.money.taxLossCarryLocal, 20000, 'the loss is carried forward');
  S.investments = [{ assetId: 'idx_global', name: 'Index', valueLocal: 150000, costBasisLocal: 100000, lots: [] }];
  const gq = cls.marketSellQuote(S, 'idx_global');
  assert.equal(gq.gainWords,
    'Capital gains tax 4,067 GBP (modelled 15% on a gain of 50,000 GBP, after a 2,890 GBP yearly allowance and 20,000 GBP of losses carried forward).',
    'allowance and carried loss both shelter the gain, whole');
  const before = S.money.cash;
  assert.equal(cls.liquidateMarketAsset(S, 'idx_global').msg,
    'Sold Index for 145,933 GBP after 4,067 GBP capital gains tax (modelled)!',
    'the gain sale result is whole');
  assert.equal(S.money.cash - before, gq.proceeds, 'proceeds are the quote, to the unit');
  assert.equal(S.money.taxLossCarryLocal, 0, 'the carried loss is used up exactly');

  const I = mk('ind', 40, 2025);
  I.investments = [{ assetId: 'cry_btc', name: 'Bitcoin', valueLocal: 500000, costBasisLocal: 1000000, lots: [] }];
  cls.liquidateMarketAsset(I, 'cry_btc');
  assert.equal(tax.lossCarryLocal(I), 0, 'Indian crypto losses are not carried forward');
}

/* 5. Gold: basis recorded at purchase, gain taxed in the quote. */
{
  const S = mk('egy', 40, 2025);
  assert.equal(eco.buyGold21k(S, 100).ok, true, 'gold bought');
  assert.ok(S.money.goldBasisLocal > 0 && S.money.goldBasisGrams === 100, 'basis recorded');
  S.year = 2030;
  const q = eco.goldSaleQuote(S, 100);
  assert.ok(q.capitalGainsTax > 0, 'the gain over basis is taxed');
  assert.equal(q.proceeds, Math.round((q.grossProceeds - q.capitalGainsTax) * 100) / 100,
    'proceeds are gross less spread less tax');
  const before = S.money.cash;
  const r = eco.sellGold21k(S, 100);
  assert.equal(r.ok, true, r.msg);
  assert.equal(Math.round((S.money.cash - before) * 100) / 100, q.proceeds,
    'the sale pays the quoted proceeds');
  assert.ok(r.msg.includes('Capital gains tax of'), 'the result names the tax');
}

/* 6. VAT registration: over the threshold the month remits it as its
      own cost line; under it, or before it existed, nothing. */
{
  const S = mk('deu', 40, 2025);
  const over = tax.vatQuote(S, { country: 'deu', name: 'Shop' },
    { revenue: 10000, costs: 7000, other: 4000, rent: 1000 });
  assert.equal(over.label,
    'VAT paid over (modelled 19%, registered: takings over 24,470 EUR a year)',
    'the registered label is whole');
  assert.equal(over.vatLocal, 798, 'net VAT is rate/(1+rate) of takings less taxable costs');
  assert.equal(tax.vatQuote(S, { country: 'deu' },
    { revenue: 1000, costs: 700, other: 400, rent: 100 }).label,
    'Not registered for VAT: takings are under the modelled 24,470 EUR a year threshold.',
    'under the threshold, whole');
  assert.equal(tax.vatQuote(mk('deu', 40, 1965), { country: 'deu' },
    { revenue: 10000, costs: 7000, other: 4000, rent: 1000 }).label,
    'No VAT here in 1965: it starts in 1968 (modelled).', 'era gate whole');
  assert.equal(tax.vatQuote(mk('egy', 40, 2010), { country: 'egy' },
    { revenue: 100000, costs: 70000, other: 40000, rent: 5000 }).label,
    'No VAT here in 2010: it starts in 2016 (modelled).', 'Egypt era gate whole');

  /* In a real business month the VAT line is inside costs, the cost
     lines still add up, and registration is journalled once. */
  const B = mk('deu', 40, 2025, { cash: 50000000 });
  createBusiness(B, 'cafe', 'Test cafe', { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = B.career.businesses.find(b => b.typeId === 'cafe');
  const pl = computeBusinessMonthFull(B, biz);
  assert.ok(pl.vat > 0 && pl.vatRegistered, 'the cafe is over the German threshold and remits VAT');
  assert.equal(businessCostLines(pl).reduce((n, l) => n + l.amount, 0), pl.costs,
    'cost lines including VAT add up to the month costs');
  assert.equal(pl.profit, pl.revenue - pl.costs, 'profit is after VAT');
  assert.ok(biz.vatRegistered && biz.vatRegistered.year === 2025, 'registration is recorded');
  assert.ok((B.journal || []).some(j => String(j.text || j).startsWith('Test cafe is now registered for VAT:')),
    'registration is journalled');
}

/* 7. Self-assessment: gig, creator, rent and business profit on one
      return, withholding credited, wage not taxed twice, late penalty,
      August assessment, Gulf files nothing. */
{
  const S = mk('gbr', 40, 2025, { month: 12 });
  tax.recordSelfTaxMonth(S, { gigGrossThisMonth: 12000, rentalGrossThisMonth: 12000,
    creatorGrossThisMonth: 6000, creatorTaxThisMonth: 600,
    businessProfitThisMonth: 12000, businessTax: 1800, wageGrossThisMonth: 36000 });
  assert.ok(S.money.taxReturnDue && S.money.taxReturnDue.year === 2025, 'the return is due after December');
  S.year = 2026; S.month = 2;
  const q = tax.taxReturnQuote(S);
  assert.equal(q.words,
    'Your 2025 tax return: gig pay 12,000 GBP, creator income 6,000 GBP, rent received 12,000 GBP, business profit 12,000 GBP. Tax on it is 14,354 GBP (modelled, stacked on your wage; the wage itself is not taxed again), and 2,400 GBP was already withheld during the year, so 11,954 GBP is still owed. It is due by the end of April 2026 (modelled).',
    'the return quote is whole');
  const before = S.money.cash;
  assert.equal(tax.fileTaxReturn(S).msg, 'Filed your 2025 tax return: 11,954 GBP paid (modelled).',
    'the filing result is whole');
  assert.equal(before - S.money.cash, q.totalLocal, 'filing charges the quote, to the unit');
  assert.equal(S.money.taxReturnDue, null, 'the return is cleared');
  assert.equal(tax.fileTaxReturn(S).ok, false, 'nothing left to file');

  /* Late: penalty in the quote; unfiled in August, assessed. */
  const L = mk('gbr', 40, 2025, { month: 12 });
  tax.recordSelfTaxMonth(L, { gigGrossThisMonth: 24000 });
  L.year = 2026; L.month = 6;
  assert.equal(tax.taxReturnQuote(L).words,
    'Your 2025 tax return: gig pay 24,000 GBP. Tax on it is 2,388 GBP (modelled, stacked on your wage; the wage itself is not taxed again), so 2,388 GBP is still owed, plus a late penalty of 750 GBP (modelled, 2 months late). It is due by the end of April 2026 (modelled).',
    'the late quote is whole');
  L.month = 8;
  const lbefore = L.money.cash;
  tax.tickSelfTax(L);
  assert.equal(L.money.taxReturnDue, null, 'the August assessment clears the return');
  assert.equal(lbefore - L.money.cash, 3186, 'assessment takes balance plus penalty');
  assert.ok((L.journal || []).some(j => String(j.text || j) ===
    'The tax office assessed your unfiled 2025 return itself: 3,186 GBP was taken (modelled, including a 798 GBP late penalty).'),
    'the assessment is journalled whole');

  /* A refund when withholding overshot. */
  const R = mk('gbr', 40, 2025, { month: 12 });
  tax.recordSelfTaxMonth(R, { creatorGrossThisMonth: 6000, creatorTaxThisMonth: 5000 });
  R.year = 2026; R.month = 2;
  const rq = tax.taxReturnQuote(R);
  assert.ok(rq.totalLocal < 0, 'over-withholding refunds');
  const rbefore = R.money.cash;
  tax.fileTaxReturn(R);
  assert.equal(R.money.cash - rbefore, -rq.totalLocal, 'the refund is the quote');

  /* Gulf: no personal income tax, no return. */
  const G = mk('sau', 40, 2025, { month: 12 });
  tax.recordSelfTaxMonth(G, { gigGrossThisMonth: 50000, rentalGrossThisMonth: 50000 });
  assert.equal(G.money.taxReturnDue || null, null, 'no return where there is no income tax');

  /* Through the real settlement: gig pay lands gross in December and
     the return is due; the Finance tab shows the panel and button. */
  const D = mk('gbr', 40, 2025, { month: 12, cash: 500000 });
  D.money.pendingGigPay = { amount: 2000, label: 'Tutoring', payer: 'Families', dueAbs: 2025 * 12 + 12 };
  eco.settleHouseholdMonth(D);
  assert.equal(D.money.lastMonthSummary.gigGrossThisMonth, 2000, 'gig pay recorded gross');
  assert.ok(D.money.taxReturnDue && D.money.taxReturnDue.gig === 2000, 'the return carries the gig pay');
  D.year = 2026; D.month = 2;
  const html = strip(renderFinanceTabHtml(D, {}));
  assert.ok(html.includes('Your 2025 tax return: gig pay 2,000 GBP.'), 'the Finance panel shows the return');
  assert.ok(html.includes('File the 2025 return'), 'the filing button is on the panel');
}

console.log('weak29-a-tax-depth: all ok');
