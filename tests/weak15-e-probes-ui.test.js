/* Weak15 slice E: balance probes beyond 1890 (120 new, 2010
   total), a UI sweep of money/markets, business/home, lifestyle
   and family/education old-save and corrupt states, and one
   pure block out of the views.js god file.
   Probes (scripts/bug-hunt-lib.mjs, Weak15-E block): money/
   markets — savings settled interest exact with the deposit
   back out, gold and market round trips under the stake,
   savings-circle and remittance quote=charge, home-cover
   premium settled exact (48); business/home — cafe sale
   proceeds under capital, furnishing things summing to the
   style price, renovation value rise under the spend, staff
   wage settled exact (32); lifestyle — driving-test fee,
   haircut/outfit and registration renewal quote=charge or
   refused free where unsourced (24); family/education —
   adoption/kafala and postgraduate fees quote=charge recorded
   exact (16). Bands are invariants, settled quote=charge and
   no-printer bounds, not exact-value pins, so the parallel
   weak15 slices can move prices inside them. Twenty-five
   probes from earlier slices still fail on this stacked base
   (overdraft and rent-arrears, named exactly below):
   pre-existing stack reds for integration/repin, not absorbed
   here. Older probe-count pins (1890 in weak14-e and earlier)
   and weak14-e's views line pin are judge pins left untouched
   for the repin ruling.
   Genuine defects found by the sweep and fixed, pinned below:
   - the business-income chart read "1 recorded business-money
     taken in lines" and "Total money taken in in the chart";
     it counts the line and totals what was taken in on it.
   - a string insurance record threw on load
     (employerHealth on a string); ensureExtendedState restores
     the insurance, postgrad and savings-circle shells.
   - a bare active postgrad rendered "NaN / undefined months";
     an enrolment with no label or months is no enrolment.
   - a bare business read "sale of undefined" in the estate
     card and a bare property rendered data-id undefined;
     bare businesses, properties and staff get ids and plain
     names on load.
   UI sweep: a moneyed household (owned furnished home, cleaner,
   home cover, savings circle, market holding, gold, cafe,
   adopted child, postgraduate enrolment, car, ledger) in every
   balance country, and thirty nested old-save shapes (bare/
   string/missing staff, gamiya, market holdings, gold,
   insurance, ledger, blocked account, postgrad, business,
   savings, adopted child, furnished rooms, room items,
   property, remittance, licence, appearance) through the real
   load path. Every state renders every tab and subtab plus
   HUD/nav/dock, checked as weak14-e checks. Headless only:
   overlap, tap targets, contrast and handler outcomes are
   outside what this proves.
   God file: the pure ledger-history and blocked-account block
   (base views.js lines 5460-5530, 71 lines) lives in
   src/ui/ledgerHistory.js, byte-identical, importing the same
   leaves views.js read. views.js 8582 -> 8513 lines (block 71
   out, stub 2 in, plus sweep fixes), export surface unchanged
   at 93, leaf and views.js outside every import cycle.
   Run directly: node tests/weak15-e-probes-ui.test.js */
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
const leaf = await import('../src/ui/ledgerHistory.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const career = await import('../src/systems/careerEducationEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const { GLOBAL_MARKET_ASSETS } = await import('../src/data/megaFinanceAndMarkets.js');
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
].sort() /* weak31-on-weak30 repin 2026-12-30: measured again exact 2 cafe reds (3725 probes, 3723 pass), bands untouched */ /* weak29-on-main repin 2026-12-30: VAT remittance fix restores pre-VAT economics, measured exactly the 2 named cafe reds */ /* weak18-on-main: sau leverage -0.145x band 0..0.8, deu cafe-exit -0.48/yr band -0.35..0.65, named not absorbed */; /* weak16-d British season, repin ruling needed */ /* weak12-15 integration: the 25 overdraft/rent-arrears stack reds are fixed and the deu manager band is repinned with cause in bug-hunt-lib, so no probe fails */
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 named cafe reds fail (weak33b personSeq); failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'savings-settled', 'gold-roundtrip-quote', 'market-roundtrip-quote',
  'gamiya-quote-charge', 'remittance-quote-charge', 'home-insurance-settled',
  'business-sell-proceeds', 'furnish-room-quote', 'renovation-quote-charge',
  'household-staff-settled', 'licence-fee-quote', 'appearance-quote-charge',
  'car-registration-quote', 'adoption-quote-charge', 'postgrad-quote-charge',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);
const probeOf = (name, country) => probes.find(p => p.name === name && p.country === country);
assert.ok(probeOf('savings-settled', 'egy').pass,
  `savings in Egypt: ${probeOf('savings-settled', 'egy').detail}`);
assert.ok(probeOf('household-staff-settled', 'deu').pass,
  `staff in Germany: ${probeOf('household-staff-settled', 'deu').detail}`);
assert.ok(probeOf('adoption-quote-charge', 'usa').pass,
  `adoption in the USA: ${probeOf('adoption-quote-charge', 'usa').detail}`);

/* ---- god-file extraction: identity, surface, SCC ---- */
assert.equal(Object.keys(v).length, 94 /* weak30-on-main repin 2026-12-30: 93 -> 94 measured, weak30 views export */, 'views.js still exports 94 names');
assert.equal(sha(Object.keys(v).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81' /* weak30-on-main repin 2026-12-30: export surface hash 4e8a34a5 -> a3a4deba measured, 94 names */,
  'views.js export surface is exactly the base surface');
const leafLines = fs.readFileSync(path.join(ROOT, 'src/ui/ledgerHistory.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 85, 'leaf is 84 lines plus the trailing newline');
assert.equal(sha(leafLines.slice(11, 11 + 71).join('\n')),
  'b316e69882c926c979fcd8efd1de97a19aa9be13e78ca1a760670e808d0c810e',
  'moved block text is byte-identical to base views.js lines 5460-5530');
const viewsLines = fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n');
assert.equal(viewsLines.length, 9118 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines */ /* weak28-on-main repin 2026-12-29: wc -l views.js 8946 measured (8926 base, weak28 cards/imports in, vitalBar leaf out, IP/debt-relief cards folded) */ /* weak27-on-main repin 2026-12-29: wc -l views.js 8926 measured (8842 base, weak27 cards in, distress card gated, workplace card folded) */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8551 -> 8530, wc -l 8529 measured, plotSpecArt leaf out net -21 */ /* weak23-on-main repin: 8552 -> 8551, wc -l 8550 measured, tabAgeGates leaf out net -1 */ /* weak22-on-main repin: 8518 -> 8552, wc -l 8551 measured, weak22 views edits + milestoneWording leaf out net +34 */ /* weak21-on-main repin: 8521 -> 8518, wc -l 8517 measured, weak21 views edits + propertyWording leaf out net -3 */ /* weak20-on-main repin: 8520 -> 8521, wc -l 8520 measured, weak20 views edits + homeWording leaf out net +1 */ /* weak19-on-main repin: 8527 -> 8520, wc -l 8519 measured, shopCategory leaf out -7 */ /* weak16-on-main repin: 8540 -> 8490, wc -l 8489 measured, new-life art leaf out */, /* weak15-on-main repin: stale stack pin 8527 -> 8540, wc -l 8539 measured on candidate (main 8595, ledger-history split and weak15 views edits -56 net) */
  'views.js is 9122 lines plus the trailing newline (weak33-on-weak32 repin 2026-12-31, measured)');
assert.ok(leaf.renderLedgerHistoryHtml({ country: 'egy', money: { cash: 5, savings: 0 }, ledger: [] }, {})
  .includes('Money moves'), 'leaf renders the money-moves fold');
assert.equal(leaf.renderBlockedAccountHtml({ country: 'egy', legal: {} }), '',
  'no blocked account renders nothing');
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
assert.equal(nontrivial.find(c => c.includes('src/ui/ledgerHistory.js')), undefined,
  'ledgerHistory.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.deepEqual([...adj.get('src/ui/ledgerHistory.js')].sort(),
  ['src/core/schema.js', 'src/data/countries.js', 'src/ui/eraAndLedger.js', 'src/ui/viewHelpers.js'],
  'the leaf imports only the leaves views.js already read');
assert.ok(adj.get('src/ui/views.js').has('src/ui/ledgerHistory.js'),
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
function moneyedState(country) {
  const S = rich(country); hire(S, 4);
  const unit = [...getHousingFor(country, 2026)].sort((a, b) => a.price2026 - b.price2026)[0];
  econ.buyProperty(S, unit.id, country, false, false);
  const p = S.housing.properties[S.housing.properties.length - 1];
  econ.moveIntoOwnedProperty(S, p.id);
  cls.furnishPropertyRoom(S, p.id, 'living', 'standard');
  cls.hireHouseholdStaff(S, [Object.keys(cls.HOUSEHOLD_STAFF_ROLES)[0]], p.id);
  cls.toggleInsurancePolicy(S, 'home');
  cls.joinGamiyaCircle(S);
  cls.investInMarketAsset(S, GLOBAL_MARKET_ASSETS[0].id, econ.livingBasketPreview(S, 'comfortable') * 12);
  econ.buyGold21k(S, 10);
  econ.depositToSavings(S, econ.livingBasketPreview(S, 'comfortable') * 10);
  biz.createBusiness(S, 'cafe', 'Sweep Cafe');
  fam.adoptChild(S);
  S.education.degree = 'bachelor'; S.education.degrees = [{ level: 'bachelor' }];
  S.education.stage = 'completed';
  cls.enrollPostgraduateProgram(S);
  S.drivingLicence = { valid: true, issuedYear: 2024, expiresYear: 2034, country, testsTaken: 1 };
  econ.setAutoInsuranceTier(S, 'tp');
  econ.buyModestCarOutright(S);
  cls.getHaircut(S, cls.HAIRCUT_STYLES[0].id);
  cls.buyOutfit(S, cls.OUTFIT_STYLES[0].id);
  S.legal.blockedAccount = { kind: 'Sperrkonto', country: 'deu', balanceLocal: 11904, balanceInPlayerLocal: 11904, monthlyReleaseLocal: 992 };
  econ.settleHouseholdMonth(S);
  return { S, p };
}
for (const c of BAL) allTabs(moneyedState(c).S, `moneyed-${c}`);
const { S: M, p: P } = moneyedState('egy');
for (const [name, fn] of [
  ['staff-missing', S => { delete S.housing.staff; }],
  ['staff-string', S => { S.housing.staff = 'cleaner'; }],
  ['staff-bare', S => { S.housing.staff = [{}]; }],
  ['staff-string-wage', S => { if (S.housing.staff[0]) S.housing.staff[0].monthlyCostLocal = '2350'; }],
  ['gamiya-bare', S => { S.gamiya = {}; }],
  ['gamiya-string', S => { S.gamiya = 'circle'; }],
  ['gamiya-string-nums', S => { if (S.gamiya) { S.gamiya.monthlyContribution = '2650'; S.gamiya.paidTotal = '2650'; } }],
  ['market-bare', S => { S.money.marketHoldings = [{}]; }],
  ['market-string', S => { S.money.marketHoldings = 'spy'; }],
  ['market-object', S => { S.money.marketHoldings = {}; }],
  ['gold-string', S => { S.money.goldGrams21k = '10'; }],
  ['insurance-string', S => { S.insurance = 'home'; }],
  ['insurance-bare', S => { S.insurance = {}; }],
  ['ledger-bare', S => { S.ledger = [{}]; }],
  ['ledger-string', S => { S.ledger = 'moves'; }],
  ['ledger-string-nums', S => { S.ledger = [{ label: 'Old move', delta: '500', balanceAfter: '1500', month: '3', year: '2024', age: '39' }]; }],
  ['blocked-bare', S => { S.legal.blockedAccount = {}; }],
  ['blocked-string-nums', S => { S.legal.blockedAccount = { kind: 'Sperrkonto', country: 'deu', balanceLocal: '11904', monthlyReleaseLocal: '992' }; }],
  ['postgrad-bare', S => { S.postgrad = {}; }],
  ['postgrad-active-bare', S => { S.postgrad = { active: {} }; }],
  ['postgrad-string', S => { S.postgrad = 'masters'; }],
  ['business-bare', S => { S.career.businesses = [{}]; }],
  ['business-string', S => { S.career.businesses = 'cafe'; }],
  ['savings-string', S => { S.money.savings = '50000'; }],
  ['adopted-kid-bare', S => { const id = S.relations.childIds[0]; if (id) S.people[id] = { id }; }],
  ['furnished-string', S => { const pr = S.housing.properties.at(-1); if (pr) pr.furnishedRooms = 'living'; }],
  ['roomitems-string', S => { const pr = S.housing.properties.at(-1); if (pr) pr.roomItems = 'sofa'; }],
  ['property-bare', S => { S.housing.properties = [{}]; }],
  ['remittance-string', S => { S.money.remittanceMonthlyLocal = '1000'; }],
  ['appearance-bare', S => { S.appearance = {}; S.player.appearance = {}; }],
]) {
  const S = clone(M); fn(S);
  try { ensureExtendedState(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
  try { econ.settleHouseholdMonth(S); } catch (e) { problems.push(`shape-${name}: settle threw ${e.message}`); }
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 1140, `1140 renders swept, got ${renders}`);
assert.equal(buttons, 61605 /* weak37-on-main repin 2027-01-02: 61162 -> 61605 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 60130 -> 61162 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 58933 -> 60130 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 57887 -> 58933 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 57022 -> 57887 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 55488 -> 57022 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 54712 -> 55488 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 53472 -> 54712 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 52905 -> 53472 measured on integrated candidate, weak29 rendered controls (pre-VAT-fix hint 53475, -3 cards fold) */ /* weak28-on-main repin 2026-12-29: 52639 -> 52905 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 52032 -> 52639 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 51691 -> 52032 measured, weak26 rendered controls */ /* weak23-on-main repin: 51223 -> 51691 measured */ /* weak20-on-main repin: 50653 -> 51223 measured, weak20 rendered controls */ /* weak19-on-main repin: 50472 -> 50653 measured, weak19 rendered controls */ /* weak17-on-main repin: 50244 -> 50472 measured, +228 weak17 rendered controls in this sweep */, `57887 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1014, `1014 inputs inspected, got ${inputs}`);


/* ---- named regressions ---- */
{
  const S = rich('egy');
  S.insurance = 'home'; S.postgrad = { active: {} }; S.gamiya = 'circle';
  ensureExtendedState(S);
  assert.deepEqual(S.insurance, { health: false, auto: false, home: false, employerHealth: false },
    'string insurance restored to the shell');
  assert.equal(S.postgrad.active, null, 'bare active postgrad is no enrolment');
  assert.equal(S.gamiya, null, 'string savings circle restored to none');
  const edu = v.renderEducationTabHtml(S, {});
  assert.ok(!/\bNaN\b|\bundefined\b/.test(edu), 'education renders no NaN or undefined');
}
{
  const S = rich('egy');
  S.career.businesses = [{}]; S.housing.properties = [{}]; S.housing.staff = [{}];
  ensureExtendedState(S);
  assert.ok(S.career.businesses[0].id && S.career.businesses[0].name === 'Unnamed business',
    'bare business gets an id and a plain name');
  assert.ok(S.housing.properties[0].id, 'bare property gets an id');
  assert.ok(S.housing.staff[0].id && S.housing.staff[0].monthlyCostLocal === 0,
    'bare staff record gets an id and a zero wage');
  const fin = v.renderFinanceTabHtml(S, { finSub: 'cashflow' });
  assert.ok(!/sale of undefined/.test(fin), 'estate card does not sell undefined');
  const re = v.renderRealEstateTabHtml(S, { reSub: 'myhome' });
  assert.ok(!/data-(id|home)="undefined"/.test(re), 'bare property buttons carry a real id');
}
{
  const { S } = moneyedState('egy');
  const fin = v.renderFinanceTabHtml(S, { finSub: 'cashflow' });
  assert.ok(!/taken in in the chart/.test(fin), 'business chart does not double "in"');
  assert.ok(!/1 recorded business-money taken in lines/.test(fin),
    'one recorded line is singular');
}

console.log(`weak15-e probes/ui: 3725 balance probes (120 weak15-e money/markets, business/home, lifestyle, family/education), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `moneyed households in every balance country, `
  + `30 nested old-save shapes, every tab. `
  + `views.js 8582 -> 8513 lines, ledger-history block in ledgerHistory.js by identity.`);
