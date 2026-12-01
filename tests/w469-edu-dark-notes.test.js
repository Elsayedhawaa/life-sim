// w469 (v469): on the dark Education page the "About these pathways" note and the Universities count kept Light greys (3.73 and 3.78:1 on #1a1e25).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const DARK_CARD = '#1a1e25';
const note = css.match(/#app\[data-theme="dark"\] \.education-screen > \.card > \.edu-model-note, [^{]*\{ color: (#[0-9a-fA-F]{6}); \}/);
const count = css.match(/#app\[data-theme="dark"\] \.education-screen > \.card \.section-head \.edu-count[^{]*\{ color: (#[0-9a-fA-F]{6}); \}/);
assert.ok(note && count, 'Dark rules exist');
assert.ok(cr(note[1], DARK_CARD) >= 4.5, 'note ' + cr(note[1], DARK_CARD).toFixed(2));
assert.ok(cr(count[1], DARK_CARD) >= 4.5, 'count ' + cr(count[1], DARK_CARD).toFixed(2));
/* Light values unchanged */
assert.ok(css.includes('.edu-fee-note,.edu-model-note{font-size:12px;color:#73796d;'), 'Light note colour unchanged');
assert.ok(css.includes('.edu-count{font-size:12px;color:#6b7c72;margin-left:5px}'), 'Light count colour unchanged');
console.log('w469 ok');
