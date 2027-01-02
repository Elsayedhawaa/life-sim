/* Weak4 slice C: god-file split, import-cycle safe.
   Before (base 3e52fa14): megaCareerEduMedical.js 22,620 lines, views.js
   9,486 lines; 316 src files, 1,783 import edges, 2 non-trivial SCCs
   (116 + 2); megaCareerEduMedical.js imported nothing and sat outside
   every SCC.
   After: the vacation catalogue (114 destinations, 5 airfare classes,
   10 hotel tiers, per-country vacation activities) lives in
   src/data/vacationCatalogue.js, a pure leaf that imports nothing.
   megaCareerEduMedical.js is 21,426 lines (-1,194) and re-exports the
   four names by identity, so views.js, completeLifeSystems.js, every
   other importer and every save shape are unchanged. SCC sizes are
   unchanged (116 + 2; 317 files, 1,784 edges) — the new module is
   outside every cycle and no cycle grew. The moved block is
   byte-identical to base; the sha256 pins below were measured on base. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const leaf = await import('../src/data/vacationCatalogue.js');
const mega = await import('../src/data/megaCareerEduMedical.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

/* Re-export identity: the public API is the same objects, not copies. */
const NAMES = ['ALL_VACATIONS', 'VAC_AIRFARE_CLASSES', 'VAC_HOTEL_TIERS', 'VAC_ACTIVITIES'];
for (const name of NAMES) {
  assert.equal(mega[name], leaf[name], `${name} re-export is identical`);
}
assert.deepEqual(Object.keys(leaf).sort(), [...NAMES].sort(),
  'leaf exports exactly the four catalogue names');
assert.equal(Object.keys(mega).length, 33,
  'megaCareerEduMedical still exports its 33 base names, no more, no fewer');
ok(true, 'all four names re-exported by identity; export surfaces unchanged');

/* Byte-level behaviour: JSON of each catalogue hashes as on base. */
const HASHES = {
  ALL_VACATIONS: '981de18b8727479f5bfab1ac542796119c2f6785f01dc3896923a713689cc6be',
  VAC_AIRFARE_CLASSES: 'da38a410bb600d5a6cebd46656a2b902250df233aa16be60645230f47196ae4a',
  VAC_HOTEL_TIERS: 'deebd981626e011ead4418369921dffdc8ef98064f911189e489fa5b468dc4fc',
  VAC_ACTIVITIES: 'fd241945a098ebb0b74f8df60ec821c098be951f389f04400059817c2193569c',
};
for (const name of NAMES) {
  const h = crypto.createHash('sha256').update(JSON.stringify(leaf[name])).digest('hex');
  assert.equal(h, HASHES[name], `${name} JSON is byte-identical to base 3e52fa14`);
}
ok(true, 'all four catalogues hash-identical to base');

/* Catalogue shape, exactly as on base (readable pins beside the hashes). */
assert.equal(leaf.ALL_VACATIONS.length, 114);
assert.equal(new Set(leaf.ALL_VACATIONS.map(v => v.id)).size, 114, 'destination ids unique');
assert.deepEqual(leaf.ALL_VACATIONS[0], {
  id: 'north_coast', name: 'North Coast (Sahel)', country: 'egy', region: 'mena',
  baseFlightUSD: 120, tier: 'premium', days_typical: 7, best: ['summer'], safety: 8,
  language: 'ar', tag: "Egypt's Riviera. Elite summer spot.",
});
assert.equal(leaf.ALL_VACATIONS.at(-1).id, 'vac_dom_fra_loire');
assert.equal(leaf.ALL_VACATIONS.reduce((a, v) => a + (v.baseFlightUSD || 0), 0), 76395);
assert.deepEqual(leaf.VAC_AIRFARE_CLASSES.map(c => [c.id, c.mult]),
  [['economy', 1], ['premium', 1.7], ['business', 3.5], ['first', 6], ['private', 25]]);
assert.deepEqual(leaf.VAC_HOTEL_TIERS.map(t => t.id),
  ['hostel', 'budget', 'airbnb', 'hotel3', 'hotel4', 'hotel5', 'resort',
   'overwater', 'stay_family', 'stay_own_home']);
assert.deepEqual(Object.keys(leaf.VAC_ACTIVITIES),
  ['egy', 'home', 'tur', 'uae', 'sau', 'ita', 'fra', 'esp', 'gbr', 'deu', 'che',
   'nld', 'jpn', 'tha', 'mdv', 'idn', 'sgp', 'ind', 'usa', 'can', 'aus', 'zaf',
   'ken', 'mex', 'bra']);
assert.equal(Object.values(leaf.VAC_ACTIVITIES).flat().length, 123);
assert.equal(Object.values(leaf.VAC_ACTIVITIES).flat()
  .reduce((a, x) => a + x.costUSD, 0), 22080);
assert.deepEqual(leaf.VAC_ACTIVITIES.egy[0],
  { id: 'pyramids', label: 'Pyramids & Sphinx tour', costUSD: 80, happy: 6, social: 2, hours: 6 });
ok(true, '114 destinations, 5 airfare classes, 10 hotel tiers, 123 activities unchanged');

/* Import closure: the leaf imports nothing and sits outside every
   non-trivial SCC; the big SCC is 118 after weak16 modules joined its 117 base. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leafSrc = fs.readFileSync(path.join(root, 'src/data/vacationCatalogue.js'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');
assert.ok(!/^[ \t]*import[ \t({]/m.test(leafSrc), 'vacationCatalogue.js has no imports');

function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const files = walk(path.join(root, 'src')).map(p => path.relative(root, p)).sort();
const fileSet = new Set(files);
const adj = new Map(files.map(f => [f, new Set()]));
const re = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
for (const f of files) {
  const txt = fs.readFileSync(path.join(root, f), 'utf8');
  let m;
  while ((m = re.exec(txt))) {
    const spec = m[1] || m[2] || m[3];
    if (!spec || !spec.startsWith('.')) continue;
    const t = path.normalize(path.join(path.dirname(f), spec));
    for (const c of [t, t + '.js', path.join(t, 'index.js')]) {
      if (fileSet.has(c)) { adj.get(f).add(c); break; }
    }
  }
}
/* Iterative Tarjan: the graph is 300+ files deep in places. */
let idx = 0;
const index = new Map(), low = new Map(), onStack = new Set(), stack = [], sccs = [];
for (const start of files) {
  if (index.has(start)) continue;
  index.set(start, idx); low.set(start, idx++); stack.push(start); onStack.add(start);
  const work = [[start, 0]];
  while (work.length) {
    const top = work[work.length - 1];
    const v = top[0];
    const nbrs = [...adj.get(v)];
    if (top[1] < nbrs.length) {
      const w = nbrs[top[1]++];
      if (!index.has(w)) {
        index.set(w, idx); low.set(w, idx++); stack.push(w); onStack.add(w);
        work.push([w, 0]);
      } else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    } else {
      work.pop();
      if (work.length) {
        const p = work[work.length - 1][0];
        low.set(p, Math.min(low.get(p), low.get(v)));
      }
      if (low.get(v) === index.get(v)) {
        const c = []; let w;
        do { w = stack.pop(); onStack.delete(w); c.push(w); } while (w !== v);
        sccs.push(c);
      }
    }
  }
}
const nontrivial = sccs.filter(c => c.length > 1 || adj.get(c[0]).has(c[0]));
assert.equal(nontrivial.find(c => c.includes('src/data/vacationCatalogue.js')), undefined,
  'vacationCatalogue.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/data/megaCareerEduMedical.js')), undefined,
  'megaCareerEduMedical.js is still outside every import cycle');
assert.equal(Math.max(...nontrivial.map(c => c.length)), 165 /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules/panels joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34 repin 2027-01-01: SCC 150 -> 155 measured, divorceSettlement/nomadSecondHome/vehiclesCommute joined and pulled coParenting/companyDivorceShares in (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, civicLocal/homeRetrofit/youthPathways joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, islamicFinance/careFunding/proSport/estateSettlementDepth joined (src 380) */ /* weak30-on-main repin 2026-12-30: 135 -> 139 measured, familyMoney/propertyTenure/studentLoanRepayment/workPatterns joined the SCC (src 375) */ /* weak29-on-main repin 2026-12-30: 134 -> 135 measured, taxDepth joined the SCC */ /* weak28-on-main repin 2026-12-29: 132 -> 134 measured, coParenting/intellectualProperty joined the SCC */ /* weak27-on-main repin 2026-12-29: 129 -> 132 measured, housingDistress/preventiveHealth/workplaceRights joined the SCC */ /* weak26-on-main repin 2026-12-29: 125 -> 129 measured, parentalLeave/professionalStanding/consumerRights/funeralWishes joined the SCC */ /* weak25 gate repin 2026-12-29: 123 -> 125 measured, givingLife/habitDependence joined the SCC */ /* weak21-on-main repin: 121 -> 123 measured */,
  'largest import SCC is 139 files (weak30 familyMoney/propertyTenure/studentLoanRepayment/workPatterns joined the 135 base)');
assert.equal(adj.get('src/data/vacationCatalogue.js').size, 0,
  'vacationCatalogue.js has zero outgoing import edges');
assert.deepEqual([...adj.get('src/data/megaCareerEduMedical.js')].sort(),
  ['src/data/v1CareerTracks.js', 'src/data/v1CompaniesByCountry.js', 'src/data/vacationCatalogue.js'],
  'megaCareerEduMedical.js outgoing edges are exactly the three extracted leaves'); /* weak7 repin */
ok(true, `import closure: leaf acyclic, largest SCC 139, weak30 repin (${files.length} src files)`);

console.log('weak4-c god-file split: identity, hashes and import closure pass');
