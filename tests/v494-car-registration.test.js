/* v494: the Egypt registration receipt is priced from the sourced fee layers and the car's own engine capacity, and it is
   refused rather than guessed where the catalogue row has no Egyptian engine figure. */
import assert from 'node:assert/strict';
import { renewCarRegistration } from '../src/systems/economyEngine.js';
import { engineCcFor } from '../src/data/carEngineCc.js';
import { registrationRenewalFor } from '../src/data/egyptCarFees.js';

assert.equal(engineCcFor('car_0').cc, 1598);
assert.equal(engineCcFor('car_7'), null, 'Prado has no Egyptian engine figure');

const makeSave = (car) => ({
  country: 'egy', year: 2026,
  player: { firstName: 'Test', familyName: 'Driver', age: 30, fullName: 'Test Driver' },
  money: { cash: 50000, savings: 0 },
  cars: [car], journal: [], ledger: [], stats: {}, career: { businesses: [] }
});
const car = { id: 'car_0', name: 'Toyota Corolla', country: 'egy', boughtYear: 2026, body: 'SEDAN', condition: 100, monthlyUpkeep: 800, ledger: { price: 1280000, fuel: 0, upkeep: 0, repairs: 0, months: 3 } };

const expected = registrationRenewalFor({ engineCc: 1598, priceLocal: 1280000, modelYear: 2026, year: 2026 });
assert.equal(expected.complete, true);
assert.ok(expected.total > 0);

const S = makeSave({ ...car });
const res = renewCarRegistration(S, 'car_0');
assert.equal(res.ok, true, res.msg);
assert.equal(S.money.cash, 50000 - expected.total, 'cash moves by the receipt total and nothing else');
assert.equal(S.cars[0].registration.totalPaid, expected.total);
assert.equal(S.cars[0].registration.paidYear, 2026);
assert.ok(S.journal.some(j => /Renewed the registration/.test(j.text)));

const poor = makeSave({ ...car });
poor.money.cash = 100;
const refused = renewCarRegistration(poor, 'car_0');
assert.equal(refused.ok, false);
assert.equal(poor.money.cash, 100, 'a refused renewal takes nothing');

const noCc = makeSave({ id: 'car_7', name: 'Toyota Prado', country: 'egy', boughtYear: 2026, ledger: { price: 2500000, fuel: 0, upkeep: 0, repairs: 0, months: 1 } });
const noCcRes = renewCarRegistration(noCc, 'car_7');
assert.equal(noCcRes.ok, false);
assert.match(noCcRes.msg, /No Egyptian engine figure/);
assert.equal(noCc.money.cash, 50000, 'no figure, no charge');
console.log('v494-car-registration ok, receipt total', expected.total);
