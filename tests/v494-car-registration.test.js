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

/* v494: the two yearly bills. Comprehensive cover is 2.5% of what the car cost, the dealer service is the class figure, each
   once a year, each refused when cash is short, and neither can be paid twice in the same year. */
import { payCarInsurance, payCarService } from '../src/systems/economyEngine.js';
import { comprehensivePremiumFor, serviceCostPerYear } from '../src/data/egyptCarCosts.js';

const svcCar = { ...car, class: 'sedan' };
const S2 = makeSave({ ...svcCar });
const prem = comprehensivePremiumFor(1280000);
const ins = payCarInsurance(S2, 'car_0');
assert.equal(ins.ok, true, ins.msg);
assert.equal(S2.money.cash, 50000 - prem.premium);
assert.equal(S2.cars[0].insurance.paidYear, 2026);
assert.equal(payCarInsurance(S2, 'car_0').ok, false, 'a second press in the same year is refused');

const svc = serviceCostPerYear('sedan');
assert.ok(svc && svc.yearly > 0);
const before = S2.money.cash;
const service = payCarService(S2, 'car_0');
assert.equal(service.ok, true, service.msg);
assert.equal(S2.money.cash, before - svc.yearly);
assert.equal(S2.cars[0].servicedYear, 2026);
assert.equal(payCarService(S2, 'car_0').ok, false, 'servicing twice in a year is refused');

const noRow = makeSave({ ...car, class: 'spaceship' });
assert.equal(payCarService(noRow, 'car_0').ok, false, 'no service row, no charge');
assert.equal(noRow.money.cash, 50000);
console.log('v494 yearly bills ok, premium', prem.premium, 'service', svc.yearly);

/* v494: a repair is the sourced parts midpoint for the car's band plus the disclosed labour allowance, it refuses when the
   band has no row or the cash is short, and it puts the car in the workshop for the assumed days. */
import { repairCar } from '../src/systems/economyEngine.js';
import { repairQuoteFor, repairBandFor, repairsForBand } from '../src/data/egyptRepairCosts.js';

const repSave = makeSave({ ...car, class: 'sedan' });
const quote = repairQuoteFor('Brake pads', repairBandFor('sedan'));
assert.ok(quote && quote.total > 0);
const rep = repairCar(repSave, 'car_0', 'Brake pads');
assert.equal(rep.ok, true, rep.msg);
assert.equal(repSave.money.cash, 50000 - quote.total);
assert.ok(repSave.cars[0].ledger.repairs >= quote.total);
assert.ok(repSave.cars[0].workshopUntil, 'the car goes into the workshop');
assert.equal(repairCar(repSave, 'car_0', 'Brake pads').ok, false, 'a car already in the workshop is refused');
assert.equal(repairQuoteFor('Exhaust', 'mid'), null, 'exhaust has no row and gets no invented price');
assert.ok(repairsForBand('mid').every(x => x.quote && x.quote.labour >= 0));
console.log('v494 repairs ok, brake pads total', quote.total);
