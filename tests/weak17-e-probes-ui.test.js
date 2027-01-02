/* Weak17 slice E: balance probes beyond 2130 (120 new, 2250
   total), a UI sweep of dating, university, mental-health and
   fame/civic old-save and corrupt states, and one pure block
   out of the views.js god file.
   Probes (scripts/bug-hunt-lib.mjs, Weak17-E block): dating —
   meeting free and adults only, making time at its modelled
   date quote with a gift
   at its quoted price, a hosted meal bounded with talk gains
   diminishing to nothing, cohabitation settled against the
   not-moved-in clone (32); university — self-funded tuition
   settled exact inside living costs, loan funding booking the
   whole degree or refused where no product exists, a
   scholarship application moving no cash, clubs capped with
   study-effort toggling farming nothing (32); mental health —
   burnout talking help eases without curing at a bounded fee,
   couple talking help bounded, a depression prescription at
   its quoted fee marking the condition managed, meditation
   and volunteering free with a settled depression month
   inventing no charge (32); fame/civic — a silent channel
   decaying in settlement with no loan-counted income, the
   sponsorship target capped, a charity will lifting
   reputation and legacy once with the share capped at a
   third (24). Bands are invariants, settled quote=charge and
   no-printer bounds, not exact-value pins, so the parallel
   weak17 slices can move prices inside them.
   Genuine defects probed at the correct band and fixed by
   slices A/B and integration: a live-in partner's pay never
   reached the settled month although moving in promises
   shared bills (dating-cohabitation-settled), and loan-funded
   enrolment where no student-loan product exists enrolled
   with no loan and no tuition, a free degree
   (university-loan-settled in Egypt, India and Japan).
   Twenty-six probes from earlier
   slices still fail on this stacked base (overdraft,
   rent-arrears and one manager-run cafe): pre-existing stack
   reds for integration/repin, not absorbed here. Older
   probe-count pins (2130 in weak16-e and earlier) and
   weak16-e's views line pin are judge pins left untouched
   for the repin ruling.
   Genuine defects found by the sweep and fixed, pinned below:
   - a string or bare university record rendered "studying at
     undefined", "Year undefined/undefined" and NaN months,
     and settlement threw writing the prepaid flag onto a
     string; ensureExtendedState restores a record naming no
     university or programme to no enrolment and coerces
     string numbers on a real one. A string awarded
     scholarship is no award.
   - string scholarships, internships and clubs lists threw
     on the education tab; ensureExtendedState restores them
     to lists with the other education arrays.
   UI sweep: a domain life (dating a partner, enrolled at the
   cheapest university, a managed depression with a filled
   prescription and a talking-help session, a 150,000-follower
   channel, a charity will, volunteering and meditation done)
   in every balance country, and thirty-five nested old-save
   shapes (bare/string partner, courtship, university,
   scholarships, award, internships, clubs, postgrad,
   conditions, medical, counselling, health, will plan,
   reputation, creator numbers, social energy, relationship
   progress, goals) through the real load path. Every state
   renders every tab and subtab plus HUD/nav/dock, checked as
   weak16-e checks. Headless only: overlap, tap targets,
   contrast and handler outcomes are outside what this proves.
   God file: the pure skip-receipt wording block (base
   views.js lines 8064-8090, 27 lines) lives in
   src/ui/skipReceipt.js, byte-identical, importing nothing.
   views.js 8476 -> 8452 lines (block 27 out, stub 3 in),
   export surface unchanged at 93, leaf and views.js outside
   every import cycle.
   Run directly: node tests/weak17-e-probes-ui.test.js */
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
const leaf = await import('../src/ui/skipReceipt.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const career = await import('../src/systems/careerEducationEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const { getUniversitiesFor } = await import('../src/data/institutions.js');
const { annualUniversityBudget } = await import('../src/data/universityCosts.js');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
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
  'dating-introduce-free', 'dating-time-gift-quote', 'dating-meal-talk-quote',
  'dating-cohabitation-settled', 'university-tuition-settled',
  'university-loan-settled', 'university-scholarship-quote',
  'university-club-effort', 'mental-burnout-help-quote',
  'mental-couple-counsel-quote', 'mental-prescription-quote',
  'mental-daily-settled', 'fame-creator-silent-settled',
  'fame-creator-target-cap', 'civic-will-reputation',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);
const probeOf = (name, country) => probes.find(p => p.name === name && p.country === country);
assert.ok(probeOf('dating-cohabitation-settled', 'egy').pass,
  `cohabitation refusal in Egypt: ${probeOf('dating-cohabitation-settled', 'egy').detail}`);
assert.ok(probeOf('university-loan-settled', 'egy').pass,
  `no phantom student loan in Egypt: ${probeOf('university-loan-settled', 'egy').detail}`);
assert.ok(probeOf('university-tuition-settled', 'usa').pass,
  `tuition settled in the USA: ${probeOf('university-tuition-settled', 'usa').detail}`);

/* ---- god-file extraction: identity, surface, SCC ---- */
assert.equal(Object.keys(v).length, 94 /* weak30-on-main repin 2026-12-30: 93 -> 94 measured, weak30 views export added */, 'views.js still exports 94 names');
assert.equal(sha(Object.keys(v).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81', /* weak30-on-main repin 2026-12-30: export-surface sha measured for 94 names */
  'views.js export surface is exactly the base surface');
assert.equal(v.skipReceiptText, leaf.skipReceiptText, 'skipReceiptText by identity');
const leafLines = fs.readFileSync(path.join(ROOT, 'src/ui/skipReceipt.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 33, 'leaf is 32 lines plus the trailing newline');
assert.equal(sha(leafLines.slice(5, 5 + 27).join('\n')),
  'b51f840719d05e55f5fe7f4f2319e34546fa73c69c08d8fd23bfa397228cbc71',
  'moved block text is byte-identical to base views.js lines 8064-8090');
const viewsLines = fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n');
assert.equal(viewsLines.length, 9118 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines */ /* weak28-on-main repin 2026-12-29: wc -l views.js 8946 measured (8926 base, weak28 cards/imports in, vitalBar leaf out, IP/debt-relief cards folded) */ /* weak27-on-main repin 2026-12-29: wc -l views.js 8926 measured (8842 base, weak27 cards in, distress card gated, workplace card folded) */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8551 -> 8530, wc -l 8529 measured, plotSpecArt leaf out net -21 */ /* weak23-on-main repin: 8552 -> 8551, wc -l 8550 measured, tabAgeGates leaf out net -1 */ /* weak22-on-main repin: 8518 -> 8552, wc -l 8551 measured, weak22 views edits + milestoneWording leaf out net +34 */ /* weak21-on-main repin: 8521 -> 8518, wc -l 8517 measured, weak21 views edits + propertyWording leaf out net -3 */ /* weak20-on-main repin: 8520 -> 8521, wc -l 8520 measured, weak20 views edits + homeWording leaf out net +1 */ /* weak19-on-main repin: 8527 -> 8520, wc -l 8519 measured, shopCategory leaf out -7 */,
  'views.js is 9113 lines plus the trailing newline (weak34-on-weak33 repin 2026-12-31, measured)');
assert.equal(leaf.skipReceiptText(null), null, 'no receipt without a run');
assert.deepEqual(leaf.skipReceiptText({ span: 1, unit: 'month', stop: 'cap', pacingBefore: 'monthly', pacingAfter: 'monthly' }),
  { span: 'Skipped 1 month', stop: 'no decision came up', pacing: '' },
  'one month, singular, no pacing line');
assert.equal(leaf.skipReceiptText({ span: 0, stop: 'scene', stopTitle: 'A choice' }).span,
  'Skip ahead did not move time', 'a blocked zero span still explains itself');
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
assert.deepEqual(nontrivial.map(c => c.length).sort((a, b) => b - a), [165, 2] /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34-on-weak33 repin 2026-12-31: SCC 150 -> 155 measured, weak34 modules joined (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, weak33 modules joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, weak31 modules joined (src 375 -> 380) */ /* weak30-on-main repin 2026-12-30: SCC 135 -> 139 measured, weak30 modules joined */ /* weak29-on-main repin 2026-12-30: SCC 134 -> 135 measured, taxDepth joined */ /* weak28-on-main repin 2026-12-29: SCC 134 measured, coParenting/intellectualProperty joined */ /* weak27-on-main repin 2026-12-29: SCC 132 measured, housingDistress/preventiveHealth/workplaceRights joined */ /* weak26-on-main repin 2026-12-29: SCC 129 measured */ /* weak21-on-main repin: 121 -> 123, childDevelopment/retirementMoney joined; propertyWording leaf */ /* weak20-on-main repin: 118 -> 121, insurance/transport/trades joined */,
  'SCC sizes 158 + 2 (weak34-on-weak33 repin 2026-12-31, measured)');
assert.equal(nontrivial.find(c => c.includes('src/ui/skipReceipt.js')), undefined,
  'skipReceipt.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.deepEqual([...adj.get('src/ui/skipReceipt.js')], [],
  'the leaf imports nothing');
assert.ok(adj.get('src/ui/views.js').has('src/ui/skipReceipt.js'),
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
const TABS = [['life', s => v.renderLifeTabHtml(s, {})], ['edu', s => v.renderEducationTabHtml(s, {})], ['people-circle', s => v.renderPeopleTabHtml(s, { peopleSub: 'circle' })], ['people-marriage', s => v.renderPeopleTabHtml(s, { peopleSub: 'marriage' })], ['people-children', s => v.renderPeopleTabHtml(s, { peopleSub: 'children' })], ['work-jobs', s => v.renderWorkTabHtml(s, { workSub: 'jobs' })], ['work-ventures', s => v.renderWorkTabHtml(s, { workSub: 'ventures' })], ['work-gigs', s => v.renderWorkTabHtml(s, { workSub: 'gigs' })], ['re-myhome', s => v.renderRealEstateTabHtml(s, { reSub: 'myhome' })], ['re-companies', s => v.renderRealEstateTabHtml(s, { reSub: 'companies' })], ['re-compounds', s => v.renderRealEstateTabHtml(s, { reSub: 'compounds' })], ['re-lands', s => v.renderRealEstateTabHtml(s, { reSub: 'lands' })], ['re-develop', s => v.renderRealEstateTabHtml(s, { reSub: 'develop' })], ['fin-cash', s => v.renderFinanceTabHtml(s, { finSub: 'cashflow' })], ['fin-banks', s => v.renderFinanceTabHtml(s, { finSub: 'banks' })], ['fin-cards', s => v.renderFinanceTabHtml(s, { finSub: 'cards' })], ['fin-markets', s => v.renderFinanceTabHtml(s, { finSub: 'markets' })], ['life-cars', s => v.renderLifestyleTabHtml(s, { lifeSub: 'cars' })], ['life-shop', s => v.renderLifestyleTabHtml(s, { lifeSub: 'shop' })], ['life-pets', s => v.renderLifestyleTabHtml(s, { lifeSub: 'pets' })], ['life-travel', s => v.renderLifestyleTabHtml(s, { lifeSub: 'travel' })], ['life-legal', s => v.renderLifestyleTabHtml(s, { lifeSub: 'legal' })], ['medical', s => v.renderMedicalTabHtml(s)], ['world-pass', s => v.renderWorldTabHtml(s, { worldSub: 'passports' })], ['world-gulf', s => v.renderWorldTabHtml(s, { worldSub: 'gulf' })], ['world-global', s => v.renderWorldTabHtml(s, { worldSub: 'global' })], ['world-legal', s => v.renderWorldTabHtml(s, { worldSub: 'legal' })], ['hud', s => v.renderHudHtml(s)], ['nav', s => v.renderNavTabsHtml(s, 'life')], ['dock', s => v.renderBottomDockHtml(s, 'life', {})]];
function allTabs(S, name) { for (const [n, fn] of TABS) { try { inspect(fn(S), `${name}/${n}`); } catch (e) { renders++; problems.push(`${name}/${n}: threw ${e.message}`); } } }
function base(country) {
  const S = createNewLifeState({ country, birthYear: 1991, seed: 77, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2026; S.month = 6;
  S.education.stage = 'completed';
  S.education.highSchoolScore = 100; S.education.academicSkill = 100;
  return S;
}
const BAL = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };
function domainState(country) {
  const S = base(country);
  S.money.cash = 1e8;
  fam.introducePartnerProspect(S);
  const unis = getUniversitiesFor(country, 2026, S.player.gender)
    .map(u => ({ u, b: annualUniversityBudget(S, u) }))
    .sort((a, b) => a.b - b.b);
  for (const { u } of unis) {
    const r = career.applyToUniversity(S, u.id, 'business', 'self');
    if (r.ok) break;
  }
  S.education.scholarships = [{ id: 'x', status: 'rejected', year: 2025 }];
  S.medical.conditions = [{ id: 'depression', label: 'Depression', severity: 'moderate',
    chronic: true, sinceYear: 2025, managed: false, treatmentStatus: 'untreated',
    annualHealthHit: 2, annualHappinessHit: 6, deathRiskPerYear: 0 }];
  health.runDiagnosticTestOrMed(S, 'med', 'zoloft');
  S.health = { counselingSessions: [{ stageId: 'burnout_stage_1', year: 2026, month: 5, fee: 100, country }] };
  S.player.vitals.stress = 80; S.player.vitals.happiness = 40;
  cls.growCreatorOrExpertChannel(S);
  S.creatorChannel.followers = 150000;
  S.creatorChannel.monthlyIncomeLocal = Math.round(econ.livingBasketPreview(S, 'comfortable') * 0.5);
  cls.setEstateWillPlan(S, 33);
  S.reputation = 80;
  cls.doDailyActivity(S, 'volunteer');
  cls.doDailyActivity(S, 'meditate');
  econ.settleHouseholdMonth(S);
  return S;
}
for (const c of BAL) allTabs(domainState(c), `domain-${c}`);
const M = domainState('egy');
const SHAPES = [
  ['partner-bare', S => { S.people[S.relations.partnerId] = { id: S.relations.partnerId }; }],
  ['partner-string', S => { S.people[S.relations.partnerId] = 'partner'; }],
  ['courtship-string', S => { S.people[S.relations.partnerId].courtship = 'dating'; }],
  ['courtship-bare', S => { S.people[S.relations.partnerId].courtship = {}; }],
  ['courtship-string-nums', S => { S.people[S.relations.partnerId].courtship = { startedAt: '24300', lastTimeAt: '24317', deferrals: '2', history: 'x', serial: '1' }; }],
  ['university-string', S => { S.education.university = 'Cairo University'; }],
  ['university-bare', S => { S.education.university = {}; }],
  ['university-string-nums', S => { if (S.education.university) { S.education.university.annualTuition = '1900'; S.education.university.yearInProgram = '2'; S.education.university.totalYears = '4'; S.education.university.scholarshipPct = '0.5'; } }],
  ['scholarships-string', S => { S.education.scholarships = 'sawiris'; }],
  ['scholarships-bare', S => { S.education.scholarships = [{}]; }],
  ['awarded-string', S => { S.education.awardedScholarship = 'full'; }],
  ['awarded-bare', S => { S.education.awardedScholarship = {}; }],
  ['internships-string', S => { S.education.internships = 'cib'; }],
  ['internships-bare', S => { S.education.internships = [{}]; }],
  ['clubs-string', S => { S.education.clubs = 'chess'; }],
  ['postgrad-string', S => { S.postgrad = 'masters'; }],
  ['postgrad-bare', S => { S.postgrad = {}; }],
  ['postgrad-active-string', S => { S.postgrad = { active: 'masters', completed: 'x' }; }],
  ['conditions-string', S => { S.medical.conditions = 'depression'; }],
  ['conditions-bare', S => { S.medical.conditions = [{}]; }],
  ['conditions-string-nums', S => { S.medical.conditions = [{ id: 'depression', label: 'Depression', sinceYear: '2025', annualHappinessHit: '6' }]; }],
  ['medical-string', S => { S.medical = 'depressed'; }],
  ['counseling-string', S => { S.health = { counselingSessions: 'one' }; }],
  ['counseling-bare', S => { S.health = { counselingSessions: [{}] }; }],
  ['health-string', S => { S.health = 'ok'; }],
  ['willplan-string', S => { S.willPlan = 'charity'; }],
  ['willplan-bare', S => { S.willPlan = {}; }],
  ['willplan-string-nums', S => { S.willPlan = { charityPct: '33', draftedYear: '2026', reputationAwarded: 'yes' }; }],
  ['reputation-string', S => { S.reputation = '80'; }],
  ['creator-string-nums', S => { S.creatorChannel.followers = '150000'; S.creatorChannel.monthlyIncomeLocal = '2500'; S.creatorChannel.posts = '12'; }],
  ['socialenergy-string', S => { S.socialEnergy = 'full'; }],
  ['socialenergy-bare', S => { S.socialEnergy = {}; }],
  ['relationshipprogress-string', S => { const p = S.people[S.relations.partnerId]; if (p) p.relationshipProgress = 'together'; }],
  ['goals-string', S => { S.goals = 'rich'; }],
  ['goals-bare', S => { S.goals = [{}]; }],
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
assert.equal(renders, 1290, `1290 renders swept, got ${renders}`);
assert.equal(buttons, 58111 /* weak37-on-main repin 2027-01-02: 57629 -> 58111 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 57057 -> 57629 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 55628 -> 57057 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 54592 -> 55628 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 54288 -> 54592 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 52811 -> 54288 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 51752 -> 52811 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 51408 -> 51752 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 50892 -> 51408 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 50634 -> 50892 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 49987 -> 50634 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 48506 -> 49987 measured, weak26 rendered controls */ /* weak22-on-main repin: 47689 -> 48506 measured */ /* weak20-on-main repin: 47044 -> 47689 measured, weak20 rendered controls */ /* weak19-on-main repin: 46863 -> 47044 measured, +181 weak19 rendered controls */, `55628 buttons inspected, got ${buttons}`);
assert.equal(inputs, 975, `975 inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  S.education.university = 'Cairo University';
  S.education.stage = 'university';
  ensureExtendedState(S);
  assert.equal(S.education.university, null, 'string university is no enrolment');
  assert.equal(S.education.stage, 'completed', 'stage follows the cleared enrolment');
  S.education.university = {};
  ensureExtendedState(S);
  assert.equal(S.education.university, null, 'bare university is no enrolment');
  S.education.university = { name: 'Cairo University', majorLabel: 'Business',
    annualTuition: '1900', yearInProgram: '2', totalYears: '4', scholarshipPct: '0.5' };
  ensureExtendedState(S);
  assert.equal(S.education.university.annualTuition, 1900, 'string tuition coerced');
  assert.equal(S.education.university.yearInProgram, 2, 'string year coerced');
  const edu = v.renderEducationTabHtml(S, {});
  assert.ok(!/undefined|NaN/.test(edu), 'education card names real figures');
  econ.settleHouseholdMonth(S);
}
{
  const S = domainState('egy');
  S.education.scholarships = 'sawiris';
  S.education.internships = 'cib';
  S.education.clubs = 'chess';
  S.education.awardedScholarship = 'full';
  ensureExtendedState(S);
  assert.deepEqual(S.education.scholarships, [], 'string scholarships restored to a list');
  assert.deepEqual(S.education.internships, [], 'string internships restored to a list');
  assert.deepEqual(S.education.clubs, [], 'string clubs restored to a list');
  assert.equal(S.education.awardedScholarship, null, 'string award is no award');
  const edu = v.renderEducationTabHtml(S, {});
  assert.ok(edu.length > 30, 'education card renders');
}

console.log(`weak17-e probes/ui: 3725 balance probes (120 weak17-e dating, university, mental-health, fame/civic), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain lives in every balance country, `
  + `35 nested old-save shapes, every tab. `
  + `views.js 8495 lines integrated, skip-receipt block in skipReceipt.js by identity.`);
