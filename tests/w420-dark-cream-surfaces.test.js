// v407: player-eyes fixes for two Dark-mode defects the reviewer shot on a 390px phone.
// 1. Career > Enterprises > Start: .biz-start-card keeps its cream paper in Dark, so its
//    text inherited the theme's pale ink and went nearly invisible. The card now pins its
//    own ink under the dark theme.
// 2. Real Estate > Compounds > Homes by local style: the cream style buttons kept pale
//    Dark ink, the theme's 999px pill radius made the tall buttons ovals whose curve cut
//    the description off the cream, and the Unit Type select's min-content width (394px)
//    pushed the document to 441px on a 390px viewport.
// Guards: real DOM render of the compounds subtab, the stylesheet rules, and a real
// contrast computation of every pinned ink against its cream background.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');

/* WCAG contrast ratio for two hex colors. */
function lum(hex) {
  const c = [0, 2, 4].map(i => {
    const v = parseInt(hex.slice(1 + i, 3 + i), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/* 1. DOM: every home-style button carries the local-style-btn class that pins its ink
   and corner radius. */
const S = createNewLifeState({ seed: 42, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.money.cash = 200000; S.money.savings = 50000;
const html = renderRealEstateTabHtml(S, { reSub: 'compounds' });
const styleButtons = html.match(/<button[^>]*data-action="choose-property-style"[^>]*>/g) || [];
assert.ok(styleButtons.length >= 3, `expected several home-style buttons, got ${styleButtons.length}`);
for (const b of styleButtons) {
  assert.ok(/class="[^"]*\blocal-style-btn\b/.test(b), `style button missing local-style-btn: ${b.slice(0, 120)}`);
}

/* 2. Stylesheet: the tall cream style button gets a 14px corner (not the pill radius)
   and pinned ink in both themes. */
assert.ok(/\.btn\.local-style-btn\s*\{[^}]*border-radius:\s*14px/.test(css), 'local-style-btn keeps no 14px corner');
assert.ok(/\.btn\.local-style-btn\s*\{[^}]*color:\s*#141413/.test(css), 'local-style-btn pins no ink');
assert.ok(/#app\[data-theme="dark"\] \.btn\.local-style-btn\s*\{[^}]*color:\s*#141413/.test(css), 'dark local-style-btn pins no ink');
assert.ok(/#app\[data-theme="dark"\] \.btn\.local-style-btn \.muted\s*\{[^}]*color:\s*#524C43/.test(css), 'dark local-style-btn muted pins no ink');

/* 3. Stylesheet: the cream venture card pins its ink under the dark theme. */
for (const sel of ['.biz-start-card h3', '.biz-start-card strong', '.biz-start-card .muted', '.biz-start-card small']) {
  const re = new RegExp(`#app\\[data-theme="dark"\\] ${sel.replace('.', '\\.').replace(' ', ' ')}[,\\s\\{]`);
  assert.ok(re.test(css), `no dark ink rule for ${sel}`);
}

/* 4. Contrast: every pinned ink beats 4.5:1 on its cream background. */
assert.ok(ratio('#141413', '#fffdf8') >= 4.5, 'venture card ink too faint on its cream');
assert.ok(ratio('#524C43', '#fffdf8') >= 4.5, 'venture card muted ink too faint on its cream');
assert.ok(ratio('#141413', '#faf5e9') >= 4.5, 'style button ink too faint on its cream');
assert.ok(ratio('#524C43', '#faf5e9') >= 4.5, 'style button muted ink too faint on its cream');

/* 5. Width: a filter select must shrink below its longest option so the filter bar
   never widens the document past the viewport. */
const selRule = css.match(/\.filter-input, \.filter-select\s*\{([^}]*)\}/);
assert.ok(selRule, 'no .filter-input, .filter-select rule');
assert.ok(/min-width:\s*0/.test(selRule[1]), 'filter-select cannot shrink (no min-width:0)');
assert.ok(/max-width:\s*100%/.test(selRule[1]), 'filter-select can outgrow the bar (no max-width:100%)');

console.log('w420 ok');
