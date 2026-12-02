import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, MONTH_NAMES } from '../src/core/schema.js';
import { ensurePropertyDev } from '../src/systems/propertyDev.js';
import { openSupermarketBusiness, settleSupermarketMonth, gearLoss } from '../src/systems/supermarketBusiness.js';
import { repairGearLot, replaceGearLot, gearWorking, gearFactorAfterService, serviceCost } from '../src/systems/supermarketGear.js';

function floor() {
  const S = createNewLifeState({ seed: 21, country: 'egy', birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2026; S.month = 1; S.money.cash = 9e9;
  const dev = ensurePropertyDev(S);
  const unit = { id: 'u1', projectName: 'Alexandria Supermarket', number: 101, floor: 1, kind: 'supermarket', district: 'Sidi Gaber', commercial: true, sizeSqm: 732, monthlyRent: 150000, salePrice: 30000000, country: 'egy' };
  dev.units.push(unit); openSupermarketBusiness(S, unit);
  const pay = c => { S.money.cash -= c; return { ok: true }; };
  return { S, unit, biz: unit.business, pay, now: S.year * 12 + S.month };
}

test('v523: servicing a lot that is still working takes its kind off the next month and back the one after', () => {
  const { S, biz, pay, now } = floor();
  const lot = biz.equipment.lots.find(l => l.type === 'computer');
  lot.condition = 70;
  const r = repairGearLot(S, biz, lot.id, pay);
  assert.ok(r.ok, r.msg);
  assert.equal(lot.repairDue, now + 2, 'out for the month counted next, back the month after');
  assert.match(r.msg, /out for next month/);
  assert.ok(gearWorking(biz).factor < 1, 'as they stand now the tills are short');
  assert.ok(gearWorking(biz, now + 1).factor < 1, 'the month about to be counted trades without them');
  assert.equal(gearWorking(biz, now + 2).factor, 1, 'the month after has them back');
});

test('v523: servicing a lot that has already failed brings it back next month, so a failure costs one month', () => {
  const { S, biz, pay, now } = floor();
  const lot = biz.equipment.lots.find(l => l.type === 'computer');
  lot.failed = true;
  const r = repairGearLot(S, biz, lot.id, pay);
  assert.ok(r.ok, r.msg);
  assert.equal(lot.repairDue, now + 1);
  assert.match(r.msg, /back at 85% or better when the next month turns/);
  assert.equal(gearWorking(biz, now + 1).factor, 1, 'the next month trades with it back');
});

test('v523: the month that is counted next pays the share the card quotes for the service', () => {
  const { S, unit, biz, pay } = floor();
  const lot = biz.equipment.lots.find(l => l.type === 'computer');
  lot.condition = 70;
  assert.equal(gearLoss(S, unit, biz).factor, 1, 'nothing is down before the service');
  const quoted = gearFactorAfterService(biz, lot);
  repairGearLot(S, biz, lot.id, pay);
  const loss = gearLoss(S, unit, biz);
  assert.equal(loss.factor, quoted, 'the card quotes the share the settlement uses');
  assert.equal(loss.factor, 0.75);
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
  const lm = settleSupermarketMonth(S, unit, biz);
  assert.equal(lm.gearFactor, quoted, 'and the settled month pays that same share');
});

test('v523: a lot already in for service cannot be paid for twice', () => {
  const { S, biz, pay } = floor();
  const lot = biz.equipment.lots.find(l => l.type === 'computer');
  lot.condition = 70;
  const cost = serviceCost(S, biz, lot);
  const first = repairGearLot(S, biz, lot.id, pay);
  assert.ok(first.ok);
  const cash = S.money.cash;
  const second = repairGearLot(S, biz, lot.id, pay);
  assert.equal(second.ok, false);
  assert.match(second.msg, /already in for service/);
  assert.equal(S.money.cash, cash, 'no second bill');
  assert.equal(cost, first.cost);
});

test('v523: the replacement toast names the month the new lot lands', () => {
  const { S, biz, pay } = floor();
  const lot = biz.equipment.lots.find(l => l.type === 'machine');
  const r = replaceGearLot(S, biz, lot.id, 'standard', pay);
  assert.ok(r.ok, r.msg);
  assert.equal(lot.replacement.due, S.year * 12 + S.month + 2);
  const y = Math.floor((lot.replacement.due - 1) / 12), m = ((lot.replacement.due - 1) % 12) + 1;
  assert.match(r.msg, new RegExp(MONTH_NAMES[m - 1] + ' ' + y), 'the toast names the month it lands');
  assert.match(r.msg, /two months out/);
});

test('v523: the service quote uses the month being counted, not today, when another kind is still down', () => {
  const { S, biz, pay, now } = floor();
  const machines = biz.equipment.lots.filter(l => l.type === 'machine');
  const till = biz.equipment.lots.find(l => l.type === 'computer');
  machines.slice(0, 2).forEach(l => { l.failed = true; repairGearLot(S, biz, l.id, pay); });
  assert.equal(gearWorking(biz, now + 1).factor, 1, 'both serviced chillers are back next month');
  assert.equal(gearFactorAfterService(biz, till, now + 1), 0.75, 'next month a till in for service leaves 3 of 4');
  assert.equal(gearFactorAfterService(biz, till), 0.5, 'today both chillers are still out, so the floor is already at half');
});
