/* v786c - A SETTLED RECORD HAS ONE LABEL ON A BRANCH SCREEN. The branch hero and its Last month tile are the same record, and the
   tense follows the calendar: current month reads "This month", the month before "Last month", older "Last settled month".
   The test varies the calendar against one record and proves the words change together. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { renderBusinessWorkspace, renderBranchScreen } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ country: 'gbr', seed: 11 }); ensureExtendedState(S);
S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 6e7;
const biz = createBusiness(S, 'roastery_chain', 'R', { runBy: 'self', mode: 'full_time' }).biz;
biz.lastPL = computeBusinessMonthFull(S, biz); biz.lastPL.year = 2026; biz.lastPL.month = 4;
biz.isBranch = true; biz.parentBusinessId = 'biz_parent';
const flat = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const heroTile = (area = 'overview') => {
  const t = flat(renderBranchScreen(S, null, biz, area));
  return { hero: (t.match(/(This month|Last month|Last settled month), April 2026/) || [])[1], tile: (t.match(/(This month|Last month|Last settled month) [-+\u2212]?[\d,]+ (?:GBP|EGP)/) || [])[1] };
};
let r = heroTile(); assert.equal(r.hero, 'This month'); assert.equal(r.tile, 'This month', 'same record, same word');
S.month = 5; r = heroTile(); assert.equal(r.hero, 'Last month'); assert.equal(r.tile, 'Last month');
S.month = 8; r = heroTile(); assert.equal(r.hero, 'Last settled month'); assert.equal(r.tile, 'Last settled month');
S.month = 4; r = heroTile('growth'); assert.equal(r.tile, 'This month', 'the growth tile follows the same word: ' + r.tile);
console.log('v786c branch month label - OK');
