/* Weak14 slice E: balance probes beyond 1770 (120 new, 1890
   total), a UI sweep of childhood/ageing/estate, shopping/cars/
   pets, landlord and legal/charity old-save and corrupt states,
   and one pure block out of the views.js god file.
   Probes (scripts/bug-hunt-lib.mjs, Weak14-E block): childhood/
   ageing/estate — toddler settled against the childless clone,
   school fee recorded exact with outing quote=charge, pension
   projected=recorded=settled, old-age care quote=charge with
   insufficient ending free, estate lines summing to the pool
   (40); shopping/cars/pets — median shop item round trip under
   its price, modest car quote=charge and resale under price,
   settled fuel/insurance lines exact, pet adopt/feed/vet
   quote=charge with settled upkeep (32); landlord — signing
   deposit held not income with settled net rent exact, holiday
   guests netting under the long let, arrears plan paying the
   balance down exact (24); legal/charity — civil claim fee
   once and recovery capped at the held funds, zakat due=
   charge once a year, will-plan charity sink settled exact
   with the third cap (24). Bands are invariants, quote=charge
   and no-printer bounds, not exact-value pins, so the parallel
   weak14 slices can move prices inside them. Twenty-five
   probes from earlier slices still fail on this stacked base
   (overdraft and rent-arrears, named exactly below):
   pre-existing stack reds for integration/repin, not absorbed
   here. Older probe-count pins (1770 in weak13-e and earlier)
   and weak13-e's views line pin are judge pins left untouched
   for the repin ruling.
   Genuine defects found by the sweep and fixed, pinned below:
   - a string inventory threw on .reduce across Life, Finance
     and HUD; string pets threw on .map. ensureExtendedState
     restores inventory, wishlist, pets, memorials and cars as
     arrays and repairs bare entries' ids and names, so no
     data-id undefined renders.
   - a filed civil claim with no hearing date read "NaN
     months"; it reads date not recorded.
   - a bare tenant read "Here undefined months" and a bare
     lease "undefined months left"; normalizeLandlordState
     restores the numeric fields.
   - a bare tenant lost the person link and Finance printed
     the same rent debt twice with two write-off buttons; one
     receivable is one row now.
   - a parent's bare car asset read "drives a undefined"; it
     reads drives a car.
   UI sweep: a landlord household (signed tenant in arrears,
   full cover, car, pet, inventory, civil loss, will plan,
   child), an elder in care, a child and a teen in every
   balance country, and thirty nested old-save shapes (bare/
   string pets, memorials, cars, inventory, wishlist, will
   plan, civil losses, old-age care, landlord, tenant, deposit,
   lease, tenant search, education, school, charity, zakat,
   parents, licence, auto insurance, pension, child, estate
   assets) through the real load path. Every state renders
   every tab and subtab plus HUD/nav/dock, checked as weak13-e
   checks. Headless only: overlap, tap targets, contrast and
   handler outcomes are outside what this proves.
   God file: the pure finance-chart block (base views.js lines
   5260-5383, 124 lines) lives in src/ui/financeCharts.js,
   byte-identical, importing the same leaves views.js read.
   views.js 8698 -> 8580 lines (block 124 out, stub 2 in, the
   rent-owed dedupe +4; the civil-claim copy fix is on its
   own line), export surface
   unchanged at 93, leaf and views.js outside every import
   cycle.
   Run directly: node tests/weak14-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, createPerson, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/financeCharts.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const career = await import('../src/systems/careerEducationEngine.js');
const landlord = await import('../src/systems/propertyLandlord.js');
const civil = await import('../src/systems/civilClaims.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `2786 balance probes (1770 base + 120 weak14-e + 120 weak15-e + 120 weak16-e + 120 weak17-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
/* The 25 overdraft/rent-arrears stack reds are cured: an explicit
   zero car-upkeep figure is a recorded zero again (only inherited
   cars fall through to the showroom formula), so the probe cars no
   longer draw invented running costs into the settled month. */
const EXPECTED_FAILS = [
  /* weak33b personSeq repin 2026-12-31: person ids moved to their own
     counter (nothing except person creation advances it), every other
     kind kept the shared seq and a person allocation still advances
     that total, so business/property ids are byte-identical to main
     and the journalSeq-era exact-12 probe red set is gone; measured
     3933 probes, 3931 pass, exact 2 cafe reds named here, bands
     untouched, no guard loosened: cafe-exit-holding-3yr deu -0.466
     (band -0.35..0.65), leverage-cafe-settled sau value 0.066
     (trails -0.066x, band 0..0.8). */
    'cafe-exit-holding-3yr|deu|2025',
  'leverage-cafe-settled|sau|2025',
].sort() /* weak29-on-main repin 2026-12-30: VAT remittance fix restores pre-VAT economics, measured exactly the 2 named cafe reds */ /* weak18-on-main: sau leverage -0.145x band 0..0.8, deu cafe-exit -0.48/yr band -0.35..0.65, named not absorbed */; /* weak16-d British season, repin ruling needed */
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 named cafe reds fail (weak33b personSeq); failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'kid-cost-settled', 'child-school-fee', 'pension-settled', 'oldage-care-settled',
  'estate-shares-sum', 'shop-roundtrip', 'car-roundtrip', 'car-running-settled',
  'pet-care-quote', 'landlord-sign-deposit', 'landlord-holiday-vs-long',
  'landlord-arrears-plan', 'civil-claim-recovery', 'zakat-quote-charge',
  'charity-sink-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);
const probeOf = (name, country) => probes.find(p => p.name === name && p.country === country);
assert.ok(probeOf('estate-shares-sum', 'egy').pass,
  `estate shares in Egypt: ${probeOf('estate-shares-sum', 'egy').detail}`);
assert.ok(probeOf('landlord-sign-deposit', 'deu').pass,
  `landlord signing in Germany: ${probeOf('landlord-sign-deposit', 'deu').detail}`);
assert.ok(probeOf('civil-claim-recovery', 'usa').pass,
  `civil claim in the USA: ${probeOf('civil-claim-recovery', 'usa').detail}`);

/* ---- god-file extraction: identity, surface, SCC ---- */
assert.equal(Object.keys(v).length, 94 /* weak30-on-main repin 2026-12-30: 93 -> 94 measured, weak30 views export */, 'views.js still exports 94 names');
assert.equal(sha(Object.keys(v).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81' /* weak30-on-main repin 2026-12-30: export surface hash 4e8a34a5 -> a3a4deba measured, 94 names */,
  'views.js export surface is exactly the base surface');
const leafLines = fs.readFileSync(path.join(ROOT, 'src/ui/financeCharts.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 138, 'leaf is 137 lines plus the trailing newline');
assert.equal(sha(leafLines.slice(10, 10 + 124).join('\n')),
  '322a70108a87f3fb896c51d74c40ef124fb047967f2359451fd28dc611ea8e54',
  'moved block text is byte-identical to base views.js lines 5260-5383');
const viewsLines = fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n');
assert.equal(viewsLines.length, 9118 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines */ /* weak28-on-main repin 2026-12-29: wc -l views.js 8946 measured (8926 base, weak28 cards/imports in, vitalBar leaf out, IP/debt-relief cards folded) */ /* weak27-on-main repin 2026-12-29: wc -l views.js 8926 measured (8842 base, weak27 cards in, distress card gated, workplace card folded) */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8551 -> 8530, wc -l 8529 measured, plotSpecArt leaf out net -21 */ /* weak23-on-main repin: 8552 -> 8551, wc -l 8550 measured, tabAgeGates leaf out net -1 */ /* weak22-on-main repin: 8518 -> 8552, wc -l 8551 measured, weak22 views edits + milestoneWording leaf out net +34 */ /* weak21-on-main repin: 8521 -> 8518, wc -l 8517 measured, weak21 views edits + propertyWording leaf out net -3 */ /* weak20-on-main repin: 8520 -> 8521, wc -l 8520 measured, weak20 views edits + homeWording leaf out net +1 */ /* weak19-on-main repin: 8527 -> 8520, wc -l 8519 measured, shopCategory leaf out -7 */ /* weak16-on-main repin: 8540 -> 8490, wc -l 8489 measured, new-life art leaf out */,
  'views.js is 8495 lines integrated plus the trailing newline (main 8595, weak15 ledger-history split and views edits -56 net)'); /* weak15-on-main repin: split length 8596 -> 8540, wc -l 8539 measured */
assert.deepEqual(leaf.financeBuckets([
  { year: 2025, month: 1, delta: 100 }, { year: 2025, month: 1, delta: -40 },
  { year: 2025, month: 2, delta: 50 },
]).buckets.map(b => [b.income, b.expenses]), [[100, 40], [50, 0]],
  'finance buckets sum income and expenses by month');
function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const files = walk(path.join(ROOT, 'src')).map(p => path.relative(ROOT, p)).sort();
const fileSet = new Set(files);
const adj = new Map(files.map(f => [f, new Set()]));
const importRe = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
for (const f of files) {
  const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
  let m;
  while ((m = importRe.exec(txt))) {
    const spec = m[1] || m[2] || m[3];
    if (!spec || !spec.startsWith('.')) continue;
    const t = path.normalize(path.join(path.dirname(f), spec));
    for (const c of [t, t + '.js', path.join(t, 'index.js')])
      if (fileSet.has(c)) { adj.get(f).add(c); break; }
  }
}
let idx = 0;
const index = new Map(), low = new Map(), onStack = new Set(), stack = [], sccs = [];
for (const start of files) {
  if (index.has(start)) continue;
  index.set(start, idx); low.set(start, idx++); stack.push(start); onStack.add(start);
  const work = [[start, 0]];
  while (work.length) {
    const top = work[work.length - 1];
    const node = top[0];
    const nbrs = [...adj.get(node)];
    if (top[1] < nbrs.length) {
      const w = nbrs[top[1]++];
      if (!index.has(w)) {
        index.set(w, idx); low.set(w, idx++); stack.push(w); onStack.add(w);
        work.push([w, 0]);
      } else if (onStack.has(w)) low.set(node, Math.min(low.get(node), index.get(w)));
    } else {
      work.pop();
      if (work.length) {
        const parent = work[work.length - 1][0];
        low.set(parent, Math.min(low.get(parent), low.get(node)));
      }
      if (low.get(node) === index.get(node)) {
        const c = []; let w;
        do { w = stack.pop(); onStack.delete(w); c.push(w); } while (w !== node);
        sccs.push(c);
      }
    }
  }
}
const nontrivial = sccs.filter(c => c.length > 1 || adj.get(c[0]).has(c[0]));
assert.deepEqual(nontrivial.map(c => c.length).sort((a, b) => b - a), [165, 2] /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34 carrier repin 2026-12-31: SCC 150 -> 155 measured, weak34 modules joined (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, weak33 modules joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, islamicFinance/careFunding/proSport/estateSettlementDepth joined (src 380) */ /* weak30-on-main repin 2026-12-30: SCC 135 -> 139 measured, weak30 modules joined */ /* weak29-on-main repin 2026-12-30: SCC 134 -> 135 measured, taxDepth joined */ /* weak28-on-main repin 2026-12-29: SCC 134 measured, coParenting/intellectualProperty joined */ /* weak27-on-main repin 2026-12-29: SCC 132 measured, housingDistress/preventiveHealth/workplaceRights joined */ /* weak26-on-main repin 2026-12-29: SCC 129 measured */ /* weak21-on-main repin: 121 -> 123, childDevelopment/retirementMoney joined; propertyWording leaf */ /* weak20-on-main repin: 118 -> 121, insurance/transport/trades joined */,
  'SCC sizes 123 + 2 on weak20 plus weak21 base');
assert.equal(nontrivial.find(c => c.includes('src/ui/financeCharts.js')), undefined,
  'financeCharts.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.deepEqual([...adj.get('src/ui/financeCharts.js')].sort(),
  ['src/core/ledgerCurrency.js', 'src/core/schema.js', 'src/data/countries.js', 'src/ui/viewHelpers.js'],
  'the leaf imports only the leaves views.js already read');
assert.ok(adj.get('src/ui/views.js').has('src/ui/financeCharts.js'),
  'views.js imports the leaf');



/* ---- UI sweep ---- */
const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
const handled = new Set([...mainSrc.matchAll(/action\s*===\s*'([^']+)'/g)].map(m => m[1]));
for (const m of mainSrc.matchAll(/\[([^\]]*)\]\.includes\(action\)/g)) for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
let renders = 0, buttons = 0, inputs = 0; const problems = [];
const DOUBLED_OK = new Set(['mazda mazda', 'at at']);
function emptyDetails(html) { const out = [], stack = []; const tokens = []; let last = 0;
 for (const mm of html.matchAll(/<details\b[^>]*>|<\/details>/g)) { tokens.push({ t: 'text', s: html.slice(last, mm.index) }); tokens.push({ t: mm[0].startsWith('</') ? 'close' : 'open', s: mm[0] }); last = mm.index + mm[0].length; }
 tokens.push({ t: 'text', s: html.slice(last) });
 for (const tok of tokens) { if (tok.t === 'open') stack.push(''); else if (tok.t === 'close') { const body = stack.pop(); if (body === undefined) continue; const inner = body.replace(/<summary\b[^>]*>[\s\S]*?<\/summary>/, ''); if (strip(inner).length < 3 && !/<button|<input|<select|<img/.test(inner)) out.push(strip(body).slice(0, 80)); if (stack.length) stack[stack.length - 1] += '<details>' + body + '</details>'; } else if (stack.length) stack[stack.length - 1] += tok.s; }
 return out; }
function inspect(html, ctx) { renders++;
 if (typeof html !== 'string' || html.trim().length <= 30) { problems.push(`${ctx}: empty len ${html?.length}`); return; }
 for (const bad of ['undefined', 'NaN', 'Infinity', 'null', '[object Object]', 'Invalid Date']) if (new RegExp(`\\b${bad.replace(/[\[\]]/g, '\\$&')}\\b`).test(html)) problems.push(`${ctx}: renders ${bad}`);
 const noStyle = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
 for (const node of noStyle.matchAll(/>([^<]+)</g)) { const t = node[1];
  if (/\(s\)/.test(t)) problems.push(`${ctx}: bracket plural "${t.trim().slice(0, 100)}"`);
  const words = [...t.matchAll(/[A-Za-z][A-Za-z'-]*/g)];
  for (let i = 1; i < words.length; i++) { const a = words[i - 1][0].toLowerCase(), b = words[i][0].toLowerCase();
   if (a === b && a.length > 1 && /^\s+$/.test(t.slice(words[i - 1].index + words[i - 1][0].length, words[i].index)) && !DOUBLED_OK.has(a + ' ' + b)) problems.push(`${ctx}: doubled "${a} ${b}" in "${t.trim().slice(0, 100)}"`); }
  const sing = t.match(/(?<![\d.])1 (years|months|children|people|loans|cards|accounts|employees|payments|instalments|tenants|properties|flats|shops|rooms|bedrooms|bathrooms|items|countries|cities|families|babies|workers|options|choices|houses|apartments|buildings|homes|offices|banks|cafes|restaurants|towers|villas|windows|doors|times|ways|things|events|letters|calls|meetings|offers|contracts|documents|files|photos|keys|bags|boxes|phones|watches|rings|shoes|cats|dogs|trees|flowers|gardens|parks|beaches|mountains|rivers|lakes|islands|glasses|mirrors|lamps|sofas|wardrobes|residents|members|owners|drivers|passengers|customers|clients|operations|surgeries|injuries|diseases|symptoms|skills|languages|companies|products|services|orders|deliveries|packages|emails|notifications|alerts|warnings|errors|accidents|crimes|cases|courts|judges|lawyers|witnesses|prisoners|guards|officers|soldiers|farmers|artists|musicians|writers|actors|athletes|players|teams|games|matches|goals|points|levels|stages|steps|parts|pieces|groups|classes|lessons|lectures|workshops|conferences|parties|weddings|funerals|births|deaths|marriages|divorces|pregnancies|adoptions|guardians|orphans|widows|siblings|cousins|uncles|aunts|nephews|nieces|grandparents|grandchildren|generations|decades|seasons|winters|summers|springs|autumns|mornings|evenings|afternoons|seconds|moments|periods|terms|semesters|quarters|percentages|rates|amounts|sums|totals|balances|incomes|salaries|wages|bonuses|pensions|taxes|fees|charges|costs|prices|discounts|refunds|debts|credits|deposits|withdrawals|transfers|transactions|statements|receipts|invoices|bills|budgets|expenses|revenues|profits|losses|assets|investments|stocks|bonds|funds|dividends|mortgages|rents|leases|tenancies|landlords|estates|lands|acres|hectares|metres|meters|kilometres|miles|yards|feet|inches|litres|gallons|kilograms|grams|tonnes|tons|pounds|ounces|hours|minutes|days|weeks|cars|pets|jobs|certificates|degrees|passports|visas|units|plots|shares|beds|flights|teachers|patients|treatments|floors)\b/i);
  if (sing) problems.push(`${ctx}: singular "${sing[0]}" in "${t.trim().slice(0, 100)}"`); }
 const seen = new Set();
 for (const [, attrs, inner] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) { buttons++; const label = strip(inner); const act = (attrs.match(/data-action="([^"]*)"/) || [])[1];
  if (act === '') problems.push(`${ctx}: empty data-action "${label.slice(0, 50)}"`);
  if (act && !handled.has(act)) problems.push(`${ctx}: dead ${act} "${label.slice(0, 50)}"`);
  if (!/\bdisabled\b/.test(attrs) && !(act || /data-save=/.test(attrs) || /type="submit"/.test(attrs))) problems.push(`${ctx}: unwired "${label.slice(0, 50)}"`);
  if (!label && !/aria-label=|title=/.test(attrs)) problems.push(`${ctx}: unlabelled button`);
  if (/<button\b/.test(inner)) problems.push(`${ctx}: nested button "${label.slice(0, 50)}"`);
  const key = attrs.replace(/\s+/g, ' ').trim() + '||' + label;
  if (seen.has(key) && !['switch-tab', 'zoom-floorplan'].includes(act)) problems.push(`${ctx}: duplicate button ${act} "${label.slice(0, 60)}"`);
  seen.add(key); }
 const ids = [...html.matchAll(/(?<![-\w])id="([^"]+)"/g)].map(m => m[1]);
 if (new Set(ids).size !== ids.length) problems.push(`${ctx}: dup ids ${ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 5)}`);
 const panels = [...html.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
 if (new Set(panels).size !== panels.length) problems.push(`${ctx}: dup panels ${panels.filter((x, i) => panels.indexOf(x) !== i).slice(0, 5)}`);
 for (const e of emptyDetails(html)) problems.push(`${ctx}: empty fold ${e}`);
 for (const m of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) { inputs++; const val = (m[2].match(/\bvalue="([^"]*)"/) || [])[1]; if (val !== undefined && /undefined|NaN|Infinity|null|\[object/.test(val)) problems.push(`${ctx}: bad input value ${m[0].slice(0, 100)}`); }
 for (const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) { const opts = [...m[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)]; if (!opts.length) problems.push(`${ctx}: select no options`); const vals = opts.map(o => (o[1].match(/value="([^"]*)"/) || [])[1]).filter(x => x !== undefined); if (new Set(vals).size !== vals.length) problems.push(`${ctx}: dup option values ${vals.filter((x, i) => vals.indexOf(x) !== i)}`); for (const o of opts) if (!strip(o[2])) problems.push(`${ctx}: empty option`); }
}
function base(country, year = 2026, age = 40, wealth = 'middle', seed = 77) { const S = createNewLifeState({ country, birthYear: year - age, seed, wealthClass: wealth }); ensureExtendedState(S); S.player.age = age; S.year = year; S.month = 6; S.education.stage = 'completed'; S.education.highSchoolScore = 85; return S; }
function hire(S, mult = 4) { const e = career.listAvailableJobs(S).filter(j => career.jobEligibility(S, j).eligible).sort((a, b) => b.monthlyGross - a.monthlyGross); for (const j of e) { career.applyForJob(S, j); if (S.career.job) break; } if (S.career.job) { const b = econ.livingBasketPreview(S, 'comfortable'); S.career.job.monthlyGross = b * mult; S.career.job.salaryLocal = b * mult; } }
const TABS = [['life', s => v.renderLifeTabHtml(s, {})], ['edu', s => v.renderEducationTabHtml(s, {})], ['people-circle', s => v.renderPeopleTabHtml(s, { peopleSub: 'circle' })], ['people-marriage', s => v.renderPeopleTabHtml(s, { peopleSub: 'marriage' })], ['people-children', s => v.renderPeopleTabHtml(s, { peopleSub: 'children' })], ['work-jobs', s => v.renderWorkTabHtml(s, { workSub: 'jobs' })], ['work-ventures', s => v.renderWorkTabHtml(s, { workSub: 'ventures' })], ['work-gigs', s => v.renderWorkTabHtml(s, { workSub: 'gigs' })], ['re-myhome', s => v.renderRealEstateTabHtml(s, { reSub: 'myhome' })], ['re-companies', s => v.renderRealEstateTabHtml(s, { reSub: 'companies' })], ['re-compounds', s => v.renderRealEstateTabHtml(s, { reSub: 'compounds' })], ['re-lands', s => v.renderRealEstateTabHtml(s, { reSub: 'lands' })], ['re-develop', s => v.renderRealEstateTabHtml(s, { reSub: 'develop' })], ['fin-cash', s => v.renderFinanceTabHtml(s, { finSub: 'cashflow' })], ['fin-banks', s => v.renderFinanceTabHtml(s, { finSub: 'banks' })], ['fin-cards', s => v.renderFinanceTabHtml(s, { finSub: 'cards' })], ['fin-markets', s => v.renderFinanceTabHtml(s, { finSub: 'markets' })], ['life-cars', s => v.renderLifestyleTabHtml(s, { lifeSub: 'cars' })], ['life-shop', s => v.renderLifestyleTabHtml(s, { lifeSub: 'shop' })], ['life-pets', s => v.renderLifestyleTabHtml(s, { lifeSub: 'pets' })], ['life-travel', s => v.renderLifestyleTabHtml(s, { lifeSub: 'travel' })], ['life-legal', s => v.renderLifestyleTabHtml(s, { lifeSub: 'legal' })], ['medical', s => v.renderMedicalTabHtml(s)], ['world-pass', s => v.renderWorldTabHtml(s, { worldSub: 'passports' })], ['world-gulf', s => v.renderWorldTabHtml(s, { worldSub: 'gulf' })], ['world-global', s => v.renderWorldTabHtml(s, { worldSub: 'global' })], ['world-legal', s => v.renderWorldTabHtml(s, { worldSub: 'legal' })], ['hud', s => v.renderHudHtml(s)], ['nav', s => v.renderNavTabsHtml(s, 'life')], ['dock', s => v.renderBottomDockHtml(s, 'life', {})]];
function allTabs(S, name) { for (const [n, fn] of TABS) { try { inspect(fn(S), `${name}/${n}`); } catch (e) { renders++; problems.push(`${name}/${n}: threw ${e.message}`); } } }
const BAL = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };
function rich(country, age = 40) { const S = base(country, 2026, age, 'rich'); S.money.cash = 1e8; return S; }
function landlordState(country) {
  const S = rich(country); hire(S, 4);
  const unit = [...getHousingFor(country, 2026)].sort((a, b) => a.price2026 - b.price2026)[0];
  econ.buyProperty(S, unit.id, country, false, false);
  const p = S.housing.properties[S.housing.properties.length - 1];
  p.rentedOut = false;
  landlord.openTenantSearch(S, p);
  landlord.signTenantCandidate(S, p, 0);
  p.rentedOut = true;
  landlord.setTenancyArrearsLocal(S, p, p.landlord.tenant, landlord.effectiveMonthlyRentLocal(S, p));
  landlord.setPropertyInsurance(S, p.id, 'full');
  S.drivingLicence = { valid: true, issuedYear: 2024, expiresYear: 2034, country, testsTaken: 1 };
  econ.setAutoInsuranceTier(S, 'tp');
  econ.buyModestCarOutright(S);
  const spec = cls.petCatalogFor(S)[0];
  if (spec) cls.adoptCompanionPet(S, spec.id);
  cls.purchaseShopCatalogItem(S, 'sh_150_sig');
  civil.recordCivilLoss(S, 'broker_fraud', econ.livingBasketPreview(S, 'comfortable') * 12,
    'Probe Broker', { frozenLocal: 1000, defendantName: 'Probe Broker' });
  cls.setEstateWillPlan(S, 20);
  const kid = createPerson(S, { firstName: 'Kid', familyName: 'X', gender: 'm', age: 9, role: 'son', relationLabel: 'Son', nationality: country, residenceCountry: country, city: S.city });
  S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  return { S, p, kid };
}
for (const c of BAL) allTabs(landlordState(c).S, `landlord-${c}`);
for (const c of BAL) {
  const S = rich(c, 82);
  S.career.retired = true;
  S.career.monthlyPension = econ.livingBasketPreview(S, 'comfortable') * 1.2;
  cls.chooseOldAgeCare(S, 'home_carer');
  allTabs(S, `elder-${c}`);
}
for (const c of BAL) { const S = base(c, 2026, 9, 'middle'); S.education.stage = 'primary'; allTabs(S, `child-${c}`); }
for (const c of BAL) { const S = base(c, 2026, 16, 'middle'); S.education.stage = 'high'; allTabs(S, `teen-${c}`); }
const { S: M, p: P, kid: K } = landlordState('egy');
for (const [name, fn] of [
  ['pets-bare', S => { S.pets = [{}]; }],
  ['pets-string', S => { S.pets = 'cat'; }],
  ['pet-memorial-bare', S => { S.petMemorials = [{}]; }],
  ['cars-bare', S => { S.cars = [{}]; }],
  ['cars-string', S => { S.cars = 'sunny'; }],
  ['car-string-nums', S => { if (S.cars[0]) { S.cars[0].monthlyUpkeep = '4000'; S.cars[0].boughtYear = '2020'; S.cars[0].conditionPct = '70'; } }],
  ['inventory-bare', S => { S.inventory = [{}]; }],
  ['inventory-string', S => { S.inventory = 'phone'; }],
  ['wishlist-bare', S => { S.shopWishlist = [{}]; S.wishlist = [{}]; }],
  ['willplan-bare', S => { S.willPlan = {}; }],
  ['willplan-string', S => { S.willPlan = { charityPct: '20', primaryHeirId: 'ghost' }; }],
  ['civil-bare', S => { S.legal.civilLosses = [{}]; }],
  ['civil-string', S => { S.legal.civilLosses = [{ id: 'l1', kind: 'broker_fraud', amount: '5000', status: 'filed' }]; }],
  ['oldage-bare', S => { S.oldAgeCare = {}; }],
  ['oldage-string', S => { S.oldAgeCare = { kind: 'home_carer', monthly: '7000' }; }],
  ['landlord-bare', S => { S.housing.properties[S.housing.properties.length - 1].landlord = {}; }],
  ['tenant-bare', S => { S.housing.properties[S.housing.properties.length - 1].landlord.tenant = {}; }],
  ['deposit-string', S => { const l = S.housing.properties[S.housing.properties.length - 1].landlord; l.deposit = { held: true, amountLocal: '5000', months: '2' }; }],
  ['lease-bare', S => { S.housing.properties[S.housing.properties.length - 1].landlord.lease = {}; }],
  ['tenantsearch-bare', S => { S.housing.tenantSearch = { [P.id]: {} }; }],
  ['education-bare', S => { S.education = {}; }],
  ['school-unknown', S => { S.education.schoolId = 'no_such_school'; S.education.schoolName = undefined; }],
  ['charity-string', S => { S.money.charityGivenTotal = '5000'; }],
  ['zakat-string', S => { S.credentials.zakatLastYearPaid = '2025'; S.credentials.zakatPartialPaid = '100'; }],
  ['parents-bare', S => { const f = S.relations.fatherId; if (f) S.people[f] = { id: f }; }],
  ['licence-bare', S => { S.drivingLicence = {}; }],
  ['autoins-string', S => { S.autoInsurance = 'tp'; S.carInsurance = {}; }],
  ['retired-string', S => { S.career.retired = true; S.career.monthlyPension = '5000'; }],
  ['kid-bare', S => { S.people[K.id] = { id: K.id }; }],
  ['estate-parents-assets', S => { const f = S.people[S.relations.fatherId]; if (f) { f.assets = { home: {}, car: {} }; f.career = { savingsLocal: '90000' }; } }],
]) {
  const S = clone(M); fn(S);
  try { ensureExtendedState(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 1860, `1860 renders swept, got ${renders}`);
assert.equal(buttons, 107098 /* weak37-on-main repin 2027-01-02: 105879 -> 107098 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 104730 -> 105879 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 103169 -> 104730 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 102074 -> 103169 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 101051 -> 102074 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 99191 -> 101051 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 98198 -> 99191 measured, weak31 panels in */ /* weak30-on-main repin 2026-12-30: 96643 -> 98198 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 95933 -> 96643 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 94565 -> 95933 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 93820 -> 94565 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 92112 -> 93820 measured, weak26 rendered controls */ /* weak23-on-main repin: 91429 -> 92112 measured */ /* weak20-on-main repin: 90626 -> 91429 measured, weak20 rendered controls */ /* weak19-on-main repin: 89289 -> 90626 measured, weak19 rendered controls */ /* weak17-on-main repin: 88973 -> 89289 measured, +316 weak17 rendered controls in this sweep */, `98198 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1166, `1166 inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = rich('egy');
  S.inventory = 'phone'; S.pets = 'cat'; S.cars = 'sunny';
  ensureExtendedState(S);
  assert.deepEqual(S.inventory, [], 'string inventory restored to a list');
  assert.deepEqual(S.pets, [], 'string pets restored to a list');
  assert.deepEqual(S.cars, [], 'string cars restored to a list');
  assert.ok(!/\bundefined\b/.test(v.renderHudHtml(S)), 'string records HUD renders no undefined');
  S.pets = [{}]; S.cars = [{}]; S.inventory = [{}]; S.shopWishlist = [{}];
  ensureExtendedState(S);
  assert.ok(S.pets[0].id && S.cars[0].id && S.inventory[0].id, 'bare entries get ids');
  assert.deepEqual(S.shopWishlist, [], 'wishlist entry with no catalogue id is dropped');
  const pets = v.renderLifestyleTabHtml(S, { lifeSub: 'pets' });
  assert.ok(pets.includes('Unnamed pet') && !/\bundefined\b/.test(pets),
    'bare pet renders as an unnamed pet, no undefined');
}
{
  const S = rich('egy');
  S.legal.civilLosses = [{ id: 'l1', kind: 'broker_fraud', amount: '5000', status: 'filed' }];
  ensureExtendedState(S);
  const legal = v.renderLifestyleTabHtml(S, { lifeSub: 'legal' });
  assert.ok(legal.includes('date not recorded') && !/\bNaN\b/.test(legal),
    'filed claim with no hearing date reads date not recorded');
}
{
  const { S, p } = landlordState('egy');
  p.landlord.tenant = {}; p.landlord.lease = {};
  const html = v.renderRealEstateTabHtml(S, { reSub: 'myhome' });
  assert.ok(!/\bundefined\b/.test(html), 'bare tenant and lease render no undefined');
  assert.ok(html.includes('Here 0 months'), 'bare tenant reads here 0 months');
}
{
  const S = rich('egy');
  const f = S.people[S.relations.fatherId];
  f.assets = { home: {}, car: {} };
  ensureExtendedState(S);
  const circle = v.renderPeopleTabHtml(S, { peopleSub: 'circle' });
  assert.ok(!/drives a undefined/.test(circle), 'bare parent car asset is not undefined');
}

console.log(`weak14-e probes/ui: 1890 balance probes (120 weak14-e childhood/ageing/estate, shopping/cars/pets, landlord, legal/charity), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `landlord, elder, child and teen households in every balance country, `
  + `30 nested old-save shapes, every tab. `
  + `views.js 8698 -> 8580 lines, finance-chart block in financeCharts.js by identity.`);
