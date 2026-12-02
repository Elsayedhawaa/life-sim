import { test } from 'node:test';
import assert from 'node:assert/strict';
import { supermarketCoverage, supermarketCoverageLine } from '../src/systems/supermarketStaff.js';
import { postsForLevel, departmentsForLevel, tierForLevel, SHIFTS_PER_DAY } from '../src/data/supermarket.js';

test('a level 3 supermarket with no staff has every department shut and every till shut', () => {
  const cov = supermarketCoverage({ level: 3, floorSqm: 800, staff: [] });
  assert.equal(cov.openDepartments, 0);
  assert.equal(cov.tillsOpen, 0);
  assert.equal(cov.tradingShare, 0);
  assert.match(supermarketCoverageLine(cov), /tills 0 of \d+ open/);
});

test('filling every post for both shifts opens every department and every till', () => {
  const posts = postsForLevel(3, 800);
  const staff = [];
  for (const p of posts) for (let i = 0; i < p.count * SHIFTS_PER_DAY; i++) staff.push({ role: p.role });
  const cov = supermarketCoverage({ level: 3, floorSqm: 800, staff });
  assert.equal(cov.closedDepartments, 0);
  assert.equal(cov.tillsShut, 0);
  assert.equal(cov.tradingShare, 1);
  assert.equal(cov.shortByRole.length, 0);
});

test('one shift of staff trades half a day, not a full one', () => {
  const posts = postsForLevel(3, 800);
  const staff = [];
  for (const p of posts) for (let i = 0; i < p.count; i++) staff.push({ role: p.role });
  const cov = supermarketCoverage({ level: 3, floorSqm: 800, staff });
  assert.ok(cov.tradingShare > 0 && cov.tradingShare < 1, `share ${cov.tradingShare}`);
  assert.equal(cov.halfDepartments, departmentsForLevel(3).length);
});

test('short cashiers shut tills and the line names the number', () => {
  const posts = postsForLevel(3, 800);
  const cashierPost = posts.find(p => p.role === 'cashier');
  const staff = [];
  for (const p of posts) {
    const n = p.role === 'cashier' ? Math.max(0, p.count * SHIFTS_PER_DAY - 2) : p.count * SHIFTS_PER_DAY;
    for (let i = 0; i < n; i++) staff.push({ role: p.role });
  }
  const cov = supermarketCoverage({ level: 3, floorSqm: 800, staff });
  assert.equal(cov.tillsShut, 1, `tills ${cov.tillsOpen} of ${cov.tillsNeeded}, needed ${cashierPost.count * SHIFTS_PER_DAY} cashiers`);
  assert.match(supermarketCoverageLine(cov), /short 2 cashiers/);
});

test('the ladder grows departments and tills', () => {
  assert.ok(departmentsForLevel(1).length < departmentsForLevel(5).length);
  assert.ok(tierForLevel(6).floorSqm > tierForLevel(1).floorSqm);
});


import { supermarketEconomics } from '../src/systems/supermarketStaff.js';
import { SUPERMARKET_TRADING } from '../src/data/supermarket.js';

test('the two ratios come off the audited statement', () => {
  assert.ok(Math.abs(SUPERMARKET_TRADING.occupancyRatio - 0.067) < 0.0005, `occupancy ${SUPERMARKET_TRADING.occupancyRatio}`);
  assert.ok(Math.abs(SUPERMARKET_TRADING.preRentOperatingMargin - 0.2005) < 0.0005, `margin ${SUPERMARKET_TRADING.preRentOperatingMargin}`);
});

test('the Smouha floor lands on the figures the brief worked out', () => {
  const e = supermarketEconomics({ rentMonthly: 363728, floorSqm: 600, wageBillMonthly: 90000, buildCost: 84000000 });
  assert.ok(Math.abs(e.turnoverMonthly - 5428030) < 5000, `turnover ${Math.round(e.turnoverMonthly)}`);
  assert.ok(Math.abs(e.preRentOperatingYear - 13059840) < 40000, `pre-rent ${Math.round(e.preRentOperatingYear)}`);
  assert.ok(Math.abs(e.tradingYear - 8695104) < 40000, `trading ${Math.round(e.tradingYear)}`);
  assert.ok(Math.abs(e.lettingYear - 4364736) < 1);
  assert.ok(e.tradingYear > e.lettingYear, 'running it beats letting it on this rent');
  assert.ok(Math.abs(e.tradingReturn - 0.104) < 0.005, `return ${e.tradingReturn}`);
});

test('wages are never subtracted twice', () => {
  const withWages = supermarketEconomics({ rentMonthly: 300000, wageBillMonthly: 200000 });
  const withoutWages = supermarketEconomics({ rentMonthly: 300000, wageBillMonthly: 0 });
  assert.equal(withWages.tradingYear, withoutWages.tradingYear);
});

import { supermarketRunMonthly } from '../src/systems/supermarketStaff.js';

test('wages inside the margin change nothing, and only the part above it comes off the profit', () => {
  const inside = supermarketRunMonthly({ rentMonthly: 300000, wageBillMonthly: 100000, tradingShare: 1 });
  assert.equal(inside.wageExcess, 0);
  assert.ok(Math.abs(inside.afterWages - inside.trading) < 1e-6);
  const over = supermarketRunMonthly({ rentMonthly: 300000, wageBillMonthly: inside.margin + 50000, tradingShare: 1 });
  assert.ok(Math.abs(over.wageExcess - 50000) < 1, `excess ${over.wageExcess}`);
  assert.ok(Math.abs(over.afterWages - (over.trading - 50000)) < 1);
});

test('a floor with no staff trades nothing, so its month pays nothing', () => {
  const none = supermarketRunMonthly({ rentMonthly: 300000, wageBillMonthly: 0, tradingShare: 0 });
  assert.equal(none.afterWages, 0);
});
