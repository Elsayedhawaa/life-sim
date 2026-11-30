// v374: the new-life hero and the Chapter One card show the birth country's own
// painted scene, or a NEUTRAL picture when the country has none. They used to
// fall back to city_europe_west.jpg, which draws Oxford and London and is tagged
// to gbr, so Germany and Brazil opened on a British city.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COUNTRIES } from '../src/data/countries.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderNewLifePreviewInnerHtml, renderChapterOneHtml, NL_NEUTRAL_BANNER } from '../src/ui/views.js';
import { bannerFitsCountry, BANNER_PLACES } from '../src/ui/countryArt.js';

const ROOT = new URL('../', import.meta.url).pathname;
const heroFile = (html) => {
  const m = String(html).match(/<div class="nl-hero">\s*<img[^>]*src="assets\/banners\/([^"?]+)/);
  return m ? m[1] : null;
};
const ids = Object.keys(COUNTRIES);
assert.equal(ids.length, 18, 'the roster is the 18 countries the form offers');

const OWN_ART = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'jpn', 'che', 'swe', 'tur'];
const NEUTRAL_ONLY = ['aus', 'nld', 'fra', 'ita', 'sgp', 'bra', 'ind'];
const seen = new Map();

for (const c of ids) {
  const html = renderNewLifePreviewInnerHtml({ country: c, birthYear: 1988, familyTier: 'middle' });
  const file = heroFile(html);
  assert.ok(file, `${c}: the hero has a picture`);
  assert.ok(fs.existsSync(ROOT + 'assets/banners/' + file), `${c}: ${file} exists on disk`);
  assert.ok(bannerFitsCountry(file, c), `${c}: ${file} is not another country's scene`);
  assert.notEqual(file, 'city_europe_west.jpg', `${c}: the UK scene is never the fallback`);
  seen.set(c, file);
}

// Countries with their own painted scene get it.
assert.equal(seen.get('deu'), 'germany_berlin_neighborhood_ink.jpg');
assert.equal(seen.get('gbr'), 'uk_terraced_neighborhood_ink.jpg');
assert.equal(seen.get('usa'), 'usa_chicago_neighborhood_ink.jpg');
assert.equal(seen.get('bra'), NL_NEUTRAL_BANNER);

// Every country without art shares the one neutral picture, and it is untagged
// (so it is nobody's place).
for (const c of NEUTRAL_ONLY) assert.equal(seen.get(c), NL_NEUTRAL_BANNER, `${c} uses the neutral picture`);
assert.equal(BANNER_PLACES[NL_NEUTRAL_BANNER], undefined, 'the neutral picture claims no country');

// The country-specific scenes are tagged to their own country, so the banner
// rotation cannot show Berlin in Cairo either.
for (const [file, own] of Object.entries({
  'germany_berlin_neighborhood_ink.jpg': 'deu',
  'uk_terraced_neighborhood_ink.jpg': 'gbr',
  'usa_chicago_neighborhood_ink.jpg': 'usa',
  'canada_toronto_neighborhood_ink.jpg': 'can',
  'japan_neighborhood_ink.jpg': 'jpn',
  'riyadh_neighborhood_ink.jpg': 'sau',
  'uae_city_neighborhood_ink.jpg': 'uae'
})) {
  assert.deepEqual(BANNER_PLACES[file], [own], `${file} belongs to ${own} only`);
  assert.equal(bannerFitsCountry(file, 'egy'), false, `${file} is refused for egy`);
}

// The Chapter One card follows the same rule.
for (const c of ['deu', 'bra', 'egy']) {
  const s = createNewLifeState({ seed: 9, country: c, birthYear: 1988, gender: 'm' });
  ensureExtendedState(s);
  const html = renderChapterOneHtml(s);
  const m = html.match(/chapter-one-art[\s\S]*?src="assets\/banners\/([^"?]+)/);
  assert.ok(m, `${c}: Chapter One has its hero art`);
  assert.ok(bannerFitsCountry(m[1], c), `${c}: Chapter One does not borrow another country's scene`);
  assert.notEqual(m[1], 'city_europe_west.jpg', `${c}: Chapter One has no UK fallback`);
}

console.log('w374 ok');
