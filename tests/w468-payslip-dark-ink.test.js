// w468 (v468): the payslip table is fixed cream paper (#FCF9F2) in both themes. In Dark the pale text-good landed on it
// at 2.29:1. The wrapper carries payslip-slip and Dark gives text-good, text-bad and text-gold ink-on-paper colours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const views = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
assert.ok(/<div class="payslip-slip" style="[^"]*background:#FCF9F2/.test(views), 'payslip wrapper has the class and the cream paper');
for (const k of ['good', 'bad', 'gold']) {
  const m = css.match(new RegExp('#app\\[data-theme="dark"\\] \\.payslip-slip \\.text-' + k + ' \\{ color: (#[0-9a-fA-F]{6}) !important; \\}'));
  assert.ok(m, 'Dark rule for text-' + k);
  assert.ok(cr(m[1], '#FCF9F2') >= 4.5, k + ' ' + cr(m[1], '#FCF9F2').toFixed(2));
}
assert.ok(!/(^|\n)\.payslip-slip/.test(css), 'no Light rule for the slip: Light unchanged');
console.log('w468 ok');
