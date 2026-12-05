/* v676l: the statement's net worth row breaks on purpose. The play tester read it on a 45M net worth and it wrapped mid-phrase:
   "45,716,202 EGP, −14,642" on the first line and "EGP since then" on the second, because the row was allowed to wrap anywhere.
   The figure now stands on its own line and the change sits under it as a sub-line. This fixture is the 45M case, not the 24M
   save the publisher checked, because the 45M case is the one that broke. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');

const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1971, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 27;
S.money.cash = 45716202; S.money.savings = 0;
S.money.lastMonthSummary = { income: 5000, tax: 0, housing: 1000, living: 500, debt: 0, support: 0, net: 3500, incomeParts: [{ label: 'Pay', amount: 5000 }] };
S.netWorthLastMonth = { month: 4, year: 1998, lines: { cash: 45730844 } };

const html = renderMonthlyCashflowSlipHtml(S);
const row = (html.match(/<div class="doc-slip-row doc-slip-networth">[\s\S]*?<\/div>/) || [''])[0];
assert.ok(row, 'the net worth row renders');
assert.ok(row.includes('Net worth, all of it'), 'the row keeps its label');

/* the figure stands alone: it is the figure and nothing else, so the break cannot fall inside it */
const figs = (row.match(/<strong class="figs">([\s\S]*?)<\/strong>/) || [])[1] || '';
assert.equal(figs, '45,716,202 EGP', 'the figure element holds the figure and its currency, and nothing after it');
assert.ok(!/since then/.test(figs), 'the change is not part of the figure any more');

/* the change is its own sub-line, with its sign and its currency */
const change = (row.match(/<span class="doc-slip-networth-change">([\s\S]*?)<\/span>/) || [])[1] || '';
assert.equal(change, '\u221214,642 EGP since then', 'the change sits on its own line, keeps the minus sign and the currency code');

/* both live inside the one cell the stylesheet stacks, so the label still pairs with them */
const cell = (row.match(/<span class="doc-slip-networth-figs">([\s\S]*?)<\/span><\/div>/) || [])[1] || '';
assert.ok(cell.includes('45,716,202 EGP') && cell.includes('\u221214,642 EGP since then'), 'figure and change share the stacked cell');

/* the stacking is a rule, not a hope: the stylesheet puts the change under the figure */
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.doc-slip-networth-figs\s*\{[^}]*flex-direction:\s*column/.test(css), 'the cell stacks its two lines');
assert.ok(/\.doc-slip-networth-change\s*\{[^}]*\}/.test(css), 'the change has its own sub-line style');

console.log('net worth row breaks where it was chosen (45M fixture)');
