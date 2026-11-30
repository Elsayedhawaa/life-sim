// v376: the new-life wizard keeps its own way forward on a phone.
// Measured at 390px before the fix: step 2's sheet held 974px of content in a
// 758px box with Continue at y=955 (off screen), and step 3's "Start This Life"
// sat entirely below the sheet's fold. The tier list is now capped with its own
// scroll (the same "cut card means it scrolls" cue step 1's country grid uses)
// and the step bar sticks to the bottom of the sheet. These are source pins on
// the two rules; the live result was checked at 390px in Light and Dark.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');

// The cap must live in the phone media query, not globally: wide screens have
// two columns of tiers and room for all six.
const phoneBlock = css.slice(css.indexOf('@media (max-width: 620px)'));
assert.ok(phoneBlock.length > 0, 'the phone media query exists');
assert.ok(/\.nl-tier-grid \{\s*grid-template-columns: 1fr;\s*\}/.test(phoneBlock), 'tiers stack in one column on a phone');
assert.ok(
  /\.nl-tier-grid \{[^}]*max-height: 288px;[^}]*overflow-y: auto;/.test(phoneBlock),
  'the phone tier list is capped and scrolls inside itself'
);
const globalTierGrid = css.slice(css.indexOf('.nl-tier-grid {'), css.indexOf('.nl-tier-card {'));
assert.ok(!/max-height/.test(globalTierGrid), 'the cap is not applied to the desktop grid');

// The step bar must stick to the bottom of the sheet on a phone.
assert.ok(
  /\.nl-nav \{[^}]*position: sticky;[^}]*bottom: 0;/.test(phoneBlock),
  'the Back/Continue bar sticks to the bottom of the sheet on a phone'
);
assert.ok(/\.nl-nav \{[^}]*background: var\(--bg-card\);/.test(phoneBlock), 'the sticky bar has an opaque themed background');

console.log('w376 nl-step-scroll ok');
