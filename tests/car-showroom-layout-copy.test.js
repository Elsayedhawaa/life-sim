// Showroom copy: down payment and payments each own a line, read from the
// country's auto-loan quote (Egypt 25%/48, UAE 20%/60). Narrow rows stack
// figures full width with buttons underneath.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');

const showroom = (country, opts = {}) => {
  const S = createNewLifeState({ country, seed: 77 });
  ensureExtendedState(S); S.player.age = 30; S.year = 2026;
  return v.renderCarShowroomSubtabHtml(S, opts);
};

/* Category-first: type cards only, zero new-car rows (and so no
   down-payment or payments lines) until a type is chosen; then the
   chosen type pages 12 rows, each carrying both lines. */
for (const [country, pct, months, cur, total, suvs] of [['egy', 25, 48, 'EGP', 167, 101], ['uae', 20, 60, 'AED', 686, 317]]) {
  const initial = showroom(country);
  assert.equal((initial.match(/data-panel="car-/g) || []).length, 0,
    `${country}: zero new-car rows before a type is chosen`);
  assert.ok(initial.includes(`<strong>New cars (${total} cars)</strong> · choose a type, or search, to see cars`)
    && initial.includes(`data-class="suv"><span>SUVs</span><span class="muted">${suvs} cars</span>`),
    `${country}: type cards head the showroom, ${total} new cars, ${suvs} SUVs`);
  assert.ok(!/Down payment/.test(initial) && !/payments if the bank approves/.test(initial),
    `${country}: no down-payment or payments lines before a type is chosen`);
  const h = showroom(country, { carClass: 'suv', carPage: 0 });
  const rows = (h.match(/data-panel="car-/g) || []).length;
  assert.equal(rows, 12, `${country}: chosen SUV type pages 12 car rows`);
  assert.ok(h.includes(`Showing 1–12 of ${suvs} cars · page 1 of ${Math.ceil(suvs / 12)}`),
    `${country}: page head counts all ${suvs} SUVs`);
  const down = new RegExp(`<span class="ui-block">Down payment, ${pct}%, including registration: <span class="figs ui-nowrap">[0-9,]+ ${cur}</span></span>`, 'g');
  assert.equal((h.match(down) || []).length, rows,
    `${country}: every row's down payment line reads ${pct}% including registration in ${cur}`);
  assert.equal((h.match(new RegExp(`<span class="ui-block">${months} payments if the bank approves</span>`, 'g')) || []).length, rows,
    `${country}: ${months} payments on its own line on every row`);
  assert.ok(!/Auto Loan Down/.test(h), `${country}: old run-on down-payment wording is gone`);
}

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/@media\(max-width:480px\)\{[^}]*\.item-row\{flex-direction:column;align-items:stretch/.test(css),
  'narrow item rows stack: figures full width, buttons underneath');
assert.ok(css.includes('.listing-row-head>.item-row-main{flex:0 1 auto;flex-basis:100%;width:100%}'),
  'Where to live figures take the full width under the art at narrow widths');

console.log('car showroom layout/copy ok: Egypt 25%/48, UAE 20%/60, narrow rows stack');
