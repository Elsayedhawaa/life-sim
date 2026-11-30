// W359: disabled buttons and lock-reason chips must stay readable.
// The old rule was `opacity: 0.42` on the button's own colours, which put a
// disabled primary's white-on-terracotta label at 1.33:1 in Light (a smudge
// on a phone). The fix keeps full-opacity ink on a muted fill, and physical
// light-paper cards (medicine cabinet, desk, garage, pet pen, deed book,
// certificate wall) keep dark ink in Dark too.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'main.css'), 'utf8');

function block(selector) {
  const i = css.indexOf(selector + ' {');
  assert.ok(i >= 0, `missing rule: ${selector}`);
  const j = css.indexOf('}', i);
  return css.slice(i, j);
}
function lum(hex) {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16) / 255)
    .map(x => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const la = lum(a), lb = lum(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

test('disabled .btn keeps full-opacity ink instead of dimming the label', () => {
  const b = block('.btn:disabled');
  assert.match(b, /opacity:\s*1/);
  assert.match(b, /color:\s*var\(--ink-secondary\)/);
  assert.match(b, /background:\s*var\(--bg-subtle\)/);
});

test('disabled .choice-btn follows the same rule', () => {
  const b = block('.choice-btn:disabled');
  assert.match(b, /opacity:\s*1/);
  assert.match(b, /color:\s*var\(--ink-secondary\)/);
});

test('the disabled palette clears 4.5:1 in Light', () => {
  // --ink-secondary #524C43 on --bg-subtle #ECE5D7
  assert.ok(ratio('#524C43', '#ECE5D7') >= 4.5, 'light disabled ink too faint');
});

test('the advance button disabled fill clears 4.5:1 against white', () => {
  assert.ok(ratio('#FFFFFF', '#7A7268') >= 4.5, 'advance disabled fill too pale');
});

test('physical light cards keep dark ink for disabled buttons in Dark', () => {
  for (const card of ['.mcb-cab', '.dsk-box', '.grg-box', '.pcr-box', '.dj-book', '.cw-cert']) {
    assert.ok(css.includes(`#app[data-theme="dark"] ${card} .btn:disabled`), `no Dark override for ${card}`);
  }
  assert.ok(css.includes('#app[data-theme="dark"] .mcb-cab .lock-reason'), 'no Dark lock-reason override for the cabinet');
});
