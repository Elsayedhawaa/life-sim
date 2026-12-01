// w487: Light sweep of the business desk. Every Light ink is measured against its own paper and must reach 4.5:1; the Dark button keeps its dark green fill.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const esc = sel => sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LIGHT = [
  ['.biz-portfolio-line span', '#ffffff'], ['.biz-period', '#ffffff'],
  ['.biz-next small', '#edf2ec'], ['.biz-next p', '#edf2ec'],
  ['.biz-roster small', '#e9f0e7'], ['.biz-roster small', '#f8f8f1']
];
for (const [sel, paper] of LIGHT) {
  const re = new RegExp('(?:^|\\})' + esc(sel) + '\\{(?:[^}]*;)?color:(#[0-9a-f]{3,6})', 'm');
  const m = css.match(re); assert.ok(m, 'Light rule found: ' + sel);
  const hex = m[1].length === 4 ? '#' + m[1].slice(1).split('').map(c => c + c).join('') : m[1];
  const r = cr(hex, paper);
  assert.ok(r >= 4.5, sel + ' Light ink ' + hex + ' on ' + paper + ' is ' + r.toFixed(2) + ':1, needs 4.5');
}
assert.ok(css.includes('#app[data-theme="dark"] .biz-next .btn-primary{background:#274f3c;border-color:#274f3c;color:#fff}'), 'Dark Set prices button keeps the dark green fill');
assert.ok(cr('#ffffff', '#274f3c') >= 4.5, 'white on the green fill');
console.log('w487 ok');
