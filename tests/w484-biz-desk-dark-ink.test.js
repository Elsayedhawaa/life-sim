// w484: Dark sweep of the business desk. Measures the ratio of every Dark rule's ink on the Dark card surface (#1a1e25, measured in the browser)
// and pins the Light rules, so a change to either side fails.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const SURFACE = '#1a1e25';
const RULES = [
  ['.biz-workspace summary', '.biz-workspace summary{font-size:12px;font-weight:600;color:#3c5140}'],
  ['.biz-subtitle', '.biz-subtitle{font-size:12px;color:#6b6d65;margin:10px 0 16px}'],
  ['.biz-workspace .section-head .hud-pill', '.biz-workspace .section-head .hud-pill{background:none;border:0;padding:0;margin:3px 0;font-size:11px;color:#6f746c;display:block}'],
  ['.biz-portfolio-line span', '.biz-portfolio-line span{color:#777;font-size:10px;margin-left:auto}'],
  ['.biz-period', '.biz-period{font-size:9px;letter-spacing:.12em;color:#777c72}'],
  ['.biz-hire-quote', '.biz-hire-quote{font-size:10px;color:#70796a}']
];
for (const [sel, light] of RULES) {
  assert.ok(css.includes(light), 'Light rule unchanged: ' + sel);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp('#app\\[data-theme="dark"\\] ' + esc + '\\{color:(#[0-9a-f]{6})\\}'));
  assert.ok(m, 'Dark rule exists: ' + sel);
  const r = cr(m[1], SURFACE);
  assert.ok(r >= 4.5, sel + ' Dark ink ' + m[1] + ' is ' + r.toFixed(2) + ':1, needs 4.5');
  const old = light.match(/color:(#[0-9a-f]{3,6})/)[1];
  const oldHex = old.length === 4 ? '#' + old.slice(1).split('').map(c => c + c).join('') : old;
  assert.ok(cr(oldHex, SURFACE) < 4.5, 'sanity: the old ink fails on Dark: ' + sel);
}
console.log('w484 ok');
