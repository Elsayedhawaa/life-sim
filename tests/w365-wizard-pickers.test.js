import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderNewLifeModalHtml, renderNewLifePreviewInnerHtml } from '../src/ui/views.js';
import { COUNTRIES, COUNTRY_IDS } from '../src/data/countries.js';

/* W365 — step 1 picks with drawn cards instead of native OS controls.
   The contract that must not move: the SAME form fields (name="country",
   name="birthYear"), the SAME 18 countries in the SAME order, the SAME
   1965-2008 range, and a "Deep" chip only where countries.js says tier 1. */

const html = renderNewLifeModalHtml({});

{
  assert.ok(!/<select[^>]*name="country"/.test(html), 'the native country select is gone');
  const radios = html.match(/<input type="radio" name="country"/g) || [];
  assert.equal(radios.length, COUNTRY_IDS.length, `one card per country (${COUNTRY_IDS.length})`);
}

{
  const values = [...html.matchAll(/<input type="radio" name="country" value="([a-z]+)"/g)].map(m => m[1]);
  assert.deepEqual(values, COUNTRY_IDS, 'country list and order unchanged');
  for (const cid of COUNTRY_IDS) {
    assert.ok(html.includes(`>${COUNTRIES[cid].currency}<`), `${cid} prints its currency`);
  }
}

{
  const deepCards = [...html.matchAll(/<label class="nl-country-card[^"]*">\s*<input type="radio" name="country" value="([a-z]+)"[\s\S]*?<\/label>/g)]
    .filter(m => /nl-cc-deep/.test(m[0])).map(m => m[1]);
  const tier1 = COUNTRY_IDS.filter(cid => COUNTRIES[cid].tier === 1);
  assert.deepEqual(deepCards, [], 'no Deep chip on the country cards');
  assert.equal(tier1.length, 7, 'countries.js calls tier 1 the seven hyper-deep countries');
  assert.ok(!/★/.test(html), 'the unexplained star is gone');
  assert.ok(!/marks the seven countries simulated in the most detail/.test(html), 'no chip, so no explanation of it');
}

{
  const year = html.match(/<input id="nl-year"[^>]*>/);
  assert.ok(year, 'the year input survives');
  assert.match(year[0], /name="birthYear"/);
  assert.match(year[0], /type="number"/);
  assert.match(year[0], /min="1965"/);
  assert.match(year[0], /max="2008"/);
  const steps = html.match(/data-action="nl-year-step" data-delta="(-1|1)"/g) || [];
  assert.equal(steps.length, 2, 'a step down and a step up');
}

{
  const pv = renderNewLifePreviewInnerHtml({ country: 'egy', birthYear: 1998, familyTier: 'middle' });
  /* Opening pass: the tile names the era the life starts in, never "modern"
     over a 1990s screen. 1998 is the nineties. */
  assert.match(pv, /Era: the nineties/, 'the era tile names the era of the birth year');
  assert.match(pv, /Home: Middle-Class Family/, 'the family tile is labelled as the home');
  const pvOld = renderNewLifePreviewInnerHtml({ country: 'egy', birthYear: 1970, familyTier: 'middle' });
  assert.match(pvOld, /Era: the seventies/);
  /* A year with no painted scene still gets a year card, never the wrong decade. */
  assert.ok(!/era_modern_city_ink/.test(pv), 'no 2010s skyline under a 1998 birth year');
  assert.ok(/nl-era-card/.test(pv), '1998 draws the plain year card');
}

{
  const s = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  assert.equal(s.country, 'egy');
  const custom = renderNewLifeModalHtml({ country: 'gbr', birthYear: 1985, familyTier: 'wealthy' });
  assert.match(custom, /<input type="radio" name="country" value="gbr" checked>/, 'the chosen country is checked');
  assert.match(custom, /value="1985"/, 'the chosen year is in the field');
  assert.match(custom, /class="nl-country-card selected">\s*<input type="radio" name="country" value="gbr"/, 'the chosen card is marked');
}

console.log('w365 wizard pickers: ok');
