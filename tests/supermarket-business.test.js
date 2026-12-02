/* v498 — the supermarket floor the player runs: a real business record on the unit, staffed from the game's own staff
   records, and a month that credits what the floor made without ever crediting the rent he stopped collecting. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensurePropertyDev } from '../src/systems/propertyDev.js';
import { openSupermarketBusiness, hireSupermarketStaff, stopRunningSupermarket, settleSupermarketMonth } from '../src/systems/supermarketBusiness.js';
import { supermarketCoverage, supermarketCoverageLine } from '../src/systems/supermarketStaff.js';

function save() {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.money.cash = 90000000;
  const dev = ensurePropertyDev(S);
  const unit = {
    id: 'unit_sm_1', projectName: 'Alexandria Supermarket', number: 101, floor: 1, kind: 'supermarket', district: 'Sidi Gaber',
    commercial: true, sizeSqm: 600, monthlyRent: 363728, salePrice: 72000000, rented: false, sold: false,
    country: 'egy', city: 'Alexandria'
  };
  dev.units.push(unit);
  return { S, unit };
}

test('running a floor puts a business id on the unit and needs staff before it trades', () => {
  const { S, unit } = save();
  const res = openSupermarketBusiness(S, unit);
  assert.ok(res.ok, res.msg);
  assert.ok(unit.businessId, 'unit carries the business id');
  assert.equal(unit.businessId, unit.business.id);
  const cov = supermarketCoverage(unit.business);
  assert.equal(cov.tradingShare, 0, 'no staff, nothing trades');
  assert.ok(cov.staffNeeded > 0);
});

test('a let floor cannot also be run: letting and running are alternatives', () => {
  const { S, unit } = save();
  unit.rented = true;
  const res = openSupermarketBusiness(S, unit);
  assert.equal(res.ok, false);
  assert.match(res.msg, /alternatives/);
  assert.equal(unit.businessId, undefined);
});

test('hiring fills the rota from real staff records and lifts the trading share', () => {
  const { S, unit } = save();
  openSupermarketBusiness(S, unit);
  const before = supermarketCoverage(unit.business).tradingShare;
  const res = hireSupermarketStaff(S, unit, 'cashier');
  assert.ok(res.ok, res.msg);
  assert.equal(unit.business.staff.length, 1);
  assert.equal(unit.business.staff[0].role, 'cashier');
  assert.ok(unit.business.staff[0].wageLocal > 0);
  const after = supermarketCoverage(unit.business).tradingShare;
  assert.ok(after > before, `share ${before} -> ${after}`);
  assert.match(supermarketCoverageLine(supermarketCoverage(unit.business)), /tills \d+ of \d+ open/);
});

test('a month credits the trading profit and never the rent the floor stopped paying', () => {
  const { S, unit } = save();
  openSupermarketBusiness(S, unit);
  for (const role of ['cashier', 'sales', 'manager', 'cleaner']) {
    for (let i = 0; i < 4; i++) hireSupermarketStaff(S, unit, role);
  }
  const cashBefore = S.money.cash;
  const last = settleSupermarketMonth(S, unit, unit.business);
  const moved = S.money.cash - cashBefore;
  assert.equal(moved, last.trading, 'the month credits exactly what the floor made');
  assert.ok(moved > 0);
  assert.ok(moved < last.turnover * 0.2005, 'the credit is the trading profit, a part of what the floor sold, not the takings or the rent');
  assert.ok(last.wages > 0);
});

test('stopping lets the staff go and hands the floor back vacant', () => {
  const { S, unit } = save();
  openSupermarketBusiness(S, unit);
  hireSupermarketStaff(S, unit, 'cashier');
  const res = stopRunningSupermarket(S, unit);
  assert.ok(res.ok, res.msg);
  assert.equal(unit.businessId, null);
  assert.equal(unit.business, null);
  assert.equal(unit.rented, false);
});
