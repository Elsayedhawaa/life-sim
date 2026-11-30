import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

/* W122 — the decision scene renders as an illuminated storybook spread:
   full-bleed banner, portrait medallion, drop-cap body, roman-numeral
   choices. Copy stays verbatim. */
const s = createNewLifeState({ seed: 9, country: 'egy' });
ensureExtendedState(s);
s.player.age = 40; s.year = 2010;
const momId = s.relations.motherId;
s.activeScene = {
  id: 'test_scene', title: 'A Letter From Abroad', category: 'life',
  text: 'Your mother hands you a blue airmail envelope, already opened.',
  speakerId: momId,
  choices: [
    { label: 'Read it at the kitchen table', effect: () => {} },
    { label: 'Pocket it for later', effect: () => {} }
  ]
};
const html = renderLifeTabHtml(s);
assert.ok(html.includes('scene-card spread'), 'spread class on the card');
assert.ok(/sp-banner"><img[^>]*assets\/banners\//.test(html), 'full-bleed banner with recorded art');
assert.ok(html.includes('sp-medallion'), 'speaker portrait medallion');
assert.ok(html.includes('Your mother hands you a blue airmail envelope, already opened.'), 'verbatim scene text');
assert.ok(html.includes('sp-title'), 'title element');
assert.ok((html.match(/data-action="choose-scene"/g) || []).length === 2, 'choices unchanged');
assert.ok(html.includes('Read it at the kitchen table'), 'verbatim choice labels');

/* No speaker: no empty medallion. */
s.activeScene = { id: 't2', title: 'The Boiler Gives Out', category: 'life', text: 'It coughs twice and dies.', choices: [{ label: 'Call the repairman', effect: () => {} }] };
const h2 = renderLifeTabHtml(s);
assert.ok(!h2.includes('sp-medallion'), 'no medallion without a speaker');
assert.ok(h2.includes('sp-banner'), 'banner still present');

/* The small editorial sketch no longer competes with the banner. */
const vsrc = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const sceneFn = vsrc.slice(vsrc.indexOf('function renderActiveSceneHtml'), vsrc.indexOf('function renderLegacyScreenHtml'));
assert.ok(!sceneFn.includes('renderEditorialSketchSvg'), 'sketch removed from the spread');

/* CSS layer: spread overrides, drop cap, roman numerals. */
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.scene-card\.spread/.test(css), 'spread css');
assert.ok(/::first-letter/.test(css), 'drop cap');
assert.ok(/counter\(sb-choice, upper-roman\)/.test(css), 'roman numerals');

console.log('ok w122 scene spread');
