// v494: the Egyptian car running-cost tables, and the refusals the sheet makes. No figure without a source, no 2026
// price borrowed by an earlier year, no grade split, no reliability rate, no depreciation for classes with no curve.
import assert from 'node:assert/strict';
import {
  EGY_FUEL_PRICES, fuelPriceFor, FUEL_GRADES, compulsoryPremiumFor, comprehensivePremiumFor,
  serviceCostPerYear, EGY_SERVICE_TOTALS, depreciationRateFor, RELIABILITY_SOURCE, COMPULSORY_COVER_NOTE
} from '../src/data/egyptCarCosts.js';

// 1) the fuel table is dated and in order
for (let i = 1; i < EGY_FUEL_PRICES.length; i++) assert.ok(EGY_FUEL_PRICES[i].from > EGY_FUEL_PRICES[i - 1].from, 'fuel dates ascend');
for (const row of EGY_FUEL_PRICES) assert.equal(row.source, 'published', 'every fuel row is a published committee price');

// 2) the price in force is the last announcement at or before that month
assert.equal(fuelPriceFor(2026, 12).price, 22.25, '92 octane in Dec 2026');
assert.equal(fuelPriceFor(2026, 10).price, 22.25, '92 octane from 15 Oct 2026');
assert.equal(fuelPriceFor(2026, 2).price, 19.25, 'Feb 2026 still on the Oct 2025 price');
assert.equal(fuelPriceFor(2023, 12).price, 11.50, 'Dec 2023 price');
assert.equal(fuelPriceFor(2026, 6, 'octane95').price, 24.00, '95 octane');
assert.equal(fuelPriceFor(2026, 6, 'diesel').price, 20.50, 'diesel');
// 3) a year before the sheet starts refuses rather than borrowing 2026
assert.equal(fuelPriceFor(1998, 6), null, '1998 has no sourced fuel price');
assert.equal(fuelPriceFor(2020, 1), null, '2020 has no sourced fuel price');
// 4) 92 octane is the default grade
assert.equal(FUEL_GRADES.filter(g => g.default).length, 1);
assert.equal(FUEL_GRADES.find(g => g.default).id, 'octane92');

// 5) compulsory cover is banded by engine size and stays inside the published 115-400 range
const premiums = [900, 1400, 1800, 2200, 3000, 6000].map(cc => compulsoryPremiumFor(cc).premium);
assert.equal(premiums[0], 115, 'smallest band');
assert.equal(premiums[premiums.length - 1], 400, 'largest band');
for (let i = 1; i < premiums.length; i++) assert.ok(premiums[i] >= premiums[i - 1], 'premium rises with engine size');
assert.ok(/no damage to your own car/i.test(COMPULSORY_COVER_NOTE), 'the compulsory line says what it does not cover');

// 6) comprehensive is 2.5 percent of the car's value and is labelled derived, not published
const comp = comprehensivePremiumFor(500000);
assert.equal(comp.premium, 12500);
assert.equal(comp.source, 'derived');

// 7) service picks the class, and the yearly figures land inside the sheet's published range
const yearly = EGY_SERVICE_TOTALS.map(r => serviceCostPerYear(r.id).yearly);
assert.equal(Math.min(...yearly), 10677, 'cheapest class a year at 15,000 km');
assert.equal(Math.max(...yearly), 21490, 'dearest class a year at 15,000 km');
assert.equal(serviceCostPerYear('sedan').model, 'Hyundai Accent RB', 'the class picks the model');
assert.equal(serviceCostPerYear('nonsense'), null, 'an unknown class refuses rather than guessing');
for (const r of EGY_SERVICE_TOTALS) assert.equal(serviceCostPerYear(r.id).source, 'derived', 'service is arithmetic on a published total, said so');

// 8) depreciation exists for sedan and SUV only, and is labelled derived
assert.equal(depreciationRateFor('sedan').rate, 0.05);
assert.equal(depreciationRateFor('compact_suv').rate, 0.05);
assert.equal(depreciationRateFor('hyper'), null, 'no curve for hypercars, so no rate');
assert.equal(depreciationRateFor('lux'), null, 'no curve for luxury, so no rate');

// 9) reliability is a designed parameter, never sourced
assert.equal(RELIABILITY_SOURCE, 'designed');

console.log('v494 car cost tables: all cases pass');
