/* Weak36 slice D: property purchase chain, defects and
   first-home schemes.
   Before (measured on weak35 85d8a362, grep-verified):
   "chain collapse", "gazump", "exchange deposit",
   "subsidence", "flood risk", "right to buy", "shared
   equity", "first-time buyer", "help to buy", "self-build"
   and "probate sale" in zero files under src/ and tests/;
   "listed building" only in one test, "cladding" only
   decorative, "EWS1" only in a comment, "bridging" only an
   unrelated phrase. Buying was one instant tap.
   All figures added are modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } =
  await import('../src/core/schema.js');
const pc = await import('../src/systems/propertyChain.js');
const data = await import('../src/data/propertyChainData.js');
const landlord = await import('../src/systems/propertyLandlord.js');
const eco = await import('../src/systems/economyEngine.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 32; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 2000000; S.money.savings = 0;
  S.pacing = 'monthly'; S.career.employed = true;
  S.career.job = { employer: 'Acme', monthlyGross: opts.gross ?? 6000, performance: 60 };
  return S;
};
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    pc.tickPropertyChainAfterSettlement(S);
  }
};
const cheapestChain = S => pc.chainListings(S).filter(l => l.kind === 'chain')
  .sort((a, b) => a.askingNative - b.askingNative)[0];
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);

/* 1. The modelled table: 18 countries, honest forms and eras. */
{
  const keys = Object.keys(data.CHAIN_COUNTRY);
  assert.equal(keys.length, 18, 'all 18 countries carry a purchase-chain rule');
  const gazump = keys.filter(k => data.CHAIN_COUNTRY[k].gazump).sort();
  assert.deepEqual(gazump, ['bra', 'egy', 'gbr', 'ind', 'sau', 'tur', 'uae'],
    'gazumping stands only where the modelled form is non-binding or reservation');
  assert.equal(data.CHAIN_COUNTRY.gbr.depositPct, 0.10);
  assert.equal(data.CHAIN_COUNTRY.deu.depositPct, 0,
    'Germany modelled with no deposit, price due after the notary contract');
  assert.equal(data.CHAIN_COUNTRY.gbr.equity.from, 2013);
  assert.equal(data.CHAIN_COUNTRY.gbr.equity.to, 2023, 'Help to Buy equity loan ends');
  assert.equal(data.CHAIN_COUNTRY.gbr.rtb.from, 1980, 'right to buy is a UK-era scheme');
  assert.equal(keys.filter(k => data.CHAIN_COUNTRY[k].rtb).length, 1,
    'right to buy stands in one country only');
  assert.equal(data.CHAIN_COUNTRY.sgp.selfBuild, false);
  for (const [id, d] of Object.entries(data.CHAIN_DEFECTS)) {
    assert.ok(d.fixPct >= d.chipPct, `${id}: fixing costs at least the chip, no flip printer`);
    assert.ok(d.insuranceLoad > 0, `${id}: insurance loading stands`);
  }
  assert.deepEqual(Object.keys(data.CHAIN_DEFECTS).sort(),
    ['cladding', 'conservation', 'flood', 'listed', 'subsidence', 'unadoptedRoad']);
  /* Era locks speak plainly. */
  const S = mk('gbr', { year: 2025 });
  assert.match(pc.schemeStatus(S).equity.words,
    /does not stand in 2025; it runs 2013-2023 \(modelled\)/);
  assert.match(pc.schemeStatus(mk('egy')).equity.words,
    /No deposit-bonus or shared-equity first-home scheme is modelled in Egypt/);
  assert.match(pc.schemeStatus(mk('gbr', { year: 1975 })).rtb.words,
    /does not stand in 1975/);
}

/* 2. Exact chain conservation, cash: legal + survey + deposit
      + completion = price + closing + survey. Legal lands once. */
{
  const S = mk('gbr');
  const l = cheapestChain(S);
  const q = pc.offerQuote(S, l.id, 100, {});
  const closing = eco.closingCostsQuote(S, l.askingNative, 'gbr'); /* before buying: first-home relief stands */
  assert.equal(q.depositLocal, Math.round(l.askingNative * 0.10));
  const cash0 = S.money.cash;
  const offer = pc.makeOffer(S, l.id, 100, {});
  assert.equal(offer.accepted, true);
  assert.equal(cash0 - S.money.cash, q.legalFeeLocal, 'legal fee exact');
  const survey = pc.orderSurvey(S, 3);
  const ex = pc.exchangeQuote(S);
  assert.equal(ex.depositLocal, q.depositLocal);
  const completionQuote = ex.plan.cashAtCompletionLocal;
  assert.equal(pc.exchange(S).chargedLocal, q.depositLocal, 'exchange deposit exact');
  assert.equal(pc.completeDeal(S).ok, false, 'completion is next month, not the same tap');
  advance(S, 1);
  const beforeComplete = S.money.cash;
  const done = pc.completeDeal(S);
  assert.equal(done.ok, true, done.msg);
  assert.equal(beforeComplete - S.money.cash, completionQuote,
    'completion charges exactly the quoted figure');
  assert.equal(cash0 - S.money.cash,
    l.askingNative + closing.native + survey.chargedLocal,
    'whole chain: price + closing (stamp duty and legal once) + survey');
  assert.equal(done.prop.nativeValue, l.askingNative, 'deed value is the price agreed');
  assert.equal(S.propertyChain.deal, null);
  assert.equal(pc.isFirstHomeBuyer(S), false);
}

/* 3. Mortgage route: deposit counts toward the down payment,
      retention held back for defects, refusal for cladding. */
{
  /* Find a cladding flat in the listings across seeds. */
  let found = null;
  for (let seed = 1; seed < 200 && !found; seed++) {
    const S = mk('gbr', { seed });
    for (const l of pc.chainListings(S).filter(x => x.kind === 'chain')) {
      if (pc.listingDefects(S, l).some(d => d.id === 'cladding')) { found = { S, l }; break; }
    }
  }
  assert.ok(found, 'a cladding listing exists in the seeded listings');
  const { S, l } = found;
  pc.makeOffer(S, l.id, 100, { finance: 'mortgage' });
  pc.orderSurvey(S, 3);
  const ex = pc.exchangeQuote(S);
  assert.equal(ex.ok, false);
  assert.match(ex.words, /lender refuses a mortgage .* fire-safety wall is fixed \(modelled EWS1-style\)/);
  assert.equal(pc.exchange(S).ok, false);
  assert.equal(S.propertyChain.deal.depositPaidLocal, 0, 'no deposit taken on a refused mortgage');
  pc.setDealFinance(S, 'cash');
  assert.equal(pc.exchangeQuote(S).ok, true, 'cash can still buy it, defects and all');
  const lost = S.propertyChain.deal.legalFeeLocal + S.propertyChain.deal.surveyFeeLocal;
  const cashBefore = S.money.cash;
  const walked = pc.walkAway(S);
  assert.equal(walked.lostLocal, lost);
  assert.equal(S.money.cash, cashBefore, 'walking away before exchange charges nothing more');
  assert.ok(S.propertyChain.fallThroughs.some(f => f.catalogId === l.catalogId),
    'the fall-through is recorded for the relist');
}
{
  /* Retention: a defect home on a mortgage holds money back. */
  let found = null;
  for (let seed = 1; seed < 200 && !found; seed++) {
    const S = mk('gbr', { seed });
    for (const l of pc.chainListings(S).filter(x => x.kind === 'chain')) {
      const defects = pc.listingDefects(S, l);
      if (defects.length && l.askingNative < 450000 && !defects.some(d => d.mortgage === 'refuse')) { found = { S, l, defects }; break; }
    }
  }
  assert.ok(found);
  const { S, l } = found;
  S.career.job.monthlyGross = 9000;
  pc.makeOffer(S, l.id, 100, { finance: 'mortgage' });
  pc.orderSurvey(S, 3);
  const chip = pc.renegotiateChip(S);
  const price = S.propertyChain.deal.priceNative;
  if (chip.accepted) assert.equal(price, l.askingNative - chip.chipLocal);
  const ex = pc.exchangeQuote(S);
  assert.ok(ex.plan.retentionLocal > 0, 'lender retention stands');
  assert.equal(ex.plan.downLocal, Math.round(price * 0.20) + ex.plan.retentionLocal);
  assert.equal(pc.exchange(S).ok, true);
  advance(S, 1);
  const done = pc.completeDeal(S);
  assert.equal(done.ok, true, done.msg);
  assert.ok(done.prop.nativeMonthlyInstallment > 0, 'mortgage instalment stands');
  assert.equal(done.prop.purchaseChain.retentionLocal, ex.plan.retentionLocal);
  /* Insurance loading and resale chip while defects stand. */
  done.prop.insurance = { cover: 'full', claims: [] };
  const loaded = landlord.propertyChargesForMonth(S, done.prop).premiumLocal;
  const clean = { ...done.prop, defects: [] };
  const unloaded = landlord.propertyChargesForMonth(S, clean).premiumLocal;
  assert.ok(loaded > unloaded, `defect insurance loading bites (${loaded} > ${unloaded})`);
  const sale = landlord.homeSaleQuote(S, done.prop);
  assert.ok(sale.defectChipPct > 0);
  assert.match(pc.disclosureWords(S, done.prop), /Disclosed on/);
  /* Remediate everything: quote = charge, retention released,
     and the flip still loses money. */
  const paidIn = l.askingNative;
  let fixTotal = 0;
  for (const d of [...data.openDefects(done.prop)]) {
    const rq = pc.remediateQuote(S, done.prop.id, d.id);
    const cashBefore = S.money.cash;
    const rr = pc.remediate(S, done.prop.id, d.id);
    assert.equal(rr.ok, true, rr.msg);
    assert.equal(cashBefore - S.money.cash, rq.costLocal - rq.retentionReleaseLocal);
    fixTotal += rq.costLocal;
  }
  assert.equal(data.openDefects(done.prop).length, 0);
  const saleAfter = landlord.homeSaleQuote(S, done.prop);
  assert.equal(saleAfter.defectChipPct, 0);
  assert.ok(saleAfter.netProceeds < paidIn + fixTotal,
    `buy-defect-fix-flip loses: net ${saleAfter.netProceeds} < paid ${paidIn} + fixes ${fixTotal}`);
}

/* 4. Gazump, gazunder, chain collapse: bounded, fees named. */
{
  let gazumped = null, collapsed = null;
  for (let seed = 1; seed < 300 && (!gazumped || !collapsed); seed++) {
    const S = mk('gbr', { seed });
    const l = pc.chainListings(S).filter(x => x.kind === 'chain')
      .sort((a, b) => b.chainLinks - a.chainLinks)[0];
    const offer = pc.makeOffer(S, l.id, 97, {});
    if (!offer.accepted) continue;
    for (let m = 0; m < 6 && S.propertyChain.deal; m++) {
      advance(S, 1);
      if (S.propertyChain.deal?.gazump && !gazumped) { gazumped = S; break; }
    }
    if (!S.propertyChain.deal && S.propertyChain.fallThroughs
      .some(f => f.why === 'chain-collapsed') && !collapsed) collapsed = S;
  }
  assert.ok(gazumped, 'gazumping happens in a non-binding country');
  const deal = gazumped.propertyChain.deal;
  const rise = deal.gazump.riseLocal;
  const priceBefore = deal.priceNative;
  assert.equal(pc.matchGazump(gazumped).riseLocal, rise);
  assert.equal(deal.priceNative, priceBefore + rise, 'matching raises the price exactly');
  assert.ok(collapsed, 'chains collapse before exchange');
  assert.ok((collapsed.journal || []).some(j => /The chain collapsed above/.test(j.text)
    && /No deposit had been paid, so none is forfeited/.test(j.text)));
  assert.ok(pc.chainCollapseChance({ stage: 'offered', listing: { chainLinks: 9 } }) <= 0.18,
    'collapse risk is bounded');
  /* Binding country: no gazunder, no gazump. */
  const D = mk('deu', { cash: 5000000 });
  const dl = cheapestChain(D);
  pc.makeOffer(D, dl.id, 100, {});
  assert.match(pc.gazunder(D).msg, /Gazundering does not stand here/);
  assert.equal(pc.exchangeQuote(D).depositLocal, 0, 'no deposit in the German modelled form');
  advance(D, 3);
  assert.equal(D.propertyChain.deal?.gazump ?? null, null);
}

/* 5. Probate: discount, grant wait, then exchange. */
{
  const S = mk('gbr');
  const l = pc.chainListings(S).find(x => x.kind === 'probate');
  assert.equal(l.askingNative, Math.round(l.baseNative * 0.92), 'probate discount exact');
  pc.makeOffer(S, l.id, 100, {});
  assert.match(pc.exchangeQuote(S).words, /Probate has not been granted/);
  advance(S, l.probateMonths);
  if (S.propertyChain.deal) {
    assert.equal(pc.exchangeQuote(S).ok, true, 'exchange opens after the grant');
  } else {
    assert.ok(S.propertyChain.fallThroughs.length, 'or the chain collapsed, named');
  }
}

/* 6. Auction: hammer, premium, deadline, bridging. */
{
  const S = mk('gbr', { cash: 120000 });
  const l = pc.chainListings(S).find(x => x.kind === 'auction');
  const q = pc.auctionQuote(S, l.id, 110);
  const cash0 = S.money.cash;
  const bid = pc.auctionBid(S, l.id, 110);
  assert.equal(bid.won, true, bid.msg);
  assert.ok(bid.hammerNative <= q.bidNative);
  assert.equal(cash0 - S.money.cash, bid.chargedLocal);
  assert.equal(bid.chargedLocal, Math.round(bid.hammerNative * 0.10)
    + Math.round(bid.hammerNative * 0.02) + q.legalPackLocal,
    'deposit + premium + legal pack exact');
  const bq = pc.bridgingQuote(S);
  assert.ok(bq.amountLocal > 0 && bq.feeLocal === Math.round(bq.amountLocal * 0.02));
  const bridge = pc.takeBridging(S);
  assert.equal(bridge.loan.balance, bq.amountLocal + bq.feeLocal);
  const done = pc.completeDeal(S);
  assert.equal(done.ok, true, done.msg);
  assert.equal(done.prop.nativeValue, bid.hammerNative,
    'auction bargain is the deed value, not the guide price');
  S.money.cash += bridge.loan.balance; /* a remortgage lands */
  const cashBefore = S.money.cash;
  const repaid = pc.repayBridging(S);
  assert.equal(repaid.chargedLocal, bridge.loan.balance);
  assert.equal(cashBefore - S.money.cash, bridge.loan.balance);
  assert.equal((S.money.loans || []).some(x => x.purpose === 'bridging'), false);
  /* Deadline miss forfeits the deposit. */
  const T = mk('gbr', { cash: 500000 });
  const tl = pc.chainListings(T).find(x => x.kind === 'auction');
  const tbid = pc.auctionBid(T, tl.id, 110);
  assert.equal(tbid.won, true);
  advance(T, 2);
  assert.equal(T.propertyChain.deal, null);
  assert.ok((T.journal || []).some(j => /auction completion deadline .* passed/.test(j.text)));
}

/* 7. First-home schemes: ISA bonus, equity loan, loop blocked. */
{
  const S = mk('gbr', { year: 2020, cash: 400000 });
  assert.equal(pc.openIsa(S).ok, true);
  const cap = pc.isaQuote(S).capYearLocal;
  const save = pc.saveIsa(S, cap);
  assert.equal(save.chargedLocal, cap);
  assert.equal(pc.isaQuote(S).bonusLocal, Math.round(cap * 0.25));
  assert.equal(pc.saveIsa(S, 1).ok, false, 'yearly cap bites');
  const l = cheapestChain(S);
  const offer = pc.makeOffer(S, l.id, 100, { finance: 'mortgage', equity: true, isa: true });
  assert.equal(offer.accepted, true);
  assert.equal(S.propertyChain.deal.equityLocal, Math.round(l.askingNative * 0.20));
  pc.exchange(S); advance(S, 1);
  const done = pc.completeDeal(S);
  assert.equal(done.ok, true, done.msg);
  assert.equal(done.prop.sharedEquity.pctLeft, 0.2);
  assert.equal(S.propertyChain.isa, null, 'deposit account spent into the home');
  /* Equity interest: free for five years, then charged. */
  const cashBefore = S.money.cash;
  advance(S, 1);
  assert.equal(S.money.cash, cashBefore, 'no equity interest inside the free years');
  done.prop.sharedEquity.boughtAbs -= 72; /* six years in */
  const cashBeforeInterest = S.money.cash;
  advance(S, 1);
  assert.ok(S.money.cash < cashBeforeInterest, 'equity interest steps in after year five');
  /* Staircasing tranche exact, sale repays the rest. */
  const eq = pc.equityStaircaseQuote(S, done.prop.id, 10);
  const cashB = S.money.cash;
  assert.equal(pc.payEquityTranche(S, done.prop.id, 10).chargedLocal, eq.totalLocal);
  assert.equal(cashB - S.money.cash, eq.totalLocal);
  assert.equal(done.prop.sharedEquity.pctLeft, 0.1);
  const sale = landlord.homeSaleQuote(S, done.prop);
  assert.equal(sale.sharedEquityLocal, Math.round(sale.grossSale * 0.1));
  /* Loop blocked: no second scheme, no stacking. */
  assert.equal(pc.schemeStatus(S).equity.stands, false);
  const T = mk('gbr', { year: 2022 });
  const tl = cheapestChain(T);
  assert.match(pc.makeOffer(T, tl.id, 100, { equity: true, discount: true }).msg,
    /cannot be stacked/);
  /* Withdrawal charge. */
  const U = mk('gbr', { year: 2020, cash: 100000 });
  pc.openIsa(U); pc.saveIsa(U, 4000);
  const savedBalance = U.propertyChain.isa.balanceLocal;
  const w = pc.withdrawIsa(U);
  assert.equal(w.chargedLocal, Math.round(savedBalance * 0.25), '25% withdrawal charge exact');
  assert.equal(w.refundedLocal, savedBalance - w.chargedLocal);
}

/* 8. Right to buy and discount-market, clawback and resale cap. */
{
  const S = mk('gbr', { cash: 900000 });
  assert.match(pc.rightToBuyQuote(S).words, /for social tenants/);
  S.housing.playerLease = { id: 'lease1', homeId: 'social_1', name: 'Council flat',
    country: 'gbr', deposit: 500, status: 'active',
    startedAt: S.year * 12 + S.month - 72, landlord: 'council', social: true };
  S.housing.mode = 'rent'; S.housing.monthlyRent = 500;
  const q = pc.rightToBuyQuote(S);
  assert.equal(q.ok, true, q.words);
  assert.equal(q.discountPct, Math.min(0.70, 0.35 + 0.01 * 3));
  const cash0 = S.money.cash;
  const bought = pc.buyRightToBuy(S);
  assert.equal(bought.ok, true, bought.msg);
  assert.equal(cash0 - S.money.cash, q.totalLocal - 500,
    'right-to-buy total exact, less the 500 tenancy deposit refunded on move-in');
  assert.equal(bought.prop.nativeValue, q.marketNative);
  const saleNow = landlord.homeSaleQuote(S, bought.prop);
  assert.equal(saleNow.rtbClawbackLocal, q.discountLocal,
    'selling in year one repays the whole discount');
  assert.ok(saleNow.netProceeds < q.totalLocal + q.discountLocal,
    'no instant flip profit through right to buy');
  assert.equal(data.rtbClawbackLocal(bought.prop,
    S.year * 12 + S.month + 61), 0, 'clawback ends after five years');
  assert.equal(pc.rightToBuyQuote(S).ok, false, 'once in a life');
}
{
  const S = mk('gbr', { cash: 500000, gross: 4000 });
  assert.equal(pc.schemeStatus(S).discount.stands, true);
  const l = cheapestChain(S);
  const offer = pc.makeOffer(S, l.id, 100, { discount: true, isa: true });
  assert.equal(offer.accepted, true);
  assert.equal(S.propertyChain.deal.priceNative, Math.round(l.askingNative * 0.70));
  pc.exchange(S); advance(S, 1);
  const done = pc.completeDeal(S);
  assert.equal(done.ok, true, done.msg);
  assert.equal(done.prop.discountMarketPct, 0.30);
  const sale = landlord.homeSaleQuote(S, done.prop);
  assert.ok(sale.grossSale <= Math.round(done.prop.valueInPlayerMoney * 0.70) + 1,
    'resale capped at the same discount');
  const rich = mk('gbr', { gross: 20000 });
  assert.equal(pc.schemeStatus(rich).discount.stands, false, 'income cap bites');
}

/* 9. Self-build: plot, staged drawdown, bounded overrun. */
{
  const S = mk('gbr', { cash: 600000, gross: 12000 });
  const q = pc.selfBuildQuote(S);
  assert.equal(q.ok, true, q.words);
  assert.equal(q.plotLocal, Math.round(q.totalNative * 0.30));
  assert.equal(Math.round(q.stages.reduce((n, st) => n + st.share, 0) * 100), 70);
  const cash0 = S.money.cash;
  assert.equal(pc.startSelfBuild(S).chargedLocal, q.plotLocal);
  let equityPaid = q.plotLocal, overruns = 0, done = null;
  for (let i = 0; i < 4; i++) {
    const sq = pc.selfBuildStageQuote(S);
    assert.ok(sq.overrunLocal <= Math.round(sq.stage.costLocal * 0.12) + 1,
      'overrun bounded at 12% of the stage');
    assert.equal(sq.drawLocal, Math.round(sq.totalLocal * 0.80));
    const r = pc.paySelfBuildStage(S);
    assert.equal(r.ok, true, r.msg);
    equityPaid += sq.equityLocal; overruns += sq.overrunLocal;
    if (r.prop) done = r;
    advance(S, 2);
  }
  assert.ok(done, 'self-build completes');
  assert.equal(done.prop.nativeValue, q.plotLocal + q.buildLocal + overruns,
    'deed value is the whole cost, overruns inside it');
  assert.ok(done.prop.nativeMonthlyInstallment > 0, 'drawn money is now the mortgage');
  assert.equal(S.propertyChain.selfBuild, null);
  assert.match(pc.selfBuildQuote(mk('sgp')).words, /not modelled in Singapore/);
}

/* 10. Old saves and the screen. */
{
  const S = mk('gbr');
  const cash0 = S.money.cash;
  delete S.propertyChain;
  ensureExtendedState(S);
  assert.equal(S.money.cash, cash0, 'loading an old save moves no money');
  assert.equal(S.propertyChain.deal, null);
  const html = pc.renderPropertyChainHtml(S, s => String(s));
  assert.match(html, /Buying a home: chain, survey, defects and first-home help/);
  assert.match(html, /data-action="property-chain"/);
  assert.match(html, /modelled/);
  const l = cheapestChain(S);
  const r = pc.propertyChainAction(S, 'offer', l.id, '100|cash');
  assert.equal(r.accepted, true, 'action dispatch reaches the chain');
  assert.equal(pc.propertyChainAction(S, 'nonsense', '', '').ok, false);
  /* A home with no defect record sells exactly as before. */
  const plain = { name: 'Plain', country: 'gbr', valueInPlayerMoney: 200000, conditionPct: 100 };
  assert.equal(landlord.homeSaleQuote(S, plain).grossSale, 200000);
  assert.equal(landlord.homeSaleQuote(S, plain).sharedEquityLocal, 0);
}
console.log('weak36-d property chain: all assertions passed');
