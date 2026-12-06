/* v786 - THE SETTLED MONTH'S SHELF STORY OUTRANKS THE LIVE SHELF WARNING. A shop short at the start of the month and restocked
   in full says it bought its own stock and next month covers the trade, and prints no "order it by hand" alert; the three
   outcomes that mean the shop could not cover its own order say so and never wear the reassuring sentence; a month the shelf
   did not touch says nothing. Figures are the model's: the test varies the month's own shelfMonth record (restockOutcome)
   on one settled month and proves the words differ. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ country: 'gbr', seed: 11 }); ensureExtendedState(S);
S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 6e7;
const biz = createBusiness(S, 'roastery_chain', 'R', { runBy: 'self', mode: 'full_time' }).biz;
const pl = computeBusinessMonthFull(S, biz);
biz.lastPL = pl;
const flat = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const withMonth = patch => {
  biz.lastPL = { ...pl, chain: { ...(pl.chain || {}), unitsMonth: 1200, wantedUnits: 5716, lostUnits: 4516 },
    shelfMonth: { shelfShortAtStart: true, shelfStartUnits: 10, unitsLostToShelf: 4516, restockOutcome: 'restocked_in_full', restockUnits: 7298, restockCost: 2518, restockNeedCost: 2518, restockPaidFromMonth: 0, shopOwnMoney: 288754, nextMonthShelfUnits: 7298, nextMonthShelfFill: 1, unit: 'items', ...patch } };
  return flat(renderBusinessWorkspace(S, biz, 'overview'));
};
const BY_HAND = /order stock on products|order it on the products|order stock/i;
const full = withMonth({});
assert.ok(/shelf was short when the month opened/i.test(full), full);
assert.ok(/out of its own money/.test(full) && /whole of its trade/.test(full), 'says whose money and that next month is covered');
assert.ok(!BY_HAND.test(full), 'no order-by-hand alert when the shop restocked itself');
assert.ok(!/household|your cash/i.test(full), 'never points at his own cash');
/* the live shelf is empty too: the settled month still outranks the live alert */
const savedShelf = biz.shelf; biz.shelf = Object.fromEntries(Object.keys(savedShelf || {}).map(k => [k, 0]));
assert.ok(!BY_HAND.test(withMonth({})), 'an empty live shelf does not override a month that restocked itself');
/* the three real problems say so and never carry the reassuring words */
const seen = new Set([full]);
for (const [o, patch] of [['restocked_in_part', { restockOutcome: 'restocked_in_part', restockUnits: 3000, restockCost: 1000, restockNeedCost: 2518, nextMonthShelfFill: 0.41 }],
  ['not_affordable', { restockOutcome: 'not_affordable', restockUnits: 0, restockCost: 0, restockNeedCost: 2518, shopOwnMoney: 0, nextMonthShelfFill: 0 }],
  ['no_order_placed', { restockOutcome: 'no_order_placed', restockUnits: 0, restockCost: 0, restockNeedCost: null, nextMonthShelfFill: 0 }]]) {
  const t = withMonth(patch);
  assert.ok(!/whole of its trade|bought 7,298/.test(t), o + ' wears the reassuring sentence: ' + t);
  assert.ok(/could only pay|could not pay|no restock order/.test(t), o + ' does not say the shop could not cover it: ' + t);
  assert.ok(!seen.has(t), o + ' reads like another outcome');
  seen.add(t);
  assert.ok(!/\u2014/.test(t));
}
/* a month the shelf did not touch says nothing from the shelf */
biz.shelf = savedShelf;
const quiet = withMonth({ shelfShortAtStart: false, unitsLostToShelf: 0, restockOutcome: 'none_needed' });
assert.ok(!/shelf was short when the month opened|no restock order/i.test(quiet));
/* no shelf record at all: the live alert stands on its own */
biz.lastPL = { ...pl, shelfMonth: null };
assert.ok(!/shelf was short when the month opened/i.test(flat(renderBusinessWorkspace(S, biz, 'overview'))));
/* A BRANCH IS A SHOP TOO: his Manchester and Alexandria are branches, rendered by the branch screen, and the note must be there
   with the same sentence the parent screen prints for the same month. */
{
  const parentText = withMonth({});
  const parentNote = parentText.match(/The shelf was short when the month opened.*?trade\./)[0];
  biz.isBranch = true; biz.parentBusinessId = 'biz_parent';
  const branchText = withMonth({});
  const branchNote = (branchText.match(/The shelf was short when the month opened.*?trade\./) || [])[0];
  assert.equal(branchNote, parentNote, 'the branch card prints the parent card\'s sentence for the same month');
  const bp = withMonth({ restockOutcome: 'not_affordable', restockUnits: 0, restockCost: 0, restockNeedCost: 2518, shopOwnMoney: 0, nextMonthShelfFill: 0 });
  assert.ok(/could not pay/.test(bp) && !/whole of its trade/.test(bp), 'a branch that could not restock says so');
  biz.lastPL = { ...pl, shelfMonth: null };
  assert.ok(!/shelf was short/i.test(flat(renderBusinessWorkspace(S, biz, 'overview'))), 'a branch with no settled shelf month is silent');
  biz.isBranch = false; delete biz.parentBusinessId;
}
console.log('v786 shelf month note - OK');
