// w475: .biz-alert is a fixed cream chip. In Dark it inherited the pale page ink (1.04:1). Dark now sets dark ink on the cream.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
assert.ok(css.includes('.biz-alert{background:#fff0de;padding:12px;border-radius:8px;font-size:12px}'), 'Light chip rule unchanged');
const m = css.match(/#app\[data-theme="dark"\] \.biz-alert \{ color: (#[0-9a-fA-F]{6}); \}/);
assert.ok(m, 'Dark rule exists');
assert.ok(cr(m[1], '#fff0de') >= 4.5, 'ink ' + cr(m[1], '#fff0de').toFixed(2));
console.log('w475 ok ink', cr(m[1], '#fff0de').toFixed(2));
