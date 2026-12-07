// v682 (item 37): the who-lives-there line must not be a template.
// Three rules, checked on the rows the screen actually shows:
//   1. no two visible rental rows share an opening clause
//   2. a signable lease is never described as an owner-occupier
//   3. every line says something about the place beyond naming it
import { getHousingFor } from '../src/data/institutions.js';
import { whoLivesHere, whoLivesParts } from '../src/systems/housingTenancy.js';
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
/* Every position must vary too, not only the opening. Across all 53 rows a
   phrase may recur - there are only so many true things to say about a lease -
   but no single phrase may carry more than a third of the list, and on the
   four rows a player actually sees no phrase may repeat at all. */
for (let p = 0; p < 3; p++) {
  const counts = {};
  all.forEach(h => { const v = (whoLivesParts(h, all)[p] || ''); counts[v] = (counts[v] || 0) + 1; });
  const worst = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  console.log('position ' + (p + 1) + ': ' + Object.keys(counts).length + ' distinct, worst "' + worst[0] + '" x' + worst[1]);
  if (worst[1] > all.length / 3) { console.error('position ' + (p + 1) + ' is dominated by one phrase'); process.exit(1); }
  const vcounts = {};
  visible.forEach(h => { const v = (whoLivesParts(h, all)[p] || ''); vcounts[v] = (vcounts[v] || 0) + 1; });
  const vdup = Object.entries(vcounts).filter(([, n]) => n > 1);
  if (vdup.length) { console.error('visible rows share a phrase in position ' + (p + 1) + ': ' + vdup.map(x => x[0]).join(' | ')); process.exit(1); }
}
const distinct = new Set(every);
console.log('\n' + every.length + ' rows, ' + distinct.size + ' distinct lines');
if (distinct.size < every.length * 0.9) { console.error('too many repeated lines'); process.exit(1); }
console.log('ok');
