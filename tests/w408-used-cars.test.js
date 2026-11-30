// v399: the used lot is deterministic within the month, prices sit under the
// new price, a bought used car keeps its true condition and price-paid value,
// and buying one touches neither the random stream nor the wrong wallet.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { usedListings, buyUsedCar, usedPriceNote, householdRidingSize } from '../src/systems/usedCars.js';
import { showroomCarQuote } from '../src/systems/completeLifeSystems.js';

const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
S.year = 2024; S.month = 6; S.player.age = 34; S.money.cash = 500000;

const lot = usedListings(S);
assert.equal(lot.length, 9, 'nine cars on the lot');
assert.ok(lot.every(li => li.manufYear <= 2023 && li.manufYear >= 2024 - 25), 'ages in the window');
assert.ok(lot.every(li => li.condition >= 42 && li.condition <= 88), 'condition in the used spread');
assert.deepEqual(usedListings(S).map(x => x.ref), lot.map(x => x.ref), 'same month, same lot');
S.month = 7; const lot2 = usedListings(S); S.month = 6;
assert.notDeepEqual(lot2.map(x => x.ref), lot.map(x => x.ref), 'a new month turns the lot over');

const older = lot.find(li => li.age >= 5 && li.car.yearTo >= S.year);
if (older) {
  const newQuote = showroomCarQuote(S, older.car.id, 'base');
  assert.ok(newQuote.ok, 'same model still on sale new');
  assert.ok(older.priceLocal < newQuote.fullPrice, `used ${older.priceLocal} under new ${newQuote.fullPrice}`);
}
const note = usedPriceNote(S, lot[0]);
assert.ok(/\d+% a year/.test(note) && /condition/.test(note), 'price note shows the working');

const rs = JSON.stringify(S.rng ?? S.rngState ?? S.seed);
S.drivingLicence = { valid: true, issuedYear: 2010, expiresYear: 2030, testsTaken: 1 };
S.insurance = S.insurance || {}; S.insurance.autoTier = 'compreh';
const pick = lot[0]; const cash0 = S.money.cash;
const r = buyUsedCar(S, pick.ref);
assert.ok(r.ok, r.msg);
const car = S.cars[S.cars.length - 1];
assert.equal(S.money.cash, cash0 - pick.priceLocal, 'cash paid once');
assert.equal(car.condition, pick.condition, 'true condition carried');
assert.equal(car.valueLocal, pick.priceLocal, 'used car value is the price paid, no new-car haircut');
assert.equal(car.ledger.price, pick.priceLocal, 'ledger opens at the used price');
assert.equal(car.monthlyUpkeep, pick.upkeepLocal, 'upkeep as listed');
assert.equal(JSON.stringify(S.rng ?? S.rngState ?? S.seed), rs, 'no random draw taken');
assert.equal(buyUsedCar(S, 'car_zzz|2010').ok, false, 'a car not on the lot cannot be bought');

const low = lot.reduce((a, b) => (a.condition < b.condition ? a : b));
const high = lot.reduce((a, b) => (a.condition > b.condition ? a : b));
if (low.car.priceUsd2026 === high.car.priceUsd2026) assert.ok(low.upkeepLocal >= high.upkeepLocal, 'worn cars cost more to keep');

const S2 = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1985, gender: 'f' }); ensureExtendedState(S2);
S2.year = 2024; S2.month = 3; S2.player.age = 39;
assert.equal(householdRidingSize(S2), 1, 'single rider household');
console.log('w408 ok');
