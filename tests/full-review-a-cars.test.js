import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, netWorthLines } from '../src/core/schema.js';
import { showroomCarQuote, buyShowroomCar } from '../src/systems/completeLifeSystems.js';
import { sellVehicle, convertFinancesOnCountryMove } from '../src/systems/economyEngine.js';
import { carResaleLocal, carValueInPlayerMoney } from '../src/systems/carResale.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { convertCurrency } from '../src/data/economy.js';
import { EVENTS_EVERYDAY_FAMILY } from '../src/data/eventsEverydayFamily.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function base(country = 'egy', year = 2026, age = 30) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6;
  s.money.cash = 1e12; s.money.savings = 0;
  s.drivingLicence = { valid: true, expiresYear: 2100, country };
  s.insurance.auto = true; s.insurance.autoTier = 'tp';
  s.career.job = { monthlyGross: 1000000 };
  return s;
}

/* Purchased-car registration: the live Peugeot case. 618,000 EGP left the
   account and the garage stayed empty; now the exact deduction registers
   exactly one car with the full core record. */
{
  const s = base('egy', 2021, 23);
  const q = showroomCarQuote(s, 'car_150');
  assert.equal(q.fullPrice, 600000);
  assert.equal(q.registrationFee, 18000);
  assert.equal(q.cashTotal, 618000);
  const cash0 = s.money.cash;
  const r = buyShowroomCar(s, 'car_150', false);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - s.money.cash, 618000);
  assert.equal(s.cars.length, 1);
  const car = s.cars[0];
  assert.equal(car.catalogId, 'car_150');
  assert.equal(car.boughtYear, 2021);
  assert.equal(car.boughtMonth, 6);
  assert.equal(car.manufYear, 2021);
  assert.equal(car.country, 'egy');
  assert.equal(car.nativeValue, 528000);
  assert.equal(car.valueLocal, 528000);
  assert.equal(car.ledger.price, 600000);
  assert.equal(car.ledger.country, 'egy');
  assert.ok(car.plate);
  ensureExtendedState(s);
  assert.equal(s.cars.length, 1, 'the car survives ensureExtendedState');
}

/* Egypt flip cap: every quotable Egypt car in 2026, cash and financed.
   Same-month resale can never beat what was paid. */
{
  let quotable = 0;
  const profitable = [];
  const financedProfitable = [];
  for (const car of CARS_MEGA_CATALOG) {
    const s = base('egy', 2026, 30);
    const q = showroomCarQuote(s, car.id);
    if (!q.ok) continue;
    quotable += 1;
    const r = buyShowroomCar(s, car.id, false);
    assert.equal(r.ok, true, `${car.id}: ${r.msg}`);
    const resale = carResaleLocal(s, r.car).value;
    if (resale > q.cashTotal) profitable.push([car.id, q.cashTotal, resale]);

    const s2 = base('egy', 2026, 30);
    const cash0 = s2.money.cash;
    const r2 = buyShowroomCar(s2, car.id, true);
    if (r2.ok) {
      const net = -(cash0 - s2.money.cash) + carResaleLocal(s2, r2.car).value - (r2.loan ? r2.loan.balance : 0);
      if (net > 0) financedProfitable.push([car.id, net]);
    }
  }
  assert.equal(quotable, 704);
  assert.deepEqual(profitable, []);
  assert.deepEqual(financedProfitable, []);
}

/* The named flip examples stay capped at the price paid this year. */
for (const id of ['car_0', 'car_679']) {
  const s = base('egy', 2026, 30);
  const q = showroomCarQuote(s, id);
  if (!q.ok) continue;
  const r = buyShowroomCar(s, id, false);
  assert.equal(r.ok, true, r.msg);
  assert.ok(carResaleLocal(s, r.car).value <= q.fullPrice, `${id} resale capped at price paid`);
  assert.ok(carResaleLocal(s, r.car).value <= q.cashTotal, `${id} flip cannot profit`);
}

/* One value, aged and converted at read: estate line, garage value and
   sale proceeds are the same figure for a stored foreign car. */
{
  const s = base('egy', 2026, 35);
  s.money.cash = 0;
  s.cars = [{ id: 'c1', name: 'Toyota Corolla', catalogId: 'car_0', country: 'uae', nativeValue: 60000, valueLocal: 60000, monthlyUpkeep: 900, condition: 90, boughtYear: 2024, manufYear: 2024, moveDecision: 'store', storedIn: 'uae' }];
  const expected = Math.round(convertCurrency(60000, 'uae', 'egy', 2026));
  assert.equal(carValueInPlayerMoney(s, s.cars[0]), expected);
  const line = netWorthLines(s).find(l => l.id === 'vehicles' || /car/i.test(l.label || ''));
  if (line) assert.equal(line.value, expected);
  const r = sellVehicle(s, 'c1');
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.proceeds, expected);
  assert.equal(s.money.cash, expected);
}

/* Aged book value: nativeValue and valueLocal age together, so resale
   and estate cannot drift apart for a gifted car. */
{
  const s = base('usa', 2026, 40);
  s.cars = [{ id: 'c2', name: 'Toyota Corolla', catalogId: 'car_0', country: 'usa', nativeValue: 19360, valueLocal: 19360, monthlyUpkeep: 0, condition: 80, boughtYear: 2016, manufYear: 2016, gifted: true }];
  assert.equal(carResaleLocal(s, s.cars[0]).value, 19360);
  assert.equal(carValueInPlayerMoney(s, s.cars[0]), 19360);
}

/* Spouse wants a car: with the cash in hand, buy outright is offered at
   an exact price and registers the car. */
{
  const s = base('egy', 2026, 30);
  s.money.cash = 88000000;
  s.relations.spouseIds = ['sp1'];
  s.people.sp1 = { id: 'sp1', alive: true, firstName: 'Mona', fullName: 'Mona Ali', residenceCountry: 'egy', rel: { memories: [] } };
  const ev = EVENTS_EVERYDAY_FAMILY.find(x => x.id === 'ev_marriage_spouse_wants_car');
  const scene = ev.build(s, { spouse: s.people.sp1 });
  assert.equal(scene.choices[0].label, 'Buy a Nissan Sunny / Sentra outright (805,069 EGP with registration)');
  assert.equal(scene.text, 'Mona has been taking the bus everywhere for a year, and today they say it plainly: they want a car of their own. Not a fancy one, just something reliable, something that means they are not waiting in the rain for a bus that never comes. A modest Nissan Sunny / Sentra with registration is 805,069 EGP, and you have the cash.');
  scene.choices[0].effect(s);
  assert.equal(88000000 - s.money.cash, 805069);
  assert.equal(s.cars.length, 1);
  assert.equal(s.journal[0].text, 'Mona wanted a car of their own, and you bought a Nissan Sunny / Sentra outright for 805,069 EGP with registration. It is in the garage.');
}

console.log('full-review-a cars ok: Peugeot registers, 704 Egypt cars 0 profitable cash and financed, one aged converted value, spouse buy-outright registers');
