// w470 (v470): the Life story "Why" link kept its Light brown on the dark card (3.39:1, hover 1.79:1).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const DARK_CARD = '#1a1e25';
const base = css.match(/\.life-story \.story-why \{[^}]*color: (#[0-9a-fA-F]{6})/);
const dark = css.match(/#app\[data-theme="dark"\] \.life-story \.story-why \{ color: (#[0-9a-fA-F]{6}); \}/);
const hover = css.match(/#app\[data-theme="dark"\] \.life-story \.story-why:hover \{ color: (#[0-9a-fA-F]{6}); \}/);
assert.ok(base && dark && hover, 'rules exist');
assert.equal(base[1].toLowerCase(), '#7a6f5c', 'Light colour unchanged');
assert.ok(cr(dark[1], DARK_CARD) >= 4.5, 'Dark ' + cr(dark[1], DARK_CARD).toFixed(2));
assert.ok(cr(hover[1], DARK_CARD) >= 4.5, 'Dark hover ' + cr(hover[1], DARK_CARD).toFixed(2));
assert.ok(cr(hover[1], DARK_CARD) > cr(dark[1], DARK_CARD), 'hover is brighter than rest');
console.log('w470 ok');
