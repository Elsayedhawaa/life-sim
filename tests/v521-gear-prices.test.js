import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensurePropertyDev } from '../src/systems/propertyDev.js';
import { openSupermarketBusiness } from '../src/systems/supermarketBusiness.js';
import { gearQuote, serviceCost, repairGearLot, replaceQuotes, replaceGearLot } from '../src/systems/supermarketGear.js';
import { wageFactor } from '../src/data/economy.js';

function floor() {
  const S = createNewLifeState({ seed: 21, country: 'egy', birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2026; S.month = 1; S.money.cash = 9e9;
  const dev = ensurePropertyDev(S);
  const unit = { id: 'u1', projectName: 'Alexandria Supermarket', number: 101, floor: 1, kind: 'supermarket', district: 'Sidi Gaber', commercial: true, sizeSqm: 732, monthlyRent: 150000, salePrice: 30000000, country: 'egy' };
  dev.units.push(unit); openSupermarketBusiness(S, unit);
  return { S, biz: unit.business };
}

test('a chiller and a till are priced from the dated postings, moved to the year played', () => {
  const { S, biz } = floor();
  assert.equal(gearQuote(S, biz, 'machine', 'standard', 1).cost, 27500);
  assert.equal(gearQuote(S, biz, 'computer', 'standard', 1).cost, 11012);
  S.year = 2032;
  const f = wageFactor('egy', 2032);
  assert.equal(gearQuote(S, biz, 'machine', 'standard', 1).cost, Math.round(27500 * f));
  assert.ok(gearQuote(S, biz, 'machine', 'standard', 1).source.url.startsWith('https://'));
});

test('counter tools and fit-out keep the game estimate and say so', () => {
  const { S, biz } = floor();
  for (const t of ['tools', 'fitout']) {
    const q = gearQuote(S, biz, t, 'standard', 1);
    assert.equal(q.sourced, false); assert.ok(q.cost > 0); assert.match(q.note, /./);
  }
});

test('the service bill equals the price the card prints, and the order equals the quote', () => {
  const { S, biz } = floor();
  S.year = 2030;
  const lot = biz.equipment.lots.find(l => l.type === 'machine');
  lot.condition = 60;
  const printed = serviceCost(S, biz, lot);
  const before = S.money.cash;
  const r = repairGearLot(S, biz, lot.id, (c) => { S.money.cash -= c; return { ok: true }; });
  assert.ok(r.ok, r.msg);
  assert.equal(before - S.money.cash, printed);
  const lot2 = biz.equipment.lots.filter(l => l.type === 'machine')[1];
  const q = replaceQuotes(biz, lot2, S).find(x => x.tierId === 'standard');
  const r2 = replaceGearLot(S, biz, lot2.id, 'standard', (c) => { assert.equal(c, q.cost); return { ok: true }; });
  assert.ok(r2.ok, r2.msg);
});
