// w464 (v464): in Dark the used-car lot card stays cream, so its lock chip and disabled Buy button
// must keep ink on paper like the other cream cards (the theme's pale chip ink measured 1.66:1 there).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function lum(h) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const chip = css.match(/#app\[data-theme="dark"\] \.used-lot \.lock-reason \{([^}]*)\}/);
assert.ok(chip, 'used-lot chip has a Dark ink-on-paper rule');
const bg = chip[1].match(/background:\s*(#[0-9A-Fa-f]{6})/)[1], fg = chip[1].match(/color:\s*(#[0-9A-Fa-f]{6})/)[1];
assert.ok(cr(bg, fg) >= 7, 'chip contrast ' + cr(bg, fg).toFixed(2));
const btn = css.match(/#app\[data-theme="dark"\] \.used-lot \.btn:disabled\s*\{([^}]*)\}/);
assert.ok(btn, 'used-lot disabled button has a Dark rule');
const bb = btn[1].match(/background:\s*(#[0-9A-Fa-f]{6})/)[1], bf = btn[1].match(/color:\s*(#[0-9A-Fa-f]{6})/)[1];
assert.ok(cr(bb, bf) >= 4.5, 'button contrast ' + cr(bb, bf).toFixed(2));
console.log('w464 ok - chip', cr(bg, fg).toFixed(2), 'button', cr(bb, bf).toFixed(2));
