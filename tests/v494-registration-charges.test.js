// v494: the Egyptian registration charges are three statutory layers by engine capacity, not one fee, and the lapse rule
// is the statutory one rather than an invented fine.
import assert from 'node:assert/strict';
import {
  devResourceFeeFor, basicTrafficTaxFor, smartTransportFeeFor, plateFeeFor, registrationRenewalFor,
  lapsePenaltyFor, EGY_INSPECTION, EGY_LAPSE
} from '../src/data/egyptCarFees.js';

// 1) the worked example in the sheet: 1,600cc private petrol is 750 + 45 + 75 before insurance
assert.equal(devResourceFeeFor(1600, 1280000, 2026, 2026).amount, 750, 'development resource fee for 1331-1630cc');
assert.equal(basicTrafficTaxFor(1600).amount, 45, 'basic tax 30 plus the 50 percent private uplift');
assert.equal(smartTransportFeeFor(1600).amount, 75, 'smart transport fee at the law table');
const car = registrationRenewalFor({ engineCc: 1600, priceLocal: 1280000, modelYear: 2026, year: 2026 });
assert.equal(car.complete, true);
assert.equal(car.lines.find(l => l.id === 'development').amount + car.lines.find(l => l.id === 'traffic').amount + car.lines.find(l => l.id === 'smart').amount, 870, 'subtotal before insurance is 870');
assert.ok(car.total > 870 && car.total < 1500, 'all in, a 1600cc car lands in the sheet\'s 1,100 to 1,500 band');

// 2) a small car is cheap to keep: the whole receipt is far below the 1600cc one
const hatch = registrationRenewalFor({ engineCc: 1000, priceLocal: 600000, modelYear: 2026, year: 2026 });
assert.ok(hatch.total < car.total / 2, 'a 1000cc hatch costs less than half the 1600cc renewal');
assert.equal(hatch.lines.find(l => l.id === 'development').amount, 225, 'up to 1030cc: 225');

// 3) the top bands fall 10 percent a year after the model year, down to the floor
const big = devResourceFeeFor(2000, 2000000, 2016, 2026);
assert.equal(big.amount, 800, '1631-2030cc falls to its 800 floor');
const over = devResourceFeeFor(3000, 2000000, 2016, 2026);
assert.equal(over.amount, 2000, 'over 2030cc is 2.5 percent of price, down to the 2000 floor');
// 4) a car 15 years or older pays half the fee
assert.equal(devResourceFeeFor(1600, 0, 2005, 2026).amount, 375, '15 years or older: half the fee');

// 5) the missing 2001-2500 band refuses rather than borrowing the 2000cc figure
assert.equal(basicTrafficTaxFor(2200).amount, null, 'no published band for 2001 to 2500cc');

// 6) the plate fee is 250 from 1 October 2026 and 215 before it, charged once and not yearly
assert.equal(plateFeeFor(2026, 10).amount, 250);
assert.equal(plateFeeFor(2026, 9).amount, 215);
assert.equal(plateFeeFor(2026, 10).note.includes('1702'), true, 'the plate fee names its decision');

// 7) inspection is every three years, 10 to 210
assert.equal(EGY_INSPECTION.everyYears, 3);
assert.equal(EGY_INSPECTION.min, 10);
assert.equal(EGY_INSPECTION.max, 210);

// 8) the lapse rule is the annual tax plus one third per year, capped at five, and not a flat fine
assert.equal(EGY_LAPSE.graceDays, 30);
const p3 = lapsePenaltyFor(870, 3);
assert.equal(p3.amount, 3480, 'three years lapsed: 870 x 3 x 4/3');
const p9 = lapsePenaltyFor(870, 9);
assert.equal(p9.years, 5, 'capped at five years');
assert.equal(p9.capped, true);
assert.ok(!/article 75|1,000 to 2,000/i.test(p9.note), 'the driving-licence fine is not used for the car');

// 9) compulsory insurance inside the receipt is labelled an estimate, because only its range is published
assert.equal(car.lines.find(l => l.id === 'insurance').source, 'estimate');
assert.equal(car.lines.find(l => l.id === 'smart').baseOnly, true, 'the smart fee says it is the law figure, not today\'s escalated one');

console.log('v494 registration charges: all cases pass');
