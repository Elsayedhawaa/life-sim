// w397: the game's narrator spells the British way, in every country (licence, favourite, neighbourhood, counselling).
// An American form in a string the player can read fails here. Identifiers, CSS, ids and API names are not text and are never read:
// only string literals are scanned, and a single lowercase token is an id. Kept as written: proper nouns of real institutions
// ("UCSF Medical Center", "Irvine Great Park Neighborhoods"). "program" for software and "Counsellor" the rank are correct and not flagged.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { segments, findIn, walk } from './helpers/americanSpelling.js';
const hits = [];
walk('src', p => { const src = fs.readFileSync(p, 'utf8'); for (const sg of segments(src)) for (const h of findIn(src.slice(sg.start, sg.end))) hits.push(`${p}: ${h.from} -> ${h.to}  ...${src.slice(Math.max(0, sg.start + h.index - 25), sg.start + h.index + 35).replace(/\s+/g, ' ')}`); });
assert.deepEqual(hits, [], 'American spelling in player text:\n' + hits.slice(0, 20).join('\n'));
/* the scanner itself: it must catch each form, and leave code, CSS and kept names alone */
const sample = 'a "Labor Day", the neighborhood, honoring a favorite color, 2 colors';
const found = findIn(sample).map(h => h.to);
for (const w of ['Labour', 'neighbourhood', 'honouring', 'favourite', 'colour', 'colours']) assert.ok(found.includes(w), w + ' is caught');
assert.deepEqual(findIn('style="text-align:center;color:#fff"'), [], 'CSS is not spelling');
assert.deepEqual(findIn('center'), [], 'a lone lowercase token is an id');
assert.deepEqual(findIn('UCSF Medical Center'), [], 'a real institution keeps its name');
assert.deepEqual(findIn('Counsellor, a programme, a computer program'), [], 'British forms and "program" for software pass');
console.log('w397 ok');
