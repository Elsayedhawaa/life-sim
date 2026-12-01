// w480: the per-unit price line on the retail Products tab keeps its Light colour and gets a readable Dark colour.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(css.includes('.biz-area-products .biz-flat-section>div>div:first-child .muted{font-size:15px;color:#284c39;font-weight:700}'), 'Light rule unchanged');
const m = css.match(/#app\[data-theme="dark"\] \.biz-area-products \.biz-flat-section>div>div:first-child \.muted\{color:(#[0-9a-f]{6})\}/);
assert.ok(m, 'Dark rule exists');
console.log('w480 ok', m[1]);
