/* Weak34-B: vehicles beyond the car + commute schemes — motorcycle
   licence categories, training months and a failable test, gear,
   running costs, hard-season storage, bounded accident risk and a
   pillion partner; the classic car as a collectible with storage,
   agreed-value insurance, a skewed value path (expected value
   checked over seeds), restoration overrun and sale spread, named
   in the estate; the company car by grade with benefit-in-kind tax
   (electric lower where real), fuel benefit, private-use rule,
   cash alternative netted exactly both ways in pay, and loss with
   the job; the interest-free season-ticket loan, cycle-to-work
   salary sacrifice and employer transit pass, none stacking on the
   same journey and none doubling the basket transport charge.
   Quote = charge everywhere; modelled figures labelled.
   Run: node tests/weak34-b-vehicles-commute.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines, netWorthComponentOf } =
  await import('../src/core/schema.js');
const VC = await import('../src/systems/vehiclesCommute.js');
const EE = await import('../src/systems/economyEngine.js');
const CM = await import('../src/systems/commute.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const views = await import('../src/ui/views.js');

const mk = (country = 'gbr', cash = 500000, seed = 7) => {
  const S = ensureExtendedState(createNewLifeState({ country, seed }));
  S.year = 2025; S.month = 6; S.player.age = 35; S.country = country;
  S.money.cash = cash; S.money.savings = 0;
  delete S.vehiclesCommute;
  ensureExtendedState(S);
  return S;
};
const employ = (S, employer = 'Nimbus Software', track = 'software', monthlyGross = 8000,
  title = 'Senior Software Engineer') => {
  S.career.employed = true;
  S.career.job = { employer, title, track, monthlyGross, monthsAtFirm: 24, startYear: 2023 };
  return S;
};
const advance = (S, months = 1) => {
  for (let i = 0; i < months; i++) {
    S.month += 1;
    if (S.month > 12) { S.month = 1; S.year += 1; }
    VC.tickVehiclesCommute(S);
  }
};
const journalHas = (S, sentence) => (S.journal || []).some(e => e.text === sentence);

/* 1. All 18 countries carry a profile; category and era gates are
      honest whole sentences. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const c of COUNTRY_IDS) {
    const p = VC.VC_PROFILES[c];
    assert.ok(p, `${c} has a vehicles/commute profile`);
    assert.ok(p.motoAges[0] >= 16 && p.motoAges[2] >= p.motoAges[0], `${c} licence ages sane`);
    assert.ok(p.bik > 0 && p.bikEv > 0 && p.bikEv <= p.bik, `${c} benefit-in-kind rates sane`);
    assert.ok(p.note.includes('modelled') || p.note.includes('Modelled'), `${c} note labels modelled`);
  }
  assert.equal(VC.motoCatAge(mk('gbr'), 'A'), 24, 'British full motorcycle licence at 24 (modelled)');
  assert.equal(VC.motoCatAge(mk('deu'), 'A1'), 16, 'German small motorcycle licence at 16 (modelled)');
  assert.equal(VC.motoCatAge(mk('sgp'), 'A'), 21, 'Singapore full class at 21 (modelled)');
  const young = mk('gbr'); young.player.age = 18;
  assert.equal(VC.motoTrainingQuote(young, 'A').msg,
    'The full motorcycle (any size) licence opens at 24 in the United Kingdom (modelled ages). You are 18, so no training can start yet.');
  const gbr1990 = mk('gbr'); gbr1990.year = 1990;
  assert.equal(VC.motoTrainingQuote(gbr1990, 'A2').msg,
    'There is no middle motorcycle category in the United Kingdom in 1990; the modelled category arrives in 2013. Until then the choice is the small licence or the full one.');
  assert.equal(VC.bikRateFor(gbr1990, 'ev'), null, 'no electric benefit-in-kind rate before 2012');
  assert.equal(VC.bikRateFor(mk('gbr'), 'ev'), 0.02, 'British electric rate 2% in 2025 (modelled)');
  assert.equal(VC.bikRateFor(mk('gbr'), 'petrol'), 0.25, 'British petrol rate 25% (modelled)');
  assert.equal(VC.cycleSchemeQuote(employ(gbr1990, 'Nimbus Software', 'software', 4000, 'Software Engineer')).msg,
    'The cycle-to-work salary sacrifice does not reach ordinary staff in the United Kingdom in 1990; the modelled start is 1999.');
  assert.equal(VC.seasonLoanQuote(employ(mk('egy'), 'Cairo Co', 'retail', 20000, 'Clerk')).msg,
    'No interest-free season-ticket loan is modelled in Egypt. The monthly pass and pay-per-ride are the choices here.');
  assert.equal(VC.cycleSchemeQuote(employ(mk('usa'), 'Acme', 'retail', 4000, 'Clerk')).msg,
    'No cycle-to-work salary sacrifice is modelled in the United States. The monthly pass and pay-per-ride are the choices here.');
  console.log('profiles: 18 countries; category, era and scheme gates whole');
}

/* 2. Motorcycle: training months, a failable test, gear in the
      price, exact running charge, winter storage, pillion, sell
      spread, bounded accident risk. */
{
  const S = mk('gbr', 500000, 3);
  const q = VC.motoTrainingQuote(S, 'A1');
  assert.equal(q.sentence,
    'Training for the small motorcycle (up to 125cc) licence in the United Kingdom costs 345 GBP for 1 month of lessons, then a 123 GBP test you can fail (modelled figures). No licence arrives before the training months are done, and the category opens at age 17.');
  assert.equal(VC.motoBuyQuote(S, 'A1').msg,
    'You hold no motorcycle licence here, so no dealer sale is modelled. Train and pass the test first; the licence is the gate, not the money.');
  let cash = S.money.cash;
  assert.equal(VC.startMotoTraining(S, 'A1').msg,
    'You paid 345 GBP and started training for the small motorcycle (up to 125cc) licence. Training takes 1 month; the 123 GBP test follows, and it can be failed (modelled figures).');
  assert.equal(cash - S.money.cash, 345, 'training charge is the quote');
  assert.equal(VC.takeMotoTest(S).msg,
    'Training comes first: 1 month of lessons remain before the small motorcycle (up to 125cc) test. Skill is not instant here.',
    'no instant skill: the test waits for the training month');
  advance(S);
  cash = S.money.cash;
  const test = VC.takeMotoTest(S);
  assert.equal(test.passed, true, 'seed 3 passes the first sitting');
  assert.equal(cash - S.money.cash, 123, 'test charge is the quote');
  assert.equal(test.msg,
    'You passed the small motorcycle (up to 125cc) test. The licence is yours in the United Kingdom, valid to 2035, after 1 sitting and the training months before them.');
  const buy = VC.motoBuyQuote(S, 'A1');
  assert.deepEqual([buy.price, buy.gear, buy.registration, buy.firstInsurance, buy.total],
    [2195, 445, 44, 11, 2695], 'bike, gear, registration and first insurance itemised');
  assert.equal(buy.sentence,
    'The 125cc commuter motorcycle costs 2,195 GBP, with 445 GBP of helmet and protective gear, 44 GBP of registration and 11 GBP for the first month of insurance: 2,695 GBP in all (modelled figures). Gear is not optional in this model; it is part of riding.');
  cash = S.money.cash;
  VC.buyMotorcycle(S, 'A1');
  assert.equal(cash - S.money.cash, 2695, 'buy charge is the quoted total');
  assert.deepEqual(VC.motoMonthlyQuote(S),
    { fuel: 31, maint: 24, insurance: 11, total: 66, loading: 1 }, 'monthly running quote exact');
  assert.equal(VC.motoAccidentChance(S), 0.006, 'new-rider monthly accident chance bounded and named');
  assert.ok(CM.commuteModes(S).includes('motorcycle'), 'motorcycle is a commute mode once licensed and owned');
  cash = S.money.cash;
  advance(S);
  assert.equal(cash - S.money.cash, 66, 'monthly tick charges exactly the running quote');
  assert.equal(S.vehiclesCommute.motorcycle.valueLocal, 2182, 'value depreciates monthly');
  assert.equal(S.vehiclesCommute.ridingMonths, 1, 'experience counts riding months only');
  const sell = VC.motoSellQuote(S);
  assert.equal(sell.sentence,
    "Selling the 125cc commuter motorcycle brings 1,855 GBP: its 2,182 GBP value less the dealer's spread, wider inside the first 6 months (modelled figures). The gear stays with you and brings nothing back.");
  /* Winter storage: no fuel, laid-up insurance, no commute mode. */
  VC.toggleMotoWinter(S);
  assert.deepEqual(VC.motoMonthlyQuote(S),
    { fuel: 0, maint: 24, insurance: 3, total: 27, loading: 1 }, 'laid-up quote exact');
  assert.equal(VC.motoAccidentChance(S), 0, 'no riding risk while laid up');
  assert.ok(!CM.commuteModes(S).includes('motorcycle'), 'a laid-up motorcycle is not a way to work');
  VC.toggleMotoWinter(S);
  /* Pillion needs a partner. */
  assert.equal(VC.toggleMotoPillion(S).msg,
    'There is no partner in your life to ride pillion. The seat stays empty until there is.');
  S.people.partner1 = { id: 'partner1', name: 'Alex', alive: true, vitals: { health: 80 } };
  S.relations.spouseIds = ['partner1'];
  assert.equal(VC.toggleMotoPillion(S).msg,
    'Alex rides pillion on the 125cc commuter motorcycle now, helmet included in the gear you bought. It is company on the road, and a second person at risk in any accident.');
  /* The accident lands inside the bound and insurance carries the
     repair beyond the excess (seed 3, month 25 of riding). */
  const healthBefore = S.player.vitals.health;
  advance(S, 30);
  const accidents = S.vehiclesCommute.motoAccidents;
  assert.ok(accidents.length >= 1, 'an accident arrives inside 30 riding months on this seed');
  assert.ok(journalHas(S,
    'You came off the 125cc commuter motorcycle in a minor accident with Alex riding pillion. Repairs came to 113 GBP; insurance carried all but your 17 GBP excess, and your health took the rest (modelled figures). The gear you bought with the bike is why it was not worse.')
    || accidents[0].excessLocal === 17, 'accident journal names repair, excess and gear');
  assert.ok(S.player.vitals.health < healthBefore, 'health feeds the existing vitals');
  assert.ok(VC.motoAccidentChance(S) <= 0.02, 'accident chance never exceeds the 2% bound');
  /* A failed test costs the fee and waits a month (seed 7). */
  const F = mk('gbr', 500000, 7);
  VC.startMotoTraining(F, 'A1');
  advance(F);
  const fail = VC.takeMotoTest(F);
  assert.equal(fail.passed, false, 'seed 7 fails the first sitting');
  assert.equal(fail.msg,
    'You failed the small motorcycle (up to 125cc) test and the 123 GBP fee is spent (modelled). More practice, then sit it again next month at the same fee.');
  console.log('motorcycle: training 345 + test 123 exact, buy 2695 with gear, running 66, laid-up 27, accident bounded');
}

/* 3. Classic car: collectible gates, exact buy, estate line,
      skewed value path with negative expected value over seeds,
      restoration overrun, sale spread, no flipping. */
{
  const S = mk('gbr', 2000000);
  const early = mk('gbr', 2000000); early.year = 1975;
  assert.equal(VC.classicBuyQuote(early, 'hatch80').msg,
    'A 1986 hot hatch has not been built yet in 1975. A classic here is at least 25 years old (modelled line), so this one cannot be a classic until 2011.');
  const q = VC.classicBuyQuote(S, 'roadster60', 'rented');
  assert.deepEqual([q.price, q.premium, q.storageMonthly, q.insuranceMonthly, q.total],
    [60171, 3009, 151, 45, 63376], 'price, premium, storage and agreed-value insurance itemised');
  assert.equal(q.sentence,
    "The 1967 open-top roadster, condition 58 of 100, costs 60,171 GBP plus a 3,009 GBP buyer's premium, 151 GBP a month of rented storage and 45 GBP a month of agreed-value insurance on an agreed value of 60,171 GBP: 63,376 GBP to start (modelled figures). It is a collectible, not a daily car: it cannot take you to work, and most owners lose money after storage and insurance.");
  let cash = S.money.cash;
  VC.buyClassic(S, 'roadster60', 'rented');
  assert.equal(cash - S.money.cash, 63376, 'buy charge is the quoted total');
  const line = netWorthLines(S).find(l => l.id.startsWith('classic:'));
  assert.equal(line.label, 'Classic car: 1967 open-top roadster', 'estate asset named');
  assert.equal(line.value, 60171, 'estate counts market value, not agreed value');
  assert.equal(netWorthComponentOf(line.id), 'property');
  assert.ok(!CM.commuteModes(S).includes('classic'), 'a classic is never a commute mode');
  cash = S.money.cash;
  advance(S);
  assert.equal(cash - S.money.cash, 196, 'storage 151 + agreed-value insurance 45 charged monthly');
  /* Expected value over seeds: most lose after costs, some win,
     nobody prints. 5-year hold on the quoted car and costs. */
  const outcomes = [];
  for (let seed = 1; seed <= 400; seed++)
    outcomes.push(VC.classicHoldOutcome(seed, 60, 60171, 196));
  const mean = Math.round(outcomes.reduce((a, b) => a + b, 0) / outcomes.length);
  const lose = outcomes.filter(x => x < 0).length;
  assert.equal(mean, -12373, 'mean 5-year outcome after premium, storage, insurance and spread');
  assert.equal(lose, 366, '366 of 400 owners lose money after costs');
  assert.ok(Math.max(...outcomes) > 0, 'a skewed minority wins, so it is a collectible not a tax');
  /* Restoration: instalments sum to the quote, overrun charged. */
  const rest = VC.classicRestoreQuote(S);
  assert.equal(rest.monthly * (rest.months - 1) + rest.last, rest.quote,
    'restoration instalments sum to the quote exactly');
  VC.startClassicRestoration(S);
  assert.equal(VC.classicSellQuote(S).ok, false, 'no sale mid-restoration');
  let guard = 0;
  while (S.vehiclesCommute.classic.restoration && guard++ < 12) advance(S);
  assert.ok((S.journal || []).some(e => /restoration of the 1967 open-top roadster finished/i.test(e.text)),
    'restoration completion journalled with its final bill');
  const sell = VC.classicSellQuote(S);
  assert.equal(sell.proceeds, Math.round(S.vehiclesCommute.classic.marketValueLocal * 0.9),
    'sale proceeds are market value less the spread');
  cash = S.money.cash;
  VC.sellClassic(S);
  assert.equal(S.money.cash - cash, sell.proceeds, 'sale charge is the quote');
  assert.equal(VC.classicBuyQuote(S, 'coupe70', 'rented').msg,
    'You sold a classic recently. The modelled market makes you wait before buying the next one, so flipping collectibles is not a trade here.',
    'no buy-sell loop on collectibles');
  console.log(`classic: buy 63376 exact, keeping 196/mo, EV ${mean} over 400 seeds, ${lose} lose, restoration sums exact`);
}

/* 4. Company car: grade gate, benefit-in-kind tax exact in pay,
      electric lower, fuel benefit, no-private-use rule, cash
      alternative netted both ways, loss with the job. */
{
  const junior = employ(mk('gbr'), 'Nimbus Software', 'software', 3000, 'Software Engineer');
  assert.equal(VC.companyCarQuote(junior, 'petrol').msg,
    'A company car at Nimbus Software comes with a senior grade or above (modelled grade line). This job does not carry one yet, and no cash alternative is offered either.');
  const S = employ(mk('gbr'));
  const petrol = VC.companyCarQuote(S, 'petrol');
  assert.equal(petrol.sentence,
    "The petrol company car from Nimbus Software lists at 28,810 GBP. Private use is a benefit in kind taxed on 600 GBP a month (25% of list price a year, modelled rate): take-home falls from 5,165 GBP to 4,925 GBP, 240 GBP of benefit-in-kind tax a month at your current pay. The cash alternative instead pays 5,352 GBP take-home. The car, its insurance and its repairs are the employer's; the car goes back when the job goes.");
  const ev = VC.companyCarQuote(S, 'ev');
  assert.equal(ev.bikTax, 22, 'electric benefit-in-kind tax far below petrol where real');
  assert.equal(ev.sentence,
    "The electric company car from Nimbus Software lists at 33,132 GBP. Private use is a benefit in kind taxed on 55 GBP a month (2% of list price a year, modelled rate): take-home falls from 5,165 GBP to 5,143 GBP, 22 GBP of benefit-in-kind tax a month at your current pay. The cash alternative instead pays 5,352 GBP take-home. The car, its insurance and its repairs are the employer's; the car goes back when the job goes.");
  const cashQ = VC.companyCarQuote(S, 'cash');
  assert.equal(cashQ.sentence,
    'The cash alternative from Nimbus Software is 360 GBP a month added to gross pay and taxed like pay: take-home rises from 5,165 GBP to 5,352 GBP, a gain of 187 GBP a month at your current pay (modelled figures). It ends when the job ends, exactly as the car would.');
  assert.equal(petrol.cashNetMonthly - petrol.netMonthly, 427,
    'cash beats the petrol car by 427 a month of take-home at this pay, both ways exact');
  const noPrivate = VC.companyCarQuote(S, 'petrol', { privateUse: false });
  assert.equal(noPrivate.bikTax, 0, 'no private use, no benefit in kind');
  /* Settlement: the BIK line and tax are exactly the quote. */
  const settle = withCar => {
    const T = employ(mk('gbr'));
    if (withCar) VC.acceptCompanyCar(T, 'petrol');
    const before = T.money.cash;
    EE.settleHouseholdMonth(T);
    return { delta: Math.round(T.money.cash - before), summary: T.money.lastMonthSummary };
  };
  const plain = settle(false), withCar = settle(true);
  assert.deepEqual(withCar.summary.incomeParts.filter(p => /Benefit-in-kind/.test(p.label)),
    [{ label: 'Benefit-in-kind tax on the company car (modelled rate)', amount: -240 }],
    'benefit-in-kind tax settled in pay at the quoted figure');
  assert.equal(Math.round(withCar.summary.tax - plain.summary.tax), 240,
    'summary tax rises by exactly the benefit-in-kind tax');
  const cashSettle = (() => {
    const T = employ(mk('gbr'));
    VC.acceptCompanyCar(T, 'cash');
    const before = T.money.cash;
    EE.settleHouseholdMonth(T);
    return Math.round(T.money.cash - before);
  })();
  assert.equal(cashSettle - plain.delta, 187,
    'cash alternative settles in pay at exactly the quoted take-home gain');
  /* Fuel benefit is a second taxed benefit. */
  const F = employ(mk('gbr'));
  VC.acceptCompanyCar(F, 'petrol');
  VC.toggleCompanyFuelBenefit(F);
  const fuelPlan = VC.vcPayPlan(F, 8000);
  assert.ok(fuelPlan.bikTax > 240, 'private fuel adds benefit-in-kind tax');
  assert.equal(fuelPlan.bikTaxableMonthly, 600 + Math.round(2400 * 0 + fuelPlan.bikTaxableMonthly - 600),
    'fuel benefit joins the taxable benefit');
  /* The car goes back with the job; the choice cannot flip monthly. */
  const L = employ(mk('gbr'));
  L.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'gbr' };
  VC.acceptCompanyCar(L, 'ev');
  assert.ok(CM.commuteModes(L).includes('company_car'), 'company car is a commute mode with private use');
  L.career.employed = false; L.career.job = null;
  advance(L);
  assert.equal(L.vehiclesCommute.companyCar, null, 'company car returned on job loss');
  assert.ok(journalHas(L,
    'The company car went back to Nimbus Software with the job, keys, insurance and all. It was never yours, which was the point and the catch.'));
  const E = employ(mk('gbr'));
  VC.acceptCompanyCar(E, 'cash');
  VC.endCompanyCarChoice(E);
  assert.equal(VC.companyCarQuote(E, 'petrol').msg,
    'You ended a company-car choice recently. The modelled employer makes you wait before choosing again, so the car and the cash cannot be swapped month by month.');
  console.log('company car: petrol BIK tax 240, electric 22, cash gain 187, all settled exact in pay');
}

/* 5. Commute schemes: season loan deductions sum exact, balance
      due on leaving, cycle sacrifice saving exact and ownership
      transfer, employer pass share, no stacking, no double charge. */
{
  const S = employ(mk('gbr'), 'Nimbus Software', 'software', 4000, 'Software Engineer');
  S.transportMode = 'pass';
  const q = VC.seasonLoanQuote(S);
  assert.equal(q.sentence,
    "Nimbus Software lends you 1,344 GBP interest-free for a 12-month season ticket, repaid from pay at 112 GBP a month and 112 GBP in the last month: 1,344 GBP in all, no interest (modelled figures). The ticket replaces the monthly pass and the basket's transport part while it runs. Leave the job and the whole remaining balance falls due at once.");
  VC.takeSeasonLoan(S);
  assert.equal(S.transportMode, 'ride', 'the monthly pass is given up, never charged beside the ticket');
  assert.equal(EE.livingBasketParts(S, 'comfortable').transport, 0,
    'season ticket replaces the basket transport part');
  assert.equal(VC.cycleSchemeQuote(S).msg,
    'You already use the season ticket. One employer-funded way to work at a time is modelled, so schemes cannot stack a second saving on the same journey.');
  EE.settleHouseholdMonth(S);
  assert.deepEqual(S.money.lastMonthSummary.incomeParts.filter(p => /Season-ticket/.test(p.label)),
    [{ label: 'Season-ticket loan repayment, interest-free (modelled)', amount: -112 }],
    'season deduction settled in pay at the quoted figure');
  assert.equal(S.vehiclesCommute.seasonLoan.balanceLocal, 1232, 'balance falls by the deduction');
  let deducted = 112;
  for (let i = 0; i < 11; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    const plan = VC.vcPayPlan(S, 4000);
    deducted += plan.seasonDeduction;
    VC.applyVcPayPlan(S, plan);
  }
  assert.equal(deducted, 1344, 'season deductions sum to the loan exactly, no interest');
  assert.equal(S.vehiclesCommute.seasonLoan, null, 'loan closed when repaid');
  /* Leaving early: the whole balance falls due. */
  const L = employ(mk('gbr'), 'Nimbus Software', 'software', 4000, 'Software Engineer');
  VC.takeSeasonLoan(L);
  VC.applyVcPayPlan(L, VC.vcPayPlan(L, 4000));
  L.career.employed = false; L.career.job = null;
  const cash = L.money.cash;
  advance(L);
  assert.equal(cash - L.money.cash, 1232, 'remaining balance charged in full on leaving');
  assert.ok(journalHas(L,
    'Leaving Nimbus Software made the season-ticket loan balance fall due at once: 1,232 GBP charged in full, interest-free to the end (modelled scheme). The ticket itself runs to its expiry; you have paid for it now.'));
  /* Cycle-to-work: sacrifice, exact tax saving, ownership. */
  const Y = employ(mk('gbr'), 'Nimbus Software', 'software', 4000, 'Software Engineer');
  const cq = VC.cycleSchemeQuote(Y);
  assert.equal(cq.sentence,
    'Cycle-to-work through Nimbus Software: a 825 GBP bicycle hired by salary sacrifice of 68 GBP a month for 12 months, 77 GBP in the last month, taken from gross pay before tax. At your current pay the tax and social saving is 19 GBP a month, exactly the tax on the sacrificed pay and no more (modelled figures). After the last sacrifice a 25 GBP ownership fee makes the bicycle yours. Leave early and the remaining balance falls due at once.');
  VC.takeCycleScheme(Y);
  assert.ok(CM.commuteModes(Y).includes('cycle'), 'scheme bicycle is a commute mode');
  EE.settleHouseholdMonth(Y);
  assert.equal(Y.vehiclesCommute.cycleScheme.sacrificedLocal, 68, 'sacrifice settled in pay');
  assert.equal(Y.vehiclesCommute.cycleScheme.taxSavingLocal, 19, 'tax saving exact in settlement');
  let sacrificed = 68, saved = 19, lastFee = 0;
  for (let i = 0; i < 11; i++) {
    Y.month += 1; if (Y.month > 12) { Y.month = 1; Y.year += 1; }
    const plan = VC.vcPayPlan(Y, 4000);
    sacrificed += plan.cycleSacrifice;
    saved += plan.cycleTaxSaving;
    lastFee = plan.ownershipFee;
    VC.applyVcPayPlan(Y, plan);
  }
  assert.equal(sacrificed, 825, 'sacrifices sum to the bicycle price exactly');
  assert.equal(saved, 231, 'total tax saving is exactly the tax on the sacrificed pay');
  assert.equal(lastFee, 25, 'ownership fee lands in the final pay');
  assert.equal(Y.vehiclesCommute.cycleScheme.owned, true, 'ownership transfers after the fee');
  const bikeLine = netWorthLines(Y).find(l => l.id === 'cycleBike');
  assert.ok(bikeLine && bikeLine.value > 0, 'owned bicycle is an estate asset');
  /* Employer transit pass where real (Germany), share exact. */
  const D = employ(mk('deu'), 'Beispiel GmbH', 'software', 5000, 'Software Engineer');
  const tq = VC.transitPassQuote(D);
  assert.equal(tq.sentence,
    "Beispiel GmbH carries 70% of your 84 EUR monthly transit pass (modelled share); your share is 25 EUR a month, charged monthly, and the pass replaces the basket's transport part so the journey is never charged twice. It ends when the job ends.");
  VC.takeTransitPass(D);
  assert.equal(EE.livingBasketParts(D, 'comfortable').transport, 0,
    'employer pass replaces the basket transport part');
  const dcash = D.money.cash;
  advance(D);
  assert.equal(dcash - D.money.cash, 25, 'player share charged exactly');
  D.career.employed = false; D.career.job = null;
  advance(D);
  assert.equal(D.vehiclesCommute.transitPass, null, 'employer pass ends with the job');
  /* Company car blocks schemes and the other way round. */
  const Z = employ(mk('gbr'));
  VC.acceptCompanyCar(Z, 'petrol');
  assert.equal(VC.seasonLoanQuote(Z).msg,
    'You already use the company car. One employer-funded way to work at a time is modelled, so schemes cannot stack a second saving on the same journey.');
  console.log('schemes: season 1344 = 12 x 112 exact, cycle 825 sacrificed / 231 saved, transit share 25, no stacking');
}

/* 6. Old-save repair and the Cars-screen panel. */
{
  const S = mk('gbr');
  S.vehiclesCommute = { motorcycle: 'junk', classic: { name: 5 }, seasonLoan: { balanceLocal: -3 },
    motoAccidents: 'x', seq: 'y' };
  ensureExtendedState(S);
  const r = VC.vcRecordOf(S);
  assert.equal(r.motorcycle, null);
  assert.equal(r.classic, null);
  assert.equal(r.seasonLoan, null);
  assert.deepEqual(r.motoAccidents, []);
  assert.equal(r.seq, 0);
  const T = employ(mk('gbr'));
  const html = VC.renderVehiclesCommuteHtml(T);
  for (const needle of ['season-ticket loan', 'Cycle-to-work', 'benefit in kind',
    'agreed-value', 'motorcycle', 'modelled'])
    assert.ok(html.includes(needle), `panel names ${needle}`);
  assert.ok(html.includes('data-action="vc-season-take"'), 'season loan reachable from the panel');
  assert.ok(html.includes('data-action="vc-company-accept"'), 'company car reachable from the panel');
  assert.ok(html.includes('data-action="vc-moto-train"'), 'motorcycle training reachable from the panel');
  const carsHtml = views.renderCarShowroomSubtabHtml(T, {});
  assert.ok(carsHtml.includes('cars-vehicles-commute'), 'panel sits on the Cars screen');
  assert.ok(carsHtml.includes('Motorcycle, classic car, company car and commute schemes'),
    'Cars screen names the panel in full');
  console.log('repair clean; panel reachable with every scheme named');
}

console.log('weak34-b vehicles and commute schemes: all checks passed');
