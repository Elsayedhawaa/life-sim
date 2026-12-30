/* Weak29-B household contracts & utilities depth.
   Energy is a tariff choice on the real basket utilities bill
   (fixed shielded, variable exposed to modelled price-rise years,
   capped where a cap applies); broadband/mobile/gym are contracts
   with a term, a named mid-contract rise, a capped early-exit fee,
   a dearer out-of-contract price, a gym freeze and renewal. Every
   figure is modelled and labelled so; quote equals charge. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, MONTH_NAMES } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const eco = await import('../src/systems/economyEngine.js');
const lei = await import('../src/systems/leisureLife.js');
const ub = await import('../src/systems/utilityBills.js');
const { formatMoney, COUNTRY_IDS } = await import('../src/data/countries.js');

function life(country = 'gbr', year = 2026, age = 30) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.pacing = 'monthly';
  S.money.cash = 100000000; S.housing.mode = 'rent'; S.housing.monthlyRent = 0;
  S.cars = []; S.activeScene = null; S.sceneQueue = [];
  return S;
}
const line = (S, kind) => lei.contractPanelLine(S, kind, (n) => formatMoney(n, S.country), MONTH_NAMES);

/* Era gates: no mobile or broadband contract before they exist in
   that country, in any of the 18; both exist everywhere by 2026. */
assert.equal(COUNTRY_IDS.length, 18);
for (const c of COUNTRY_IDS) {
  assert.equal(lei.subscriptionQuote(life(c, 1960), 'mobile').ok, false, `no mobile contract in ${c} in 1960`);
  assert.equal(lei.subscriptionQuote(life(c, 1990), 'broadband').ok, false, `no broadband contract in ${c} in 1990`);
  assert.equal(lei.subscriptionQuote(life(c, 2026), 'mobile').ok, true, `mobile contract offered in ${c} in 2026`);
  assert.equal(lei.subscriptionQuote(life(c, 2026), 'broadband').ok, true, `broadband contract offered in ${c} in 2026`);
}
assert.equal(lei.subscriptionQuote(life('egy', 1995), 'mobile').lock,
  'Not here yet in 1995. This reaches ordinary households here from about 1999 (modelled).');
assert.equal(lei.subscriptionQuote(life('usa', 1995), 'mobile').ok, true,
  'a contract mobile had reached ordinary USA households by 1995 (modelled)');

/* Energy: no deal is factor 1 (old saves do not move); fixed is 5%
   under the real utilities month and the basket part follows. */
{
  const S = life();
  assert.equal(ub.energyTariffFactor(S), 1, 'no tariff record is the standard price');
  const before = eco.livingBasketParts(S, 'comfortable').utilities;
  const q = ub.energyTariffQuote(S, 'fixed');
  assert.equal(q.ok, true, q.lock);
  assert.ok(q.savingMonthlyLocal > 0 && q.savingMonthlyLocal <= q.baseMonthlyLocal * 0.06,
    'the fixed saving is bounded by the real bill, never bigger than it');
  const joined = ub.switchEnergyTariff(S, 'fixed');
  assert.equal(joined.msg,
    `Fixed energy tariff started (modelled): about ${formatMoney(q.monthlyLocal, S.country)}/month on an ordinary utilities month, about ${formatMoney(q.savingMonthlyLocal, S.country)} a month under what you pay now.`);
  const after = eco.livingBasketParts(S, 'comfortable').utilities;
  assert.ok(Math.abs(after / before - 0.95) < 0.01,
    `the basket utilities part carries the fixed factor (${before} -> ${after})`);
  /* No switch-farm: an immediate switch back is refused, free. */
  const cash0 = S.money.cash;
  assert.equal(ub.switchEnergyTariff(S, 'variable').msg,
    'You switched recently. The next switch is in 6 months (modelled cooldown, so deals cannot be farmed).');
  assert.equal(S.money.cash, cash0, 'a refused switch charges nothing');
  /* After the cooldown, leaving fixed early charges exactly the
     quoted exit fee. */
  S.month = 12;
  const q2 = ub.energyTariffQuote(S, 'variable');
  assert.ok(q2.exitFeeLocal > 0, 'leaving fixed early has a quoted exit fee');
  const cash1 = S.money.cash;
  const switched = ub.switchEnergyTariff(S, 'variable');
  assert.equal(switched.ok, true, switched.msg);
  assert.equal(cash1 - S.money.cash, q2.exitFeeLocal, 'energy exit quote equals charge');
  assert.equal(ub.energyTariffFactor(S), 0.92, 'variable is 8% under standard in an ordinary year');
}

/* Price-rise years: variable runs over standard, a cap limits it,
   fixed is shielded. Era/country labelled modelled in the line. */
{
  const egy = life('egy', 2022);
  assert.equal(ub.switchEnergyTariff(egy, 'variable').ok, true);
  assert.equal(ub.energyTariffFactor(egy), 1.10, 'Egypt 2022 variable runs 10% over standard (modelled)');
  assert.equal(ub.energyTariffLine(egy),
    'Energy: variable tariff (modelled). 2022 is a price-rise year, so it runs 10% over the standard price (modelled).');
  const gbr = life('gbr', 2022);
  assert.equal(ub.switchEnergyTariff(gbr, 'variable').ok, true);
  assert.equal(ub.energyTariffFactor(gbr), 1.03, 'the UK price cap limits the 2022 rise to 3% over (modelled)');
  assert.equal(ub.energyTariffLine(gbr),
    'Energy: variable tariff (modelled). 2022 is a price-rise year, so it runs 3% over the standard price — a price cap here limits the rise (modelled).');
  const fixed = life('egy', 2022);
  assert.equal(ub.switchEnergyTariff(fixed, 'fixed').ok, true);
  assert.equal(ub.energyTariffFactor(fixed), 0.95, 'fixed is shielded in a price-rise year');
  const moved = life('egy', 2026);
  ub.switchEnergyTariff(moved, 'fixed');
  moved.country = 'gbr';
  assert.equal(ub.energyTariffFactor(moved), 1, 'moving country ends the old tariff');
  assert.equal(ub.energyTariffQuote(moved, 'variable').ok, true, 'a new deal can be taken in the new country');
  const homeless = life(); homeless.housing.mode = 'homeless';
  assert.equal(ub.energyTariffQuote(homeless, 'fixed').lock, 'No home, so no energy bill to put on a tariff.');
}

/* Broadband contract: 24-month term, quote equals first charge,
   panel line whole, exit fee capped, mid-contract rise named,
   out-of-contract price, renewal back to the contract price. */
{
  const S = life('egy', 2026);
  const q = lei.subscriptionQuote(S, 'broadband', 24);
  assert.equal(q.contractNote,
    '24-month contract (modelled terms). Leaving early costs 80% of the months left, capped at 6 months of payments; the price rises 5% after month 12; after the end date it rolls on at 20% more unless you renew or cancel.');
  const cash0 = S.money.cash;
  const joined = cls.joinLeisureSubscription(S, 'broadband', 24);
  assert.equal(joined.ok, true, joined.msg);
  assert.equal(cash0 - S.money.cash, q.monthlyLocal, 'broadband first charge is the quoted month');
  assert.equal(line(S, 'broadband'),
    `Fast home internet: ${formatMoney(q.monthlyLocal, S.country)}/mo (modelled), contract ends June 2028 (24 months left). Leaving now costs ${formatMoney(lei.contractExitFeeLocal(S, 'broadband'), S.country)}; after June 2028 it rolls on at 20% more unless you renew or cancel.`);
  assert.equal(lei.contractExitFeeLocal(S, 'broadband'),
    Math.round(6 * q.monthlyLocal * 0.8), 'exit fee is the months left capped at 6 months, at 80% (modelled)');
  /* Month 13: the named 5% rise is in the charged price. */
  S.year = 2027; S.month = 7;
  const base13 = Math.round(lei.contractMonthlyLocal(S, 'broadband') / 1.05);
  assert.ok(eco.leisureMembershipMonthlyLocal(S, 'broadband') > base13,
    'the month-13 price includes the mid-contract rise');
  assert.ok(line(S, 'broadband').endsWith('The price already includes the 5% rise after month 12.'),
    'the panel names the rise once it applies');
  /* Out of contract: dearer, cancel free, renew restores the price. */
  S.year = 2028; S.month = 7;
  assert.equal(line(S, 'broadband'),
    `Fast home internet: ${formatMoney(eco.leisureMembershipMonthlyLocal(S, 'broadband'), S.country)}/mo (modelled), out of contract since June 2028. Renew to go back to the contract price, or cancel free.`);
  assert.equal(lei.contractExitFeeLocal(S, 'broadband'), 0, 'out of contract cancels free');
  const renewed = cls.renewLeisureContract(S, 'broadband', 12);
  assert.equal(renewed.ok, true, renewed.msg);
  assert.equal(lei.contractMonthsLeft(S, 'broadband'), 12, 'renewal starts a fresh 12-month term');
  assert.equal(lei.contractPriceFactor(S, 'broadband'), 1, 'renewal is back at the contract price');
}

/* Mobile early exit: quote equals charge, then the cooling-off
   blocks an instant rejoin (no repeat-join farm). */
{
  const S = life('gbr', 2026);
  assert.equal(cls.joinLeisureSubscription(S, 'mobile', 12).ok, true);
  const fee = lei.contractExitFeeLocal(S, 'mobile');
  assert.ok(fee > 0, 'leaving a mobile contract early costs the capped fee');
  const cash0 = S.money.cash;
  const cancelled = cls.cancelLeisureSubscription(S, 'mobile');
  assert.equal(cancelled.msg,
    `Mobile phone contract cancelled early. Exit fee paid: ${formatMoney(fee, S.country)}. No further monthly charge.`);
  assert.equal(cash0 - S.money.cash, fee, 'mobile exit quote equals charge');
  assert.equal(cls.joinLeisureSubscription(S, 'mobile', 12).msg,
    'You left this contract recently. The same deal can be joined again in 3 months (modelled cooling-off, so cancelling and rejoining cannot farm a fresh deal).');
  S.month = 10;
  assert.equal(cls.joinLeisureSubscription(S, 'mobile', 12).ok, true,
    'after the cooling-off the same deal can be joined again');
  /* Without the cash, the contract stays and nothing is charged. */
  const poor = life('gbr', 2026);
  cls.joinLeisureSubscription(poor, 'mobile', 24);
  poor.money.cash = 1;
  const refused = cls.cancelLeisureSubscription(poor, 'mobile');
  assert.equal(refused.ok, false, 'no cash for the exit fee, no cancellation');
  assert.ok(poor.leisureMemberships.mobile, 'the contract record stays');
  assert.equal(poor.money.cash, 1, 'a refused cancellation charges nothing');
}

/* Gym contract: freeze once per term (no charge, end moves, sessions
   not covered while frozen), second freeze refused, settlement does
   not charge a frozen month. */
{
  const S = life('gbr', 2026);
  assert.equal(cls.joinLeisureSubscription(S, 'gym').ok, true);
  assert.equal(lei.contractMonthsLeft(S, 'gym'), 12, 'the gym term is 12 months');
  const frozen = cls.freezeLeisureSubscription(S, 'gym', 2);
  assert.equal(frozen.msg,
    'Gym membership frozen for 2 months: no charge while frozen, and the contract end moved 2 months later.');
  assert.equal(eco.leisureMembershipMonthlyLocal(S, 'gym'), 0, 'a frozen month charges nothing');
  assert.equal(lei.subscriptionCovers(S, 'gym'), false, 'a frozen gym does not cover sessions');
  assert.equal(line(S, 'gym'),
    `Gym membership: frozen, so no charge this month (modelled terms). The contract now ends August 2027; leaving now costs ${formatMoney(lei.contractExitFeeLocal(S, 'gym'), S.country)}.`);
  S.month = 7;
  const cash0 = S.money.cash;
  eco.settleHouseholdMonth(S);
  assert.equal(S.leisureMemberships.gym.paidThrough, 2026 * 12 + 6,
    'the settlement does not stamp a frozen month as paid');
  assert.ok(cash0 > S.money.cash, 'the rest of the household month still settles');
  S.month = 9; /* freeze over */
  assert.equal(cls.freezeLeisureSubscription(S, 'gym', 2).msg,
    'You already froze this gym membership term once. One freeze per term (modelled terms).');
  assert.ok(eco.leisureMembershipMonthlyLocal(S, 'gym') > 0, 'billing resumes after the freeze');
  assert.equal(cls.freezeLeisureSubscription(S, 'broadband', 2).ok, false,
    'broadband cannot be frozen');
}

/* Old saves: a rolling membership with no contract record cancels
   free, junk contract/history records heal, streaming stays rolling. */
{
  const S = life('gbr', 2026);
  S.leisureMemberships = { gym: { monthlyUsd: 50, paidThrough: 0 },
    broadband: { monthlyUsd: 45, paidThrough: 0, contract: 'junk' } };
  S.leisureContractHistory = { gym: 'junk', mystery: { lastEarlyExitMonthIndex: 5 } };
  ensureExtendedState(S);
  assert.equal(S.leisureMemberships.broadband.contract, undefined, 'a junk contract heals to rolling');
  assert.deepEqual(S.leisureContractHistory, {}, 'junk contract history heals away');
  assert.equal(line(S, 'gym'),
    `Gym membership: ${formatMoney(eco.leisureMembershipMonthlyLocal(S, 'gym'), S.country)}/mo (modelled), charged monthly until cancelled.`);
  const cash0 = S.money.cash;
  assert.equal(cls.cancelLeisureSubscription(S, 'gym').msg,
    'Gym membership cancelled. No further monthly charge.');
  assert.equal(S.money.cash, cash0, 'an old rolling membership cancels free');
  const T = life('gbr', 2026);
  assert.equal(cls.joinLeisureSubscription(T, 'streaming').msg.includes('charged monthly until you cancel'), true,
    'streaming stays a rolling subscription, not a contract');
}

console.log('weak29-b household contracts: all assertions passed');
