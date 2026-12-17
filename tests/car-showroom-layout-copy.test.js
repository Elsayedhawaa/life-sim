// Showroom copy: down payment and payments each own a line, read from the
// country's auto-loan quote (Egypt 25%/48, UAE 20%/60). Narrow rows stack
// figures full width with buttons underneath.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');

const showroom = (country) => {
  const S = createNewLifeState({ country, seed: 77 });
  ensureExtendedState(S); S.player.age = 30; S.year = 2026;
  return v.renderCarShowroomSubtabHtml(S, {});
};

for (const [country, pct, months, cur] of [['egy', 25, 48, 'EGP'], ['uae', 20, 60, 'AED']]) {
  const h = showroom(country);
  const down = new RegExp(`<span class="ui-block">Down payment, ${pct}%, including registration: <span class="figs ui-nowrap">[0-9,]+ ${cur}</span></span>`);
  assert.ok(down.test(h), `${country}: down payment line reads ${pct}% including registration in ${cur}`);
  assert.ok(h.includes(`<span class="ui-block">${months} payments if the bank approves</span>`),
    `${country}: ${months} payments on its own line`);
  assert.ok(!/Auto Loan Down/.test(h), `${country}: old run-on down-payment wording is gone`);
}

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/@media\(max-width:480px\)\{[^}]*\.item-row\{flex-direction:column;align-items:stretch/.test(css),
  'narrow item rows stack: figures full width, buttons underneath');
assert.ok(css.includes('.listing-row-head>.item-row-main{flex:0 1 auto;flex-basis:100%;width:100%}'),
  'Where to live figures take the full width under the art at narrow widths');

console.log('car showroom layout/copy ok: Egypt 25%/48, UAE 20%/60, narrow rows stack');
