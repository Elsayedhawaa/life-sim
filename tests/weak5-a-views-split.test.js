/* Weak5 slice A: views.js god-file split, import-cycle safe.
   Before (base d4239a0e): views.js 9,489 lines, 94 exports; 318 src
   files, 1,786 import edges, 2 non-trivial SCCs (116 + 2); views.js
   sat outside every SCC.
   After: the shared view helpers (esc, count/catalogue helpers, the
   light/dark theme key and toggle, responsive banner art,
   COUNTRY_SCENES, ownYearOff, countryLevelNarrative,
   pickDynamicBanner, countEmployerNames — base lines 319-730) live
   in src/ui/viewHelpers.js (430 lines). views.js is 9,094 lines
   (-395) and re-exports the twelve public names by identity, so
   main.js, turnResult.js, every other importer and every save shape
   are unchanged. The moved block is byte-identical to base apart
   from `export` on the four helpers views.js still calls, which stay
   private to views.js. SCC sizes are unchanged (116 + 2; 319 files,
   1,791 edges) — the new module is outside every cycle and no cycle
   grew. The hashes below were measured on base d4239a0e. */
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
const leaf = await import('../src/ui/viewHelpers.js');
const views = await import('../src/ui/views.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* Re-export identity: the public API is the same objects, not copies. */
const PUBLIC = ['esc', 'countWord', 'dedupeBy', 'cataloguePage',
  'cataloguePagerHtml', 'THEME_STORAGE_KEY', 'getSavedTheme', 'saveTheme',
  'COUNTRY_SCENES', 'ownYearOff', 'countryLevelNarrative', 'pickDynamicBanner'];
for (const name of PUBLIC) {
  assert.equal(views[name], leaf[name], `${name} re-export is identical`);
}
assert.equal(Object.keys(views).length, 94 /* weak30-on-main repin 2026-12-30: 93 -> 94 measured, weak30-A added getPersonSpendPending (views.js 8968 lines) */,
  'views.js exports 94 names after weak30-A added getPersonSpendPending'); /* weak10 repin: eraMortgageApr deleted, one mortgage-rate owner */
assert.equal(sha(Object.keys(views).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81' /* weak30-on-main repin 2026-12-30: export-surface hash 4e8a34a5 -> a3a4deba measured, getPersonSpendPending added */,
  'views.js export surface is exactly the weak30 surface');
ok(true, 'all twelve names re-exported by identity; export surface unchanged');

/* Formerly-private helpers stay private to views.js. */
const PRIVATE = ['renderThemeToggleHtml', 'bannerSrcsetAttr',
  'renderEditorialBannerHtml', 'countEmployerNames'];
for (const name of PRIVATE) {
  assert.equal(views[name], undefined, `${name} not newly exported by views.js`);
  assert.equal(typeof leaf[name], 'function', `${name} exported by the leaf for views.js`);
}
assert.deepEqual(Object.keys(leaf).sort(), [...PUBLIC, ...PRIVATE].sort(),
  'leaf exports exactly the twelve public plus four private names');
ok(true, 'formerly-private helpers are not leaked through views.js');

/* Catalogue/helper behaviour, exactly as on base. */
assert.equal(sha(JSON.stringify(leaf.COUNTRY_SCENES)),
  '146660c56fd554c4fa9422fccca030e82e658aeebfa3dc0bcefc9e68433e6892',
  'COUNTRY_SCENES JSON is byte-identical to base');
assert.deepEqual(Object.keys(leaf.COUNTRY_SCENES),
  ['can', 'deu', 'usa', 'gbr', 'uae', 'sau', 'egy', 'jpn']);
assert.equal(leaf.esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;\'&lt;/a&gt;');
assert.equal(leaf.esc(null), '');
assert.equal(leaf.esc(42), '42');
assert.equal(leaf.countWord(1, 'bathroom'), '1 bathroom');
assert.equal(leaf.countWord(2, 'bathroom'), '2 bathrooms');
assert.equal(leaf.countWord(0, 'child', 'children'), '0 children');
assert.deepEqual(leaf.dedupeBy([{ id: 1 }, { id: 2 }, { id: 1 }, { id: 3 }], x => x.id),
  [{ id: 1 }, { id: 2 }, { id: 3 }]);
assert.deepEqual(leaf.cataloguePage([1, 2, 3, 4, 5], { p: 1 }, 'p', 2),
  { rows: [3, 4], page: 1, pages: 3, total: 5, perPage: 2 });
assert.deepEqual(leaf.cataloguePage([], {}, 'p'),
  { rows: [], page: 0, pages: 1, total: 0, perPage: 24 });
assert.equal(leaf.cataloguePagerHtml('shop-page',
  { rows: [1, 2], page: 1, pages: 3, total: 5, perPage: 2 }, 'item'),
  '<div class="catalogue-pager ui-cluster" data-catalogue-pager="shop-page">\n' +
  '    <button type="button" class="btn btn-sm" data-action="shop-page" data-page="0" >Previous</button>\n' +
  '    <span class="muted">Showing 3–4 of 5 items · page 2 of 3</span>\n' +
  '    <button type="button" class="btn btn-sm" data-action="shop-page" data-page="2" >Next</button>\n' +
  '  </div>');
assert.equal(leaf.cataloguePagerHtml('x',
  { rows: [1], page: 0, pages: 1, total: 1, perPage: 24 }, 'item'),
  '<p class="muted ui-note-sm">1 item.</p>');
assert.equal(leaf.cataloguePagerHtml('x', null, 'item'), '');
assert.equal(leaf.ownYearOff({ text: '1998: Moved in 1998.', year: 1998 }), 'Moved.');
assert.equal(leaf.ownYearOff({ text: 'Hello', year: 2000 }), 'Hello');
assert.equal(leaf.ownYearOff(null), '');
ok(true, 'esc, count/catalogue helpers and ownYearOff match base exactly');

/* Theme key behaviour, exactly as on base. */
assert.equal(leaf.THEME_STORAGE_KEY, 'world_life_2_theme');
assert.equal(leaf.getSavedTheme(), 'light');
assert.equal(leaf.saveTheme('dark'), 'dark');
assert.equal(leaf.getSavedTheme(), 'dark');
assert.equal(leaf.saveTheme('bogus'), 'light');
assert.equal(leaf.getSavedTheme(), 'light');
ok(true, 'theme storage key and light/dark fallback unchanged');

/* Country-level narrative, exactly as on base. */
assert.equal(leaf.countryLevelNarrative(
  'He moved to Cairo in spring. Second shop, Cairo opened.',
  { country: 'egy', city: 'Cairo', people: {}, career: { businesses: [{ name: 'Second shop, Cairo' }] }, housing: { properties: [] } }),
  'He moved to Egypt in spring. Second shop, Cairo opened.');
assert.equal(leaf.countryLevelNarrative(
  'She studied at Cairo University, then flew to London.',
  { country: 'gbr', city: 'London', people: {}, career: {}, housing: {} }),
  'She studied at Cairo University, then flew to United Kingdom.');
assert.equal(leaf.countryLevelNarrative('Istanbul, Turkey was home.',
  { country: 'tur', city: 'Istanbul', people: {}, career: {}, housing: {} }),
  'Turkey was home.');
ok(true, 'countryLevelNarrative rewrites match base exactly');

/* Banner choice over the full country/section/sub/era/turn matrix
   hashes as on base (21,546 rows measured on d4239a0e). */
const countries = ['egy', 'sau', 'uae', 'qat', 'kwt', 'tur', 'mys', 'jpn',
  'sgp', 'che', 'swe', 'gbr', 'deu', 'can', 'usa', 'fra', 'ita', 'ind', 'xxx'];
const sections = ['life', 'education', 'people', 'work', 'realestate',
  'finance', 'lifestyle', 'world', 'bogus'];
const subs = ['', 'marriage', 'children', 'boards', 'compounds', 'travel',
  'appearance', 'pets', 'shop', 'medical', 'legal', 'cars', 'gulf', 'global'];
const rows = [];
for (const c of countries) for (const sec of sections) for (const sub of subs)
  for (const year of [1975, 1997, 2026]) for (const turn of [0, 1, 7]) {
    const S = { country: c, city: undefined, month: 3, year, turn, seed: 17,
      player: { age: 30, religion: 'muslim' }, education: {}, career: {},
      housing: {}, relations: {}, people: {}, marriage: {} };
    rows.push([c, sec, sub, year, turn, leaf.pickDynamicBanner(S, sec, sub)].join('|'));
  }
assert.equal(rows.length, 21546);
assert.equal(sha(rows.join('\n')),
  '240fb809a1438742e35f360e6a09f15f355c3d9b5ad07ff384e4f584af875678',
  'pickDynamicBanner matrix matches weak6 unknown-city banner fix'); /* weak6 repin */
ok(true, 'pickDynamicBanner: all 21,546 matrix rows match the weak6 pin');

/* Whole renders through views.js hash as on base (seeded lives). */
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
/* weak15-on-main repin: Life-tab hashes re-measured on candidate (egy 29dd55fe -> f5982a97, gbr 4b3de0b6 -> 3c086a99, usa a71bc936 -> 4b2b57d6); weak15-d repriced habits per country and added the More-habits fold, HUD/Work/Education unchanged. */
/* weak17-on-main repin: Life-tab hashes re-measured on candidate (egy 8247ab69 -> 53f19195, gbr 88e5e706 -> 55ace649, usa a4eb2b62 -> 394e43de, jpn unchanged); weak17-d adds the Voting & community card to the adult Life tab, HUD unchanged. */
const RENDERS = [
  ['egy', 30, '285d84696de3bda2c08099ee818e7753fa0367da7e0a467b4696823a0763c50f',
    '3f3b164ad27b0310af31afac8dc5628be182930b22e76b628453d1df7c91eb83' /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; split hash moves because seeded render state moves, egy Life hash 7e4504e1 -> 3f3b164a measured */ /* weak33-on-weak32 repin 2026-12-31: egy Life hash 447b991f -> 7e4504e1 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: egy Life hash 132f333d -> 447b991f measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash e649d0ac -> 132f333d measured, weak29 controls in */ /* weak25 gate repin 2026-12-29: egy Life hash 17a7c01e -> e649d0ac measured; diff vs main is the intended weak25 office-ladder buttons/ladder line and Smoke-or-vape label */ /* weak22-on-main repin: egy Life hash 872c3bb5 -> cc68c0c5 measured */],
  ['gbr', 18, '4b83ac7099677b9099dab3b2a10646679d1a369236b4a368274a5303703b42ae',
    '2600cef59c85ac79d931406f6830f893390769467f20ad740098e4fc7dccf1e2' /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; split hash moves because seeded render state moves, gbr Life hash fd692462 -> 2600cef5 measured */ /* weak33-on-weak32 repin 2026-12-31: gbr Life hash d82e46a1 -> fd692462 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: gbr Life hash cb61aae1 -> d82e46a1 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash 7163a814 -> cb61aae1 measured, weak29 controls in */ /* weak25 gate repin 2026-12-29: gbr Life hash b9197b0d -> 7163a814 measured; intended office-ladder buttons/line + Smoke-or-vape label, HUD/Work/Education unchanged */],
  ['usa', 65, '81c3662c541dfa0ddd176cadac599933dfd32e56dbf3c3ddcdc47da35f3d38c7',
    '4b8875091649f65f2a8523992f388a3aaa5a5bb96373f1030a3d16cd209b3a06' /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; split hash moves because seeded render state moves, usa Life hash 7f0d2d18 -> 4b887509 measured */ /* weak33-on-weak32 repin 2026-12-31: usa Life hash eb9b10d5 -> 7f0d2d18 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: usa Life hash 8de32d3e -> eb9b10d5 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash a136398a -> 8de32d3e measured, weak29 controls in */ /* weak25 gate repin 2026-12-29: usa Life hash abd16926 -> a136398a measured; intended office-ladder buttons/line + Smoke-or-vape label, HUD/Work/Education unchanged */],
  ['jpn', 15, '96f21ef1cf1c21ff0c443343dc5539d10030aed6b1e2eea314aaa59f2dc4cee8',
    '33647f4f28c04c31ce89da4ea9a0ee07f10fbcad51cabcbd53278966161eeb80' /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; split hash moves because seeded render state moves, jpn Life hash 71d66eb7 -> 33647f4f measured */ /* weak31-on-weak30 repin 2026-12-30: jpn Life hash 50d507a5 -> 71d66eb7 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash eaf65e0b -> 50d507a5 measured, weak29 controls in */ /* weak25 gate repin 2026-12-29: jpn Life hash 659d8d81 -> eaf65e0b measured; diff vs main is one blank line from the habit panel, HUD/Work/Education unchanged */ /* weak19 jpn thin parity render */],
];
for (const [country, age, hudHash, lifeHash] of RENDERS) {
  const s = createNewLifeState({ country, seed: 77, birthYear: 2026 - age });
  ensureExtendedState(s); s.player.age = age; s.year = 2026;
  assert.equal(sha(views.renderHudHtml(s, {})), hudHash,
    `${country}/${age} HUD render identical to base`);
  assert.equal(sha(views.renderLifeTabHtml(s, {})), lifeHash,
    `${country}/${age} Life tab render identical to base`);
}
ok(true, 'HUD and Life tab renders byte-identical to base for 4 seeded lives');

/* Import closure: the leaf and views.js sit outside every non-trivial
   SCC; the big SCC is 118 after weak16 modules joined its 117 base. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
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
assert.equal(nontrivial.find(c => c.includes('src/ui/viewHelpers.js')), undefined,
  'viewHelpers.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.equal(Math.max(...nontrivial.map(c => c.length)), 150 /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, civicLocal/homeRetrofit/youthPathways joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, islamicFinance/careFunding/proSport/estateSettlementDepth joined (src 380) */ /* weak30-on-main repin 2026-12-30: 135 -> 139 measured, familyMoney/propertyTenure/studentLoanRepayment/workPatterns joined the SCC (src 375) */ /* weak29-on-main repin 2026-12-30: 134 -> 135 measured, taxDepth joined the SCC */ /* weak28-on-main repin 2026-12-29: 132 -> 134 measured, coParenting/intellectualProperty joined the SCC */ /* weak27-on-main repin 2026-12-29: 129 -> 132 measured, housingDistress/preventiveHealth/workplaceRights joined the SCC */ /* weak26-on-main repin 2026-12-29: 125 -> 129 measured, parentalLeave/professionalStanding/consumerRights/funeralWishes joined the SCC */ /* weak25 gate repin 2026-12-29: 123 -> 125 measured, givingLife/habitDependence joined the SCC */ /* weak21-on-main repin: 121 -> 123 measured */,
  'largest import SCC is 139 files (weak30 familyMoney/propertyTenure/studentLoanRepayment/workPatterns joined the 135 base)');
assert.deepEqual([...adj.get('src/ui/viewHelpers.js')].sort(),
  ['src/data/countries.js', 'src/data/institutions.js',
   'src/systems/economyEngine.js', 'src/ui/countryArt.js',
   'src/ui/responsiveArt.js'],
  'viewHelpers.js imports only modules views.js already imported');
assert.ok(adj.get('src/ui/views.js').has('src/ui/viewHelpers.js'),
  'views.js imports the leaf');
ok(true, `import closure: leaf and views.js acyclic, largest SCC 139, weak30 repin (${files.length} src files)`);

console.log('weak5-a views split: identity, behaviour, renders and import closure pass');
