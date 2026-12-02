/* v498 — the supermarket floor's gear: real lots on the game's own equipment model, wear each month, and a failed lot
   that takes its share of the floor with it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensurePropertyDev } from '../src/systems/propertyDev.js';
import { openSupermarketBusiness } from '../src/systems/supermarketBusiness.js';
import { gearWorking, gearLine, repairGearLot, tickSupermarketGear } from '../src/systems/supermarketGear.js';

function save() {
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.money.cash = 90000000;
  const dev = ensurePropertyDev(S);
  const unit = { id: 'u1', projectName: 'Alexandria Supermarket', number: 101, floor: 1, kind: 'supermarket', district: 'Sidi Gaber', commercial: true, sizeSqm: 732, monthlyRent: 110194, salePrice: 22000000, rented: false, sold: false, country: 'egy' };
  dev.units.push(unit);
  openSupermarketBusiness(S, unit);
  return { S, unit };
}

test('a floor opens with gear on the game model, one lot per chiller and till', () => {
  const { unit } = save();
  const lots = unit.business.equipment.lots;
  assert.ok(lots.length >= 6);
  assert.equal(lots.filter(l => l.type === 'machine').length, 4, 'one lot a chiller');
  assert.equal(lots.filter(l => l.type === 'computer').length, 4, 'one lot a till');
  assert.equal(gearWorking(unit.business).factor, 1);
  assert.match(gearLine(unit.business), /chillers 4 of 4/);
});

test('a month of wear lowers condition, and a failed lot takes its share of the floor', () => {
  const { unit } = save();
  const biz = unit.business;
  tickSupermarketGear(biz, 2026 * 12 + 2);
  const first = biz.equipment.lots[0];
  assert.ok(first.condition < 100, `condition ${first.condition}`);
  first.failed = true;
  const g = gearWorking(biz);
  assert.ok(g.factor < 1, `factor ${g.factor}`);
  assert.match(gearLine(biz), /chillers 3 of 4/);
});

test('service costs money, takes the lot offline, and it comes back at 85% or better', () => {
  const { S, unit } = save();
  const biz = unit.business;
  const lot = biz.equipment.lots[0];
  lot.condition = 60;
  let paid = 0;
  const res = repairGearLot(S, biz, lot.id, (cost) => { paid = cost; return { ok: true }; });
  assert.ok(res.ok, res.msg);
  assert.ok(paid > 0);
  assert.equal(lot.failed, true);
  assert.ok(lot.repairDue > S.year * 12 + S.month);
  tickSupermarketGear(biz, lot.repairDue);
  assert.equal(lot.failed, false);
  assert.ok(lot.condition >= 85);
});

test('gear above 85% is refused a service with the number', () => {
  const { S, unit } = save();
  const lot = unit.business.equipment.lots[0];
  const res = repairGearLot(S, unit.business, lot.id, () => ({ ok: true }));
  assert.equal(res.ok, false);
  assert.match(res.msg, /100%/);
});

import { replaceGearLot, replaceQuotes } from '../src/systems/supermarketGear.js';

test('a dead lot can be replaced on the company tiers, arrives in two months and lifts the trading share', () => {
  const { S, unit } = save();
  const biz = unit.business;
  const lot = biz.equipment.lots.find(l => l.type === 'machine');
  lot.failed = true;
  const before = gearWorking(biz).factor;
  assert.ok(before < 1);
  const quotes = replaceQuotes(biz, lot);
  assert.equal(quotes.length, 3, 'three tiers like the company card');
  let paid = 0;
  const res = replaceGearLot(S, biz, lot.id, 'standard', (cost) => { paid = cost; return { ok: true }; });
  assert.ok(res.ok, res.msg);
  assert.equal(paid, quotes.find(q => q.tierId === 'standard').cost);
  assert.ok(lot.replacement && lot.replacement.due === S.year * 12 + S.month + 2);
  /* the old lot is still down until the new one lands */
  assert.equal(gearWorking(biz).factor, before);
  tickSupermarketGear(biz, lot.replacement.due);
  assert.equal(lot.failed, false);
  assert.equal(lot.replacement, null);
  assert.equal(gearWorking(biz).factor, 1);
});

test('replacement is refused when one is already on order, with the reason', () => {
  const { S, unit } = save();
  const biz = unit.business;
  const lot = biz.equipment.lots[0];
  replaceGearLot(S, biz, lot.id, 'standard', () => ({ ok: true }));
  const again = replaceGearLot(S, biz, lot.id, 'standard', () => ({ ok: true }));
  assert.equal(again.ok, false);
  assert.match(again.msg, /already on order/);
});
