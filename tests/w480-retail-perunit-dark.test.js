// w480: the per-unit price line on the retail Products tab keeps its Light colour and gets a readable Dark colour.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(css.includes('.biz-area-products .biz-flat-section>div>div:first-child .muted{font-size:15px;color:#284c39;font-weight:700}'), 'Light rule unchanged');
const m = css.match(/#app\[data-theme="dark"\] \.biz-area-products \.biz-flat-section>div>div:first-child \.muted\{color:(#[0-9a-f]{6})\}/);
assert.ok(m, 'Dark rule exists');
/* contrast floor: the Dark ink must reach 4.5:1 on the Dark card surface (#1a1e25, measured in the browser). The old ink #284c39 is 1.74:1. */
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
assert.ok(cr('#284c39', '#1a1e25') < 2, 'sanity: the old ink fails');
assert.ok(cr(m[1], '#1a1e25') >= 4.5, 'Dark ink contrast ' + cr(m[1], '#1a1e25').toFixed(2));
console.log('w480 ok', m[1], cr(m[1], '#1a1e25').toFixed(2));
