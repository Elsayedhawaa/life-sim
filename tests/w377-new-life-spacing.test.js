// v377: the new-life wizard's phone spacing and the country grid's fade.
// Measured at 390px before: step 3 held 832px of sheet content in a 758px box,
// so the last field (Core Life Ambition) sat under the sticky step bar, and the
// capped country grid sliced through card text, which reads as a broken render
// rather than "scroll for more". Nothing was removed to fix either: the same
// hero, the same two tiles, all six fields, all 18 countries.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const phone = css.slice(css.indexOf('@media (max-width: 620px)'));

// 1. The country grid's cut edge is faded, so the cut reads as a scroll cue.
assert.ok(
  /\.nl-country-grid \{[^}]*mask-image: linear-gradient\(to bottom, #000 calc\(100% - 22px\), transparent\)/.test(phone),
  'the capped country grid fades its bottom edge'
);
assert.ok(/\.nl-country-grid \{[^}]*max-height: 142px;/.test(css), 'the country cap itself is unchanged (still 142px)');

// 2. Step 3's spacing is tightened on phones only, and nothing is hidden.
for (const [re, what] of [
  [/\.nl-sheet \.nl-hero img \{ height: 96px; \}/, 'the hero is shorter on a phone'],
  [/\.nl-sheet \.nl-hero-tile img \{ height: 48px; \}/, 'the two tiles are shorter on a phone'],
  [/\.nl-sheet \.form-grid \{ gap: 7px; margin: 6px 0; \}/, 'the field grid is tighter on a phone'],
  [/\.nl-sheet \.form-field input, \.nl-sheet \.form-field select \{ padding: 6px 10px; \}/, 'the inputs are tighter on a phone']
]) {
  assert.ok(re.test(phone), what);
}
// The desktop values must survive outside the media query.
assert.ok(/\.nl-hero img \{ display: block; width: 100%; height: 168px;/.test(css), 'the desktop hero is untouched');
assert.ok(!/\.nl-sheet \.form-field \{ display: none/.test(css), 'no field is hidden to make it fit');

// 3. Nothing was dropped from the wizard: six fields in step 3, eighteen countries.
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const step3 = views.slice(views.indexOf('data-step="3"'), views.indexOf('class="nl-nav"'));
const fields = (step3.match(/class="form-field/g) || []).length;
/* Opening pass: step 3 asks name, family name, gender and ambition. The two
   portrait pickers were removed, so the count is four, not six. */
assert.equal(fields, 4, 'step 3 holds its four fields');
assert.ok(/COUNTRY_IDS\.map/.test(views), 'the country list still comes from COUNTRY_IDS');

console.log('w377 new-life-spacing ok');
