import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v515 — THE FIRST WORD OF A SCENE BODY READS AS ONE WORD.
   The initial was a float, so the first letter left the word: at phone width "Side by side"
   printed as a large S, a gap, then "ide by side", on every scene card. A float cannot be tuned
   into a whole word, so the initial is now a raised capital in the text flow. */
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const rule = css.match(/\.spread \.scene-body::first-letter \{[^}]*\}/);
assert.ok(rule, 'the scene body still sets an initial');
assert.match(rule[0], /float: none;/, 'the initial stays in the text flow, so it cannot split the word');
assert.ok(!/float: left/.test(rule[0]), 'no float on the scene initial');
const size = rule[0].match(/font-size: ([\d.]+)em/);
assert.ok(size, 'the initial sets a size');
/* The letter's right side bearing grows with its size: at 1.9em on a 15.3px body the gap between
   the initial and the rest of the word was visible at phone width with no padding or margin set.
   The initial must stay close to the body size for the word to read whole. */
assert.ok(Number(size[1]) > 1 && Number(size[1]) <= 1.25, `the initial stays close to the body size (${size[1]}em)`);
assert.match(rule[0], /color: var\(--chapter-accent/, 'the initial keeps the chapter accent');
/* A body that opens on a person's name still prints its first letter plainly. */
const noCap = css.match(/\.spread \.scene-body\.no-drop-cap::first-letter \{[^}]*\}/);
assert.ok(noCap, 'the name rule survives');
assert.match(noCap[0], /font-size: inherit;/, 'a name body still gets its normal first letter');
console.log('v515 ok');
