// w465 (v465): Transaction History amounts were inline Light hexes (#1B734E, #B42318), 2.87:1 and 2.54:1
// on the Dark card (#1A1E25). They now use tx-in / tx-out classes: Light keeps the old hexes, Dark uses lighter inks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rule = (sel) => { const m = css.match(new RegExp(sel.replace(/[.[\]()]/g, '\\$&') + '\\s*\\{[^}]*color:\\s*(#[0-9A-Fa-f]{6})')); assert.ok(m, sel + ' rule'); return m[1].toUpperCase(); };
/* the amount line carries classes, not inline hexes */
const line = src.split('\n').find(l => l.includes("'tx-in' : 'tx-out'"));
assert.ok(line, 'amount uses tx-in / tx-out');
assert.ok(!/#B42318|#1B734E/i.test(line), 'amount line has no inline red/green hex');
/* Light unchanged, Dark readable on the Dark card */
assert.equal(rule('.tx-in'), '#1B734E'); assert.equal(rule('.tx-out'), '#B42318');
const DARK_CARD = '#1A1E25';
const gIn = rule('#app[data-theme="dark"] .tx-in'), gOut = rule('#app[data-theme="dark"] .tx-out');
assert.ok(cr(gIn, DARK_CARD) >= 4.5, 'Dark green ' + cr(gIn, DARK_CARD).toFixed(2));
assert.ok(cr(gOut, DARK_CARD) >= 4.5, 'Dark red ' + cr(gOut, DARK_CARD).toFixed(2));
/* rendered: an income row and a spend row get the two classes and no inline colour on the amount */
const S = createNewLifeState({ seed: 3, country: 'usa', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
S.year = 2024; S.player.age = 34;
S.ledger = [{ label: 'Salary', category: 'income', delta: 4200, balanceAfter: 5000, year: 2024, month: 6, age: 34, currency: 'usd' }, { label: 'Rent', category: 'housing', delta: -1500, balanceAfter: 3500, year: 2024, month: 6, age: 34, currency: 'usd' }];
const html = renderFinanceTabHtml(S, {});
assert.ok(/class="figs tx-in" style="font-weight:600">\+4,200/.test(html), 'income amount has tx-in');
assert.ok(/class="figs tx-out" style="font-weight:600">−1,500/.test(html), 'spend amount has tx-out');
console.log('w465 ok - dark in', cr(gIn, DARK_CARD).toFixed(2), 'out', cr(gOut, DARK_CARD).toFixed(2));
