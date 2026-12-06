/* v730 - A MOVED CARD NEEDS A MOVE. Opening a shop fresh in India raised a Timeline decision headed "Iyer Retail moved":
   "Iyer Retail used to trade from a unit at 12,510 INR a month. It now trades from a small shop. Rent is 12,510 INR a
   month." The shop had never stood anywhere else, both rents were the same number, and the card carried one option and
   blocked the month.
   The cause was two answers to one question. v754 made a trade's floor go with the model: the household-goods floor is only
   offered where the country's own items-per-square-metre rate is sourced, and a country still on the Egyptian anchor keeps
   the shop family. listCommercialPremises asks unitFamiliesFor with the business's country and niche; the repair pass asked
   it with neither, so a shop standing in comm_shop in India was judged to be in a family its trade may no longer rent and was
   "moved" to the unit it was already in.
   This test holds both halves: no move card where nothing moved, and a real move still announced with two different rents. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, migrateBusinesses, moveOutOfRetiredFamily } from '../src/systems/businessEngine.js';

const open = (country, year, typeId) => {
  const S = createNewLifeState({ country, seed: 3 }); ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = 30; S.money.cash = 1e7;
  const r = createBusiness(S, typeId, 'Iyer Retail');
  return { S, b: r && r.biz };
};
const queued = S => {
  const out = [];
  if (S.activeScene) out.push(S.activeScene);
  for (const s of S.sceneQueue || []) out.push(s);
  return out.filter(s => s && /^biz_(family|store)_moved_/.test(String(s.key || '')));
};

/* 1. A SHOP OPENED FRESH IS NOT MOVED FROM ANYWHERE, in every country the game offers it. */
let checked = 0;
for (const country of ['ind', 'jpn', 'egy', 'usa', 'deu', 'gbr']) {
  for (const year of [1998, 2026]) {
    const { S, b } = open(country, year, 'retail_shop');
    if (!b || !b.premises) continue;
    const unitBefore = String(b.premises.unitId || ''), rentBefore = Number(b.premises.monthlyRentLocal) || 0;
    migrateBusinesses(S);
    const cards = queued(S);
    assert.equal(cards.length, 0, `${country} ${year}: a shop opened fresh raises no moved card (${cards.map(c => c.text).join(' | ')})`);
    assert.equal(String(b.premises.unitId || ''), unitBefore, `${country} ${year}: and it is not moved off its own unit`);
    assert.equal(Number(b.premises.monthlyRentLocal) || 0, rentBefore, `${country} ${year}: nor onto another rent`);
    checked++;
  }
}
assert.ok(checked >= 6, 'at least six fresh shops were opened across countries and eras, or this proves nothing');

/* 2. A TRADE THAT REALLY IS STANDING IN A FAMILY IT MAY NOT RENT IS STILL MOVED, AND THE CARD SAYS SO WITH TWO RENTS. */
for (const country of ['usa', 'egy']) {
  const { S, b } = open(country, 2026, 'cafe');
  assert.ok(b, `${country}: the cafe opens`);
  b.premises = { kind: 'rented', unitId: 'comm_workshop', label: 'Workshop', monthlyRentLocal: 900, conditionPct: 90, city: b.city || S.city };
  const rentBefore = Number(b.premises.monthlyRentLocal);
  const moved = moveOutOfRetiredFamily(S, b);
  assert.ok(moved, `${country}: a cafe in a yard is moved out of it`);
  assert.notEqual(String(b.premises.unitId || ''), 'comm_workshop', `${country}: and it is no longer in the workshop`);
  const cards = queued(S);
  assert.equal(cards.length, 1, `${country}: one moved card, not none and not two`);
  const text = String(cards[0].text || '');
  const rentAfter = Number(b.premises.monthlyRentLocal);
  assert.notEqual(rentAfter, rentBefore, `${country}: the card's premise is true - the two rents differ (${rentBefore} -> ${rentAfter})`);
  assert.ok(text.includes('used to trade from'), `${country}: the card still says where it traded before: ${text}`);
  assert.ok(cards[0].choices && cards[0].choices.length === 1, `${country}: and carries its one acknowledgement`);
}
console.log('ok v730 a moved card needs a move: ' + checked + ' fresh shops raise none, and a cafe in a yard still moves');
