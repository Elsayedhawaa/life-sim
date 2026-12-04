import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState, recordLedgerEntry } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';

/* W369 — the Money History empty state as a ruled index.
   With no ledger line at all the card used to show four headings, three of them
   followed by the same "0 transactions · More history needed" line, promising
   four charts that could not exist. It now shows one index of the four slots,
   says "More history needed" once, and keeps the real net-worth figure. These
   checks pin the honesty of that state: no invented numbers, no chart drawn,
   the net-worth note survives, and a thin ledger (one line) gets one note, not
   two. */

const mk = () => {
  const s = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2038; s.month = 4; s.player.age = 17; s.pacing = 'monthly';
  return s;
};
const text = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

{
  const s = mk();
  const html = renderFinanceTabHtml(s, { finSub: 'cashflow' });
  const t = text(html);
  assert.ok(html.includes('class="money-empty"'), 'the empty state uses the ruled index block');
  assert.equal((t.match(/More history needed/g) || []).length, 1, 'More history needed is said once');
  assert.ok(!t.includes('0 transactions · More history needed'), 'the repeated per-chart stub is gone');
  assert.ok(t.includes('Money in vs money out') && t.includes('Cash balance over time'), 'both cash slots are named');
  assert.ok(t.includes('Business income') && t.includes('once a business pays out'), 'the business slot says what fills it');
  assert.ok(t.includes('Net worth over time'), 'the net-worth slot is named');
  assert.ok(!t.includes('Monthly household statement \u00b7'), 'the kicker carries no second date');
  assert.ok(t.includes('Nothing to chart yet'), 'the state is stated in words');
  assert.ok(t.includes('earlier years were not recorded'), 'the net-worth note keeps its honest caveat');
  assert.match(t, /Your net worth now is [\d,.]/, 'the real net worth figure is shown, not a placeholder');
  assert.ok(!html.includes('data-chart='), 'no chart is drawn when there is nothing to chart');
  assert.ok(html.includes('0 transactions recorded'), 'the header pill still reports the real count');
}

{
  const s = mk();
  s.month = 5;
  recordLedgerEntry(s, 1000, 'Pocket money', 'gift', 'cash', 1000);
  const t = text(renderFinanceTabHtml(s, { finSub: 'cashflow' }));
  assert.ok(!t.includes('Nothing to chart yet'), 'one line is not the empty state');
  assert.equal((t.match(/More history needed/g) || []).length, 1, 'a thin ledger gets one note, not two');
  /* re-derived in v514: this used to require the count in the thin note, but the pill directly above already
     prints it in the same words, and a figure printed twice is a defect. The count is still asserted, once. */
  assert.equal((t.match(/1 transaction recorded/g) || []).length, 1, 'the count is printed once, in the pill, not again in the note');
  assert.ok(!renderFinanceTabHtml(s, { finSub: 'cashflow' }).includes('data-chart="income-expenses"'), 'no chart from one line');
}

{
  const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  assert.match(css, /\.money-empty \{[\s\S]*?border: 1px dashed var\(--line-strong\)/, 'the block is a dashed frame');
  const row = css.match(/\.money-empty-row \{[\s\S]*?\n\}/)[0];
  assert.match(row, /border-top: 1px solid var\(--line-soft\)/, 'the slots are ruled like an index');
  assert.ok(/\.money-empty-row > span:first-child \{ font-weight: 600; color: var\(--ink-main\)/.test(css), 'slot names use theme ink');
  assert.ok(!/#[0-9A-Fa-f]{3,6}/.test(css.slice(css.indexOf('.money-empty'), css.indexOf('.money-empty-row > span:last-child'))), 'no hardcoded colours in the block');
}

console.log('w369 money history empty state: ok');
