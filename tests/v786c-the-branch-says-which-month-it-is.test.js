/* v786c - A SETTLED RECORD HAS ONE LABEL ON A BRANCH SCREEN. The branch hero and its Last month tile are the same record, and the
   tense follows the calendar: current month reads "This month", the month before "Last month", older "Last settled month".
   The test varies the calendar against one record and proves the words change together. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { renderBusinessWorkspace, renderBranchScreen, renderLaunchScreen } = await import('../src/ui/businessScreens.js');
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
/* the rest of the same record: the branch's sold row, the portfolio row and its summary, the profit note, and the parent's Money tab */
{
  const { renderBusinessesScreen } = await import('../src/ui/businessScreens.js');
  const words = (h) => ({ sold: (flat(h).match(/Sold (this month|last month|last settled month)/) || [])[1], small: (flat(h).match(/(this month|last month|last settled month) (?:Open|\u203a|$)/) || [])[1] });
  for (const [m, want] of [[4, 'this month'], [5, 'last month'], [8, 'last settled month']]) {
    S.month = m;
    const branchSold = (flat(renderBranchScreen(S, null, biz, 'overview')).match(/Sold (this month|last month|last settled month)/) || [])[1];
    assert.equal(branchSold, want, 'the sold row follows the record: ' + branchSold);
    biz.isBranch = false; delete biz.parentBusinessId;
    const list = flat(renderBusinessesScreen(S, [biz]));
    const cap = want[0].toUpperCase() + want.slice(1);
    assert.ok(list.includes(cap + ' \u00b7 1 business'), 'the summary says ' + cap + ': ' + list.slice(0, 200));
    if (want !== 'last month') assert.ok(!/last month/i.test(list.replace(/last settled month/gi, '')), 'no stray "last month" on the portfolio over a record from another month: ' + want);
    const money = flat(renderBusinessWorkspace(S, biz, 'money'));
    assert.ok(money.includes(cap + ' ') || money.includes(cap), 'money tab names ' + cap + ': ' + money.slice(0, 160));
    biz.isBranch = true; biz.parentBusinessId = 'biz_parent';
  }
  S.month = 4;
}
/* the launch screen's hero over his own settled business reads the same word */
{
  const { findVentureRow } = await import('../src/systems/businessEngine.js');
  biz.isBranch = false; delete biz.parentBusinessId; biz.typeId = 'roastery_chain';
  for (const [m, want] of [[4, 'This month'], [5, 'Last month'], [8, 'Last settled month']]) {
    S.month = m;
    const t = flat(renderLaunchScreen(S, { ...findVentureRow(S, biz.typeId), lastPL: biz.lastPL }, {}));
    const got = (t.match(/(This month|Last month|Last settled month), April 2026/) || [])[1];
    assert.equal(got, want, 'launch hero follows the record: ' + t.slice(0, 160));
  }
  S.month = 4;
}
console.log('v786c branch month label - OK');
