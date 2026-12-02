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

test('a rota half the size trades half the floor', () => {
  const posts = postsForLevel(3, 800);
  const staff = [];
  for (const p of posts) for (let i = 0; i < Math.floor(p.count / 2); i++) staff.push({ role: p.role });
  const cov = supermarketCoverage({ level: 3, floorSqm: 800, staff });
  assert.ok(cov.tradingShare > 0 && cov.tradingShare < 1, `share ${cov.tradingShare}`);
  assert.ok(cov.staffHave < cov.staffNeeded);
});

test('short cashiers shut tills and the line names the number', () => {
  const posts = postsForLevel(3, 800);
  const staff = [];
  for (const p of posts) {
    const n = p.role === 'cashier' ? 2 : p.count * SHIFTS_PER_DAY;
    for (let i = 0; i < n; i++) staff.push({ role: p.role });
  }
  const cov = supermarketCoverage({ level: 3, floorSqm: 800, staff });
  assert.equal(cov.tillsOpen, 2, `tills ${cov.tillsOpen} of ${cov.tillsNeeded}`);
  assert.equal(cov.tillsShut, cov.tillsNeeded - 2);
  assert.match(supermarketCoverageLine(cov), new RegExp(`short ${cov.tillsNeeded - 2} cashiers?`));
});

test('the ladder grows departments and tills', () => {
  assert.ok(departmentsForLevel(1).length < departmentsForLevel(5).length);
  assert.ok(tierForLevel(6).floorSqm > tierForLevel(1).floorSqm);
});


import { supermarketEconomics } from '../src/systems/supermarketStaff.js';
import { SUPERMARKET_TRADING } from '../src/data/supermarket.js';
import { supermarketDemand } from '../src/systems/supermarketDemand.js';

test('the two ratios come off the audited statement', () => {
  assert.ok(Math.abs(SUPERMARKET_TRADING.occupancyRatio - 0.067) < 0.0005, `occupancy ${SUPERMARKET_TRADING.occupancyRatio}`);
  assert.ok(Math.abs(SUPERMARKET_TRADING.preRentOperatingMargin - 0.2005) < 0.0005, `margin ${SUPERMARKET_TRADING.preRentOperatingMargin}`);
});

test('turnover is what the district can buy, and does not move with the rent the floor pays', () => {
  const a = supermarketEconomics({ rentMonthly: 100000, floorSqm: 800, district: 'Maadi', year: 2026 });
  const b = supermarketEconomics({ rentMonthly: 900000, floorSqm: 800, district: 'Maadi', year: 2026 });
  assert.equal(a.turnoverYear, b.turnoverYear);
  assert.ok(a.turnoverYear > 0);
  assert.ok(Math.abs(a.demand.spendPerHead - 15996) < 5, `spend ${a.demand.spendPerHead}`);
  assert.ok(Math.abs(a.demand.pop - 98780) < 100, `pop ${a.demand.pop}`);
  assert.ok(a.tradingYear > b.tradingYear, 'a dearer floor keeps less');
});

test('a big floor in a thin district sells less per m2 than a modest one in a dense district', () => {
  const thin = supermarketEconomics({ rentMonthly: 1, floorSqm: 8000, district: 'Borg El Arab', year: 2026 });
  const dense = supermarketEconomics({ rentMonthly: 1, floorSqm: 800, district: 'Nasr City', year: 2026 });
  assert.ok(thin.turnoverYear / 8000 < dense.turnoverYear / 800 / 4, 'thin district per m2 is far lower');
});

test('a district with no population row stays on the rent basis and says so', () => {
  const e = supermarketEconomics({ rentMonthly: 363728, floorSqm: 600, district: 'Nowhere', year: 2026 });
  assert.ok(e.turnoverYear > 0 && e.basis === 'rent');
  assert.ok(/No demand figure/.test(e.demandRefusal));
});

test('sales are capped at what the floor can serve, and the excess is named as walking out', () => {
  const d = supermarketDemand({ district: 'Nasr City', floorSqm: 120, year: 2026 });
  assert.ok(d.soldYear <= d.capacityYear + 1e-6);
  assert.ok(d.walkOutYear >= 0);
});

test('wages are never subtracted twice', () => {
  const withWages = supermarketEconomics({ district: 'Nasr City', floorSqm: 800, rentMonthly: 300000, wageBillMonthly: 200000 });
  const withoutWages = supermarketEconomics({ district: 'Nasr City', floorSqm: 800, rentMonthly: 300000, wageBillMonthly: 0 });
  assert.equal(withWages.tradingYear, withoutWages.tradingYear);
});

import { supermarketRunMonthly } from '../src/systems/supermarketStaff.js';

test('wages inside the margin change nothing, and only the part above it comes off the profit', () => {
  const inside = supermarketRunMonthly({ district: 'Nasr City', floorSqm: 800, rentMonthly: 300000, wageBillMonthly: 100000, tradingShare: 1 });
  assert.equal(inside.wageExcess, 0);
  assert.ok(Math.abs(inside.afterWages - inside.trading) < 1e-6);
  const over = supermarketRunMonthly({ district: 'Nasr City', floorSqm: 800, rentMonthly: 300000, wageBillMonthly: inside.margin + 50000, tradingShare: 1 });
  assert.ok(Math.abs(over.wageExcess - 50000) < 1, `excess ${over.wageExcess}`);
  assert.ok(Math.abs(over.afterWages - (over.trading - 50000)) < 1);
});

test('a floor with no staff sells nothing and still gives up its whole rent', () => {
  const none = supermarketRunMonthly({ district: 'Nasr City', floorSqm: 800, rentMonthly: 300000, wageBillMonthly: 0, tradingShare: 0 });
  assert.equal(none.margin, 0);
  assert.equal(none.afterWages, -300000);
});

test('the card reconciles: margin minus rent given up minus wages above the margin is the run figure, at every staffing', () => {
  for (const share of [0, 0.3, 0.7, 1]) {
    const r = supermarketRunMonthly({ district: 'Nasr City', floorSqm: 800, rentMonthly: 300000, wageBillMonthly: 100000, tradingShare: share });
    assert.ok(Math.abs(r.margin - 300000 - r.wageExcess - r.afterWages) < 1e-6, `share ${share}`);
  }
});

test('Smouha, Miami and Asafra read the 2018 estimate by shiyakha, named as an estimate', () => {
  for (const [d, pop] of [['Smouha', 68630], ['Miami', 102577], ['Asafra', 251554]]) {
    const r = supermarketDemand({ district: d, floorSqm: 600, year: 2026 });
    assert.ok(r.ok, d);
    assert.equal(r.census, pop);
    assert.ok(/2018 population estimate/.test(r.popBasis));
  }
});
