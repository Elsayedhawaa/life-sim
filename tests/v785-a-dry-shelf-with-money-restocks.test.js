/* v785 - A SHOP WITH MONEY, A STREET AND AN EMPTY SHELF RESTOCKS.
   Parent ruling, 6 Dec 2026. The restock was sized from what the month SOLD, so a shelf that ran dry sold nothing and
   ordered nothing, and stayed dry until the player ordered by hand. The case, named: shelf forced dry, the shop holding its
   own money, the street wanting trade. The month it is dry sells nothing and the shop restocks; the month after it buys
   and sells. A shop with no money of its own says so instead (not_affordable or part), and still raises the shelf warning. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';

function open(country) {
  const S = createNewLifeState({ country, seed: 11 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7;
  const biz = createBusiness(S, 'roastery_chain', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  S.month = 4; computeBusinessMonthFull(S, biz);
  return { S, biz };
}
const dry = biz => { biz.shelf = Object.fromEntries(Object.keys(biz.shelf || {}).map(k => [k, 0])); };

for (const country of ['gbr', 'egy']) {
  const { S, biz } = open(country);
  assert.ok(biz.capitalInvested + (biz.retainedEarnings || 0) > 0, 'the shop holds money of its own');
  dry(biz); S.month = 5;
  const dryMonth = computeBusinessMonthFull(S, biz);
  assert.equal(Math.round(dryMonth.chain.unitsMonth), 0, `${country}: a dry shelf sells nothing`);
  assert.ok(dryMonth.chain.wantedUnits > 0, `${country}: the street wanted trade`);
  assert.ok(dryMonth.stockOrder && dryMonth.stockOrder.units > 0, `${country}: it restocked although it sold nothing (${JSON.stringify(dryMonth.stockOrder)})`);
  assert.equal(dryMonth.shelfMonth.restockOutcome, 'restocked_in_full', `${country}: and says it restocked in full`);
  assert.ok(dryMonth.shelfMonth.nextMonthShelfFill > 0.9, `${country}: next month's shelf covers the street`);
  S.month = 6;
  const after = computeBusinessMonthFull(S, biz);
  assert.ok(after.chain.unitsMonth > 0 && after.revenue > 0, `${country}: the month after buys and sells`);
}
{ /* no money of its own: the outcome says which, never the reassuring one */
  const { S, biz } = open('gbr');
  biz.capitalInvested = 0; biz.retainedEarnings = 0; dry(biz); S.month = 5;
  const m = computeBusinessMonthFull(S, biz);
  assert.notEqual(m.shelfMonth.restockOutcome, 'restocked_in_full');
  assert.ok(['not_affordable', 'restocked_in_part'].includes(m.shelfMonth.restockOutcome), 'it says its own money could not pay: ' + m.shelfMonth.restockOutcome);
}
console.log('v785 ok');
{ /* the shop that cannot pay still raises the warning the journal carries, rather than sitting dry in silence */
  const { S, biz } = open('gbr');
  biz.capitalInvested = 0; biz.retainedEarnings = 0; dry(biz); S.month = 5;
  computeBusinessMonthFull(S, biz);
  assert.ok(biz.shelfWarning && biz.shelfWarning.days < 7, 'a dry shop with no money of its own raises the shelf warning: ' + JSON.stringify(biz.shelfWarning));
}
