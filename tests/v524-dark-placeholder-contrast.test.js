import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v524 - A DARK-MODE PLACEHOLDER IS TEXT AND PASSES 4.5:1. Measured in Chrome on the live pin: "Search your journal" was the browser default
   rgb(117,117,117) on the default dark field rgb(59,59,59) = 2.43:1; the filter fields (#1B1815) read 3.84:1. The rule colours every input and
   textarea placeholder in the dark theme with --ink-secondary. The fields are untouched. This pins the rule and recomputes the ratio from the
   stylesheet's own colour against the lightest field background a dark input can have (59,59,59, the browser's own). */
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.match(css, /#app\[data-theme="dark"\] input::placeholder,\s*#app\[data-theme="dark"\] textarea::placeholder \{ color: var\(--ink-secondary\); opacity: 1; \}/);
const dark = css.match(/#app\[data-theme="dark"\] \{[\s\S]*?\n\}/)[0];
const hex = dark.match(/--ink-secondary:\s*#([0-9A-Fa-f]{6})/)[1];
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
for (const [name, bg] of [['journal and paste field (browser dark default)', [59, 59, 59]], ['filter and form fields', rgb('1B1815')]]) {
  const r = ratio(rgb(hex), bg);
  assert.ok(r >= 4.5, `${name}: ${r.toFixed(2)}:1`);
}
assert.ok(ratio([117, 117, 117], [59, 59, 59]) < 4.5, 'the old default failed, at 2.43:1');
/* and the journal search and the paste box are themed fields like the filter fields, not the browser's grey */
assert.match(css, /#app\[data-theme="dark"\] \.text-input,\s*#app\[data-theme="dark"\] #save-paste \{ background: var\(--bg-canvas\); color: var\(--ink-main\);/);
const shape = css.match(/\n\.text-input \{[^}]*\}/);
const fshape = css.match(/\.filter-input, \.filter-select \{[^}]*\}/);
assert.ok(shape && fshape, 'both field rules exist');
for (const prop of ['padding', 'border', 'border-radius', 'font-size']) {
  const g = (b) => (b[0].match(new RegExp('\\n\\s*' + prop + ': ([^;]+);')) || [])[1];
  assert.ok(g(shape) && g(shape) === g(fshape), `the journal field and the filter fields share ${prop}: ${g(shape)} vs ${g(fshape)}`);
}
console.log('v524 ok');
