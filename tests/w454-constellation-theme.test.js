// w454: the kinship constellation follows the theme. In Dark it used to keep its light parchment fill, which
// made it the one bright cream panel left on the People tab.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml, THEME_STORAGE_KEY } = await import('../src/ui/views.js');

const SVG = /<svg viewBox="0 0 360 300"[\s\S]*?<\/svg>/;
function render(country, theme) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  const S = createNewLifeState({ country, seed: 7, birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026;
  const html = renderPeopleTabHtml(S, {});
  const svg = html.match(SVG);
  assert.ok(svg, `${country} ${theme}: no constellation diagram on the People tab`);
  const bg = (svg[0].match(/background:(#[0-9A-Fa-f]{6})/) || [])[1];
  const tagText = (svg[0].match(/font-size="9\.2" font-weight="700" fill="(#[0-9A-Fa-f]{6})"/) || [])[1];
  assert.ok(bg, `${country} ${theme}: the diagram has no background colour`);
  assert.ok(tagText, `${country} ${theme}: the name tags have no text colour`);
  return { bg: bg.toUpperCase(), tagText: tagText.toUpperCase(), svg: svg[0] };
}

const LIGHT_PAPER = '#FAF7F0';
let checked = 0;
for (const country of ['usa', 'egy', 'deu', 'jpn', 'gbr']) {
  const light = render(country, 'light');
  const dark = render(country, 'dark');
  checked++;
  assert.equal(light.bg, LIGHT_PAPER, `${country}: Light should keep the parchment diagram, got ${light.bg}`);
  assert.notEqual(dark.bg, LIGHT_PAPER, `${country}: the parchment fill is still there in Dark`);
  /* light ink on the dark paper, dark ink on the light paper, and they must not be the same colour */
  const lum = hex => {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  assert.ok(contrast(dark.tagText, dark.bg) >= 4.5, `${country}: Dark name tags are ${contrast(dark.tagText, dark.bg).toFixed(2)}:1 against the paper`);
  assert.ok(contrast(light.tagText, light.bg) >= 4.5, `${country}: Light name tags are ${contrast(light.tagText, light.bg).toFixed(2)}:1 against the paper`);
  /* v454 should-fix: the legend words used to be printed in the three bond colours, which were too dim on
     the dark paper. The colour now lives in the dot and the words print in ink, so the words must clear 4.5:1
     against the paper in both themes, and the dots must still be the three distinct tone colours. */
  const legendWords = [...dark.svg.matchAll(/<tspan fill="(#[0-9A-Fa-f]{6})" font-weight="700">(Deep Bond|Wasta Vouch Ready|High Resentment)/g)].map(m => m[1].toUpperCase());
  assert.equal(legendWords.length, 3, country + ': the legend lost a coloured word, got ' + JSON.stringify(legendWords));
  for (const fill of legendWords) assert.ok(contrast(fill, dark.bg) >= 4.5, country + ': a Dark legend word is ' + contrast(fill, dark.bg).toFixed(2) + ':1 against the paper');
  const lightWords = [...light.svg.matchAll(/<tspan fill="(#[0-9A-Fa-f]{6})" font-weight="700">(Deep Bond|Wasta Vouch Ready|High Resentment)/g)].map(m => m[1].toUpperCase());
  for (const fill of lightWords) assert.ok(contrast(fill, light.bg) >= 4.5, country + ': a Light legend word is ' + contrast(fill, light.bg).toFixed(2) + ':1 against the paper');
  const dots = [...dark.svg.matchAll(/<tspan fill="(#[0-9A-Fa-f]{6})">●<\/tspan>/g)].map(m => m[1].toUpperCase());
  assert.equal(new Set(dots).size, 3, country + ': the three legend dots are no longer three distinct colours, got ' + JSON.stringify(dots));
  /* the geometry is untouched by the theme */
  const shape = s => (s.match(/<(circle|ellipse|path|rect|text)\b/g) || []).length;
  assert.equal(shape(dark.svg), shape(light.svg), `${country}: the theme changed the diagram's geometry`);
  /* the ring names the parent asked about are still printed */
  for (const ring of ['YOUR HOUSEHOLD', 'YOUR FAMILY', 'FRIENDS &amp; WORK']) assert.ok(dark.svg.includes(ring), `${country}: ring name ${ring} is missing`);
}
assert.ok(checked === 5, `only ${checked} countries checked`);
console.log(`w454 constellation theme: ok (${checked} countries, light and dark)`);
