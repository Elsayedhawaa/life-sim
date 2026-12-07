// v682 (item 37): the who-lives-there line must not be a template.
// Three rules, checked on the rows the screen actually shows:
//   1. no two visible rental rows share an opening clause
//   2. a signable lease is never described as an owner-occupier
//   3. every line says something about the place beyond naming it
import { getHousingFor } from '../src/data/institutions.js';
import { whoLivesHere } from '../src/systems/housingTenancy.js';
const all = getHousingFor('egy', 1997);
const city = 'Cairo';
const visible = all.map((h, i) => ({ h, i, near: String(h.city || '') === city ? 0 : 1 }))
  .sort((a, b) => a.near - b.near || a.i - b.i).map(x => x.h).slice(0, 4);
const lines = visible.map(h => whoLivesHere(h, all));
console.log('VISIBLE RENTAL ROWS');
lines.forEach((l, i) => console.log('  ' + visible[i].name + ' :: ' + l));
const opens = lines.map(l => l.split(/[\s,]+/).slice(0, 3).join(' ').toLowerCase());
const dupes = opens.filter((o, i) => opens.indexOf(o) !== i);
if (dupes.length) { console.error('two visible rows share an opening clause: ' + [...new Set(dupes)].join(' | ')); process.exit(1); }
const owner = lines.filter(l => /owner-occupier|owner occupier/i.test(l));
if (owner.length) { console.error('a lease is described as owned: ' + owner.join(' | ')); process.exit(1); }
const noPlace = lines.filter(l => !/cheapest square metre|going rate|dear end|cheaper than most|mid-market/.test(l));
if (noPlace.length) { console.error('line names the district without saying anything about it: ' + noPlace.join(' | ')); process.exit(1); }
const every = all.map(h => whoLivesHere(h, all)).filter(Boolean);
console.log('\nALL ' + all.length + ' ROWS');
every.forEach(l => console.log('  ' + l));
const distinct = new Set(every);
console.log('\n' + every.length + ' rows, ' + distinct.size + ' distinct lines');
if (distinct.size < every.length * 0.9) { console.error('too many repeated lines'); process.exit(1); }
console.log('ok');
