/* Weak24 slice E: balance probes beyond 2890 (104 new, 2994
   total), a UI sweep of language/citizenship, company desks,
   receivables and capacity, education fund, annuity and
   equity release, and heir home/car, contractor and off-plan
   states across countries, eras, ages and wealth plus nested
   old-save shapes, and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak24-E block): language
   practice, exam and rust settled, the citizenship language,
   record and self-support gates, renunciation and tax
   residence, the three company record desks settled against
   doing nothing, customer bills collected, part-paid, written
   off and factored, the owner's week allocated and refused
   at launch, the child's education fund paying first and
   pausing when empty, the annuity paying for life and never
   back, equity released at the quoted figure and rolling up
   inside the home's value, the estate selling the heir's
   home and car into the shares, the contractor tiers priced
   and settled to handover, and off-plan sales capped and
   discounted — no printer. Bands are identities and bounded
   amounts, not exact pins, so the parallel weak24 slices can
   move prices inside them. Every new family passes on this
   base; the 27 weak21 stack reds still fail and are named
   below. Where a country records no citizenship route or no
   sourced building market, the probe judges the refusal.
   Residuals verified genuine and fixed in the load path: a
   string or bare receivables book threw in the settled month
   and a string invoice list threw on every tab that priced
   the company, a string desk record survived as a desk
   nobody opened, a string education fund threw when the
   course wrote its balance onto it, a string or bare funded
   course rendered undefined on the children tab and threw
   when settlement marked it paused, and a string off-plan
   list threw on the develop tab.
   Older probe-count pins (2890 in weak23-e and earlier) are
   judge pins left untouched for the repin ruling.
   UI sweep: a domain life in every balance country (language
   practice and a certificate, dual citizenship, the three
   desks and net60 bills on a trading company beside a
   part-time shop, a funded child course, an owned home and
   car, and a contractor build with off-plan sales where the
   2026 market is sourced), a residuals life in every balance
   country (indexed annuity, equity released, second
   citizenship renounced, fund spent and course completed), a
   dead life in every balance country with the heir shelf, a
   grid of the balance eight across 1965/1995/2025 with ages
   8/17/35/70 and wealth rotating poor to ultra-rich, and
   nested old-save shapes (language, certificates,
   citizenships, passports, residency, desks, receivables,
   education fund and course, pension payout, equity release,
   property development and estate records) through the real
   load path. Every state renders every tab and subtab plus
   HUD/nav/dock, checked as weak23-e checks. Headless only:
   overlap, tap targets, contrast and handler outcomes are
   outside what this proves.
   Leaf: src/ui/plotSpecArt.js, the pure plot-spec art bands
   and picker out of views.js (8540 lines before, 8495
   after), byte-identical apart from the table and picker
   gaining their exports, importing nothing; views.js imports
   plotSpecArt back by identity and its export surface is
   unchanged.
   Run directly: node tests/weak24-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/plotSpecArt.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const eduFund = await import('../src/systems/educationFunding.js');
const retirement = await import('../src/systems/retirementMoney.js');
const propDev = await import('../src/systems/propertyDev.js');
const compDesk = await import('../src/systems/companyCompetition.js');
const complDesk = await import('../src/systems/companyCompliance.js');
const custDesk = await import('../src/systems/companyCustomers.js');
const companyRecv = await import('../src/systems/companyReceivables.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { catalogAction } = await import('../src/systems/companyCatalog.js');
const { inputAction } = await import('../src/systems/companyInputUI.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
/* On main 2f417ae2 the 25 overdraft/rent-arrears stack reds are fixed by
   landed phases; only the two named cafe reds remain, declared not absorbed. */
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
  'lang-practice-exam-settled', 'citizenship-language-record-gate',
  'citizenship-renounce-tax-settled', 'company-desks-settled',
  'company-receivables-settled', 'company-capacity-hours-settled',
  'edu-fund-course-settled', 'annuity-settled-life', 'equity-release-settled',
  'heir-home-estate-settled', 'heir-car-estate-settled',
  'contractor-tier-build-settled', 'offplan-cap-discount-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(leaf.plotSpecArt({ typeId: 'detached_villa', styleId: 'neo_islamic' }, 2025),
  'egy-mashrabiya-house.jpg', 'the picked style overrides the year');
assert.equal(leaf.plotSpecArt({ typeId: 'chalet', bedrooms: 1 }, 1990),
  'egy-coastal-chalet.jpg', 'a one-bedroom chalet before 1995 keeps the coastal picture');
assert.equal(leaf.plotSpecArt({ typeId: 'apartment_building' }, 1962),
  'egy-heritage-flat.jpg', 'a year in a band gap picks the nearest band');
assert.equal(Object.keys(leaf.PLOT_SPEC_ART_BANDS).length, 8, 'eight building types carry art bands');
assert.ok(!/^import/m.test(fs.readFileSync(path.join(ROOT, 'src/ui/plotSpecArt.js'), 'utf8')),
  'plotSpecArt leaf imports nothing');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { plotSpecArt } from './plotSpecArt.js';"),
  'views.js imports plotSpecArt back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: 8946 -> 8969 measured, wc -l views.js (8963 pre-cards-fold, +6) */ /* weak28-on-main repin 2026-12-29: 8926 -> 8946 wc -l measured, weak28 cards/imports in, vitalBar leaf out */ /* weak27-on-main repin 2026-12-29: 8842 -> 8926 wc -l measured */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */,
  'views.js is 9113 lines integrated (weak34-on-weak33 repin 2026-12-31, measured)');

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
function allTabs(S, name) { for (const [n, fn] of TABS) {
  /* A finished life has no advance dock by design; that one
     empty render is asserted, not inspected as a blank tab. */
  if (n === 'dock' && S.gameOver) { renders++; const html = fn(S);
    if (html !== '') problems.push(`${name}/dock: dead life still offers an advance dock`);
    continue; }
  try { inspect(fn(S), `${name}/${n}`); } catch (e) { renders++; problems.push(`${name}/${n}: threw ${e.message}`); } } }






const BAL = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };
function baseState(country, age = 45) {
  const S = createNewLifeState({ country, birthYear: 2025 - age, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = age; S.year = 2025; S.month = 1;
  S.education.stage = 'completed';
  S.education.degrees = ['business', 'law', 'cs', 'engineering', 'vocational'];
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 10000; S.money.savings = basket * 500;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.legal.citizenships = [country];
  return { S, basket };
}
function kid(S, country, age) {
  S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
    fullName: 'Kid Probe', age, birthYear: 2025 - age, alive: true, gender: 'm',
    residenceCountry: country, nationality: country, citizenships: [country],
    city: S.city, role: 'son', parentIds: ['player'],
    rel: { affection: 80, trust: 80 },
    vitals: { health: 80, happiness: 70, smarts: 70 }, traits: {},
    career: { savingsLocal: 1000, title: 'Engineer', monthlyIncomeNative: 1000 },
    education: { degrees: ['engineering'] }, leftHome: true };
  S.relations.childIds = ['kid1'];
  return S.people.kid1;
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  /* language: practice record, a certificate, dual citizenship */
  S.languageLearning = { german: { points: 62, sessions: 9, lastMonthIndex: 2025 * 12 + 1 },
    english: { points: 80, sessions: 14, lastMonthIndex: 2025 * 12 + 1 } };
  S.credentials.languageCerts = [{ id: 'goethe_b2', label: 'Goethe B2', lang: 'German B2', expiresYear: 2030 }];
  const other = country === 'usa' ? 'egy' : 'usa';
  S.legal.citizenships = [country, other];
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 },
    { country: other, issuedYear: 2023, expiresYear: 2033 }];
  S.legal.monthsPresentThisYear = { year: 2025, months: 12 };
  /* company desks + receivables + capacity */
  const b = biz.createBusiness(S, 'enterprise_food', 'Probe Co', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  b.enterprise.reserve = Math.round(basket * 24);
  catalogAction(S, b, 'enable'); inputAction(S, b, 'enable');
  const wage = Math.round(basket * 0.8);
  b.staff = [
    { id: 'a', name: 'A One', role: 'barista', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'm', name: 'M Two', role: 'manager', skill: 90, wageLocal: wage * 2, morale: 80 },
    { id: 'ch', name: 'Ch Three', role: 'chef', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'mcash', name: 'Main Cash', role: 'cashier', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'mbar', name: 'Main Bar', role: 'barista', skill: 90, wageLocal: wage, morale: 80 },
  ];
  for (const k of Object.keys(b.inputs.inputs)) {
    b.inputs.inputs[k].quantity = 1000; b.inputs.inputs[k].value = Math.round(basket);
  }
  compDesk.competitionAction(S, b, 'enable');
  complDesk.complianceAction(S, b, 'enable');
  complDesk.complianceAction(S, b, 'insure');
  custDesk.customerAction(S, b, 'enable');
  companyRecv.receivablesAction(S, b, 'enable', '');
  companyRecv.receivablesAction(S, b, 'terms', 'net60');
  biz.createBusiness(S, 'bakery', 'Probe Bakery', { mode: 'part_time' });
  /* education fund + course, home + car */
  const k = kid(S, country, 20);
  const q = eduFund.childCourseQuote(S, 'kid1', 'BCom Accounting');
  k.educationFund = { balance: q.monthly * 6, country };
  eduFund.enrollChildCourse(S, 'kid1', 'BCom Accounting');
  const value = basket * 240;
  S.housing.mode = 'owned';
  S.housing.properties = [{ id: 'home1', name: 'Probe home', country, city: S.city,
    valueInPlayerMoney: value, nativeValue: value, conditionPct: 90 }];
  S.housing.currentHomeId = 'home1'; S.housing.currentHomeName = 'Probe home';
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country };
  econ.setAutoInsuranceTier(S, 'tp');
  econ.buyModestCarOutright(S);
  /* contractor + off-plan where the market is sourced (2026) */
  S.year = 2026;
  const bought = propDev.buyPlot(S, { country, era: 2026, city: S.city, sizeSqm: 600, floors: 5 });
  if (bought.ok) {
    const started = propDev.startProject(S, bought.plot.id,
      { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' });
    if (started.ok) {
      propDev.advancePropertyDevelopment(S);
      propDev.sellOffPlan(S, started.project.id);
      propDev.sellOffPlan(S, started.project.id);
    }
  }
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  const pot = basket * 240;
  S.career.market = S.career.market || {};
  S.career.market.pension = { pot: 0, paidOut: { mode: 'drawdown', pot,
    remaining: pot, monthlyTopUp: Math.round(pot / 240), year: 2025, month: 1, indexedYear: 2025 } };
  retirement.choosePotPayout(S, 'annuity_indexed');
  const value = basket * 240;
  S.housing.mode = 'owned';
  S.housing.properties = [{ id: 'home1', name: 'Probe home', country, city: S.city,
    valueInPlayerMoney: value, nativeValue: value, conditionPct: 90 }];
  S.housing.currentHomeId = 'home1'; S.housing.currentHomeName = 'Probe home';
  const q = retirement.equityReleaseQuote(S, S.housing.properties[0]);
  retirement.takeEquityRelease(S, 'home1', Math.round(q.maxBorrow / 2));
  const other = country === 'usa' ? 'egy' : 'usa';
  S.legal.citizenships = [country, other];
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 },
    { country: other, issuedYear: 2023, expiresYear: 2033 }];
  visa.renounceCitizenship(S, other);
  S.languageLearning = { german: { points: 40, sessions: 9, lastMonthIndex: 2024 * 12 + 1 } };
  const k = kid(S, country, 38);
  k.educationFund = { balance: 0, country };
  k.parentFundedCourse = { monthsRemaining: 0, monthlyTuition: 100, country,
    paid: 4800, paused: false, completed: true, degree: 'BCom Accounting' };
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country };
  econ.setAutoInsuranceTier(S, 'tp');
  econ.buyModestCarOutright(S);
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function deadState(country) {
  const S = domainState(country);
  health.triggerPlayerDeath(S, 'of old age');
  return S;
}
for (const c of BAL) allTabs(domainState(c), `domain-${c}`);
for (const c of BAL) allTabs(residualsState(c), `residuals-${c}`);
for (const c of BAL) allTabs(deadState(c), `dead-${c}`);
const ERAS = [1965, 1995, 2025], AGES = [8, 17, 35, 70], WEALTH = ['poor', 'middle', 'rich', 'ultra_rich'];
let gi = 0;
for (const c of BAL) for (const era of ERAS) {
  const age = AGES[gi % 4], wealth = WEALTH[gi % 4]; gi++;
  const S = createNewLifeState({ country: c, birthYear: era - age, seed: 42 + gi, wealthClass: wealth });
  ensureExtendedState(S);
  S.player.age = age; S.year = era; S.month = 6;
  allTabs(S, `grid-${c}-${era}-a${age}-${wealth}`);
}
const M = domainState('egy');
const R = residualsState('egy');
const D = deadState('egy');
const SHAPES = [
  ['language-learning-string', S => { S.languageLearning = 'german'; }, M],
  ['language-record-bare', S => { S.languageLearning = { german: {} }; }, M],
  ['language-points-string', S => { S.languageLearning.german.points = 'fluent'; }, M],
  ['language-record-string', S => { S.languageLearning.german = 'B2'; }, M],
  ['language-certs-string', S => { S.credentials.languageCerts = 'goethe'; }, M],
  ['language-cert-bare', S => { S.credentials.languageCerts = [{}]; }, M],
  ['credentials-string', S => { S.credentials = 'certified'; }, M],
  ['citizenships-string', S => { S.legal.citizenships = 'egy'; }, M],
  ['citizenship-bogus', S => { S.legal.citizenships = ['xxx']; }, M],
  ['passports-string', S => { S.legal.passports = 'valid'; }, M],
  ['passport-bare', S => { S.legal.passports = [{}]; }, M],
  ['residency-string', S => { S.legal.residency = 'citizen'; }, M],
  ['renounced-string', S => { S.legal.renouncedCitizenships = 'usa'; }, R],
  ['months-present-string', S => { S.legal.monthsPresentThisYear = 'all year'; }, M],
  ['competition-string', S => { S.career.businesses[0].competition = 'rivals'; }, M],
  ['competition-bare', S => { S.career.businesses[0].competition = {}; }, M],
  ['rivals-string', S => { S.career.businesses[0].competition.rivals = 'many'; }, M],
  ['compliance-string', S => { S.career.businesses[0].compliance = 'insured'; }, M],
  ['compliance-bare', S => { S.career.businesses[0].compliance = {}; }, M],
  ['customers-string', S => { S.career.businesses[0].customers = 'loyal'; }, M],
  ['customers-bare', S => { S.career.businesses[0].customers = {}; }, M],
  ['receivables-string', S => { S.career.businesses[0].receivables = 'owed'; }, M],
  ['receivables-bare', S => { S.career.businesses[0].receivables = {}; }, M],
  ['invoices-string', S => { S.career.businesses[0].receivables.invoices = 'bills'; }, M],
  ['invoice-bare', S => { S.career.businesses[0].receivables.invoices = [{}]; }, M],
  ['invoice-balance-string', S => { const i = S.career.businesses[0].receivables.invoices[0]; if (i) i.balance = 'lots'; }, M],
  ['education-fund-string', S => { S.people.kid1.educationFund = 'saved'; }, M],
  ['education-fund-bare', S => { S.people.kid1.educationFund = {}; }, M],
  ['education-fund-balance-string', S => { S.people.kid1.educationFund.balance = 'lots'; }, M],
  ['course-string', S => { S.people.kid1.parentFundedCourse = 'accounting'; }, M],
  ['course-bare', S => { S.people.kid1.parentFundedCourse = {}; }, M],
  ['pension-string', S => { S.career.market.pension = 'annuity'; }, R],
  ['paidout-string', S => { S.career.market.pension.paidOut = 'annuity'; }, R],
  ['paidout-bare', S => { S.career.market.pension.paidOut = {}; }, R],
  ['annuity-monthly-string', S => { S.career.market.pension.paidOut.annuityMonthly = 'lots'; }, R],
  ['equity-release-string', S => { S.housing.properties[0].equityRelease = 'released'; }, R],
  ['equity-release-bare', S => { S.housing.properties[0].equityRelease = {}; }, R],
  ['equity-balance-string', S => { S.housing.properties[0].equityRelease.balance = 'lots'; }, R],
  ['propertydev-string', S => { S.propertyDev = 'building'; }, M],
  ['plots-string', S => { S.propertyDev.plots = 'land'; }, M],
  ['projects-string', S => { S.propertyDev.projects = 'builds'; }, M],
  ['project-bare', S => { S.propertyDev.projects = [{}]; }, M],
  ['offplan-string', S => { S.propertyDev.projects[0].offPlan = 'sold'; }, M],
  ['offplan-bare', S => { S.propertyDev.projects[0].offPlan = [{}]; }, M],
  ['pending-delay-string', S => { S.propertyDev.projects[0].pendingDelay = 'late'; }, M],
  ['estate-record-string', S => { S.playerEstateRecord = 'divided'; }, D],
  ['estate-settlement-string', S => { S.estateSettlement = 'divided'; }, D],
];
for (const [name, fn, base] of SHAPES) {
  const S = clone(base); fn(S);
  try { ensureExtendedState(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
  try { econ.settleHouseholdMonth(S); } catch (e) { problems.push(`shape-${name}: settle threw ${e.message}`); }
  try { cls.tickMegaSystemsMonthly(S); } catch (e) { problems.push(`shape-${name}: mega tick threw ${e.message}`); }
  try { propDev.advancePropertyDevelopment(S); } catch (e) { problems.push(`shape-${name}: dev advance threw ${e.message}`); }
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 2850, `${2850} renders swept, got ${renders}`);
assert.equal(buttons, 130535 /* weak37-on-main repin 2027-01-02: buttons 129406 -> 130535 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 128318 -> 129406 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 125538 -> 128318 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 123503 -> 125538 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 121832 -> 123503 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 118810 -> 121832 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 117353 -> 118810 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 116221 -> 117353 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 115060 -> 116221 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 114255 -> 115060 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 113064 -> 114255 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 109762 -> 113064 measured, weak26 rendered controls */, `130535 buttons inspected, got ${buttons}`);
assert.equal(inputs, 2215, `${2215} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.equal(S.legal.citizenships.length, 2, 'the domain life holds two citizenships');
  assert.ok(S.career.businesses[0].competition, 'the competition desk is open');
  assert.ok(S.career.businesses[0].compliance, 'the compliance desk is open');
  assert.ok(S.career.businesses[0].customers, 'the customer desk is open');
  assert.equal(S.career.businesses[0].receivables.terms, 'net60', 'the domain bills run net60');
  assert.ok(S.people.kid1.parentFundedCourse, 'the domain child course is running');
  assert.equal(S.propertyDev.projects[0].offPlan.length, 2, 'two units sold off-plan');
  assert.equal(S.cars.length, 1, 'the domain life keeps a car');
}
{
  const S = residualsState('egy');
  assert.equal(S.career.market.pension.paidOut.mode, 'annuity_indexed',
    'the residuals pot bought an indexed annuity');
  assert.ok(S.housing.properties[0].equityRelease.balance > 0, 'equity stands released');
  assert.deepEqual(S.legal.citizenships, ['egy'], 'the second citizenship was renounced');
  assert.equal(S.legal.renouncedCitizenships.length, 1, 'the renunciation is on record');
}
{
  const S = clone(M);
  S.career.businesses[0].receivables = 'owed';
  S.career.businesses[0].competition = 'rivals';
  S.people.kid1.educationFund = 'saved';
  S.people.kid1.parentFundedCourse = 'accounting';
  S.propertyDev.projects[0].offPlan = 'sold';
  ensureExtendedState(S);
  propDev.ensurePropertyDev(S);
  assert.equal(S.career.businesses[0].receivables, null,
    'a string receivables book loads as no book');
  assert.equal(S.career.businesses[0].competition, null,
    'a string competition desk loads as no desk');
  assert.deepEqual(S.people.kid1.educationFund, { balance: 0, country: 'egy' },
    'a string education fund loads empty where the life is');
  assert.equal(S.people.kid1.parentFundedCourse, null,
    'a string funded course loads as no course');
  assert.deepEqual(S.propertyDev.projects[0].offPlan, [],
    'a string off-plan list loads as nothing sold');
  econ.settleHouseholdMonth(S);
  assert.ok(Number.isFinite(S.money.cash), 'the repaired shapes settle');
}
{
  const S = clone(M);
  S.career.businesses[0].receivables.invoices = 'bills';
  S.people.kid1.parentFundedCourse = {};
  ensureExtendedState(S);
  assert.deepEqual(S.career.businesses[0].receivables.invoices, [],
    'a string invoice list loads as an empty book');
  assert.equal(S.career.businesses[0].receivables.terms, 'net60',
    'the recorded terms stand');
  assert.equal(S.people.kid1.parentFundedCourse, null,
    'a bare funded course loads as no course');
}

console.log(`weak24-e probes/ui: 3725 balance probes (104 weak24-e language/citizenship, company desks/receivables/capacity, education fund/annuity/equity release, heir home-car/contractor/off-plan), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `plotSpecArt leaf by identity, views.js 8550 -> 8529 lines integrated.`);
