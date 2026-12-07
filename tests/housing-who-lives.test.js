// v678: every Egyptian 1997 rental row must carry a who-lives-there line, and
// the lines must not all be the same sentence. Derived from the row's own
// fields, so this fails if the derivation collapses to one string.
import { getHousingFor } from '../src/data/institutions.js';
import { whoLivesHere } from '../src/systems/housingTenancy.js';
const rows = getHousingFor('egy', 1997);
const lines = rows.map(h => whoLivesHere(h));
const missing = rows.filter((h, i) => !lines[i] || lines[i].length < 20).map(h => h.id);
if (missing.length) { console.error('rows with no who-lives line: ' + missing.join(', ')); process.exit(1); }
const distinct = new Set(lines);
if (distinct.size < 12) { console.error('only ' + distinct.size + ' distinct lines across ' + rows.length + ' rows'); process.exit(1); }
console.log('ok: ' + rows.length + ' rows, ' + distinct.size + ' distinct lines');
for (const l of [...distinct].slice(0, 6)) console.log('  ' + l);
