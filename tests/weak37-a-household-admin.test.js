/* Weak37-A household admin & moving. Residuals only: energy tariff
   switching, broadband/mobile contracts and utility arrears already
   existed (weak29-B, weak16-C) and are not rebuilt. New: removals/
   packing/storage, the change-of-address checklist with named
   friction, mail redirection, final/first meter readings settling
   arrears exact, broadband/mobile deal switching with decaying
   saving and cooling-off, SIM-only/pay-as-you-go, smart and
   prepayment meters, water/sewerage named inside the bill, and the
   TV licence only where real. Modelled and labelled; quote equals
   charge; no record changes nothing for old saves. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const eco = await import('../src/systems/economyEngine.js');
const ub = await import('../src/systems/utilityBills.js');
const ha = await import('../src/systems/householdAdmin.js');
const { formatMoney, COUNTRY_IDS } = await import('../src/data/countries.js');

function life(country = 'gbr', year = 2026, age = 30) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.pacing = 'monthly';
  S.money.cash = 100000000; S.housing.mode = 'rent'; S.housing.monthlyRent = 0;
  S.cars = []; S.activeScene = null; S.sceneQueue = [];
  return S;
}
const tick = (S, canPay = () => true) => ha.tickHouseholdAdminMonthly(S, canPay);

/* Old saves: no record is factor 1, tick no-op, junk heals. */
{
  const S = life();
  assert.equal(ha.householdAdminUtilitiesFactor(S), 1, 'no household-admin record is the standard price');
  assert.equal(tick(S), 0, 'no record, the tick takes nothing');
  S.householdAdmin = { addressRecords: { bank: 'junk', mystery: { staleSinceMonthIndex: 5 } },
    meter: { kind: 'magic', sinceMonthIndex: 5 }, tvLicence: { status: 'free', sinceMonthIndex: 5 },
    storage: { untilMonthIndex: 'soon', monthlyLocal: -5 }, switches: { gym: { lastSwitchMonthIndex: 5 } } };
  ha.ensureHouseholdAdmin(S);
  assert.deepEqual(S.householdAdmin.addressRecords, {}, 'junk address records heal away');
  assert.equal(S.householdAdmin.meter, null, 'a junk meter heals to standard');
  assert.equal(S.householdAdmin.tvLicence, null, 'a junk licence record heals away');
  assert.equal(S.householdAdmin.storage, null, 'junk storage heals away');
  assert.deepEqual(S.householdAdmin.switches, {}, 'junk switch history heals away');
  assert.equal(ha.householdAdminUtilitiesFactor(S), 1, 'healed junk still moves nothing');
}

/* Moving: quote equals charge by size/distance, packing and storage
   named, checklist stale, storage charges its quoted month three
   times and stops, friction lands once per stale record after the
   grace, updating a record clears only that record. */
{
  const S = life();
  const q = ha.removalsQuote(S, 'same', false, 3);
  assert.equal(q.words,
    `Removals across town for a 2-bedroom home: ${formatMoney(q.removalsLocal, S.country)} (modelled), plus storage ${formatMoney(q.storageMonthlyLocal, S.country)} a month for 3 months. Registering the move puts your bank, employer, driving licence and passport/ID address records on the checklist to update.`);
  assert.ok(ha.removalsQuote(S, 'abroad').removalsLocal > ha.removalsQuote(S, 'city').removalsLocal
    && ha.removalsQuote(S, 'city').removalsLocal > q.removalsLocal,
    'removals rise with distance (modelled)');
  const cash0 = S.money.cash;
  const moved = ha.registerMove(S, 'same', false, 3);
  assert.equal(moved.msg,
    `Move registered (modelled): removals ${formatMoney(q.totalLocal, S.country)} paid. Now update your bank, employer, driving licence and passport/ID address records, or redirect your mail.`);
  assert.equal(cash0 - S.money.cash, q.totalLocal, 'removals quote equals charge');
  assert.deepEqual(ha.staleAddressRecords(S), ['bank', 'employer', 'licence', 'passport'],
    'every record is stale after a move');
  assert.equal(ha.registerMove(S, 'same').ok, false, 'a second move inside three months is refused');
  assert.equal(ha.updateAddressRecord(S, 'bank').msg,
    'Bank address updated. Still to update: employer, driving licence, passport/ID.');
  /* Storage months 6, 7, 8 charge exact; month 9 does not. The
     licence friction fee lands in month 9 (three months stale). */
  assert.equal(tick(S), q.storageMonthlyLocal, 'storage month one charges the quoted month');
  S.month = 7; assert.equal(tick(S), q.storageMonthlyLocal, 'storage month two charges the quoted month');
  S.month = 8; assert.equal(tick(S), q.storageMonthlyLocal, 'storage month three charges the quoted month');
  S.month = 9;
  const frictionFee = Math.round(ub.energyBaseMonthlyLocal(S) * 0.2);
  assert.equal(tick(S), frictionFee, 'storage stops and the stale licence fee lands exact');
  assert.equal(tick(S), 0, 'friction lands once per record, never monthly');
  const texts = S.journal.map(j => j.text);
  assert.ok(texts.some(t => t === `Your driving licence still shows the old address. Updating it late drew a bounded fine (modelled); the record itself still needs updating. It cost ${formatMoney(frictionFee, S.country)}.`),
    'the licence friction is named whole');
  assert.ok(texts.some(t => t.startsWith('Your employer still holds the old address')),
    'the employer friction is named');
  assert.ok(texts.some(t => t.startsWith('Your passport/ID record still holds the old address')),
    'the passport friction is named');
  assert.ok(!texts.some(t => t.startsWith('Bank letters kept going')),
    'the updated bank record causes no friction');
  /* Packing is 40% on top, quote equals charge. */
  const P = life('egy');
  const pq = ha.removalsQuote(P, 'city', true, 0);
  assert.equal(pq.packingLocal, Math.round(pq.removalsLocal * 0.4), 'packing is a modelled 40% on top');
  const pcash = P.money.cash;
  assert.equal(ha.registerMove(P, 'city', true).ok, true);
  assert.equal(pcash - P.money.cash, pq.totalLocal, 'removals plus packing quote equals charge');
  const poor = life(); poor.money.cash = 1;
  assert.equal(ha.registerMove(poor, 'same').ok, false, 'no cash, no move admin');
  assert.deepEqual(ha.staleAddressRecords(poor), [], 'a refused move stales nothing');
}

/* Mail redirection: fee exact, friction paused while it runs, grace
   restarts when it ends. Final meter reading settles arrears exact
   through the one utility record — never twice. */
{
  const S = life();
  ha.registerMove(S, 'same');
  const q = ha.mailRedirectQuote(S, 6);
  const cash0 = S.money.cash;
  assert.equal(ha.startMailRedirect(S, 6).msg,
    `Mail redirection started for 6 months: ${formatMoney(q.feeLocal, S.country)} paid (modelled).`);
  assert.equal(cash0 - S.money.cash, q.feeLocal, 'redirection quote equals charge');
  assert.equal(ha.startMailRedirect(S, 6).msg, 'Mail redirection is already running.');
  S.month = 10; /* four months stale, redirection covering */
  assert.equal(tick(S), 0, 'no friction while redirection runs');
  S.year = 2027; S.month = 1; /* redirection ended after month 11 */
  assert.equal(tick(S), 0, 'expiry restarts the grace, no instant friction');
  assert.ok(S.journal.some(j => j.text.startsWith('Mail redirection ended and bank, employer')),
    'expiry names the records still stale');
  S.month = 4;
  assert.ok(tick(S) > 0, 'friction lands three months after redirection ends');

  const M = life('egy');
  ub.deferUtilityBill(M, 5000);
  assert.equal(ha.finalMeterReadingQuote(M).words,
    `Final meter reading: ${formatMoney(5000, M.country)} of utility arrears settles the old account exact. Nothing is charged twice — this is the same arrears record the monthly plan collects.`);
  const mcash = M.money.cash;
  assert.equal(ha.settleFinalMeterReading(M).msg,
    `Final meter reading settled exact: ${formatMoney(5000, M.country)} of arrears paid, old account square.`);
  assert.equal(mcash - M.money.cash, 5000, 'final reading quote equals charge');
  assert.equal(ub.utilityArrearsLocal(M), 0, 'the one arrears record is square');
  assert.equal(ha.settleFinalMeterReading(M).msg,
    'Final and first meter readings given. The old utility account was square, so nothing settled.');
}

/* Switching broadband: saving quoted against what is paid now, exit
   fee honoured exact, settled price follows, cooldown bounds the
   farm, cooling-off revert refunds exact, saving decays. */
{
  const S = life();
  assert.equal(ha.switchDealQuote(S, 'broadband').lock,
    'No fast home internet running to switch. Start one first.');
  cls.joinLeisureSubscription(S, 'broadband', 24);
  const q = ha.switchDealQuote(S, 'broadband');
  assert.ok(q.savingMonthlyLocal > 0, 'the first switch saves against the standard price');
  assert.ok(q.exitFeeLocal > 0, 'leaving the 24-month contract early has its exit fee');
  const cash0 = S.money.cash;
  const switched = ha.switchHouseholdContract(S, 'broadband');
  assert.equal(switched.msg,
    `Fast home internet switched (modelled): about ${formatMoney(q.dealMonthlyLocal, S.country)}/month on a fresh 12-month contract, saving about ${formatMoney(q.savingMonthlyLocal, S.country)} a month. Exit fee paid: ${formatMoney(q.exitFeeLocal, S.country)}.`);
  assert.equal(cash0 - S.money.cash, q.exitFeeLocal, 'switch exit quote equals charge');
  const { contractMonthlyLocal } = await import('../src/systems/leisureLife.js');
  assert.equal(contractMonthlyLocal(S, 'broadband'), q.dealMonthlyLocal,
    'the settled monthly price is the quoted deal price');
  assert.equal(ha.switchHouseholdContract(S, 'broadband').msg,
    'You switched fast home internet recently. The next switch is in 12 months (modelled cooldown, so deals cannot be farmed).');
  /* Cooling-off revert in the switch month restores and refunds. */
  assert.equal(ha.revertSwitch(S, 'broadband').msg,
    `Switch cancelled in cooling-off. The old contract stands and the ${formatMoney(q.exitFeeLocal, S.country)} exit fee was refunded.`);
  assert.equal(S.money.cash, cash0, 'the revert refunds the exit fee exact');
  assert.equal(S.leisureMemberships.broadband.monthlyUsd, 45, 'the old price stands again');
  /* Switch again, wait out the cooldown: the next saving is smaller. */
  ha.switchHouseholdContract(S, 'broadband');
  S.year = 2027; S.month = 7;
  const q2 = ha.switchDealQuote(S, 'broadband');
  assert.equal(q2.factor, 0.90, 'the second deal is 10% under standard, not 15% (saving decays)');
  assert.equal(ha.revertSwitch(S, 'broadband').ok, false, 'cooling-off has closed a year on');
}

/* SIM-only and pay-as-you-go: era gates per country, cheaper rolling
   price, handset exit fee honoured. */
{
  assert.equal(ha.mobilePlanQuote(life('egy', 1995), 'payg').lock,
    'No pay-as-you-go SIMs here in 1995. They reach ordinary households from about 1999 (modelled).');
  assert.equal(ha.mobilePlanQuote(life('gbr', 2005), 'sim-only').lock,
    'No SIM-only deals here in 2005. They reach ordinary households from about 2007 (modelled).');
  for (const c of COUNTRY_IDS) {
    assert.equal(ha.mobilePlanQuote(life(c, 1960), 'payg').ok, false, `no pay-as-you-go in ${c} in 1960`);
    assert.equal(ha.mobilePlanQuote(life(c, 2026), 'sim-only').ok, true, `SIM-only offered in ${c} in 2026`);
  }
  const S = life();
  cls.joinLeisureSubscription(S, 'mobile', 24);
  const q = ha.mobilePlanQuote(S, 'sim-only');
  assert.ok(q.exitFeeLocal > 0, 'leaving the handset contract early costs its exit fee');
  const cash0 = S.money.cash;
  assert.equal(ha.setMobilePlan(S, 'sim-only').msg,
    `SIM-only plan started (modelled): about ${formatMoney(q.monthlyLocal, S.country)}/month, rolling. Exit fee paid: ${formatMoney(q.exitFeeLocal, S.country)}.`);
  assert.equal(cash0 - S.money.cash, q.exitFeeLocal, 'SIM-only exit quote equals charge');
  assert.equal(S.leisureMemberships.mobile.contract, undefined, 'SIM-only is rolling, no term');
  assert.equal(ha.setMobilePlan(S, 'sim-only').msg, 'You are already SIM-only.');
  const fresh = life('egy');
  const pq = ha.mobilePlanQuote(fresh, 'payg');
  const fcash = fresh.money.cash;
  assert.equal(ha.setMobilePlan(fresh, 'payg').ok, true);
  assert.equal(fcash - fresh.money.cash, pq.monthlyLocal, 'pay-as-you-go first top-up is the quoted month');
}

/* Smart meter: era/country rollout, free, actual readings shrink the
   estimated catch-up bill. Prepayment: only where real, premium in
   the basket, recovery replaces the plan (never double), missed
   recovery self-disconnects, top-up reconnects exact, conversion
   back free only once clear. */
{
  assert.equal(ha.smartMeterQuote(life('deu', 2015)).lock,
    'Smart meters have not reached ordinary households here in 2015. Rollout from about 2020 (modelled).');
  for (const c of COUNTRY_IDS) {
    assert.equal(ha.smartMeterQuote(life(c, 1995)).ok, false, `no smart meter in ${c} in 1995`);
    assert.equal(ha.smartMeterQuote(life(c, 2026)).ok, true, `smart meter offered in ${c} in 2026`);
  }
  const S = life();
  const extraBefore = ub.utilityExtraQuote(S, 'spike');
  assert.equal(ha.installSmartMeter(S).msg,
    'Smart meter fitted free (modelled). Bills now come from actual readings, so estimated catch-up months cost about 30% less.');
  assert.equal(ub.utilityExtraQuote(S, 'spike'), Math.round(extraBefore * 0.7),
    'actual readings shrink the catch-up bill by the modelled 30%');
  assert.equal(ha.householdAdminUtilitiesFactor(S), 1, 'a smart meter itself adds no premium');

  assert.equal(ha.prepayQuote(life('usa')).lock,
    'Prepayment meters are not an ordinary household shape in United States (modelled). The standard meter and payment plan stand.');
  const E = life('egy');
  ub.deferUtilityBill(E, 5000);
  const basketBefore = eco.livingBasketParts(E, 'comfortable').utilities;
  assert.equal(ha.convertToPrepay(E).ok, true);
  assert.ok(Math.abs(eco.livingBasketParts(E, 'comfortable').utilities / basketBefore - 1.03) < 0.01,
    'prepayment energy runs the modelled 3% over standard in the basket');
  assert.equal(ub.tickUtilityArrearsMonthly(E, () => true), 0,
    'the arrears plan stands down while prepay recovery collects');
  const recovery = ha.prepayRecoveryLocal(E);
  assert.equal(recovery, Math.round(ub.energyBaseMonthlyLocal(E) * 0.25),
    'recovery is 25% of an ordinary utilities month (modelled)');
  assert.equal(tick(E), recovery, 'the tick collects the quoted recovery exact');
  assert.equal(ub.utilityArrearsLocal(E), 5000 - recovery, 'arrears fall by the recovery, once');
  assert.equal(ha.convertFromPrepay(E).ok, false, 'no conversion back with arrears standing');
  E.month = 7;
  assert.equal(tick(E, () => false), 0, 'a missed recovery takes nothing');
  assert.equal(E.utilityAccount.disconnected, true, 'a missed recovery self-disconnects');
  const ecash = E.money.cash;
  const due = ha.prepayRecoveryLocal(E);
  assert.equal(ha.topUpPrepay(E).chargedLocal, due, 'top-up quote equals charge');
  assert.equal(ecash - E.money.cash, due, 'top-up takes the quoted figure');
  assert.equal(E.utilityAccount.disconnected, false, 'top-up reconnects');
  let guard = 0;
  while (ub.utilityArrearsLocal(E) > 0 && guard++ < 40) { E.month = E.month % 12 + 1; tick(E); }
  assert.equal(ub.utilityArrearsLocal(E), 0, 'recovery clears the arrears in bounded months');
  assert.equal(ha.convertFromPrepay(E).msg,
    'Converted back to a standard meter, free (modelled). Energy is back at the standard price.');
  assert.equal(ha.householdAdminUtilitiesFactor(E), 1, 'the premium leaves with the meter');
}

/* Water/sewerage named inside the bill, never twice; meter helps a
   one-adult household. TV licence only where real, abolitions
   honest, buy exact, declare free, evasion fine bounded. */
{
  const S = life();
  assert.equal(ha.waterLine(S),
    `Water and sewerage: about ${formatMoney(Math.round(ub.energyBaseMonthlyLocal(S) * 0.28), S.country)} of the ordinary utilities month (modelled 28% share), already inside the basket — never charged twice. You are unmetered, so the charge does not follow how much you use (modelled).`);
  const before = eco.livingBasketParts(S, 'comfortable').utilities;
  assert.equal(ha.installWaterMeter(S).ok, true);
  assert.ok(eco.livingBasketParts(S, 'comfortable').utilities < before,
    'a water meter lowers a one-adult utilities month (modelled)');
  assert.equal(ha.waterMeterQuote(life('ind', 2010)).ok, false, 'no household water meter in India in 2010 (modelled)');

  assert.equal(ha.tvLicenceQuote(life('egy')).lock,
    'There is no household TV licence in Egypt (modelled). Nothing to buy, nothing to evade.');
  assert.equal(ha.tvLicenceQuote(life('usa')).ok, false, 'no TV licence in the USA');
  assert.equal(ha.tvLicenceQuote(life('tur')).lock,
    'No separate TV licence to buy in Turkey: the TRT share rides inside the electricity bill (modelled).');
  assert.equal(ha.tvLicenceQuote(life('fra', 2026)).lock,
    'France abolished the TV licence in 2022 (modelled). Nothing to buy.');
  assert.equal(ha.tvLicenceQuote(life('fra', 2015)).ok, true, 'France had a licence in 2015');
  assert.equal(ha.tvLicenceQuote(life('swe', 2026)).lock,
    'Sweden replaced the TV fee with a tax in 2019 (modelled). Nothing to buy.');
  assert.equal(ha.tvLicenceQuote(life('aus', 1970)).ok, true, 'Australia had a licence in 1970');
  assert.equal(ha.tvLicenceQuote(life('aus', 1980)).ok, false, 'Australia abolished it in 1974');
  const G = life();
  const q = ha.tvLicenceQuote(G);
  const gcash = G.money.cash;
  assert.equal(ha.buyTvLicence(G).msg,
    `TV licence bought for a year: ${formatMoney(q.annualLocal, G.country)} paid (modelled).`);
  assert.equal(gcash - G.money.cash, q.annualLocal, 'licence quote equals charge');
  assert.equal(ha.buyTvLicence(G).msg, 'Your licence is already running.');
  G.year = 2027; G.month = 7;
  tick(G);
  assert.ok(G.journal.some(j => j.text === 'Your TV licence year ended. Buy another year, or declare no live TV (modelled).'),
    'licence expiry is named');
  assert.equal(ha.declareNoLiveTv(G).msg,
    'Declared: no live TV, so no TV licence due (modelled).');
  G.month = 8; assert.equal(tick(G), 0, 'an honest declaration is never fined');
  const V = life();
  ha.evadeTvLicence(V);
  V.month = 11; assert.equal(tick(V), 0, 'no instant fine for evasion');
  V.year = 2027; V.month = 1;
  const fine = ha.tvLicenceQuote(V).annualLocal;
  assert.equal(tick(V), fine, 'evasion is caught after six months at a bounded fine of one year');
  assert.equal(tick(V), 0, 'the fine lands once');
}

/* Panel: every row carries its buttons with the charged figures;
   a child or homeless household sees no admin panel. */
{
  const S = life();
  cls.joinLeisureSubscription(S, 'broadband', 12);
  const rows = ha.householdAdminPanel(S);
  assert.ok(rows.length >= 6, 'the panel names move, redirect, switch, plans, meters, water and licence');
  const actions = rows.flatMap(r => r.buttons.map(b => b.action));
  for (const a of ['ha-move', 'ha-redirect', 'ha-final-meter', 'ha-switch', 'ha-mobile-plan',
    'ha-smart-meter', 'ha-prepay', 'ha-water-meter', 'ha-tv-buy'])
    assert.ok(actions.includes(a), `panel offers ${a}`);
  assert.deepEqual(ha.householdAdminPanel(life('gbr', 2026, 12)), [], 'no admin panel for a child');
  const H = life(); H.housing.mode = 'homeless';
  assert.deepEqual(ha.householdAdminPanel(H), [], 'no admin panel with no home');
}

console.log('weak37-a household admin: all assertions passed');
