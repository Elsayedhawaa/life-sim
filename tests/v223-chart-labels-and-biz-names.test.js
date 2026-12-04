// v223: the finance charts print one label per month. When the peak and the closing balance fall in
// the same month (his May 1998 held both), the month used to print twice with two figures.
// Fixture only - a three-line cash ledger, no external save file.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
const S = createNewLifeState({ seed: 223, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 27;
S.ledger = [
  { year: 1996, month: 10, delta: 1000, balanceAfter: 421733, account: 'cash', category: 'other' },
  { year: 1998, month: 5, delta: 500000, balanceAfter: 2254159, account: 'cash', category: 'other' },
  { year: 1998, month: 5, delta: -60000, balanceAfter: 2197204, account: 'cash', category: 'other' },
];
const html = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const chart = html.slice(html.indexOf('data-chart="cash-balance"'));
const labelRow = (chart.match(/<div class="chart-labels"[\s\S]*?<\/div>/) || [''])[0];
const labels = [...labelRow.matchAll(/<span>([A-Z][a-z]{2} \d{4}):/g)].map(m => m[1]);
assert.ok(labels.length >= 2, 'the cash chart labels its points: ' + JSON.stringify(labels));
assert.equal(new Set(labels).size, labels.length, 'a month label prints once per chart: ' + JSON.stringify(labels));
assert.ok(labels.includes('May 1998'), 'the closing month still labels');
console.log('v223 chart labels - OK');
