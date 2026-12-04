import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v223 - EACH MODEL IS LISTED ONCE IN A SHOWROOM VERDICT TABLE. "Audi|RS6 Avant" was written twice in EGY_NOT_SOLD with the same sentence, so
   the object dropped one silently (the catalogue has two RS6 Avant rows and one key covers both). This reads the data file itself, because a
   duplicate key leaves no trace in the exported object: the check is on the text, and it cannot see a duplicate written in another form. */
const text = fs.readFileSync(new URL('../src/data/egyptShowroomAvailability.js', import.meta.url), 'utf8');
let table = null; const seen = new Set(); const dups = [];
for (const line of text.split('\n')) {
  const t = line.match(/^export const (\w+)/); if (t) { table = t[1]; seen.clear(); }
  const k = line.match(/^  ("[^"]+"):/);
  if (table && k) { const id = table + ' ' + k[1]; if (seen.has(id)) dups.push(id); seen.add(id); }
}
assert.deepEqual(dups, [], 'a model is listed twice in one table');
console.log('Passed v223 showroom lists hold each model once');
