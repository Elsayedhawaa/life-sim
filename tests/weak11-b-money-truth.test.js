import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyProperty, closingCostsQuote, developerPlanMarkup, propertyOwnershipBlock, settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { purchaseLandPlot, buyCompoundOrDistrictUnit } from '../src/systems/completeLifeSystems.js';
import { buyPlot } from '../src/systems/propertyDev.js';
import { parentsHomeGiftOptions, buyParentsHomeGift } from '../src/systems/parentHousing.js';
import { moveHomePreview, buildMoveHomeScene, returnToHomeCountry } from '../src/systems/visaMigrationEngine.js';
import { getHousingFor } from '../src/data/institutions.js';
import { PAYMENT_PLANS, paymentPlanOnMarket, LAND_PLOTS, COMPOUNDS_BY_COUNTRY, PROPERTY_UNITS, FINISHING_TIERS } from '../src/data/megaRealEstate.js';
import { convertCurrency } from '../src/data/economy.js';

const life = (country = 'egy', age = 35, cash = 1e12) => {
  const s = createNewLifeState({ country, seed: 7 }); ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = age; s.money.cash = cash;
  return s;
};

/* B: closing costs are modelled, labelled, and charged on every deed
   route — catalogue, compound, land plot, developer plot, parents. */
{
  const s = life('egy');
  const q = closingCostsQuote(s, 1000000, 'egy');
  assert.equal(q.modelled, true, 'closing costs carry the modelled label');
  assert.equal(q.native, 25000, 'Egypt closing is the modelled 2.5% of the deed price');

  const item = getHousingFor('egy', 2026)[0];
  const before = s.money.cash;
  const r = buyProperty(s, item.id, 'egy', false, false);
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.prop.closingCostsModelled, true, 'the deed records closing costs as modelled');
  assert.equal(before - s.money.cash, Math.round(convertCurrency(r.prop.nativeValue, 'egy', 'egy', 2026)) + r.closingCostsLocal,
    'cash charged is price plus the closing costs quoted');
  assert.equal(s.journal.some(j => j.text.includes('closing costs')), true, 'the journal names the closing costs');
}
{
  const s = life('egy');
  const plot = LAND_PLOTS.find(p => p.country === 'egy');
  const before = s.money.cash;
  const r = purchaseLandPlot(s, plot.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.land.closingCostsModelled, true, 'the land deed records closing costs as modelled');
  assert.equal(before - s.money.cash, r.land.valueInPlayerMoney + r.closingCostsLocal,
    'land cash charged is deed price plus closing costs, quote equals charge');
  assert.equal(s.journal.some(j => j.text.includes('closing costs (modelled)')), true, 'the land journal labels closing costs modelled');
}
{
  const s = life('egy');
  const before = s.money.cash;
  const r = buyPlot(s, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - s.money.cash, r.plot.landCost + r.plot.closingCostsNative,
    'developer plot charge is land price plus closing costs');
  assert.equal(r.plot.closingCostsModelled, true, 'the developer plot deed labels closing costs modelled');
}
{
  const s = life('egy');
  const father = s.people[s.relations.fatherId];
  father.alive = true; father.residenceCountry = 'egy';
  const q = parentsHomeGiftOptions(s);
  assert.equal(q.ok, true, q.reason);
  const opt = q.options[0];
  assert.equal(opt.totalPlayer, opt.pricePlayer + opt.closingPlayer, 'parents quote total is price plus closing');
  const before = s.money.cash;
  const r = buyParentsHomeGift(s, opt.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - s.money.cash, opt.totalPlayer, 'parents charge equals the quoted total, closing included');
  assert.equal(r.prop.closingCostsModelled, true, 'the parents deed labels closing costs modelled');
}

/* B: builder/developer plans price credit by term, modelled, and a
   plan does not exist before its launch year or outside its country. */
{
  assert.equal(developerPlanMarkup(3), 1, 'a 3-year builder plan is at par');
  assert.equal(developerPlanMarkup(7), 1.18, 'a 7-year builder plan carries the modelled 18% mark-up');
  assert.ok(developerPlanMarkup(12) > developerPlanMarkup(7), 'a longer builder plan costs more than a shorter one');
  const sau = PAYMENT_PLANS.find(p => p.id === 'sau_home_finance_20');
  assert.equal(paymentPlanOnMarket(sau, 'sau', 1960), false, 'Saudi home finance did not exist in 1960');
  assert.equal(paymentPlanOnMarket(sau, 'egy', 2026), false, 'a Saudi plan is not sold in Egypt');
  assert.equal(paymentPlanOnMarket(sau, 'sau', 2026), true, 'the Saudi plan is on its own market in 2026');

  const s = life('egy', 35, 5e7);
  const off = getHousingFor('egy', 2026).find(h => h.offPlanAvailable);
  const r = buyProperty(s, off.id, 'egy', true, false);
  assert.equal(r.ok, true, r.msg);
  const years = off.installmentYears || 7;
  const expectedRemaining = Math.round(r.prop.nativeValue * developerPlanMarkup(years))
    - Math.round(r.prop.nativeValue * (off.downPaymentPct || 0.10));
  assert.equal(r.prop.nativeInstallmentRemaining, expectedRemaining,
    'developer instalments are the marked-up price less the down payment');
  assert.equal(r.prop.bankLoan.kind, 'developer', 'the deed records the developer as lender');
  assert.equal(s.journal.some(j => j.text.includes('modelled mark-up')), true, 'the journal labels the developer mark-up modelled');
}
{
  /* Egypt before the 2001 mortgage law: no bank mortgage route. */
  const s = life('egy'); s.year = 1990;
  const item = getHousingFor('egy', 1990).find(h => !h.offPlanAvailable);
  const r = buyProperty(s, item.id, 'egy', true, false);
  assert.equal(r.ok, false, 'no bank mortgage in Egypt in 1990');
  assert.equal(r.msg, 'Egypt has no bank mortgage market before the 2001 mortgage law. Buy with cash or a builder instalment plan. Nothing was bought and nothing was charged.');
}

/* C: cash does not buy round age, foreigner law or residence, on any
   route; a citizen buying at home from abroad is not blocked. */
{
  const s = life('uae'); s.legal.citizenships = ['egy']; s.legal.residency.kind = 'undocumented';
  const before = s.money.cash;
  const r = buyProperty(s, getHousingFor('uae', 2026)[0].id, 'uae', false, false);
  assert.equal(r.ok, false, 'an undocumented resident cannot register a cash deed where they live');
  assert.equal(r.msg, 'A deed cannot be registered here while your residence status is expired. Regularise your status first. Nothing was bought and nothing was charged.');
  assert.equal(s.money.cash, before, 'a refused cash deed charges nothing');

  const dev = (COMPOUNDS_BY_COUNTRY.uae || [])[0];
  const unit = PROPERTY_UNITS.find(u => !u.countries || u.countries.includes('uae'));
  const rc = buyCompoundOrDistrictUnit(s, { country: 'uae', devId: dev.id, unitId: unit.id, finishId: FINISHING_TIERS[2].id, planId: 'cash' });
  assert.equal(rc.ok, false, 'the compound cash route enforces the same residence gate');
  assert.equal(s.money.cash, before, 'a refused compound deed charges nothing');
}
{
  const s = life('egy');
  const sauPlot = LAND_PLOTS.find(p => p.country === 'sau');
  const before = s.money.cash;
  const r = purchaseLandPlot(s, sauPlot.id);
  assert.equal(r.ok, false, 'foreigner law gates a cash land deed in Saudi Arabia');
  assert.equal(s.money.cash, before, 'a refused land deed charges nothing');
  assert.equal(s.housing.lands.length, 0, 'no land deed was written');
}
{
  const s = life('egy', 12);
  const before = s.money.cash;
  const r = buyPlot(s, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
  assert.equal(r.ok, false, 'a minor cannot buy a developer plot');
  assert.equal(r.msg, 'Property ownership opens at 18. Nothing was bought and nothing was charged.');
  assert.equal(s.money.cash, before, 'a refused minor plot charges nothing');
}
{
  const s = life('uae'); s.homeCountry = 'egy'; s.legal.citizenships = ['egy'];
  s.legal.residency.kind = 'undocumented';
  assert.equal(propertyOwnershipBlock(s, 'egy', null), '',
    'an Egyptian citizen buying in Egypt from abroad is not blocked by residence in the UAE');
  const old = life('egy'); delete old.legal;
  assert.equal(typeof propertyOwnershipBlock(old, 'egy', null), 'string',
    'an old save with no legal record reads the gate without crashing');
}

/* D: move-home preview is a real sale — signed net, principal only,
   tenant deposit and co-owners off the player net, fee modelled. */
{
  const s = life('uae'); s.homeCountry = 'egy';
  s.housing.properties = [{ id: 'p1', name: 'Flat', country: 'uae', nativeValue: 100000,
    valueInPlayerMoney: 100000, conditionPct: 100, nativeInstallmentRemaining: 500000,
    installmentRemaining: 500000, installmentMarkupShare: 0.2, monthsLeft: 100, rentedOut: true,
    landlord: { tenant: { name: 'Tenant' }, deposit: { held: true, amountLocal: 5000, country: 'uae' } } }];
  const [h] = moveHomePreview(s).houses;
  assert.equal(h.valueNative, 90000, 'a sitting tenant prices the home about 10% less');
  assert.equal(h.installmentNative, 400000, 'payoff at sale is principal, not future instalments with unearned interest');
  assert.equal(h.feeModelled, true, 'the move-home sale fee is labelled modelled');
  assert.equal(h.depositNative, 5000, 'the tenant deposit to hand over is in the preview');
  assert.equal(h.netNative, 90000 - h.feeNative - 400000 - 5000, 'the net is signed arithmetic, never floored');
  assert.ok(h.shortfallNative > 0, 'negative equity is named as a shortfall still owed');
  assert.equal(h.playerNetNative, -h.shortfallNative, 'the player net is the shortfall, not nothing');
}

/* D: shipped car duty and registration quote together, modelled,
   and an old preview without them is re-priced, never NaN. */
{
  const s = life('uae'); s.homeCountry = 'egy';
  s.cars = [{ id: 'c1', name: 'Corolla', country: 'uae', valueLocal: 60000, nativeValue: 60000, monthlyUpkeep: 500, condition: 90 }];
  const [car] = moveHomePreview(s).cars;
  assert.equal(car.shipTotal, car.shipCost + car.dutyCost + car.registrationCost,
    'the ship total is shipping plus duty plus registration');
  assert.equal(car.dutyModelled, true, 'import duty is labelled modelled');
  assert.ok(car.dutyCost > 0 && car.registrationCost > 0, 'duty and registration are real charges, not free');

  s.pendingMoveHome = { preview: { ...moveHomePreview(s), cars: [{ id: 'c1', name: 'Corolla', value: 60000, loan: 0 }] },
    step: 1, decisions: { cars: {}, houses: {}, loans: 'keep', job: 'notice', family: {} } };
  const scene = buildMoveHomeScene(s);
  assert.equal(/NaN/.test(scene.text), false, 'an old-save preview never prints NaN for the ship total');
  assert.equal(scene.text.includes('import duty (modelled at 40% of its value)'), true,
    'the re-priced card names the modelled Egypt duty rate');
}

/* D: eviction warns in the country's law and clears the lost home. */
{
  const s = life('egy', 30, -100000);
  s.homeCountry = 'egy'; s.housing.mode = 'rent';
  s.housing.currentHomeId = 'old_flat'; s.housing.currentHomeName = 'Old Flat';
  s.housing.monthlyRent = 5000; s.money.missedRentMonths = 2;
  s.housing.playerLease = null;
  settleHouseholdMonth(s);
  assert.equal(s.housing.evictionCount, 1, 'the third missed rent month loses the lease');
  assert.equal(s.housing.currentHomeId, null, 'the evicted flat is not still the current home');
  assert.equal(s.housing.mode, 'parents', 'evicted at home, the player is back with family');
}

console.log('weak11-b money truth B-D: all assertions passed');
