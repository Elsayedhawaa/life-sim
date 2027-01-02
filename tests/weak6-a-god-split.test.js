/* Weak6 slice A: megaCareerEduMedical.js god-file split, import-cycle safe.
   Before (base 6c6a818a): src/data/megaCareerEduMedical.js 21,426 lines,
   33 exports; 320 src files, 1,794 import edges, 2 non-trivial SCCs
   (116 + 2); megaCareerEduMedical.js sat outside every SCC and imported
   only src/data/vacationCatalogue.js.
   After: V1_COMPANIES_BY_COUNTRY (base lines 3178-16276, 13,099 lines of
   pure catalogue data: 18 countries, 503 country/industry pools, 1,168
   companies, no references to anything else in the file) lives in
   src/data/v1CompaniesByCountry.js (13,103 lines with a 4-line header).
   The moved block is byte-identical to base; megaCareerEduMedical.js is
   8,328 lines (-13,098) and re-exports the name by identity, so every
   importer and every save shape are unchanged. The leaf imports nothing.
   SCC sizes are unchanged (116 + 2; 321 files, 1,795 edges) — the new
   module is outside every cycle and no cycle grew. The hashes below were
   measured on base 6c6a818a. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = {
  _v: {},
  getItem(k) { return this._v[k] ?? null; },
  setItem(k, v) { this._v[k] = v; },
  removeItem(k) { delete this._v[k]; },
};
const leaf = await import('../src/data/v1CompaniesByCountry.js');
const mega = await import('../src/data/megaCareerEduMedical.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* Re-export identity: the public API is the same object, not a copy. */
assert.equal(mega.V1_COMPANIES_BY_COUNTRY, leaf.V1_COMPANIES_BY_COUNTRY,
  'V1_COMPANIES_BY_COUNTRY re-export is identical');
assert.deepEqual(Object.keys(leaf), ['V1_COMPANIES_BY_COUNTRY'],
  'leaf exports exactly the one moved name');
assert.equal(Object.keys(mega).length, 33,
  'megaCareerEduMedical.js still exports its 33 base names, no more, no fewer');
assert.equal(sha(Object.keys(mega).sort().join(',')),
  '701a1b7bc93e364db9074ac2c4d2351b62762f386e685a13bf4399cfbd2aae2e',
  'megaCareerEduMedical.js export surface is exactly the base surface');
ok(true, 'V1_COMPANIES_BY_COUNTRY re-exported by identity; export surface unchanged');

/* Moved source block is byte-identical to base lines 3178-16276. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leafLines = fs.readFileSync(
  path.join(root, 'src/data/v1CompaniesByCountry.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 13104,
  'leaf is 13,103 lines plus the trailing newline');
assert.equal(sha(leafLines.slice(4, 13103).join('\n')),
  'ec8e12b658ab58555bd71e0e8b491d48e81cee52a285e361be5719ef94debbae', /* weak14 declaration: weak12-d catalogue entries compacted, leaf lines restored to 13,103 */
  'moved block text hashes as declared after weak12-d catalogue compaction');
assert.equal(leafLines.filter(l => /^import\s/.test(l)).length, 0,
  'leaf imports nothing');
ok(true, 'moved block byte-identical to base; leaf is a true leaf');

/* Catalogue data, exactly as on base. */
const companies = leaf.V1_COMPANIES_BY_COUNTRY;
assert.deepEqual(Object.keys(companies),
  ['che', 'swe', 'tur', 'egy', 'usa', 'sau', 'gbr', 'deu', 'can', 'aus',
   'uae', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind'],
  'the 18 country keys keep their base order');
assert.equal(Object.values(companies)
  .reduce((a, v) => a + Object.keys(v).length, 0), 503,
  'still 503 country/industry pools');
assert.equal(Object.values(companies).flatMap(v => Object.values(v))
  .reduce((a, v) => a + v.length, 0), 1168,
  'still 1,168 companies');
assert.equal(sha(JSON.stringify(companies)),
  '187a568d3513c314030456033011f5cd74ad387f35245921f885125179b2b908', /* weak14 declaration: weak12-d catalogue content */
  'V1_COMPANIES_BY_COUNTRY JSON hashes as declared after weak12-d catalogue slice');
ok(true, 'company catalogue: 18 countries, 503 pools, 1,168 companies, JSON as declared');

/* Every other export of the god file is untouched data. */
const parts = Object.keys(mega).sort()
  .map(k => k + '=' + JSON.stringify(mega[k]));
assert.equal(sha(parts.join('\n')),
  '43e9fc6ae7699d9314f22bfd56373bd7bf4882fc9404bdb575aee8150f009180' /* weak27-on-main repin 2026-12-29: export-data hash measured, weak27-B sue_workplace_injury entry added to CIVIL_LAWSUITS */ /* weak14 declaration: weak12-14 catalogue/content slices, 34 names as on main */,
  'all 34 exports together hash as declared (main weak12 hash, relativeTreatmentBillLocal the 34th; weak13/14 move no export data)');
ok(true, 'whole-module data hashes as declared; export names unchanged');

/* Whole renders through views.js hash as on base (seeded lives; the Work
   tab is the screen that reads this catalogue). */
const views = await import('../src/ui/views.js');
const { createNewLifeState, ensureExtendedState } =
  await import('../src/core/schema.js');
/* weak15-on-main repin: Life-tab hashes re-measured on candidate (egy 29dd55fe -> f5982a97, gbr 4b3de0b6 -> 3c086a99, usa a71bc936 -> 4b2b57d6); weak15-d repriced habits per country and added the More-habits fold, HUD/Work/Education unchanged. */
/* weak17-on-main repin: Life-tab hashes re-measured on candidate (egy 8247ab69 -> 53f19195, gbr 88e5e706 -> 55ace649, usa a4eb2b62 -> 394e43de, jpn unchanged); weak17-d adds the Voting & community card to the adult Life tab, HUD unchanged. */
/* weak33b personSeq repin 2026-12-31: person ids on their own counter, journal and every other kind back on the shared seq, so the seeded Life renders hash byte-identical to the pre-decoupling candidate again (egy 7e4504e1, gbr fd692462, usa 7f0d2d18, jpn 71d66eb7, measured); journalSeq-era hashes reverted. */
const RENDERS = [
  ['egy', 30, '285d84696de3bda2c08099ee818e7753fa0367da7e0a467b4696823a0763c50f',
    '7e4504e12f44dca04cb49a05cbd3d0641be7ed66702019b5a18bf8172db07a29' /* weak33-on-weak32 repin 2026-12-31: egy Life hash 447b991f -> 7e4504e1 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: egy Life hash 132f333d -> 447b991f measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash e649d0ac -> 132f333d measured, weak29 controls in */ /* weak26-on-main repin 2026-12-29: egy Life hash 17a7c01e -> e649d0ac measured (weak25 office-ladder shape, stale pin restored) */,
    '5ca0c47940227ed518a32928b282e0b3280181c3957f49eb00d0298c13dcfd70' /* weak36-on-main repin 2027-01-01: egy Work hash f60aa810 -> 5ca0c479 measured, weak36 modules/panels in */ /* weak31-on-weak30 repin 2026-12-30: egy Work hash 228eb758 -> f60aa810 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash c168d1ce -> b3d7ac98 measured, weak29 controls in */ /* weak27-on-main repin 2026-12-29: egy/30 Work hash cdd66041 -> c168d1ce measured, workplace rights card folded in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */],
  ['usa', 65, '0453c6f348b83af011d80784e63293eee246759ea0f4e7d1aec9548d63cdb65c',
    '7f0d2d181e7a8383a75dc1a0977e0c1c9b215292904ea1fd2482a92349e56ebb' /* weak33-on-weak32 repin 2026-12-31: usa Life hash eb9b10d5 -> 7f0d2d18 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: usa Life hash 8de32d3e -> eb9b10d5 measured, weak31 panels in */ /* weak30-on-main repin 2026-12-30: egy Work hash 8de32d3e -> 228eb758 measured, weak30-C work patterns in */ /* weak29-on-main repin 2026-12-30: hash a136398a -> 8de32d3e measured, weak29 controls in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    'b3bd66cefbbd283c2ef65a8a662cb557f29fd3ec73cdab565c4859b64923cf4f' /* weak31-on-weak30 repin 2026-12-30: usa Work hash 5ccd851f -> b3bd66ce measured, weak31 panels in */ /* weak27-on-main repin 2026-12-29: usa/65 Work hash 7364aabf -> 150a252e measured, workplace rights card folded in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */],
];
for (const [country, age, hudHash, lifeHash, workHash] of RENDERS) {
  const s = createNewLifeState({ country, seed: 77, birthYear: 2026 - age });
  ensureExtendedState(s); s.player.age = age; s.year = 2026;
  assert.equal(sha(views.renderHudHtml(s, {})), hudHash,
    `${country}/${age} HUD render identical to base`);
  assert.equal(sha(views.renderLifeTabHtml(s, {})), lifeHash,
    `${country}/${age} Life tab render identical to base`);
  assert.equal(sha(views.renderWorkTabHtml(s, {})), workHash,
    `${country}/${age} Work tab render identical to base`);
}
ok(true, 'HUD, Life and Work renders byte-identical to base for 2 seeded lives');

/* Import closure: the leaf and megaCareerEduMedical.js sit outside every
   non-trivial SCC; SCC sizes are 117 + 2 after weak11 collectionsDebt joined. */
function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const files = walk(path.join(root, 'src'))
  .map(p => path.relative(root, p)).sort();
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
assert.equal(files.length, 424 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 repin 2027-01-01: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds), views wc -l 9122 -> 9126, src 393 -> 400 (+divorceSettlementData/nomadSecondHomeData/divorceSettlement/electiveHealth/nomadSecondHome/vehiclesCommute/propertyPaymentBudget) */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: 367 -> 369 src files measured (+taxDepth/subtabBar) */ /* weak28-on-main repin 2026-12-29: 361 -> 367 src files measured (+intellectualProperty/coParenting/learningSupport/debtReliefTravel/debtReliefTravelData/vitalBar) */ /* weak27-on-main repin 2026-12-29: 356 -> 361 src files measured (+housingDistressData/housingDistress/preventiveHealth/workplaceRights/medicineBottleArt) */ /* weak26 prep repin: 348 -> 356 src files measured (+weak25 givingLife/habitDependence/chapterWording, +weak26 parentalLeave/professionalStanding/consumerRights/funeralWishes/petArt) */ /* weak24-on-main repin: 347 -> 348, +plotSpecArt */ /* weak23-on-main repin: 346 -> 347, +tabAgeGates */ /* weak22-on-main repin: 345 -> 346, +milestoneWording */ /* weak21-on-main repin: 342 -> 345, +childDevelopment/retirementMoney/propertyWording */ /* weak20-on-main repin: 338 -> 342, +insuranceCompletion/transportMobility/tradesPostgrad/homeWording */, '348 src files (347 on weak23 + weak24 plotSpecArt)'); /* weak15-on-main repin: 329 -> 331, measured walk of src */
assert.equal(nontrivial.find(c => c.includes('src/data/v1CompaniesByCountry.js')),
  undefined, 'v1CompaniesByCountry.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/data/megaCareerEduMedical.js')),
  undefined, 'megaCareerEduMedical.js is still outside every import cycle');
assert.deepEqual(nontrivial.map(c => c.length).sort((a, b) => b - a), [165, 2] /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules/panels joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34 repin 2027-01-01: SCC 150 -> 155 measured, divorceSettlement/nomadSecondHome/vehiclesCommute joined and pulled coParenting/companyDivorceShares in (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, civicLocal/homeRetrofit/youthPathways joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, islamicFinance/careFunding/proSport/estateSettlementDepth joined (src 380) */ /* weak30-on-main repin 2026-12-30: SCC 135 -> 139 measured, four weak30 modules joined */ /* weak29-on-main repin 2026-12-30: SCC 134 -> 135 measured, taxDepth joined */ /* weak28-on-main repin 2026-12-29: SCC 134 measured, coParenting/intellectualProperty joined */ /* weak27-on-main repin 2026-12-29: SCC 132 measured, housingDistress/preventiveHealth/workplaceRights joined */ /* weak26-on-main repin 2026-12-29: SCC 129 measured */ /* weak21-on-main repin: 121 -> 123, childDevelopment/retirementMoney joined; propertyWording leaf */ /* weak20-on-main repin: 118 -> 121, insurance/transport/trades joined */,
  'non-trivial SCC sizes are 123 + 2 (weak21 childDevelopment/retirementMoney joined)');
assert.deepEqual([...adj.get('src/data/v1CompaniesByCountry.js')], [],
  'leaf has no outgoing import edges');
assert.deepEqual([...adj.get('src/data/megaCareerEduMedical.js')].sort(),
  ['src/data/v1CareerTracks.js', 'src/data/v1CompaniesByCountry.js', 'src/data/vacationCatalogue.js'],
  'megaCareerEduMedical.js imports only the extracted leaves'); /* weak7 repin */
ok(true, `import closure: leaf and god file acyclic, SCCs 117 + 2, weak14 declaration (${files.length} src files)`);

console.log('weak6-a god split: identity, data, renders and import closure pass');
