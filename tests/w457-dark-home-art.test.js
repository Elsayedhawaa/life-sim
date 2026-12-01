// w457: the Egypt home artwork must not turn into a black silhouette on the dark card.
// The drawings are art on cream paper (a JPEG), and the card used mix-blend-mode: multiply to hide the
// paper against the cream card in Light. On the dark card multiply has nothing light to blend into, so
// the whole drawing collapsed to a near-black shape. Light keeps the blend; Dark shows its own paper chip.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { renderHomeTypeArt } = await import('../src/ui/homeTypeArt.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { getPropertyUnits } = await import('../src/data/megaRealEstate.js');

/* The artwork markup: the Egypt drawings carry the theme class and no inline blend mode. */
for (const shape of ['apartment', 'villa']) {
  const html = renderHomeTypeArt(shape, 'egy', 88, null);
  assert.ok(html.includes('class="home-art-egy"'), `${shape}: Egypt art is missing the theme class`);
  assert.ok(html.includes(`assets/homes/egypt-${shape}.jpg`), `${shape}: wrong artwork file`);
  assert.ok(!/mix-blend-mode/.test(html), `${shape}: the blend mode is back inline, so the theme cannot override it in Dark`);
}
/* A country without the cream-paper drawings keeps its own art path. */
assert.ok(!renderHomeTypeArt('apartment', 'usa', 88, null).includes('home-art-egy'), 'the Egypt class leaked onto another country');

/* The stylesheet: Light blends the paper away, Dark gives the drawing its own paper chip. */
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.home-art-egy\s*\{[^}]*mix-blend-mode:\s*multiply/.test(css), 'Light lost the multiply blend for the Egypt art');
const darkRule = css.match(/#app\[data-theme="dark"\]\s*\.home-art-egy\s*\{([^}]*)\}/);
assert.ok(darkRule, 'there is no Dark rule for the Egypt art, so it will blend to black again');
assert.ok(/mix-blend-mode:\s*normal/.test(darkRule[1]), 'the Dark rule must stop the multiply blend');
assert.ok(/background:\s*#F6EFDF/i.test(darkRule[1]), 'the Dark rule must give the drawing its paper chip');

/* The real screen: an Egypt save renders the drawings with the class. */
for (const theme of ['light', 'dark']) {
  const S = createNewLifeState({ country: 'egy', city: 'Cairo', year: 2026, playerName: 'Tester' });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 30;
  const apartmentUnit = getPropertyUnits('egy').find(u => u.shape === 'apartment');
  assert.ok(apartmentUnit, 'Egypt has no apartment unit type');
  const html = renderRealEstateTabHtml(S, { reSub: 'compounds', reUnitId: apartmentUnit.id, reQuery: 'Zamalek' });
  const art = html.match(/class="home-art-egy"/g) || [];
  assert.ok(art.length >= 1, `${theme}: the Egypt compounds screen rendered no themed home art`);
  assert.ok(!/mix-blend-mode/.test(html), `${theme}: an inline blend mode is still on the screen`);
}
console.log('w457 dark home art: ok (Egypt art themed, Light multiply kept, Dark paper chip present)');
