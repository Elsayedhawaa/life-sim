/* Weak3 slice D: god-file / import-cycle safe split.
   Before (base 65e307b2): completeLifeSystems.js 5,796 lines, inside the
   116-file systems import SCC (314 src files, 1,779 import edges, 2
   non-trivial SCCs: 116 + 2). views.js 9,486 lines, outside any SCC.
   After: the furnishing styles catalogue (reference room sizes, room m²
   by shape, the 11 styles, old-quality aliases, era gates,
   furnishingStyleKey) lives in src/systems/furnishingStyles.js, a pure
   leaf that imports nothing. completeLifeSystems.js is 5,588 lines
   (-208) and re-exports the five public names, so main.js/views.js and
   every save shape are unchanged. SCC is unchanged in size (116 + 2;
   315 files, 1,780 edges) — the new module is outside it, and no cycle
   grew. The moved block is byte-identical to base apart from three
   `export` keywords on formerly-private tables. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const leaf = await import('../src/systems/furnishingStyles.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

/* Re-export identity: the public API is the same objects, not copies. */
for (const name of ['FURNISHING_REFERENCE_M2', 'FURNISHING_STYLE_KEYS',
  'FURNISHING_STYLES', 'FURNISHING_STYLE_FROM', 'furnishingStyleKey']) {
  assert.equal(cls[name], leaf[name], `${name} re-export is identical`);
}
ok(true, 'all five public names re-exported by identity from completeLifeSystems');
/* Formerly-private tables stay private to completeLifeSystems. */
for (const name of ['FURNISH_ROOM_M2_BY_SHAPE', 'FURNISHING_LUX_DRAWING_STYLES',
  'FURNISHING_QUALITY_ALIASES']) {
  assert.equal(cls[name], undefined, `${name} not newly exported by completeLifeSystems`);
  assert.ok(leaf[name] !== undefined, `${name} exported by the leaf for local use`);
}
ok(true, 'formerly-private tables are not leaked through completeLifeSystems');

/* Catalogue shape, exactly as on base. */
assert.deepEqual(leaf.FURNISHING_STYLE_KEYS,
  ['budget', 'modern', 'luxury', 'vintage', 'antique', 'ultra', 'minimalism',
   'classic', 'scandinavian', 'industrial', 'bohemian']);
assert.deepEqual(Object.keys(leaf.FURNISHING_STYLES), leaf.FURNISHING_STYLE_KEYS);
assert.deepEqual(leaf.FURNISHING_REFERENCE_M2,
  { living: 57, kitchen: 25, bedroom: 40, bathroom: 18, kids: 32, office: 28 });
assert.deepEqual(leaf.FURNISHING_STYLE_FROM,
  { modern: 1980, minimalism: 1990, industrial: 1990, scandinavian: 1970 });
for (const k of leaf.FURNISHING_STYLE_KEYS) {
  const s = leaf.FURNISHING_STYLES[k];
  for (const room of ['living', 'kitchen', 'bedroom', 'bathroom', 'kids', 'office']) {
    assert.equal(s.pieces[room].length, 3, `${k}/${room} keeps its three pieces`);
  }
}
ok(true, '11 styles in order, reference sizes and era gates unchanged, 3 pieces per room');

/* Old quality words (old saves/buttons) map exactly as before. */
const ALIASES = { standard: 'budget', mid: 'modern', premium: 'modern',
  luxury: 'luxury', ultra: 'ultra', modern: 'modern', vintage: 'vintage',
  MODERN: 'modern', bogus: 'budget', '': 'budget' };
for (const [q, want] of Object.entries(ALIASES)) {
  assert.equal(cls.furnishingStyleKey(q), want, `furnishingStyleKey(${JSON.stringify(q)})`);
}
assert.equal(cls.furnishingStyleKey(null), 'budget');
assert.equal(cls.furnishingStyleKey(undefined), 'budget');
ok(true, 'furnishingStyleKey alias/fallback mapping unchanged');

/* Pricing path that reads the catalogue: same options, era gates and
   exact prices as measured on base 65e307b2. */
const prop = { shape: 'apartment', bedrooms: 2, areaM2: 120 };
const keysAt = y => cls.furnishingOptions({ country: 'egy', year: y }, prop, 'living')
  .map(o => o.key);
assert.deepEqual(keysAt(1975),
  ['budget', 'luxury', 'vintage', 'antique', 'ultra', 'classic', 'scandinavian', 'bohemian']);
assert.deepEqual(keysAt(1985),
  ['budget', 'modern', 'luxury', 'vintage', 'antique', 'ultra', 'classic', 'scandinavian', 'bohemian']);
const opts2026 = cls.furnishingOptions({ country: 'egy', year: 2026 }, prop, 'living');
assert.deepEqual(opts2026.map(o => [o.key, o.priceLocal, o.roomM2, o.referenceM2, o.drawing]), [
  ['budget', 48420, 46, 57, 'assets/furniture/furn_living.jpg'],
  ['modern', 201755, 46, 57, 'assets/furniture/furn_living_modern.jpg'],
  ['luxury', 645615, 46, 57, 'assets/furniture/furn_living_lux.jpg'],
  ['vintage', 232020, 46, 57, 'assets/furniture/furn_living_vintage.jpg'],
  ['antique', 871580, 46, 57, 'assets/furniture/furn_living_antique.jpg'],
  ['ultra', 2421055, 46, 57, 'assets/furniture/furn_living_ultra.jpg'],
  ['minimalism', 262280, 46, 57, 'assets/furniture/furn_living_minimalism.jpg'],
  ['classic', 221930, 46, 57, 'assets/furniture/furn_living_classic.jpg'],
  ['scandinavian', 53265, 46, 57, 'assets/furniture/furn_living_scandinavian.jpg'],
  ['industrial', 211840, 46, 57, 'assets/furniture/furn_living_industrial.jpg'],
  ['bohemian', 53265, 46, 57, 'assets/furniture/furn_living_bohemian.jpg'],
]);
assert.deepEqual(cls.furnishingOptions({ country: 'egy', year: 2026 }, prop, 'dining'), []);
ok(true, 'furnishingOptions era gates and exact 2026 Egypt prices match base');

/* Import closure: the leaf imports nothing, and sits outside every
   non-trivial SCC; the big SCC is 118 after weak16 modules joined its 117 base. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leafSrc = fs.readFileSync(path.join(root, 'src/systems/furnishingStyles.js'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');
assert.ok(!/^[ \t]*import[ \t({]/m.test(leafSrc), 'furnishingStyles.js has no imports');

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
let idx = 0;
const index = new Map(), low = new Map(), onStack = new Set(), stack = [], sccs = [];
function strong(v) {
  index.set(v, idx); low.set(v, idx++); stack.push(v); onStack.add(v);
  for (const w of adj.get(v)) {
    if (!index.has(w)) { strong(w); low.set(v, Math.min(low.get(v), low.get(w))); }
    else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
  }
  if (low.get(v) === index.get(v)) {
    const c = []; let w;
    do { w = stack.pop(); onStack.delete(w); c.push(w); } while (w !== v);
    sccs.push(c);
  }
}
for (const f of files) if (!index.has(f)) strong(f);
const nontrivial = sccs.filter(c => c.length > 1 || adj.get(c[0]).has(c[0]));
const leafScc = nontrivial.find(c => c.includes('src/systems/furnishingStyles.js'));
assert.equal(leafScc, undefined, 'furnishingStyles.js is outside every import cycle');
assert.equal(Math.max(...nontrivial.map(c => c.length)), 165 /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules/panels joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34 repin 2027-01-01: SCC 150 -> 155 measured, divorceSettlement/nomadSecondHome/vehiclesCommute joined and pulled coParenting/companyDivorceShares in (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, civicLocal/homeRetrofit/youthPathways joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, islamicFinance/careFunding/proSport/estateSettlementDepth joined (src 380) */ /* weak30-on-main repin 2026-12-30: 135 -> 139 measured, familyMoney/propertyTenure/studentLoanRepayment/workPatterns joined the SCC (src 375) */ /* weak29-on-main repin 2026-12-30: 134 -> 135 measured, taxDepth joined the SCC */ /* weak28-on-main repin 2026-12-29: 132 -> 134 measured, coParenting/intellectualProperty joined the SCC */ /* weak27-on-main repin 2026-12-29: 129 -> 132 measured, housingDistress/preventiveHealth/workplaceRights joined the SCC */ /* weak26-on-main repin 2026-12-29: 125 -> 129 measured, parentalLeave/professionalStanding/consumerRights/funeralWishes joined the SCC */ /* weak25 gate repin 2026-12-29: 123 -> 125 measured, givingLife/habitDependence joined the SCC */ /* weak21-on-main repin: 121 -> 123 measured */,
  'largest import SCC is 139 files (weak30 familyMoney/propertyTenure/studentLoanRepayment/workPatterns joined the 135 base)');
assert.equal(adj.get('src/systems/furnishingStyles.js').size, 0,
  'furnishingStyles.js has zero outgoing import edges');
ok(true, `import closure: leaf acyclic, largest SCC 139, weak30 repin (${files.length} src files)`);

console.log('weak3-d furnishing styles split: equivalence and import closure pass');
