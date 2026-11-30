import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorldMapHtml } from '../src/ui/worldMap.js';

/* W371 — the drawn world map sized for the 390px column it is shown in.
   The map is drawn on a 720x360 canvas, so at phone width every mark rendered
   at about 54%: 4.5px dots and 4.4px country codes. The geometry stays exact
   (a world map must keep its shape); the marks are drawn for the scale they
   appear at, and only countries you have a relationship with carry a code,
   because labelling all 18 piled codes on top of each other over Europe. */

const mk = () => {
  const s = createNewLifeState({ seed: 41, country: 'egy', birthYear: 2001, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 17; s.pacing = 'monthly';
  return s;
};

{
  const html = renderWorldMapHtml(mk());
  assert.ok(!/undefined|NaN/.test(html), 'no leaked values in the map');
  assert.match(html, /viewBox="0 0 720 360"/, 'the map keeps its true canvas');
  assert.match(html, /font-size="18"/, 'country codes are drawn at phone size');
  assert.match(html, /paint-order="stroke"/, 'codes carry a halo so neighbours stay readable');
  assert.match(html, /r="11"/, 'the home dot is phone-sized');
  assert.match(html, /r="8"/, 'the not-visited dots are phone-sized too');
  const codes = (html.match(/<text x="[^"]+" y="[^"]+" text-anchor="middle" font-size="18"/g) || []).length;
  assert.ok(codes >= 1 && codes <= 5, `only the countries you know carry a code (got ${codes})`);
  assert.match(html, /data-status="home"/, 'the home country is still marked');
  assert.match(html, /Not visited yet/, 'the legend still names the countries you have not been to');
}

console.log('w371 world map phone layout: ok');
