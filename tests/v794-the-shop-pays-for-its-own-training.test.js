/* v794 - THE SHOP PAYS TO TRAIN ITS OWN PEOPLE, IN ITS OWN MONEY. The course was priced in the shop's country and then taken out
   of the household wallet in the player's currency, so a UK shop's books never saw the cost and the button on a pound card
   quoted Egyptian pounds. The cost is the shop's, so it comes out of the shop's own money in the shop's currency, a shop that
   cannot afford it says so instead of reaching into his pocket, and the note states the consequence rather than naming the
   button to press. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { trainBusinessEmployee, trainingCostFor } = await import('../src/systems/businessRoles.js');
const { renderBranchScreen } = await import('../src/ui/businessScreens.js');
const { shopOwnMoney } = await import('../src/systems/businessCatalog.js');

function gbShop({ own = 5e5 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 31 }); ensureExtendedState(S);
  S.year = 1998; S.month = 9; S.player.age = 24; S.money.cash = 1e7;
  const biz = createBusiness(S, 'cafe', 'Fixture GB Shop', { runBy: 'self', mode: 'part_time' }).biz;
  biz.country = 'gbr'; biz.figuresCurrency = 'gbr';
  biz.mode = 'part_time'; delete biz.manager;
  biz.staff = [{ id: 'e1', name: 'Archie Clarke', role: 'chef', wageLocal: 1520, skill: 50, morale: 70, monthlyHours: 160, request: { kind: 'training' } }];
  biz.capitalInvested = own; biz.retainedEarnings = 0;
  biz.isBranch = true; biz.parentBusinessId = 'biz_parent';
  biz.lastPL = computeBusinessMonthFull(S, biz); biz.lastPL.year = 1998; biz.lastPL.month = 9;
  return { S, biz };
}
const flat = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/&#39;/g, "'");

test('the course is quoted in the shop currency on a card in that currency', () => {
  const { S, biz } = gbShop();
  const t = flat(renderBranchScreen(S, null, biz, 'team'));
  const cost = Math.round(trainingCostFor(biz.staff[0]));
  assert.equal(cost, 760, 'half a month of a 1,520 GBP wage');
  assert.ok(t.includes(`Train · 760 GBP`), 'the button quotes pounds on a pound card: ' + t.slice(t.indexOf('Train ·'), t.indexOf('Train ·') + 60));
  assert.ok(!/Train · [\d,]+ EGP/.test(t), 'and no Egyptian pounds on a UK shop: ' + t.slice(t.indexOf('Train ·'), t.indexOf('Train ·') + 60));
});

test('the shop pays, in its own money, and the household wallet is untouched', () => {
  const { S, biz } = gbShop();
  const cashBefore = S.money.cash, ownBefore = shopOwnMoney(biz);
  const r = trainBusinessEmployee(S, biz, 'e1');
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, cashBefore, 'the player pays nothing for training his own staff: ' + (S.money.cash - cashBefore));
  assert.equal(shopOwnMoney(biz), ownBefore - 760, 'the shop paid 760 of its own money');
  assert.equal(biz.staff[0].skill, 50 + r.skillGain, 'and the skill went up');
  const line = (S.journal || []).map(e => String(e.text || e.msg || '')).find(x => /training course/.test(x));
  assert.ok(/760 GBP of the shop's money/.test(line), 'the journal says whose money it was: ' + line);
});

test('a shop that cannot afford it says so and does not fall back to household cash', () => {
  const { S, biz } = gbShop({ own: 100 });
  biz.retainedEarnings = 0; biz.capitalInvested = 100;
  const cashBefore = S.money.cash, ownBefore = shopOwnMoney(biz);
  assert.equal(ownBefore, 100, 'the fixture shop has 100 of its own money');
  const r = trainBusinessEmployee(S, biz, 'e1');
  assert.equal(r.ok, false, 'no training on a shop that cannot pay');
  assert.equal(S.money.cash, cashBefore, 'and the player is not charged instead');
  assert.equal(shopOwnMoney(biz), ownBefore, 'the shop is not charged either');
  assert.equal(biz.staff[0].skill, 50, 'nothing happened to the person');
  assert.match(r.msg, /paid by the shop, not by you/, r.msg);
  const t = flat(renderBranchScreen(S, null, biz, 'team'));
  assert.match(t, /the shop cannot pay/, 'the button says so rather than looking pressable: ' + t.slice(t.indexOf('Train ·'), t.indexOf('Train ·') + 60));
});

test('the note states the consequence and never names the button to press', () => {
  const { S, biz } = gbShop();
  const t = flat(renderBranchScreen(S, null, biz, 'team'));
  assert.match(t, /The course costs 760 GBP from the shop's own money and takes Archie Clarke from skill 50 to 58\./, 'cost, payer and gain: ' + t.slice(t.indexOf('The course costs'), t.indexOf('The course costs') + 140));
  assert.ok(!/Answer with Train/.test(t), 'no advice about which button to press');
  assert.ok(!/out of your own money/.test(t), 'and no claim that he pays it');
});
