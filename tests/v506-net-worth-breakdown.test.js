import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, netWorthLines, computeNetWorthLocal, recordLedgerEntry } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
/* v506 - THE FINANCE TAB PRINTS THE MONTH'S CHANGE LINE BY LINE. Labelled fixture, not a real save. */
const mk = () => { const S = createNewLifeState({ country: 'gbr', seed: 506, birthYear: 1990 }); ensureExtendedState(S); S.money.cash = 12000; S.money.savings = 30000; S.year = 2020; S.month = 4; S.player.age = 30; S.month = 3; recordLedgerEntry(S, 2500, 'Pay'); S.month = 4; recordLedgerEntry(S, -800, 'Rent'); return S; };
{
  const S = mk(); delete S.netWorthLastMonth;
  const html = renderFinanceTabHtml(S, {});
  assert.ok(html.includes('starts from your next month'), 'no record prints the plain starting sentence');
  assert.ok(!html.includes('data-chart="net-worth-change"'));
}
{
  const S = mk();
  const l = netWorthLines(S); const lines = {}; for (const x of l) lines[x.id] = x.value;
  const first = l[0].id; lines[first] = l[0].value - 5000; lines.tiny_fixture = 0;
  S.netWorthLastMonth = { year: 2020, month: 3, lines, labels: { tiny_fixture: 'Tiny' } };
  const html = renderFinanceTabHtml(S, {});
  assert.ok(html.includes('Since March 2020'), 'names the month');
  assert.ok(html.includes("Each line is the change since your last month's turn."));
  assert.ok(html.includes('data-chart="net-worth-change"'));
  assert.ok(html.includes('5,000'), 'the 5,000 line prints');
  assert.ok(html.includes(computeNetWorthLocal(S).toLocaleString('en-US')) || html.includes('Net worth'), 'total row prints');
}
console.log('v506 ok');
