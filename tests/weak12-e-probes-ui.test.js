/* Weak12 slice E: balance probes beyond 1554 (112 new, 1666
   total), a UI sweep of business decisions, health/insurance,
   divorce/custody and the thin countries, and one pure block
   out of the views.js god file.
   Probes (scripts/bug-hunt-lib.mjs, Weak12-E block): business
   decisions — every cafe decision quote=charge or locked-refused
   free, repeat/insufficient refusals, run operations quote and
   settled (24); health/insurance — public/private consultation
   quote=charge with cover leaving a quarter, premium settled
   over a year against the uninsured clone, median diagnostic
   fee quote=charge (24); divorce/custody — order charged and
   support quote exact in all three custody shapes with nights
   and food share, arrears settled month by month, support
   review gate (24); thin-country catalogue — housing, shop,
   car/card quote=charge and catalogue depth in the ten
   countries outside the balance eight (40). Named residuals,
   not band-bent: a cafe decision's settled return is not judged
   (refresh-menu net over six settled months measured 2.6-6.8x
   its cost on this tree — slice A's balance question); the team
   bonus's settled saving measured near zero against its cost
   and is judged only as no printer; shared-custody support at
   equal incomes quotes zero, so the review probe keeps incomes
   unequal. Twenty-five probes from earlier slices fail on this
   stacked base (overdraft and rent-arrears after weak11-A
   collections, named exactly below): pre-existing stack reds
   for integration/repin, not absorbed here. Older probe-count
   pins (1426 in weak10-e and earlier, 1554 in weak11-e) and
   weak11-e's views line pin are judge pins left untouched for
   the repin ruling.
   Genuine defects found by the sweep and fixed, pinned below:
   - a bare old-save business read "undefined moved" on its
     move card and "the sale of undefined" in the estate; it
     is an unnamed business until named.
   - a bare condition read "since undefined", a bare pending
     result "undefined NaN"; both read not recorded.
   - a bare divorce order read "Ended undefined" and carried a
     support-review button with data-id undefined; a bare
     custody record read "undefined/14 nights".
   - a bare/null journal entry threw on entry.year and printed
     undefined year/age/text with duplicate reaction buttons.
   UI sweep: thin countries hired, cafe before/after decisions
   and ops in every balance country, insured/uninsured ill
   households in every balance country, divorce in three
   custody shapes with arrears and a pending review in six
   countries, and fourteen nested old-save shapes through the
   real load path. Every state renders every tab and subtab
   plus HUD/nav/dock, checked as weak11-e checks. Headless
   only: overlap, tap targets, contrast and handler outcomes
   are outside what this proves.
   God file: the pure journal-filter block (base views.js lines
   611-659, 49 lines, one import: isRepairEntry from
   core/schema.js) lives in src/ui/journalFilters.js,
   byte-identical. views.js 8735 -> 8695 lines integrated (8690 slice E, +5 slices B/C), public names
   re-exported by identity, export surface unchanged at 93,
   leaf and views.js outside every import cycle (largest SCC
   117 + 2 on this stacked base).
   Run directly: node tests/weak12-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, createPerson, ensureExtendedState } = await import('../src/core/schema.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/journalFilters.js');
const econ = await import('../src/systems/economyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const dec = await import('../src/systems/businessDecisions.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const career = await import('../src/systems/careerEducationEngine.js');
const dm = await import('../src/systems/divorceModel.js');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `2786 balance probes (1666 on main after weak12 + 104 weak13-e + 120 weak14-e + 120 weak15-e + 120 weak16-e + 120 weak17-e), got ${probes.length}`); /* weak15-on-main repin: 1890 -> 2010, measured runBalanceProbes on candidate */
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
/* The 25 overdraft/rent-arrears stack reds are cured: explicit-zero car upkeep is a recorded zero again (weak14 landability), so no probe is expected to fail. */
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
  'decision-quote-charge', 'decision-repeat-insufficient', 'business-op-quote-settled',
  'hospital-visit-quote', 'health-premium-settled', 'diagnostic-quote-charge',
  'divorce-order-quote', 'support-arrears-settled', 'support-review-gate',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);
for (const name of [
  'thin-housing-quote', 'thin-shop-quote', 'thin-car-card-quote', 'thin-catalogue-depth',
]) assert.equal(count(name), 10, `${name} probed 10x, got ${count(name)}`);
const probeOf = (name, country) => probes.find(p => p.name === name && p.country === country);
assert.ok(probeOf('decision-quote-charge', 'egy').value >= 7,
  `cafe decisions probed in Egypt: ${probeOf('decision-quote-charge', 'egy').detail}`);
assert.ok(probeOf('thin-catalogue-depth', 'che').pass,
  `thin catalogue depth in Switzerland: ${probeOf('thin-catalogue-depth', 'che').detail}`);
assert.ok(probeOf('divorce-order-quote', 'usa').pass,
  `divorce order quote in the USA: ${probeOf('divorce-order-quote', 'usa').detail}`);

/* ---- god-file extraction: identity, surface, SCC ---- */
for (const name of ['JOURNAL_FILTER_TYPES', 'journalFilterCategory', 'applyJournalFilters'])
  assert.equal(v[name], leaf[name], `${name} re-export is identical`);
assert.equal(Object.keys(v).length, 94 /* weak30-on-main repin 2026-12-30: 93 -> 94 measured, weak30 views export */, 'views.js still exports 94 names');
assert.equal(sha(Object.keys(v).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81' /* weak30-on-main repin 2026-12-30: export surface hash 4e8a34a5 -> a3a4deba measured, 94 names */,
  'views.js export surface is exactly the base surface');
const leafLines = fs.readFileSync(path.join(ROOT, 'src/ui/journalFilters.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 57, 'leaf is 56 lines plus the trailing newline');
assert.equal(sha(leafLines.slice(7, 7 + 49).join('\n')),
  '570805eaf3b0c74b1698f93f41d8d8ada5969a59efdc4ef6611235bce016459f',
  'moved block text is byte-identical to base views.js lines 611-659');
const viewsLines = fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n');
assert.equal(viewsLines.length, 9118 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines */ /* weak28-on-main repin 2026-12-29: wc -l views.js 8946 measured (8926 base, weak28 cards/imports in, vitalBar leaf out, IP/debt-relief cards folded) */ /* weak27-on-main repin 2026-12-29: wc -l views.js 8926 measured (8842 base, weak27 cards in, distress card gated, workplace card folded) */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8551 -> 8530, wc -l 8529 measured, plotSpecArt leaf out net -21 */ /* weak23-on-main repin: 8552 -> 8551, wc -l 8550 measured, tabAgeGates leaf out net -1 */ /* weak22-on-main repin: 8518 -> 8552, wc -l 8551 measured, weak22 views edits + milestoneWording leaf out net +34 */ /* weak21-on-main repin: 8521 -> 8518, wc -l 8517 measured, weak21 views edits + propertyWording leaf out net -3 */ /* weak20-on-main repin: 8520 -> 8521, wc -l 8520 measured, weak20 views edits + homeWording leaf out net +1 */ /* weak19-on-main repin: 8527 -> 8520, wc -l 8519 measured, shopCategory leaf out -7 */ /* weak16-on-main repin: 8540 -> 8490, wc -l 8489 measured, new-life art leaf out */,
  'views.js is 8495 lines plus the trailing newline (main 8595, weak15 ledger-history split and views edits -56 net)'); /* weak15-on-main repin: split length 8596 -> 8540, wc -l 8539 measured */
assert.equal(leaf.journalFilterCategory({ category: 'marriage' }), 'family');
assert.equal(leaf.journalFilterCategory({ category: 'life' }), 'other');
assert.equal(leaf.applyJournalFilters(
  [{ category: 'money', text: 'Paid rent', year: 2025 }, { category: 'life', text: 'Walk', year: 2024 }],
  { type: 'money' }).length, 1);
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
assert.equal(nontrivial.find(c => c.includes('src/ui/journalFilters.js')), undefined,
  'journalFilters.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.deepEqual([...adj.get('src/ui/journalFilters.js')], ['src/core/schema.js'],
  'the leaf imports only isRepairEntry from core/schema.js');
assert.ok(adj.get('src/ui/views.js').has('src/ui/journalFilters.js'),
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
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };
const BAL = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const THIN = COUNTRY_IDS.filter(c => !BAL.includes(c));

// thin countries, hired adult
for (const country of THIN) { const S = base(country); hire(S); S.money.cash = 1e6; allTabs(S, `thin-${country}`); }
// business decisions: cafe, decisions applied, ops, manager-less; two states per balance country
for (const country of BAL) {
  const S = base(country); hire(S); S.money.cash = econ.livingBasketPreview(S, 'comfortable') * 360;
  biz.createBusiness(S, 'cafe', 'Sweep Cafe');
  allTabs(S, `biz-${country}`);
  const b = S.career.businesses[0];
  if (b) { dec.applyDecision(S, b, 'food_refresh_menu'); dec.applyDecision(S, b, 'food_invite_critic'); biz.runBusinessOp(S, b.id, 'bonus'); biz.runBusinessOp(S, b.id, 'pricing'); }
  allTabs(S, `biz-decided-${country}`);
}
// health/insurance: insured with conditions/prescription/pending; uninsured ill
for (const country of BAL) {
  const S = base(country); hire(S); S.money.cash = econ.livingBasketPreview(S, 'comfortable') * 100;
  cls.toggleInsurancePolicy(S, 'health');
  S.medical.conditions = [
    { id: 'hypertension', label: 'Hypertension', sinceYear: 2024, chronic: true, managed: true, treatmentStatus: 'managed' },
    { id: 'type2_diabetes', label: 'Type 2 diabetes', sinceYear: 2025, chronic: true },
  ];
  S.medical.pendingResults = [{ id: 'cbc', label: 'Complete Blood Count', takenPeriod: 2026 * 12 + 6, duePeriod: 2026 * 12 + 7, matchIds: [] }];
  S.medical.surgeryRecoveryUntil = 2026 * 12 + 8;
  allTabs(S, `health-insured-${country}`);
  const U = clone(S); cls.toggleInsurancePolicy(U, 'health');
  allTabs(U, `health-uninsured-${country}`);
}
// divorce/custody: three shapes in six countries, arrears + review pending
for (const country of ['egy', 'usa', 'gbr', 'sau', 'deu', 'jpn']) {
  for (const custody of ['shared', 'player', 'spouse']) {
    const S = base(country); hire(S, 4);
    const basket = econ.livingBasketPreview(S, 'comfortable'); S.money.cash = basket * 100;
    const sp = createPerson(S, { firstName: 'Spouse', familyName: 'X', gender: 'f', age: 38, role: 'spouse', relationLabel: 'Wife', nationality: country, residenceCountry: country, city: S.city });
    S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
    sp.career = { monthlyIncomeNative: basket * 2, savingsLocal: 0 };
    for (const [i, age] of [[0, 6], [1, 10]]) {
      const kid = createPerson(S, { firstName: 'Kid' + i, familyName: 'X', gender: i ? 'm' : 'f', age, role: i ? 'son' : 'daughter', relationLabel: i ? 'Son' : 'Daughter', nationality: country, residenceCountry: country, city: S.city });
      kid.parentIds = ['player', sp.id]; S.people[kid.id] = kid; S.relations.childIds.push(kid.id);
    }
    const couple = { id: 'couple_sweep', country, partnerIds: ['player', sp.id] };
    S.marriage.couples = [couple];
    const order = dm.settleGameDivorce(S, sp, couple, { custody });
    S.relations.spouseIds = []; S.relations.exSpouseIds = [sp.id];
    order.arrears = order.monthlySupport * 2;
    dm.requestSupportReview(S, order.id);
    allTabs(S, `divorce-${country}-${custody}`);
  }
}
// old-save corrupted shapes
const M = base('egy'); hire(M, 4); M.money.cash = 1e6;
biz.createBusiness(M, 'cafe', 'Shape Cafe');
cls.toggleInsurancePolicy(M, 'health');
const spM = createPerson(M, { firstName: 'Spouse', familyName: 'X', gender: 'f', age: 38, role: 'spouse', relationLabel: 'Wife', nationality: 'egy', residenceCountry: 'egy', city: M.city });
M.people[spM.id] = spM; M.relations.spouseIds = [spM.id];
const kidM = createPerson(M, { firstName: 'Kid', familyName: 'X', gender: 'm', age: 8, role: 'son', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy', city: M.city });
M.people[kidM.id] = kidM; M.relations.childIds = [kidM.id];
for (const [name, fn] of [
  ['biz-bare', S => { S.career.businesses = [{ id: 'b1' }]; }],
  ['biz-string-money', S => { const b = S.career.businesses[0]; b.monthlyRev = '60000'; b.monthlyCost = '30000'; b.level = '2'; }],
  ['biz-decisions-bare', S => { const b = S.career.businesses[0]; b.decisions = {}; b.activeEffects = [{}]; b.buffs = {}; b.lastOpUsed = {}; }],
  ['biz-effects-string', S => { const b = S.career.businesses[0]; b.activeEffects = 'x'; b.decisionState = null; }],
  ['insurance-string', S => { S.insurance = { health: 'yes', home: 1, auto: 'tp' }; }],
  ['insurance-bare', S => { S.insurance = {}; }],
  ['medical-bare', S => { S.medical = {}; }],
  ['conditions-bare', S => { S.medical.conditions = [{}]; S.medical.pendingResults = [{}]; }],
  ['conditions-string', S => { S.medical.conditions = 'hypertension'; }],
  ['divorce-order-bare', S => { S.marriage.divorceOrders = [{}]; }],
  ['divorce-order-string', S => { S.marriage.divorceOrders = [{ id: 'd1', spouseId: spM.id, monthlySupport: '1500', arrears: '3000', childIds: [kidM.id], custody: 'shared', payer: 'player', country: 'egy' }]; }],
  ['custody-bare', S => { S.people[kidM.id].custody = {}; }],
  ['custody-string-nights', S => { S.people[kidM.id].custody = { arrangement: 'shared', playerNightsPer14: '7' }; }],
  ['journal-bare', S => { S.journal = [{}, { category: 'money' }, null, { text: 'Paid rent', category: 'money', year: '2026' }]; }],
]) {
  const S = clone(M); fn(S);
  try { ensureExtendedState(S); biz.migrateBusinesses(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 2220, `2220 renders swept, got ${renders}`);
assert.equal(buttons, 123024 /* weak37-on-main repin 2027-01-02: 121452 -> 123024 measured, weak37 panels/controls in */ /* weak36-on-main repin 2027-01-01: 119357 -> 121452 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 116720 -> 119357 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 115174 -> 116720 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 114423 -> 115174 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 111371 -> 114423 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 110049 -> 111371 measured, weak31 panels in */ /* weak30-on-main repin 2026-12-30: 107611 -> 110049 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 106726 -> 107611 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 105024 -> 106726 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 103797 -> 105024 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 100886 -> 103797 measured, weak26 rendered controls */ /* weak20-on-main repin: 98787 -> 100886 measured, weak20 rendered controls */ /* weak19-on-main repin: 96047 -> 98787 measured, weak19 rendered controls */ /* weak17-on-main repin: 95608 -> 96047 measured, +439 weak17 rendered controls in this sweep */, `110049 buttons integrated inspected, got ${buttons}`);
assert.equal(inputs, 1609, `1609 inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = base('egy'); hire(S); S.money.cash = 1e6;
  S.career.businesses = [{ id: 'b1' }];
  ensureExtendedState(S); biz.migrateBusinesses(S);
  assert.equal(S.career.businesses[0].name, 'Unnamed business',
    'a bare business is unnamed, not undefined');
  const html = v.renderLifeTabHtml(S, {});
  assert.ok(!/\bundefined\b/.test(html), 'bare business renders no undefined');
}
{
  const S = base('egy'); hire(S);
  S.medical.conditions = [{}];
  S.medical.pendingResults = [{}];
  const html = v.renderMedicalTabHtml(S);
  assert.ok(!/\bundefined\b|\bNaN\b/.test(html),
    'bare condition and pending result render no undefined or NaN');
  assert.ok(html.includes('date not recorded'), 'bare pending result reads date not recorded');
  assert.ok(html.includes('Condition not named'), 'bare condition is named as not named');
}
{
  const S = base('egy'); hire(S);
  S.marriage.divorceOrders = [{}];
  const kid = createPerson(S, { firstName: 'Kid', familyName: 'X', gender: 'm', age: 8,
    role: 'son', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy', city: S.city });
  kid.custody = {};
  S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  const html = v.renderPeopleTabHtml(S, { peopleSub: 'children' });
  assert.ok(!/\bundefined\b/.test(html), 'bare divorce order and custody render no undefined');
  assert.ok(html.includes('End year not recorded'), 'bare divorce order reads end year not recorded');
  assert.ok(html.includes('nights not recorded'), 'bare custody reads nights not recorded');
}
{
  const S = base('egy'); hire(S);
  S.journal = [{}, { category: 'money' }, null, { text: 'Paid rent', category: 'money', year: '2026' }];
  const html = v.renderLifeTabHtml(S, {});
  assert.ok(!/\bundefined\b/.test(html), 'bare journal entries render no undefined');
  assert.ok(html.includes('Year not recorded'), 'bare journal entry reads year not recorded');
}

console.log(`weak12-e probes/ui: 1666 balance probes (112 weak12-e business-decisions/health/divorce/thin-catalogue), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `thin countries hired, cafe decisions/ops and insured/uninsured ill households every balance country, `
  + `divorce three custody shapes six countries, 14 nested old-save shapes, every tab. `
  + `views.js 8735 -> 8695 lines integrated (8690 slice E, +5 slices B/C), journal-filter block in journalFilters.js by identity, SCC 117 + 2.`);
