/* v628 - THE MONEY CELL KEEPS ITS CURRENCY. The statement's amount cell moved to the shared
   figure face (.figs) when the money cells went tabular, and the nowrap rule still named .mono,
   so at 390 px a long label pushed the figure apart from its currency: "-139,984" on one line
   and "EGP" alone on the next. This holds the rule to the element the row actually renders -
   the last cell of .doc-slip-row, which is strong.figs - and not to a class name that happens
   to be in the stylesheet. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');

/* the rule that holds a figure to its currency must name .figs, whatever else it names */
const rule = (css.match(/[^{}]*\.doc-slip-row[^{}]*\{[^}]*white-space:\s*nowrap[^}]*\}/g) || [])
  .find(r => /\.doc-slip-row\s*>/.test(r));
assert.ok(rule, 'a rule keeps the statement row\'s amount cell from wrapping');
assert.ok(/\.figs/.test(rule), 'the nowrap rule names .figs, the class the money cell actually renders');
assert.ok(/flex:\s*0\s+0\s+auto/.test(rule), 'and the cell cannot shrink');

/* and the row itself: every amount cell is a figure cell, never the dotted-zero mono face */
const S = createNewLifeState({ country: 'egy', seed: 628 });
ensureExtendedState(S);
S.player.age = 34;
S.year = 2005;
S.money.cash = 250000;
S.career = S.career || {};
S.career.businesses = S.career.businesses || [];
S.money.lastMonthSummary = { income: 40000, tax: 3000, housing: 3195, living: 9000, debt: 0, support: 0, net: 27805,
  incomeParts: [{ label: 'Business revenue: Hawaa Specialty', amount: 40000 }] };
const html = renderMonthlyCashflowSlipHtml(S);
const rows = html.match(/<div class="doc-slip-row[^"]*">[\s\S]*?<\/div>/g) || [];
assert.ok(rows.length >= 2, 'the statement renders rows');
for (const row of rows) {
  const cells = row.match(/<(strong|span)[^>]*class="([^"]*)"/g) || [];
  const amount = cells[cells.length - 1] || '';
  assert.ok(/class="[^"]*figs/.test(amount), 'a statement amount cell carries the figure class: ' + row.slice(0, 120));
  assert.ok(!/class="[^"]*mono/.test(amount), 'a statement amount cell is not in the dotted-zero mono face: ' + row.slice(0, 120));
}
console.log('v628 the money cell keeps its currency');
