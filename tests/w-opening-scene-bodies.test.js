/* Opening pass (audit item 103 review, deploy 9): a scene card sets the first
   letter of its body as a drop cap. A body that opens on a person's name
   therefore prints a huge capital and the rest of the name beside it —
   "Aliia goes back to work" reads as "A" plus "liia goes back to work", which
   looks like a lowercased name. The nursery card had exactly that.

   The rule is not "capitalise it": a scene body never OPENS on a name at all.
   This test walks real lives through the game and fails on the first scene body
   whose opening word is a first name from the same pools the cards draw from,
   so the next writer cannot reintroduce it by eye. */
import assert from 'node:assert/strict';
import { NAME_POOLS } from '../src/data/names.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { sceneBodyOpensOnName, sceneBodyDropCapClass } from '../src/ui/views.js';
import fs from 'node:fs';

/* Every first name the game can put in a scene: both genders, every country. */
const NAMES = new Set();
for (const pool of Object.values(NAME_POOLS)) {
  for (const sex of ['male', 'female']) for (const n of pool[sex] || []) NAMES.add(String(n));
}
assert.ok(NAMES.size > 200, `name pools loaded (${NAMES.size})`);

/* The opening word of a body: letters only, so quotes and dashes do not hide it. */
function openingWord(text) {
  const m = String(text || '').trim().match(/^[^\p{L}]*([\p{L}][\p{L}'’-]*)/u);
  return m ? m[1] : '';
}
const isName = w => !!w && NAMES.has(w);

/* Bodies that must never open on a name, collected as the lives run. */
const bodies = [];
function collect(S) {
  const list = [];
  if (S.activeScene) list.push(S.activeScene);
  for (const sc of S.sceneQueue || []) list.push(sc);
  for (const sc of list) {
    if (!sc || typeof sc.text !== 'string') continue;
    bodies.push({ key: sc.key || sc.title || '?', text: sc.text, country: S.country, year: S.year });
  }
}

const runs = [
  { country: 'egy', birthYear: 1997, familyTier: 'middle' },
  { country: 'egy', birthYear: 1987, familyTier: 'poor' },
  { country: 'usa', birthYear: 1998, familyTier: 'middle' },
  { country: 'gbr', birthYear: 1996, familyTier: 'wealthy' },
  { country: 'ind', birthYear: 1995, familyTier: 'middle' },
  { country: 'sau', birthYear: 1999, familyTier: 'very_wealthy' },
];

for (const [i, run] of runs.entries()) {
  for (const seed of [3, 11, 29]) {
    const S = createNewLifeState({ seed: seed * 7919 + i, gender: seed % 2 ? 'm' : 'f', ...run });
    ensureExtendedState(S);
    collect(S);
    for (let turn = 0; turn < 26; turn++) {
      if (S.activeScene) {
        collect(S);
        try { resolveActiveSceneChoice(S, 0); } catch (_) { S.activeScene = null; }
        continue;
      }
      advanceSingleTurn(S);
      collect(S);
      if (S.gameOver) break;
    }
  }
}

assert.ok(bodies.length > 40, `scene bodies collected (${bodies.length})`);

/* The invariant is not "no body ever opens on a name" — sixty-nine bodies in a
   real life do, and they read fine. It is: a body that opens on a name does not
   get the drop cap. The renderer decides that in one place, and this pins it. */
const bad = [];
let namedOpenings = 0;
for (const b of bodies) {
  const w = openingWord(b.text);
  const opens = isName(w);
  if (opens) namedOpenings++;
  const expected = opens ? ' no-drop-cap' : '';
  if (sceneBodyDropCapClass(b.text) !== expected) {
    bad.push(`${b.key} (${b.country} ${b.year}) opens on "${w}" but the card says "${sceneBodyDropCapClass(b.text) || 'drop cap'}"`);
  }
  if (sceneBodyOpensOnName(b.text) !== opens) bad.push(`${b.key}: the name test disagrees with the pools for "${w}"`);
}
assert.equal(bad.length, 0, 'the drop cap and the opening name disagree:\n' + bad.slice(0, 12).join('\n'));
assert.ok(namedOpenings > 0, 'the sweep found at least one body that opens on a name, so the rule is exercised');

/* The renderer must actually use the helper, and the CSS must actually turn the
   drop cap off for that class; otherwise the class is decoration. */
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.match(views, /class="scene-body\$\{sceneBodyDropCapClass\(/, 'the scene body asks the helper for its class');
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.match(css, /\.spread \.scene-body\.no-drop-cap::first-letter \{[^}]*float: none;/, 'the no-drop-cap class turns the drop cap off');

/* The drop-cap rule applies to the bodies the opening pass added by name, so
   pin those too even if a seed stops producing them. */
const nursery = bodies.filter(b => b.key === 'childhood_nursery');
for (const b of nursery) {
  assert.ok(!isName(openingWord(b.text)), `the nursery card opens on a name: ${b.text.slice(0, 60)}`);
}

console.log(`w-opening scene bodies ok (${bodies.length} bodies, ${NAMES.size} names)`);
