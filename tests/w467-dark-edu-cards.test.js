// w467 (v467): the university and programme cards are fixed white paper in both themes, but Dark flipped --edu-ink
// to a pale value screen-wide, leaving names, titles and prices at about 1.2:1. They now keep dark ink in Dark.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
function full(h) { return h.length === 4 ? '#' + h.slice(1).split('').map(x => x + x).join('') : h; }
function lum(h) { h = full(h); const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = (re, what) => { const m = css.match(re); assert.ok(m, what); return m[1]; };
/* backgrounds of the two cards, read from the base rules */
const uniBg = hex(/\.edu-university\{[^}]*background:(#[0-9a-fA-F]{3,6})/, 'university bg');
const progBg = hex(/\.edu-programme\{[^}]*background:(#[0-9a-fA-F]{3,6})/, 'programme bg');
/* Light variable unchanged, Dark flips only the screen, then the two cards put the dark ink back */
assert.ok(/\.education-screen\{--edu-ink:#263b39;--edu-line:#deded3/.test(css), 'Light ink unchanged');
assert.ok(/#app\[data-theme="dark"\] \.education-screen \{ --edu-ink: #F1E9DA;/.test(css), 'screen-wide Dark ink still pale for headings on the dark page');
const scoped = css.match(/#app\[data-theme="dark"\] \.edu-university, #app\[data-theme="dark"\] \.edu-programme \{ --edu-ink: (#[0-9a-fA-F]{6}); --edu-line: (#[0-9a-fA-F]{6}); \}/);
assert.ok(scoped, 'both cards reset --edu-ink in Dark');
for (const [name, bg] of [['university', uniBg], ['programme', progBg]]) assert.ok(cr(scoped[1], bg) >= 4.5, name + ' ink ' + cr(scoped[1], bg).toFixed(2));
const btn = css.match(/#app\[data-theme="dark"\] \.edu-university \.btn:disabled, #app\[data-theme="dark"\] \.edu-programme \.btn:disabled \{ background: (#[0-9a-fA-F]{6}); color: (#[0-9a-fA-F]{6});/);
assert.ok(btn, 'disabled funding buttons have a Dark rule');
assert.ok(cr(btn[1], btn[2]) >= 4.5, 'disabled button ' + cr(btn[1], btn[2]).toFixed(2));
console.log('w467 ok - ink', cr(scoped[1], uniBg).toFixed(2), cr(scoped[1], progBg).toFixed(2), 'disabled', cr(btn[1], btn[2]).toFixed(2));
