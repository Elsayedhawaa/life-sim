/* v784 - THE SHELF'S MONTH IS EXPOSED AS FACTS, so a screen can say what happened without computing money.
   A shop that loses trade to an empty shelf has already restocked itself out of its own money for the month after. This pins
   the fields (shelfShortAtStart, shelfStartUnits, unitsLostToShelf, restockOutcome, restockUnits, restockCost,
   restockNeedCost, shopOwnMoney, nextMonthShelfUnits, nextMonthShelfFill) on a shelf-short shop, and that the two outcomes
   a player must be told apart - restocked in full, and its own money could not pay - are different values. Expected figures
   come from the month's own record, never pinned. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';

function shop(country) {
  const S = createNewLifeState({ country, seed: 11 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7;
  const biz = createBusiness(S, 'roastery_chain', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  return { S, biz };
}
{
  const { S, biz } = shop('gbr');
  S.month = 4;
  const pl = computeBusinessMonthFull(S, biz);
  const f = pl.shelfMonth;
  assert.ok(f, 'a catalogue shop carries its shelf month');
  for (const k of ['shelfShortAtStart', 'shelfStartUnits', 'unitsLostToShelf', 'restockOutcome', 'restockUnits', 'restockCost', 'restockNeedCost', 'shopOwnMoney', 'nextMonthShelfUnits', 'nextMonthShelfFill']) assert.ok(k in f, `field ${k}`);
  assert.equal(f.shelfShortAtStart, pl.chain.limit === 'stock', 'short at start is the month\'s own stock limit');
  assert.equal(f.unitsLostToShelf, f.shelfShortAtStart ? Math.round(pl.chain.lostUnits) : 0);
  assert.equal(f.restockNeedCost === null || f.restockNeedCost >= f.restockCost, true);
  if (f.restockOutcome === 'restocked_in_full') assert.equal(f.restockCost, f.restockNeedCost);
  /* the shop cannot pay: its own money gone, the outcome says so rather than the reassuring one */
  biz.capitalInvested = 0; biz.retainedEarnings = 0; biz.stockCashMonthKey = null;
  S.month = 5;
  biz.shelf = Object.fromEntries(Object.keys(biz.shelf || {}).map(k => [k, 1]));
  const broke = computeBusinessMonthFull(S, biz).shelfMonth;
  assert.notEqual(broke.restockOutcome, 'restocked_in_full', 'a shop with no money of its own did not restock in full');
  assert.ok(['not_affordable', 'restocked_in_part', 'no_order_placed'].includes(broke.restockOutcome), 'it says which: ' + broke.restockOutcome);
  assert.ok(broke.restockPaidFromMonth > 0 || ['not_affordable', 'no_order_placed'].includes(broke.restockOutcome));
  assert.ok(broke.nextMonthShelfFill === null || broke.nextMonthShelfFill < 1, 'and its next month is not promised a full shelf');
}
console.log('v784 ok');
