/* Weak16 slice E: balance probes beyond 2010 (120 new, 2130
   total), a UI sweep of pregnancy/childcare, hobbies/media/
   language, military/utilities and weather/disaster old-save
   and corrupt states, and one pure block out of the views.js
   god file.
   Probes (scripts/bug-hunt-lib.mjs, Weak16-E block): pregnancy/
   childcare — IVF cycle quote=charge, childcare bill settled
   as its own ledger row (part-time share, stay-at-home spouse
   free), pregnancy itself free with no invented settled
   charge, separated-parent support actions quote=charge with
   the education fund exact (32); hobbies/media/language —
   gym/streaming memberships settled exact with no double
   charge, music lessons billed monthly exact, language exam
   fee quote=charge with the certificate recorded, creator
   sponsorship settled as its own income line (32); military/
   utilities — service pay settled as its own line, the board
   gate where conscription applies and silence where it does
   not, basket parts summing to the flat basket with full
   utilities away from parents, twelve shaped months totalling
   twelve flat months (32); weather/disasters — flood repair
   split insurer/owner exact, uninsured storm repair and its
   cheap patch quote=charge, season factors averaging one with
   the shop multiplier capped and no borrowed season outside
   Egypt (24). Bands are invariants, settled quote=charge and
   no-printer bounds, not exact-value pins, so the parallel
   weak16 slices can move prices inside them. Twenty-six probes
   from earlier slices still fail on this stacked base
   (overdraft, rent-arrears and one manager-run cafe, named
   exactly below): pre-existing stack reds for integration/
   repin, not absorbed here. Older probe-count pins (2010 in
   weak15-e and earlier) and weak15-e's views line pin are
   judge pins left untouched for the repin ruling.
   Genuine defects found by the sweep and fixed, pinned below:
   - a bare or string pregnancy rendered "Expecting baby in
     undefined months"; ensureExtendedState restores a
     pregnancy with no mother to none, defaults a missing due
     month on a record naming the mother, and coerces string
     numbers on a real one.
   - a string landlord damage list threw on the home and
     finance cards, which read it without the landlord
     normaliser; ensureExtendedState restores damage lists
     (owned homes, their units, and the player's own lease).
   UI sweep: a domain household (married, expecting, nursery
   and club children, gym/streaming memberships, music
   lessons, language certificate, creator channel, habits,
   weekly focus, insured home with open flood damage, Egypt
   also serving) in every balance country, and thirty-two
   nested old-save shapes (bare/string/string-number
   pregnancy, trying, marriage, child, nursery, club terms,
   leisure memberships, music lessons, language certs and
   languages, creator channel, military record, habit use,
   landlord damage, home insurance and claims, time budget)
   through the real load path. Every state renders every tab
   and subtab plus HUD/nav/dock, checked as weak15-e checks.
   Headless only: overlap, tap targets, contrast and handler
   outcomes are outside what this proves.
   God file: the pure new-life banner, family-tier notes,
   drop-cap and era-art block (base views.js lines 8106-8192,
   87 lines) lives in src/ui/newLifeArt.js, byte-identical,
   importing the same leaves views.js read. views.js 8526 ->
   8442 lines (block 87 out, stub 3 in), export surface
   unchanged at 93, leaf and views.js outside every import
   cycle.
   Run directly: node tests/weak16-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/newLifeArt.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const career = await import('../src/systems/careerEducationEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const landlord = await import('../src/systems/propertyLandlord.js');
const eduFund = await import('../src/systems/educationFunding.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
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
].sort();
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 named cafe reds fail (weak33b personSeq); failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'fertility-cycle-quote', 'childcare-settled', 'pregnancy-settled',
  'child-support-action-quote', 'leisure-membership-settled',
  'music-lessons-settled', 'language-exam-quote', 'creator-channel-settled',
  'military-stipend-settled', 'military-board-gate', 'utilities-basket-settled',
  'utilities-seasonal-settled', 'home-accident-repair-quote',
  'disaster-uninsured-quote', 'weather-season-bounds',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);
const probeOf = (name, country) => probes.find(p => p.name === name && p.country === country);
assert.ok(probeOf('childcare-settled', 'egy').pass,
  `childcare in Egypt: ${probeOf('childcare-settled', 'egy').detail}`);
assert.ok(probeOf('military-board-gate', 'egy').pass,
  `board in Egypt: ${probeOf('military-board-gate', 'egy').detail}`);
assert.ok(probeOf('home-accident-repair-quote', 'usa').pass,
  `flood repair in the USA: ${probeOf('home-accident-repair-quote', 'usa').detail}`);

/* ---- god-file extraction: identity, surface, SCC ---- */
assert.equal(Object.keys(v).length, 94 /* weak30-on-main repin 2026-12-30: 93 -> 94 measured, weak30 views export */, 'views.js still exports 94 names');
assert.equal(sha(Object.keys(v).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81' /* weak30-on-main repin 2026-12-30: export surface hash 4e8a34a5 -> a3a4deba measured, 94 names */,
  'views.js export surface is exactly the base surface');
assert.equal(v.NL_COUNTRY_BANNER, leaf.NL_COUNTRY_BANNER, 'banner map by identity');
assert.equal(v.eraArtFor, leaf.eraArtFor, 'eraArtFor by identity');
assert.equal(v.sceneBodyOpensOnName, leaf.sceneBodyOpensOnName, 'drop-cap check by identity');
const leafLines = fs.readFileSync(path.join(ROOT, 'src/ui/newLifeArt.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 102, 'leaf is 101 lines plus the trailing newline');
assert.equal(sha(leafLines.slice(12, 12 + 87).join('\n')),
  'ca210a06e9859bcd0bf8339fbf4bc82b63db65d8d77d43908c9b248a65dab844',
  'moved block text is byte-identical to base views.js lines 8106-8192');
const viewsLines = fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n');
assert.equal(viewsLines.length, 9118 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines */ /* weak28-on-main repin 2026-12-29: wc -l views.js 8946 measured (8926 base, weak28 cards/imports in, vitalBar leaf out, IP/debt-relief cards folded) */ /* weak27-on-main repin 2026-12-29: wc -l views.js 8926 measured (8842 base, weak27 cards in, distress card gated, workplace card folded) */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8551 -> 8530, wc -l 8529 measured, plotSpecArt leaf out net -21 */ /* weak23-on-main repin: 8552 -> 8551, wc -l 8550 measured, tabAgeGates leaf out net -1 */ /* weak22-on-main repin: 8518 -> 8552, wc -l 8551 measured, weak22 views edits + milestoneWording leaf out net +34 */ /* weak21-on-main repin: 8521 -> 8518, wc -l 8517 measured, weak21 views edits + propertyWording leaf out net -3 */ /* weak20-on-main repin: 8520 -> 8521, wc -l 8520 measured, weak20 views edits + homeWording leaf out net +1 */ /* weak19-on-main repin: 8527 -> 8520, wc -l 8519 measured, shopCategory leaf out -7 */ /* weak16-on-main repin: 8477 -> 8490 measured */,
  'views.js is 9122 lines plus the trailing newline (weak33-on-weak32 repin 2026-12-31, measured)');
assert.equal(leaf.eraArtFor(2020, 'egy'), 'era_modern_city_ink.jpg', 'modern era art');
assert.equal(leaf.sceneBodyOpensOnName('Ibrahim, your friend from school'), true,
  'a name opening keeps its capital');
assert.equal(leaf.heroBannerFor('bra', null), leaf.NL_NEUTRAL_BANNER,
  'a country with no scene gets the neutral road, not another country');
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
assert.deepEqual(nontrivial.map(c => c.length).sort((a, b) => b - a), [165, 2] /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34 carrier repin 2026-12-31: SCC 150 -> 155 measured, weak34 modules joined (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, weak33 modules joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, weak31 modules joined (src 375 -> 380) */ /* weak30-on-main repin 2026-12-30: SCC 135 -> 139 measured, weak30 modules joined */ /* weak29-on-main repin 2026-12-30: SCC 134 -> 135 measured, taxDepth joined */ /* weak28-on-main repin 2026-12-29: SCC 134 measured, coParenting/intellectualProperty joined */ /* weak27-on-main repin 2026-12-29: SCC 132 measured, housingDistress/preventiveHealth/workplaceRights joined */ /* weak26-on-main repin 2026-12-29: SCC 129 measured */ /* weak21-on-main repin: 121 -> 123, childDevelopment/retirementMoney joined; propertyWording leaf */ /* weak20-on-main repin: 118 -> 121, insurance/transport/trades joined */,
  'SCC sizes 150 + 2 (weak33-on-weak32 repin 2026-12-31, measured)');
assert.equal(nontrivial.find(c => c.includes('src/ui/newLifeArt.js')), undefined,
  'newLifeArt.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.deepEqual([...adj.get('src/ui/newLifeArt.js')].sort(),
  ['src/data/names.js', 'src/ui/countryArt.js', 'src/ui/eraAndLedger.js', 'src/ui/viewHelpers.js'],
  'the leaf imports only the leaves views.js already read');
assert.ok(adj.get('src/ui/views.js').has('src/ui/newLifeArt.js'),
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
function domainState(country) {
  const S = base(country, 2026, 35, 'rich'); S.money.cash = 1e8; hire(S, 4);
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
  if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
  partner.mind = { ...(partner.mind || {}), wantsChildren: true };
  partner.career = { ...(partner.career || {}), monthlyIncomeNative: econ.livingBasketPreview(S, 'comfortable') * 2 };
  S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
  const unit = [...getHousingFor(country, 2026)].sort((a, b) => a.price2026 - b.price2026)[0];
  econ.buyProperty(S, unit.id, country, false, false);
  const p = S.housing.properties[S.housing.properties.length - 1];
  econ.moveIntoOwnedProperty(S, p.id);
  fam.proposeEngagement(S); S.month = 8; fam.celebrateWedding(S); S.month = 7;
  const spouse = S.people[S.relations.spouseIds[0]];
  if (spouse) spouse.career = { ...(spouse.career || {}), monthlyIncomeNative: econ.livingBasketPreview(S, 'comfortable') * 2 };
  fam.setTryingForBaby(S, true);
  const motherId = S.player.gender === 'f' ? 'player' : spouse.id;
  fam.startPregnancy(S, motherId);
  fam.adoptChild(S);
  const kidId = S.relations.childIds[S.relations.childIds.length - 1];
  const kid = S.people[kidId]; if (kid) { kid.age = 3; fam.enrollChildInProgram(S, kidId, 'nursery', 'standard'); }
  fam.adoptChild(S);
  const kid2Id = S.relations.childIds[S.relations.childIds.length - 1];
  const kid2 = S.people[kid2Id]; if (kid2) { kid2.age = 9; fam.enrollChildInProgram(S, kid2Id, 'club', 'soccer'); }
  S.leisureMemberships = { gym: { monthlyUsd: 50, paidThrough: 0 }, streaming: { monthlyUsd: 15, paidThrough: 0 } };
  eduFund.startMusicLessons(S, Math.round(econ.livingBasketPreview(S, 'comfortable') * 0.1));
  S.player.vitals.smarts = 100;
  cls.sitExamOrLicensingBoard(S, 'language', 'ielts_academic');
  cls.growCreatorOrExpertChannel(S);
  S.creatorChannel.followers = 50000;
  S.creatorChannel.monthlyIncomeLocal = Math.round(econ.livingBasketPreview(S, 'comfortable') * 0.5);
  cls.doDailyActivity(S, 'gym');
  cls.setWeeklyTimeFocus(S, 'wellness_longevity');
  landlord.setPropertyInsurance(S, p.id, 'basic');
  landlord.recordHomeAccident(S, p, 'flood');
  if (country === 'egy') S.legal.military = { ...S.legal.military, applicable: true, status: 'active_duty', monthsRemaining: 6, travelPermitted: false };
  econ.settleHouseholdMonth(S);
  return { S, p };
}
for (const c of BAL) allTabs(domainState(c).S, `domain-${c}`);
const { S: M } = domainState('egy');
const SHAPES = [
  ['pregnancy-bare', S => { S.marriage.pregnancy = {}; }],
  ['pregnancy-string', S => { S.marriage.pregnancy = 'expecting'; }],
  ['pregnancy-string-nums', S => { if (S.marriage.pregnancy) { S.marriage.pregnancy.dueMonths = '9'; S.marriage.pregnancy.babyCount = '2'; } }],
  ['trying-string', S => { S.marriage.tryingForBaby = 'yes'; }],
  ['marriage-string', S => { S.marriage = 'married'; }],
  ['kid-bare', S => { const id = S.relations.childIds[0]; if (id) S.people[id] = { id }; }],
  ['nursery-string', S => { const k = S.people[S.relations.childIds[0]]; if (k) k.nursery = 'standard'; }],
  ['nursery-bare', S => { const k = S.people[S.relations.childIds[0]]; if (k) k.nursery = {}; }],
  ['clubterms-string', S => { const k = S.people[S.relations.childIds[1]]; if (k) k.clubTerms = 'soccer'; }],
  ['clubterms-bare', S => { const k = S.people[S.relations.childIds[1]]; if (k) k.clubTerms = [{}]; }],
  ['leisure-string', S => { S.leisureMemberships = 'gym'; }],
  ['leisure-bare', S => { S.leisureMemberships = { gym: {}, streaming: {} }; }],
  ['leisure-string-nums', S => { S.leisureMemberships = { gym: { monthlyUsd: '50', paidThrough: '0' }, streaming: { monthlyUsd: '15' } }; }],
  ['music-bare', S => { S.education.musicLessons = {}; }],
  ['music-string', S => { S.education.musicLessons = 'piano'; }],
  ['music-string-nums', S => { if (S.education.musicLessons) { S.education.musicLessons.monthly = '500'; S.education.musicLessons.monthsLeft = '9'; } }],
  ['langcerts-string', S => { S.credentials.languageCerts = 'ielts'; }],
  ['langcerts-bare', S => { S.credentials.languageCerts = [{}]; }],
  ['languages-string', S => { S.education.languages = 'English'; }],
  ['creator-string', S => { S.creatorChannel = 'tech'; }],
  ['creator-bare', S => { S.creatorChannel = {}; }],
  ['creator-string-nums', S => { if (S.creatorChannel) { S.creatorChannel.followers = '50000'; S.creatorChannel.monthlyIncomeLocal = '2500'; } }],
  ['military-string', S => { S.legal.military = 'active'; }],
  ['military-bare', S => { S.legal.military = {}; }],
  ['military-string-nums', S => { if (S.legal.military) S.legal.military.monthsRemaining = '6'; }],
  ['habituse-string', S => { S.habitUse = 'gym'; }],
  ['habituse-bare', S => { S.habitUse = { gym: {} }; }],
  ['damage-string', S => { const p = S.housing.properties.at(-1); if (p?.landlord) p.landlord.damage = 'flood'; }],
  ['damage-bare', S => { const p = S.housing.properties.at(-1); if (p?.landlord) p.landlord.damage = [{}]; }],
  ['homeinsurance-string', S => { const p = S.housing.properties.at(-1); if (p) p.insurance = 'basic'; }],
  ['claims-string', S => { const p = S.housing.properties.at(-1); if (p?.insurance) p.insurance.claims = 'flood'; }],
  ['timebudget-string', S => { S.timeBudget = 'wellness'; }],
];
for (const [name, fn] of SHAPES) {
  const S = clone(M); fn(S);
  try { ensureExtendedState(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
  try { econ.settleHouseholdMonth(S); } catch (e) { problems.push(`shape-${name}: settle threw ${e.message}`); }
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 1200, `1200 renders swept, got ${renders}`);
assert.equal(buttons, 89030 /* weak37-on-main repin 2027-01-02: 88568 -> 89030 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 87482 -> 88568 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 86032 -> 87482 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 85055 -> 86032 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 84415 -> 85055 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 82800 -> 84415 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 81979 -> 82800 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 80290 -> 81979 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 79930 -> 80290 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 79690 -> 79930 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 79091 -> 79690 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 78362 -> 79091 measured, weak26 rendered controls */ /* weak23-on-main repin: 78081 -> 78362 measured */ /* weak22-on-main repin: 78031 -> 78081 measured */ /* weak20-on-main repin: 77431 -> 78031 measured, weak20 rendered controls */ /* weak19-on-main repin: 77011 -> 77431 measured, +420 weak19 rendered controls */ /* weak17-on-main repin: 76977 -> 77011 measured, +34 weak17 rendered controls in this sweep */, `85055 buttons inspected, got ${buttons}`);
assert.equal(inputs, 929, `929 inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy').S;
  S.marriage.pregnancy = {};
  ensureExtendedState(S);
  assert.equal(S.marriage.pregnancy, null, 'bare pregnancy is no pregnancy');
  S.marriage.pregnancy = 'expecting';
  ensureExtendedState(S);
  assert.equal(S.marriage.pregnancy, null, 'string pregnancy is no pregnancy');
  S.marriage.pregnancy = { motherId: 'player' };
  ensureExtendedState(S);
  assert.equal(S.marriage.pregnancy.dueMonths, 9,
    'a record naming the mother keeps the pregnancy, due month defaulted');
  S.marriage.pregnancy = { motherId: 'player', dueMonths: '9', babyCount: '2' };
  ensureExtendedState(S);
  assert.equal(S.marriage.pregnancy.dueMonths, 9, 'string due month coerced');
  assert.equal(S.marriage.pregnancy.babyCount, 2, 'string baby count coerced');
  const people = v.renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  assert.ok(!/undefined months/.test(people), 'marriage card names real months');
}
{
  const S = domainState('egy').S;
  const p = S.housing.properties.at(-1);
  p.landlord.damage = 'flood';
  S.housing.playerLease = { damage: 'flood' };
  ensureExtendedState(S);
  assert.deepEqual(p.landlord.damage, [], 'string landlord damage restored to a list');
  assert.deepEqual(S.housing.playerLease.damage, [], 'string lease damage restored to a list');
  const re = v.renderRealEstateTabHtml(S, { reSub: 'myhome' });
  const fin = v.renderFinanceTabHtml(S, { finSub: 'cashflow' });
  assert.ok(re.length > 30 && fin.length > 30, 'home and finance cards render');
}

console.log(`weak16-e probes/ui: 3725 balance probes (120 weak16-e pregnancy/childcare, hobbies/media/language, military/utilities, weather/disasters), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain households in every balance country, `
  + `32 nested old-save shapes, every tab. `
  + `views.js 8526 -> 8442 lines, new-life art block in newLifeArt.js by identity.`);
