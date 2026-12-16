import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyProperty, sellVehicle, setAutoInsuranceTier, convertFinancesOnCountryMove } from '../src/systems/economyEngine.js';
import { showroomCarQuote, buyShowroomCar } from '../src/systems/completeLifeSystems.js';
import { moveHomePreview, executeCountryRelocation } from '../src/systems/visaMigrationEngine.js';
import { getHousingFor } from '../src/data/institutions.js';

function life(country = 'uae', cash = 1000000, seed = 2) {
  const s = createNewLifeState({ country, seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 35; s.money.cash = cash;
  s.drivingLicence = { valid: true, expiresYear: 2035, country };
  s.insurance.autoTier = 'tp'; s.insurance.auto = true;
  return s;
}
function employed(s, monthlyGross) {
  s.career.employed = true;
  s.career.job = { title: 'Clerk', employer: 'Fixture Co', monthlyGross, monthsInRole: 24 };
}

/* 1. The quote is the charge: cash, down payment, balance, monthly. */
{
  const s = life('uae'); employed(s, 20000);
  const q = showroomCarQuote(s, 'car_0');
  const before = s.money.cash;
  const r = buyShowroomCar(s, 'car_0', 'base', 0, true);
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - s.money.cash, q.down, 'the down payment charged is the down payment quoted, registration included');
  const loan = s.money.loans.find(l => l.carId === s.cars[0].id);
  assert.equal(loan.balance, q.balance, 'the debt booked is the debt quoted');
  assert.equal(loan.monthlyPayment, q.monthlyPayment, 'the monthly payment booked is the monthly payment quoted');
  assert.equal(loan.remainingMonths, q.months, 'the term booked is the term quoted');
  assert.equal(s.journal.some(j => j.text.includes('registration and tax')), true, 'the journal names the registration fee that was charged');
}
{
  const s = life('uae');
  const q = showroomCarQuote(s, 'car_0');
  const before = s.money.cash;
  assert.equal(buyShowroomCar(s, 'car_0').ok, true);
  assert.equal(before - s.money.cash, q.cashTotal, 'cash charged is the cash total quoted, registration included');
}

/* 2. The bank approves an auto loan like any other loan. */
{
  const s = life('uae'); s.career.employed = false; s.career.job = null;
  const before = s.money.cash;
  const r = buyShowroomCar(s, 'car_0', 'base', 0, true);
  assert.equal(r.ok, false, 'a player with no income is refused an auto loan');
  assert.equal(r.msg, 'The bank said no: 1,250 AED a month is too much on income of 0 AED a month. The most the bank allows is 0 AED a month. Pay more down, borrow less, or take more years.');
  assert.equal(s.money.cash, before, 'a refused auto loan charges nothing');
  assert.equal(s.cars.length, 0, 'a refused auto loan buys no car');
}

/* 3. Selling a financed car settles its loan. */
{
  const s = life('uae'); employed(s, 20000);
  assert.equal(buyShowroomCar(s, 'car_0', 'base', 0, true).ok, true);
  const car = s.cars[0];
  const owed = s.money.loans.find(l => l.carId === car.id).balance;
  const r = sellVehicle(s, car.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(s.cars.length, 0, 'the sold car is gone');
  assert.equal(r.loanPaid, Math.min(owed, r.proceeds + 1000000), 'the sale pays the lender from the proceeds and cash on hand');
  assert.equal(s.money.loans.filter(l => l.carId === car.id).length, 0, 'no loan is left on a car that no longer exists');
  assert.equal(r.msg.includes('of its loan'), true, 'the sale message names the loan settlement');
}

/* 4. Compulsory cover cannot be dropped while a car is kept here. */
{
  const s = life('uae');
  assert.equal(buyShowroomCar(s, 'car_0').ok, true);
  const r = setAutoInsuranceTier(s, 'none');
  assert.equal(r.ok, false, 'cover cannot be cancelled the same day to dodge the premium');
  assert.equal(r.msg, 'Third-party cover has been compulsory here since 1996. Cover cannot be cancelled while you keep a car here. Sell the car first, or keep at least third-party cover.');
}

/* 5. Foreigner law and age gate every house route. */
{
  const s = life('egy', 500000000);
  const sau = getHousingFor('sau', 2026)[0];
  const before = s.money.cash;
  const r = buyProperty(s, sau.id, 'sau', false, false);
  assert.equal(r.ok, false, 'an Egyptian citizen cannot buy a Saudi home outside the approved zones');
  assert.equal(r.msg, 'Saudi homes outside the approved zones are for citizens and Premium Residency holders. Nothing was bought.');
  assert.equal(s.money.cash, before, 'a refused foreign purchase charges nothing');
}
{
  const s = life('uae', 100000000); s.player.age = 12;
  const item = getHousingFor('uae', 2026)[0];
  const r = buyProperty(s, item.id, 'uae', false, false);
  assert.equal(r.ok, false, 'a child cannot buy a house');
  assert.equal(r.msg, 'Property ownership opens at 18. Nothing was bought and nothing was charged.');
}

/* 6. A builder plan accepts money held that covers the rest, on
      this route as on the compound route. */
{
  const s = life('egy', 50000000); s.career.employed = false; s.career.job = null;
  const off = getHousingFor('egy', 2026).find(h => h.offPlanAvailable);
  const r = buyProperty(s, off.id, 'egy', true, false);
  assert.equal(r.ok, true, r.msg);
  assert.equal(s.journal.some(j => j.text.includes('The developer holds the title until the last payment.')), true,
    'a developer plan journal says the developer, not the bank, holds the title');
}

/* 7. A car sold by a move abroad settles its loan. */
{
  const s = life('egy', 1000000);
  s.cars.push({ id: 'c1', name: 'Car', country: 'egy', valueLocal: 500000, monthlyUpkeep: 1000, condition: 90 });
  s.money.loans.push({ id: 'l1', label: 'Auto Loan: Car', balance: 400000, monthlyPayment: 10000, carId: 'c1', country: 'egy', remainingMonths: 40, assetKind: 'car' });
  convertFinancesOnCountryMove(s, 'egy', 'uae');
  assert.equal(s.cars.length, 0, 'the undecided car is sold on the move');
  assert.equal(s.money.loans.filter(l => l.carId === 'c1').length, 0, 'the move sale settles the car loan instead of orphaning it');
}

/* 8. Move-home preview prices the home at today's value, net of
      the sale fee and what is owed. */
{
  const s = life('uae'); s.homeCountry = 'egy';
  s.housing.properties.push({ id: 'p1', name: 'Old Flat', country: 'uae', city: 'Dubai', shape: 'apartment', nativeValue: 500000, valueYear: 2010, valueInPlayerMoney: 900000, nativeInstallmentRemaining: 100000, installmentRemaining: 100000, rentedOut: false, conditionPct: 100 });
  const prev = moveHomePreview(s);
  assert.equal(prev.houses[0].valueNative > 500000, true, 'the preview value has grown since the purchase year, not frozen at the old price');
  assert.equal(prev.houses[0].netNative, prev.houses[0].valueNative - prev.houses[0].feeNative - 100000,
    'the net named is the value less the sale fee and what is owed');
}

/* 9. Arrival lands in a flat, never the whole building. */
{
  const s = life('egy'); s.homeCountry = 'egy';
  s.housing.properties.push({ id: 'b1', name: 'Tower', country: 'uae', city: 'Dubai', shape: 'building', nativeValue: 5000000, valueInPlayerMoney: 60000000, rentedOut: true, units: [{ id: 'u1', kind: 'shop', unitLabel: 'Shop 1', country: 'uae' }, { id: 'u2', kind: 'flat', unitLabel: 'Flat 1', country: 'uae', ownerOccupied: false }] });
  executeCountryRelocation(s, 'uae', { kind: 'work_visa' }, true, {});
  assert.equal(s.housing.currentHomeUnitId, 'u2', 'My Home on arrival is the vacant flat inside the building');
  assert.equal(s.housing.currentHomeName, 'Flat 1, Tower', 'the home named is the flat, not the whole tower');
}

console.log('review-flaws-b car/house/move: all assertions passed');
