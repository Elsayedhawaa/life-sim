/* Weak27 slice C: housing distress.
   Before (measured on 88719ebd): foreclosure auctioned instantly at
   a flat unlabelled 70% and placed the owner in a standard-rent
   lease; one paid month wiped two misses; no arrears cure, no
   forbearance, no rent-arrears plan, no social housing queue, no
   shelter route, negative-equity sales refused outright, and
   shared ownership existed in zero files. All figures modelled. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const hd = await import('../src/systems/housingDistress.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = opts.year ?? 2025; S.month = 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};

/* 1. Mortgage arrears cure: quote is the charge, court cost at 2 misses. */
{
  const S = mk('egy', { cash: 100000 });
  S.housing.properties = [{ id: 'p1', name: 'Flat', country: 'egy', nativeValue: 1000000, valueInPlayerMoney: 1000000, monthsLeft: 100, nativeMonthlyInstallment: 10000, nativeInstallmentRemaining: 1000000, installmentRemaining: 1000000, missedMonths: 2, conditionPct: 100 }];
  S.housing.currentHomeId = 'p1'; S.housing.mode = 'owned';
  const q = hd.mortgageArrearsQuote(S, 'p1');
  assert.equal(q.words, '2 missed instalments on Flat: 20,000 EGP of arrears plus 5,000 EGP modelled court costs, 25,000 EGP in all (modelled). Paying it stops the foreclosure; the modelled court process here runs about 12 months and an auction recovers about 62% of value (modelled).');
  const before = S.money.cash;
  const r = hd.cureMortgageArrears(S, 'p1');
  assert.equal(r.msg, 'You cured the arrears on Flat: 20,000 EGP of missed instalments and 5,000 EGP modelled court costs, 25,000 EGP in all. The foreclosure stops and the missed count is clear.');
  assert.equal(before - S.money.cash, q.totalLocal, 'quote is the charge');
  assert.equal(S.housing.properties[0].missedMonths, 0);
  assert.equal(S.housing.properties[0].nativeInstallmentRemaining, 980000);
  assert.equal(hd.cureMortgageArrears(S, 'p1').ok, false, 'no double cure');
}

/* 2. Forbearance: holiday set, fee capitalised, no cash today, cooldown. */
{
  const S = mk('egy', { cash: 100000 });
  S.housing.properties = [{ id: 'p1', name: 'Flat', country: 'egy', nativeValue: 1000000, valueInPlayerMoney: 1000000, monthsLeft: 100, nativeMonthlyInstallment: 10000, nativeInstallmentRemaining: 1000000, installmentRemaining: 1000000, missedMonths: 1, conditionPct: 100 }];
  const q = hd.mortgageForbearanceQuote(S, 'p1');
  assert.equal(q.holidayMonths, 6); assert.equal(q.feeLocal, 10000);
  const before = S.money.cash;
  assert.equal(hd.agreeMortgageForbearance(S, 'p1').msg,
    'The lender agreed forbearance on Flat: no instalment due for 6 months (modelled), the term runs longer, and the 10,000 EGP modelled fee was added to what you owe. Nothing left your cash today.');
  assert.equal(S.money.cash, before);
  assert.equal(S.housing.properties[0].nativeInstallmentRemaining, 1010000);
  assert.ok(S.housing.properties[0].paymentHolidayUntil >= S.year * 12 + S.month);
  assert.equal(hd.agreeMortgageForbearance(S, 'p1').ok, false, 'cooldown refuses a second grant');
}

/* 3. Foreclosure: country auction figure, homeless not a magic lease. */
{
  const S = mk('egy', { cash: -100000 });
  S.money.savings = 0; S.career.job = null; S.career.employed = false;
  S.housing.properties = [{ id: 'p1', name: 'Flat', country: 'egy', nativeValue: 1000000, valueInPlayerMoney: 1000000, monthsLeft: 100, nativeMonthlyInstallment: 10000, nativeInstallmentRemaining: 900000, installmentRemaining: 900000, missedMonths: 2, conditionPct: 100 }];
  S.housing.currentHomeId = 'p1'; S.housing.mode = 'owned'; S.housing.currentHomeName = 'Flat';
  settleHouseholdMonth(S);
  assert.equal(S.housing.properties.length, 0, 'third miss forecloses');
  assert.equal(S.housing.mode, 'homeless', 'no standard-rent lease appears');
  assert.ok(S.journal.some(j => /auctioned it for 620,000 EGP \(modelled 62% of value here\)/.test(j.text)),
    'Egypt auction recovery is the modelled 62%: ' + S.journal.map(j => j.text).join(' | '));
  const loan = S.money.loans.find(l => /Foreclosure shortfall/.test(l.label));
  assert.ok(loan && loan.balance > 280000, 'shortfall loan stands: ' + JSON.stringify(loan));
}

/* 4. Rent arrears court stage and plan: debt spreads, case withdrawn. */
{
  const S = mk('usa', { cash: 1000 });
  S.housing.mode = 'rent'; S.housing.monthlyRent = 1000; S.housing.currentHomeId = 'f';
  S.housing.playerLease = { id: 'l', status: 'active', country: 'usa', homeId: 'f', deposit: 1000, landlord: 'L', rentArrears: 2500 };
  S.money.missedRentMonths = 2;
  const q = hd.rentCourtQuote(S);
  assert.equal(q.words, '2,500 USD of rent is unpaid (2 missed months). Your landlord can take it to the local Housing Court: modelled 1 month notice, about 2 months in court, about 1,000 USD of modelled court costs. A payment plan spreads the arrears over 6 months at 0% (modelled) and the landlord withdraws the case while you keep to it.');
  assert.equal(hd.agreeRentArrearsPlan(S).msg,
    'You agreed a rent arrears plan: the 2,500 USD unpaid rent is now a 0% plan over 6 months (modelled), 417 USD a month. The landlord withdraws the court case while you keep to it; the debt did not vanish.');
  assert.equal(S.housing.playerLease.rentArrears, 0);
  assert.equal(S.money.missedRentMonths, 0);
  assert.equal(S.money.loans.at(-1).balance, 2500);
  assert.equal(hd.agreeRentArrearsPlan(S).ok, false, 'no second plan on cleared arrears');
}

/* 5. Shelter then social housing: priority wait, quote is the charge. */
{
  const S = mk('gbr');
  S.housing.mode = 'homeless'; S.housing.currentHomeName = 'No home';
  const sq = hd.shelterQuote(S);
  assert.equal(sq.monthlyLocal, 137);
  const before = S.money.cash;
  assert.equal(hd.enterShelter(S).msg,
    'You took a bed in a homelessness hostel for 137 GBP this month (modelled). It renews month by month while you can pay; a social housing application still runs from here.');
  assert.equal(before - S.money.cash, sq.monthlyLocal);
  assert.equal(hd.applySocialHousing(S).msg,
    'You joined the council / housing association housing list. The modelled wait is about 15 months; rent when offered is about 412 GBP a month (modelled).');
  assert.equal(hd.acceptSocialHousing(S).ok, false, 'offer not ready during the wait');
  S.year += 3;
  const aq = hd.socialHousingQuote(S);
  assert.equal(aq.ready, true);
  const b2 = S.money.cash;
  const r = hd.acceptSocialHousing(S);
  assert.equal(r.ok, true, r.msg);
  assert.equal(b2 - S.money.cash, aq.totalLocal, 'accept quote is the charge');
  assert.equal(S.housing.mode, 'rent');
  assert.equal(S.housing.monthlyRent, aq.rentLocal);
  assert.equal(S.housing.playerLease.social, true);
}

/* 6. Shared ownership: buy a share, net worth counts only the share,
      staircase up, association rent falls; era gate before 1980. */
{
  const S = mk('gbr');
  const q = hd.sharedOwnershipQuote(S, 'std_gbr_0', 25);
  /* Weak29-A repin: closing on the full 281,900 deed value was
     8,457 (3% flat); first-home relief now waives the 2% stamp duty
     for a buyer who owns no home under the modelled cap, leaving
     the 1% conveyancing and legal fees, 2,819. Quote = charge
     below still holds to the unit. */
  assert.equal(q.words, 'Buy 25% of Zone 3 Studio Flat for 70,475 GBP plus 2,819 GBP modelled closing costs, and rent the other 75% from the housing association at about 485 GBP a month (modelled 2.75%/yr of the unowned share). You can staircase up in 10% steps; at 100% the rent stops.');
  const before = S.money.cash;
  const r = hd.buySharedOwnership(S, 'std_gbr_0', 25);
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - S.money.cash, q.totalLocal, 'quote is the charge');
  assert.equal(netWorthLines(S).find(l => l.id === 'home:' + r.prop.id).value, 70475,
    'net worth counts the owned share only');
  const st = hd.staircaseQuote(S, r.prop.id);
  const b2 = S.money.cash;
  assert.equal(hd.staircaseSharedOwnership(S, r.prop.id).msg,
    'You staircased Zone 3 Studio Flat to 35% for 28,472 GBP in all (modelled costs included). Association rent is now about 420 GBP a month.');
  assert.equal(b2 - S.money.cash, st.totalLocal);
  assert.equal(r.prop.sharedOwnership.sharePct, 35);
  const old = mk('gbr', { year: 1970 });
  assert.equal(hd.sharedOwnershipQuote(old, 'std_gbr_0', 25).ok, false, 'no shared ownership in 1970');
  assert.match(hd.sharedOwnershipQuote(old, 'std_gbr_0', 25).words, /does not exist here in 1970 \(modelled; it starts around 1980\)/);
  const egy = mk('egy');
  assert.equal(hd.sharedOwnershipQuote(egy, 'std_gbr_0', 25).ok, false, 'no Egyptian shared ownership route');
}

/* 7. Negative equity sale closes with a named shortfall loan. */
{
  const S = mk('gbr', { cash: 100 });
  S.housing.properties = [{ id: 'p9', name: 'Neg Flat', country: 'gbr', nativeValue: 100000, valueInPlayerMoney: 100000, monthsLeft: 100, nativeMonthlyInstallment: 1000, nativeInstallmentRemaining: 150000, installmentRemaining: 150000, missedMonths: 0, conditionPct: 100 }];
  S.housing.currentHomeId = 'p9'; S.housing.mode = 'owned';
  const q = hd.negativeEquityQuote(S, S.housing.properties[0]);
  assert.equal(q.shortfallLocal, 52500);
  const listed = cls.sellOwnedProperty(S, 'p9');
  assert.match(listed.msg, /this home is in negative equity: the shortfall of about 47,625 GBP to 64,200 GBP becomes a modelled loan at 12%\/yr over 24 months/);
  const done = cls.sellOwnedProperty(S, 'p9', { complete: true });
  assert.equal(done.msg, 'Sold Neg Flat. The 52,500 GBP negative-equity shortfall is now a modelled loan at 12%/yr over 24 months.');
  assert.equal(S.housing.properties.length, 0);
  assert.equal(S.money.cash, 100, 'cash the seller does not have is not taken');
  assert.equal(S.money.loans.at(-1).balance, 52500);
}

/* 8. Country/era spread and the Home tab panel renders the routes. */
{
  assert.equal(hd.housingDistressProfile('ita', 2025).foreclosureMonths, 18);
  assert.equal(hd.housingDistressProfile('ita', 1970).foreclosureMonths, 23);
  assert.equal(hd.housingDistressProfile('nld', 2025).socialWaitMonths, 60);
  assert.equal(hd.housingDistressProfile('egy', 2000).socialName, 'municipal poor-relief housing');
  const S = mk('gbr');
  S.housing.mode = 'homeless';
  const html = views.renderRealEstateTabHtml(S, { reSub: 'myhome' });
  const text = strip(html);
  assert.match(text, /Housing help & distress/);
  assert.match(text, /council \/ housing association housing/);
  assert.match(text, /modelled/);
}
console.log('PASS weak27-c-housing-distress');
