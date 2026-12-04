// Dark mode, the painted plates: the same art, brought down for a dark room, the era tint kept, the tab tiles too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.match(css, /#app\[data-theme="dark"\] \.editorial-banner img,[\s\S]{0,200}filter: brightness\(0\.58\) saturate\(0\.95\)/, 'base dark treatment on the painted plates');
assert.match(css, /#app\[data-theme="dark"\] \.editorial-banner \{ background: #17130f/, 'dark banner frame');
for (const era of ['1960s', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s']) {
  assert.ok(css.includes(`#app[data-theme="dark"].era-${era} .editorial-banner img`), `dark treatment keeps the ${era} tint`);
}
assert.match(css, /#app\[data-theme="dark"\] \.nav-tabs-illustrated \.nav-tile-art \{ filter: saturate\(0\.85\) brightness\(0\.74\)/, 'the tab strip tiles follow too');
assert.ok(!/#app\[data-theme="dark"\] \.editorial-banner-caption \{[^}]*filter/.test(css), 'the caption pill is untouched');
console.log('dark banner and tab tile treatment present for every era');
