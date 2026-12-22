/* Weak14-B shopping / cars / pets / lifestyle ownership.
   A collectible no longer resells at full price the same day (the card
   perk and cashback were pocketed on every cycle, and the happiness
   bump farmed for free); December appreciation is for a year held, not
   a month; a second-hand event buy resells below what was paid and no
   owned thing is silently deleted; save/compare/ask refuse the same
   unstocked rows the till refuses, and the wishlist quotes today's
   price; replacing an item quotes its charge, credits at least the
   parts price, and never lands on a model no shop here stocks; the
   pet bill is charged every month like the living basket, adoption is
   adult at the engine door, and pet age counts months; car running
   costs reprice with the years and convert a foreign car's upkeep,
   the insurance quote carries the settlement's minimum premium, and
   a car stored abroad draws no checkpoint fines at home. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  purchaseShopCatalogItem, resellInventoryItem, saveShopItemForLater,
  compareShopItems, askShopkeeperAboutItem, wishlistPriceLocal,
  adoptCompanionPet, tickPetsYearly, tickMegaSystemsMonthly,
  showroomCarQuote, buyShowroomCar
} from '../src/systems/completeLifeSystems.js';
import {
  effectiveResaleLocal, replaceShopItem, replaceShopItemQuote,
  partsPayoutLocal, COLLECTIBLE_BUYBACK_PCT
} from '../src/systems/shopWearOut.js';
import {
  buyShopItemForEvent, settleHouseholdMonth, carMonthlyUpkeepLocal,
  carInsuranceQuoteMonthly, monthlyAutoInsurancePremium,
  setAutoInsuranceTier, petUpkeepLocal
} from '../src/systems/economyEngine.js';
import { petAgeYears } from '../src/core/stateTruth.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { convertCurrency } from '../src/data/economy.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country = 'egy', year = 2026, month = 6) => {
  const S = createNewLifeState({ country, birthYear: year - 36, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = 36;
  S.money.cash = 100000000; S.money.savings = 0;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
const WATCH = 'sh_205'; /* Omega Speedmaster Professional, appreciates */

/* Collectible flip: buy, sell, buy again loses the dealer spread each
   cycle and the vitals bump does not farm inside a year. */
{
  const S = life();
  S.player.vitals.happiness = 50; S.player.vitals.looks = 50;
  let hapAfterFirst = null;
  for (let k = 0; k < 3; k++) {
    const cash0 = S.money.cash;
    assert.equal(purchaseShopCatalogItem(S, WATCH, 'cash').ok, true);
    const inv = S.inventory[0];
    assert.equal(effectiveResaleLocal(S, inv),
      Math.round(inv.valueLocal * COLLECTIBLE_BUYBACK_PCT / 100),
      'a collectible resells at the dealer buy-back, not the retail value');
    assert.equal(resellInventoryItem(S, inv.id).ok, true);
    assert.ok(S.money.cash < cash0, `cycle ${k} loses money, never prints it`);
    if (k === 0) hapAfterFirst = S.player.vitals.happiness;
    else assert.equal(S.player.vitals.happiness, hapAfterFirst,
      'rebuying the same durable inside a year gives no second lift');
  }
}

/* Card perk + cashback cannot be pocketed by an instant resale. */
{
  const S = life();
  S.creditCards = [{ id: 'cc1', catalogId: 'x', name: 'Test Infinite', tier: 'infinite',
    limit: 10000000, balance: 0, apr: 0.24, country: 'egy', cashbackRate: 0.02 }];
  const cash0 = S.money.cash;
  assert.equal(purchaseShopCatalogItem(S, WATCH, 'card', { cardId: 'cc1', perk: true }).ok, true);
  assert.equal(resellInventoryItem(S, S.inventory[0].id).ok, true);
  assert.ok(S.money.cash - cash0 - S.creditCards[0].balance < 0,
    'perk, cashback and resale together still leave the buyer behind');
}

/* December appreciation needs a year held, and lands once a year. */
{
  const S = life('egy', 2026, 12);
  assert.equal(purchaseShopCatalogItem(S, WATCH, 'cash').ok, true);
  const inv = S.inventory[0];
  const value0 = inv.valueLocal;
  tickMegaSystemsMonthly(S);
  assert.equal(inv.valueLocal, value0,
    'a collectible bought this December collects no year of growth in a month');
  S.year = 2027;
  tickMegaSystemsMonthly(S);
  assert.ok(inv.valueLocal > value0, 'owned through the year, it appreciates');
  const value1 = inv.valueLocal;
  tickMegaSystemsMonthly(S);
  assert.equal(inv.valueLocal, value1, 'the same December does not appreciate it twice');
}

/* Event buys: second-hand resells below the price paid, and owned
   things are never silently deleted to make room. */
{
  const S = life();
  const item = SHOP_MEGA_CATALOG.find(i => i.id === 'sh_3');
  const cash0 = S.money.cash;
  const r = buyShopItemForEvent(S, item, { secondHand: true });
  assert.equal(r.ok, true);
  assert.ok(effectiveResaleLocal(S, S.inventory[0]) < cash0 - S.money.cash,
    'a second-hand event buy resells below what was paid for it');
  S.inventory = Array.from({ length: 65 }, (_, i) => ({
    id: 'inv' + i, catalogId: 'x' + i, name: 'Thing ' + i, category: 'misc',
    boughtYear: 2026, boughtMonth: 6, valueLocal: 1000 }));
  assert.equal(buyShopItemForEvent(S, item, {}).ok, true);
  assert.equal(S.inventory.length, 66, 'no owned thing is deleted to make room');
  assert.equal(S.inventory.at(-1).name, 'Thing 64', 'the oldest possession is still there');
}

/* Save / compare / ask refuse what the till refuses; no self-compare;
   the owned side of a compare is priced at today's resale. */
{
  const S = life('egy', 1997, 6);
  const ikea = SHOP_MEGA_CATALOG.find(i => i.brand === 'IKEA');
  assert.equal(saveShopItemForLater(S, ikea.id).ok, false,
    'a 1997 Cairo wishlist cannot hold an IKEA sofa');
  assert.equal(askShopkeeperAboutItem(S, ikea.id).ok, false,
    'no shopkeeper here can be asked about it either');
  const S2 = life();
  assert.equal(purchaseShopCatalogItem(S2, 'sh_1', 'cash').ok, true);
  assert.equal(saveShopItemForLater(S2, 'sh_1').msg,
    'You already own the Panasonic KX-T Cordless Landline Phone. It is in your possessions, so there is nothing to save for.');
  const cmp = compareShopItems(S2, 'sh_1', 'sh_1');
  assert.equal(cmp.ok, true);
  assert.notEqual(S2.shopLastCompare.b.name, S2.shopLastCompare.a.name,
    'an item is never compared with itself');
  const inv = S2.inventory[0];
  inv.boughtYear = 2020; /* worn: resale below the stored book figure */
  compareShopItems(S2, 'sh_40', 'inv:' + inv.id);
  assert.equal(S2.shopLastCompare.b.priceLocal, effectiveResaleLocal(S2, inv),
    'the owned side is priced at what a resell pays today');
}

/* The wishlist quotes today's shelf price, not the saved figure. */
{
  const S = life('egy', 2020, 6);
  assert.equal(saveShopItemForLater(S, WATCH).ok, true);
  const saved = S.shopWishlist[0].priceLocal;
  S.year = 2026;
  const cash0 = S.money.cash;
  assert.equal(purchaseShopCatalogItem(S, WATCH, 'cash').ok, true);
  assert.equal(wishlistPriceLocal(S, { catalogId: WATCH, priceLocal: saved }), cash0 - S.money.cash,
    'the wishlist figure is the figure the till charges');
  assert.notEqual(saved, cash0 - S.money.cash, 'the saved 2020 figure is not quoted in 2026');
}

/* Replace: quote is charge, worn-out credit is at least parts, the
   replacement is stocked here, collectibles are not replaced. */
{
  const S = life();
  assert.equal(purchaseShopCatalogItem(S, 'sh_40', 'cash').ok, true);
  const inv = S.inventory[0];
  inv.boughtYear = 2020; inv.boughtMonth = 1; /* worn out */
  const q = replaceShopItemQuote(S, inv.id);
  assert.equal(q.ok, true);
  assert.equal(q.credit, partsPayoutLocal(S, inv),
    'a worn-out trade-in is credited at least its parts price');
  const cash0 = S.money.cash;
  const r = replaceShopItem(S, inv.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.due, 'the replace quote is the replace charge');
  assert.equal(inv.catalogId, q.next.id, 'the record becomes the quoted model');

  const S2 = life('egy', 1997, 6);
  S2.inventory = [{ id: 'inv_x', catalogId: 'sh_1', name: 'Old sofa', category: 'furniture',
    boughtYear: 1990, boughtMonth: 1, valueLocal: 100 }];
  const q2 = replaceShopItemQuote(S2, 'inv_x');
  assert.equal(q2.ok, true);
  assert.notEqual(q2.next.brand, 'IKEA', 'a 1997 Cairo replacement is not an IKEA row');

  const S3 = life();
  assert.equal(purchaseShopCatalogItem(S3, WATCH, 'cash').ok, true);
  assert.equal(replaceShopItem(S3, S3.inventory[0].id).ok, false,
    'a collectible is sold or kept, never replaced');
}

/* Pets: adoption is adult at the engine door, age counts months, the
   monthly bill is charged even when the month is short. */
{
  const child = life();
  child.player.age = 10;
  assert.equal(adoptCompanionPet(child, 'dog_golden').msg,
    'Adopt your own pet from 18. Until then the family decides about a pet in their home.');

  const S = life('egy', 2026, 12);
  assert.equal(adoptCompanionPet(S, 'cat_mau', 'Milo').ok, true);
  const pt = S.pets[0];
  S.year = 2027; S.month = 1;
  assert.ok(petAgeYears(S, pt) < 1.2,
    'a December adoption is one month older in January, not a year');
  pt.adoptedYear = 2011; pt.adoptedMonth = 12; pt.adoptedAgeYears = 1;
  S.year = 2026; S.month = 6; /* 14.5 years with the player, age 15.5: past the 15 span */
  tickPetsYearly(S);
  assert.equal(S.pets.length, 0, 'the cat dies at its span');
  assert.equal(S.petMemorials.at(-1).ageYears, 15, 'the memorial records whole years');

  const mk = () => {
    const st = life('egy', 2026, 6);
    st.money.cash = 0; st.money.savings = 0;
    st.career.employed = true;
    st.career.job = { title: 'Clerk', monthlyGross: 20000, track: 'admin' };
    return st;
  };
  const withHorse = mk();
  withHorse.pets = [{ id: 'pet1', specId: 'horse_arabian', name: 'Sultan',
    species: 'Purebred Arabian Horse (Stabled)', upkeepUsd: 380,
    adoptedYear: 2026, adoptedMonth: 1, adoptedAgeYears: 1,
    health: 80, happiness: 75, obedience: 45 }];
  const horseBill = petUpkeepLocal(withHorse, withHorse.pets[0]);
  settleHouseholdMonth(withHorse);
  const without = mk();
  settleHouseholdMonth(without);
  assert.equal(
    withHorse.money.lastMonthSummary.living - without.money.lastMonthSummary.living,
    horseBill,
    'the quoted pet running cost is charged in a short month too');
}

/* Cars: running costs reprice with the years, a foreign car's upkeep
   converts, the insurance quote floors like the premium, and a car
   stored abroad draws no fines at home. */
{
  const S = life('usa', 1970, 6);
  S.drivingLicence = { valid: true, issuedYear: 1970, expiresYear: 1980, country: 'usa' };
  setAutoInsuranceTier(S, 'compreh');
  const q = showroomCarQuote(S, 'car_198');
  assert.equal(q.ok, true, q.msg);
  assert.equal(buyShowroomCar(S, 'car_198').ok, true);
  const car = S.cars[0];
  assert.equal(carMonthlyUpkeepLocal(S, car), q.monthlyUpkeep,
    'the showroom running-cost quote is the first month charged');
  S.year = 1990;
  assert.ok(carMonthlyUpkeepLocal(S, car) > q.monthlyUpkeep,
    'twenty years on, running costs are priced in 1990 money, not 1970 money');

  const foreign = life('egy', 2026, 6);
  const uaeCar = { id: 'car1', catalogId: 'car_0', name: 'Toyota Corolla', class: 'compact',
    country: 'uae', valueLocal: 70000, nativeValue: 70000, monthlyUpkeep: 500,
    condition: 90, boughtYear: 2026, ledger: { price: 80000, fuel: 0, upkeep: 0, months: 0 } };
  assert.equal(carMonthlyUpkeepLocal(foreign, uaeCar),
    Math.round(convertCurrency(500, 'uae', 'egy', 2026)),
    'a UAE car kept in Egypt bills its upkeep converted, never relabelled');
  assert.equal(carMonthlyUpkeepLocal(foreign, { ...uaeCar, moveDecision: 'store' }), 0,
    'a stored car costs no running money');

  const cheap = life('usa', 2026, 6);
  cheap.player.age = 36;
  const quote = carInsuranceQuoteMonthly(cheap, 3000, 'econ', 'compreh');
  cheap.cars = [{ id: 'car2', catalogId: 'car_361', name: 'Lada Granta', class: 'econ',
    country: 'usa', valueLocal: 2640, nativeValue: 2640, monthlyUpkeep: 80,
    condition: 90, boughtYear: 2026, ledger: { price: 3000, fuel: 0, upkeep: 0, months: 0 } }];
  setAutoInsuranceTier(cheap, 'compreh');
  assert.equal(quote, monthlyAutoInsurancePremium(cheap),
    'the cheap car insurance quote is the premium the settlement charges');

  for (let seed = 1; seed <= 40; seed++) {
    const st = createNewLifeState({ country: 'egy', birthYear: 1990, seed, familyTier: 'middle' });
    ensureExtendedState(st);
    st.year = 2026; st.month = 6; st.player.age = 36; st.money.cash = 1000000;
    st.cars = [{ ...uaeCar, moveDecision: 'store', storedIn: 'uae',
      ledger: { price: 80000, fuel: 0, upkeep: 0, months: 0 } }];
    st.drivingLicence = { valid: false };
    st.insurance.autoTier = 'none'; st.insurance.auto = false;
    settleHouseholdMonth(st);
    const fines = (st.journal || []).filter(j => /checkpoint/i.test(j.text));
    assert.equal(fines.length, 0,
      `seed ${seed}: a car stored abroad draws no checkpoint fine at home`);
  }
}

console.log('weak14-b shopping/cars/pets: all assertions passed');
