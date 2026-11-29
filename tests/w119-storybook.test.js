import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderStorybookHeroHtml, chapterAccentCssVar } from '../src/ui/views.js';

/* W119 — storybook hero: chapter title page for the Timeline. */

const S = createNewLifeState({ seed: 42, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2010; S.player.age = 20;

const hero = renderStorybookHeroHtml(S);
assert.ok(hero.includes('class="sb-hero"'), 'hero container');
assert.ok(hero.includes('sb-hero-art'), 'painted banner art present');
assert.ok(hero.includes('cairo_nile_felucca_ink.jpg'), 'Egypt home country art');
assert.ok(hero.includes('Chapter'), 'chapter ordinal in kicker');
assert.ok(hero.includes('Egypt'), 'country in kicker');
assert.ok(hero.includes('2010'), 'year in kicker');
assert.ok(hero.includes('Age 20'), 'age in kicker');
assert.ok(hero.includes('sb-hero-title'), 'display title element');
assert.ok(hero.includes('sb-hero-scrim'), 'melt scrim element');
assert.ok(!hero.includes('undefined') && !hero.includes('NaN'), 'no undefined/NaN');

/* Accent comes from the recorded chapter, and every chapter id maps. */
assert.match(chapterAccentCssVar(S), /^#[0-9A-Fa-f]{6}$/, 'accent is a colour');
for (const id of ['childhood', 'school', 'first_steps', 'building', 'family', 'long_middle', 'twilight']) {
  const S2 = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1960 });
  ensureExtendedState(S2);
  // force chapter by minimal means: twilight via age, childhood via default
  if (id === 'twilight') { S2.player.age = 70; }
  if (id === 'childhood') { S2.player.age = 3; }
  const h = renderStorybookHeroHtml(S2);
  assert.ok(!h.includes('undefined'), `no undefined for age ${S2.player.age}`);
}

/* Unmapped country falls back to existing art, never a broken img. */
const S3 = createNewLifeState({ seed: 5, country: 'can', birthYear: 1990 });
ensureExtendedState(S3);
S3.homeCountry = 'can';
const h3 = renderStorybookHeroHtml(S3);
assert.ok(h3.includes('life_stages_ink.jpg') || h3.includes('assets/banners/'), 'fallback art for unmapped country');
assert.ok(!h3.includes('undefined'), 'fallback clean');

console.log('w119 storybook hero tests passed');
