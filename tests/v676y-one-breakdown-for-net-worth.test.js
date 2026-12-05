/* v676y - ONE BREAKDOWN OF THE CHANGE IN NET WORTH.
   The statement printed Companies -24,839 and Debt +24,298; the finance tab printed Hawaa Specialty -26,645 and Loans owed +19,990,
   with the branch's +1,806 and the tenant deposits' +4,308 folded into "Everything else" (+6,182). Same stored baseline, same
   current lines, two answers for one thing. Both blocks now render netWorthChangeBreakdown, so a component's figure is the same on
   the page twice, and its named lines add up to it. */
import assert from 'node:assert/strict';
import { openSave, closeScene, answerRenewals, gl } from './fixtures/v676o-his-save.mjs';
import { netWorthChangeBreakdown, computeNetWorthLocal } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';

const S = openSave(); closeScene(S);
closeScene(S); await answerRenewals(S); closeScene(S);
gl.advanceSingleTurn(S);
await answerRenewals(S); closeScene(S);

const floor = Math.max(1000, Math.abs(computeNetWorthLocal(S)) * 0.001);
const change = netWorthChangeBreakdown(S, { floor });
assert.ok(change.components.length > 0, 'the month moved something');
for (const c of change.components) {
  const sum = [...c.lines, ...c.hiddenLines].reduce((n, l) => n + l.d, 0);
  assert.equal(sum, c.d, `${c.label}: its named lines and its small lines add up to the component`);
}
assert.equal(change.total, change.totalNow - change.prevTotal, 'the components add up to the change in net worth');

const tab = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const slip = renderMonthlyCashflowSlipHtml(S);
for (const c of change.components) {
  const v = Math.abs(c.d).toLocaleString('en-US');
  assert.ok(tab.includes(v), `${c.label} ${v} prints on the finance tab`);
  assert.ok(slip.includes(v), `${c.label} ${v} prints on the statement, the same figure`);
}
const companies = change.components.find(c => c.id === 'companies');
if (companies) {
  const named = companies.lines.reduce((n, l) => n + l.d, 0);
  assert.ok(Math.abs(companies.d - named) <= Math.abs(companies.hiddenLines.reduce((n, l) => n + l.d, 0)) + 1, 'a company total is its named lines plus the small ones');
}
console.log('one breakdown:', change.components.map(c => `${c.label} ${c.d}`).join(', '), '| total', change.total);
