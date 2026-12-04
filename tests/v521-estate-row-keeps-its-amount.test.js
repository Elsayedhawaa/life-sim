import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v521 — AN ESTATE ROW IS ONE ROW: THE AMOUNT STAYS BESIDE ITS LABEL ON A PHONE.
   The label "the rest of what you own (cars, the home, gold, pension, business stakes)" wraps to two lines at 390 px, and the
   amount, a flex item with no rule, shrank and broke into "3,011,876" over "EGP" under the label. The label now takes the width and
   may wrap; the amount never wraps, keeps to the label's first line and sits at the right edge. Scoped to .lp-estate so the dated
   journal lines above it are unchanged. The pixels are the proof (death-after-390.png); this pins the rules that produce them. */
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const label = css.match(/\.lp-estate \.lp-line > span:first-child \{[^}]*\}/);
/* v638 - the estate money cell renders .figs (the tabular face), and the rule was recut to name it. Pin the selector the
   row actually renders; pinning .mono here is what let the rule and the markup drift apart in the first place. */
const amount = css.match(/\.lp-estate \.lp-line > \.figs[^{]*\{[^}]*\}/);
const rows = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(/<div class="lp-estate">/.test(rows) && /<span class="figs">/.test(rows), 'the estate rows still render their amount as .figs');
assert.ok(label && amount, 'both estate row rules exist');
assert.match(label[0], /flex: 1 1 auto;/, 'the label takes the width');
assert.match(label[0], /min-width: 0;/, 'and may shrink and wrap');
assert.match(amount[0], /white-space: nowrap;/, 'the amount never wraps onto a second line');
assert.match(amount[0], /flex: 0 0 auto;/, 'and never shrinks');
assert.match(amount[0], /align-self: flex-start;/, 'and stays level with the first line of its label');
assert.match(amount[0], /margin-left: auto;/, 'at the right edge');
assert.ok(!/\.lp-line-date[^}]*nowrap/.test(css), 'the dated journal lines are untouched');
console.log('v521 ok');
