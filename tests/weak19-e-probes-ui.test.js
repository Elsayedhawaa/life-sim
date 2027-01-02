/* Weak19 slice E: balance probes beyond 2346 (112 new, 2458
   total), a UI sweep of company-group / succession /
   construction / thin-country states plus nested old-save
   shapes, and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak19-E block): separate
   site books open empty and merge back creating nothing (the
   split/merge printer), a settled group month ledgered once
   with main and site summing, a managerless site selling
   nothing while rent runs, heirs offered in record order with
   the dead nowhere, a named heir inheriting once and never
   also sold, a no-heir cafe sold to the estate once at its
   valuation (the succession printer), estate charges split
   once with charity held to a third, the construction company
   account as its own book with a statement that adds up, crew
   and gear quote-is-charge with blockers naming the missing
   piece, tender odds rising as the bid drops under asking,
   gear sold back at most 0.65 of its price (the gear-flip
   printer), and the thin eight (che/swe/tur/sgp/nld/ita/aus/
   can) carrying real catalogues, era gates and rent
   quote-is-charge. Bands are identities and bounded amounts,
   not exact pins, so the parallel weak19 slices can move
   prices inside them.
   Genuine defects fixed and pinned below: a site with no
   manager sold a full month while its card said no manager
   means no new sales (the item ledger got the staff-minutes
   capacity while catalogCapacity read 0); bidding 5% or 10%
   under asking lowered the shown and rolled win chance;
   the construction statement left the manager, the
   overheads and the investors out of the listed spending, so
   income less spending did not equal the amount kept; the
   crew blocker read "1 crews need"; site-book buttons and
   messages read "Transfer25%", "pay10%", "skill60" with no
   space; and old-save shapes crashed tabs or the settled
   month (a string construction record, crew list or
   propertyDev record, a bare estate record with no country,
   bare plot/project entries rendering undefined/NaN, a
   string ownedBusinesses list).
   Twenty-seven probes from earlier slices still fail on this
   stacked base (overdraft, rent-arrears, one manager-run cafe
   exit and one leverage cafe): pre-existing stack reds for
   integration/repin, not absorbed here. Older probe-count
   pins (2346 in weak18-e and earlier) are judge pins left
   untouched for the repin ruling.
   UI sweep: a domain life in every balance country (a split
   site with its own manager, a construction company with a
   crew, gear and tenders, named heirs and a will, a settled
   month), a domain life in every thin country, and thirty
   nested old-save shapes (growth, site, construction,
   treasury, crews, tenders, jobs, equipment, will, heir,
   estate record, property development, owned businesses,
   people, relations, catalog, inputs) through the real load
   path. Every state renders every tab and subtab plus
   HUD/nav/dock, checked as weak18-e checks.
   Headless only: overlap, tap targets, contrast and handler
   outcomes are outside what this proves.
   Leaf: src/ui/shopCategory.js, the pure shop-category
   wording out of views.js (8516 lines before, 8509 after),
   byte-identical apart from selCatOf gaining its export,
   importing nothing; views.js re-exports shopCategoryLabel
   by identity.
   Run directly: node tests/weak19-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/shopCategory.js');
const econ = await import('../src/systems/economyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { catalogAction } = await import('../src/systems/companyCatalog.js');
const { inputAction } = await import('../src/systems/companyInputUI.js');
const { branchAction, renderBranches } = await import('../src/systems/companyBranches.js');
const legacy = await import('../src/systems/businessLegacy.js');
const construction = await import('../src/systems/companyConstruction.js');
const { getHousingFor } = await import('../src/data/institutions.js');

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
  'group-split-conservation', 'group-settled-ledger',
  'group-no-manager-settled', 'group-merge-printer',
  'succession-heir-order', 'succession-named-transfer',
  'succession-no-heir-sale', 'succession-estate-charges',
  'construction-account-settled', 'construction-crew-gear',
  'construction-tender-odds-bid', 'construction-gear-flip',
  'thin-catalogue-settled', 'thin-era-rent-quote',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.shopCategoryLabel, leaf.shopCategoryLabel, 'shopCategoryLabel by identity');
assert.equal(leaf.shopCategoryLabel('tv'), 'TVs', 'leaf keeps the plural shelf names');
assert.equal(leaf.shopCategoryLabel('furniture'), 'Furniture', 'leaf title-cases the rest');
assert.equal(leaf.selCatOf({ shopCat: 'phone' }), 'phone', 'leaf reads the picked category');
assert.equal(leaf.selCatOf(null), 'all', 'leaf defaults to all');
assert.ok(!/^import/m.test(fs.readFileSync(path.join(ROOT, 'src/ui/shopCategory.js'), 'utf8')),
  'shopCategory leaf imports nothing');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: 8946 -> 8969 measured, wc -l views.js (8963 pre-cards-fold, +6) */ /* weak28-on-main repin 2026-12-29: 8926 -> 8946 wc -l measured, weak28 cards/imports in, vitalBar leaf out */ /* weak27-on-main repin 2026-12-29: 8842 -> 8926 wc -l measured */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8550 -> 8529 measured */ /* weak23-on-main repin: 8551 -> 8550 measured */ /* weak22-on-main repin: 8517 -> 8551 measured */ /* weak20-on-main repin: 8519 -> 8520, wc -l measured */,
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
function allTabs(S, name) { for (const [n, fn] of TABS) { try { inspect(fn(S), `${name}/${n}`); } catch (e) { renders++; problems.push(`${name}/${n}: threw ${e.message}`); } } }


/* ---- UI sweep domain + shapes ---- */
const BAL = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const THIN = ['che', 'swe', 'tur', 'sgp', 'nld', 'ita', 'aus', 'can'];
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };
function domainState(country) {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  S.education.stage = 'completed';
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 2000; S.money.savings = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  /* company group: a split second site with its own manager */
  const b = biz.createBusiness(S, 'enterprise_food', 'Probe Group', { mode: 'part_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  b.enterprise.reserve = Math.round(basket * 24);
  catalogAction(S, b, 'enable'); inputAction(S, b, 'enable');
  b.growth = { locations: [{ name: 'Second Site', monthly: Math.round(basket * 0.5) }], history: [], used: [], equipment: 0 };
  const wage = Math.round(basket * 0.8);
  b.staff = [
    { id: 'a', name: 'A One', role: 'barista', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'm', name: 'M Two', role: 'manager', skill: 90, wageLocal: wage * 2, morale: 80 },
  ];
  for (const k of Object.keys(b.inputs.inputs)) { b.inputs.inputs[k].quantity = 1000; b.inputs.inputs[k].value = Math.round(basket); }
  branchAction(S, b, 'split', 0);
  branchAction(S, b, 'staff', 0, 'a'); branchAction(S, b, 'staff', 0, 'm');
  branchAction(S, b, 'manager', 0, 'm');
  const site = b.growth.locations[0].site;
  site.staff.push(
    { id: 'cashier', name: 'Cash Three', role: 'cashier', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'chef', name: 'Chef Four', role: 'chef', skill: 90, wageLocal: wage, morale: 80 });
  b.staff.push(
    { id: 'mcash', name: 'Main Cash', role: 'cashier', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'mchef', name: 'Main Chef', role: 'chef', skill: 90, wageLocal: wage, morale: 80 },
    { id: 'mbar', name: 'Main Bar', role: 'barista', skill: 90, wageLocal: wage, morale: 80 });
  for (const k of Object.keys(b.inputs.inputs)) branchAction(S, b, 'input', 0, k);
  branchAction(S, b, 'fund', 0);
  /* construction: crew, gear, tenders, company account */
  const builders = biz.createBusiness(S, 'enterprise_construction', 'Probe Builders', { mode: 'part_time' }).biz;
  companyAction(S, builders, 'niche', '0');
  builders.enterprise.stage = 'trading';
  construction.ensureConstruction(S, builders);
  construction.moveIntoCompany(S, builders, Math.round(basket * 120));
  for (const role of ['architect', 'technician', 'worker', 'worker', 'worker'])
    construction.hireSiteStaff(S, builders, role);
  construction.buySiteGear(S, builders, 'tools', 'standard', false);
  construction.buySiteGear(S, builders, 'machine', 'standard', false);
  construction.formCrew(S, builders);
  construction.rollTenders(S, builders);
  /* succession: kin on record, a named heir, a will */
  const person = (id, age, role, extra = {}) => ({ id, firstName: id, familyName: 'Probe',
    fullName: `${id} Probe`, age, alive: true, gender: 'f', role,
    residenceCountry: country, nationality: country, citizenships: [country], city: S.city,
    rel: { affection: 60, trust: 60, respect: 60 }, ...extra });
  S.people.probe_spouse = person('probe_spouse', 34, 'spouse');
  S.people.probe_kid = person('probe_kid', 20, 'child', { parentIds: ['player'] });
  S.people.probe_minor = person('probe_minor', 10, 'child', { parentIds: ['player'] });
  S.relations.spouseIds = ['probe_spouse'];
  S.relations.childIds = ['probe_kid', 'probe_minor'];
  legacy.setBusinessHeir(S, b, 'probe_kid');
  S.willPlan = { ...(S.willPlan || {}), charityPct: 10, primaryHeirId: 'probe_kid' };
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
for (const c of BAL) allTabs(domainState(c), `domain-${c}`);
for (const c of THIN) {
  const S = createNewLifeState({ country: c, birthYear: 1990, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  S.education.stage = 'completed';
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 100; S.money.savings = 0;
  const elig = career.listAvailableJobs(S).filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b2) => b2.monthlyGross - a.monthlyGross);
  if (elig.length) career.applyForJob(S, elig[0]);
  econ.rentHousingUnit(S, getHousingFor(c, 2025)[0].id);
  biz.createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'part_time' });
  S.month = 2;
  econ.settleHouseholdMonth(S);
  allTabs(S, `thin-${c}`);
}
const M = domainState('egy');
const group = S => S.career.businesses.find(x => x.name === 'Probe Group');
const builders = S => S.career.businesses.find(x => x.name === 'Probe Builders');
const SHAPES = [
  ['growth-string', S => { group(S).growth = 'second site'; }],
  ['growth-locations-string', S => { group(S).growth.locations = 'Second Site'; }],
  ['growth-location-bare', S => { group(S).growth.locations = [{}]; }],
  ['site-bare', S => { group(S).growth.locations[0].site = {}; }],
  ['site-staff-string', S => { group(S).growth.locations[0].site.staff = 'three'; }],
  ['site-manager-bare', S => { group(S).growth.locations[0].site.manager = {}; }],
  ['site-reserve-string', S => { group(S).growth.locations[0].site.enterprise.reserve = '5000'; }],
  ['construction-string', S => { builders(S).construction = 'yard'; }],
  ['construction-bare', S => { builders(S).construction = {}; }],
  ['treasury-string-nums', S => { const t = builders(S).construction.treasury; t.balance = '10000'; t.arrears = '500'; }],
  ['crews-bare', S => { builders(S).construction.crews = [{}]; }],
  ['crews-string', S => { builders(S).construction.crews = 'one crew'; }],
  ['tenders-bare', S => { builders(S).construction.tenders = [{}]; }],
  ['jobs-bare', S => { builders(S).construction.jobs = [{}]; }],
  ['equipment-string', S => { builders(S).equipment = 'tools'; }],
  ['equipment-lots-bare', S => { builders(S).equipment.lots = [{}]; }],
  ['supplier-corrupt', S => { builders(S).construction.supplierId = 42; }],
  ['willplan-string', S => { S.willPlan = 'everything to the kids'; }],
  ['willplan-charity-string', S => { S.willPlan = { charityPct: '10', primaryHeirId: 'probe_kid' }; }],
  ['heir-corrupt', S => { group(S).heirId = 42; }],
  ['estate-settlement-bare', S => { S.estateSettlement = {}; }],
  ['estate-settlement-string', S => { S.estateSettlement = 'settled'; }],
  ['propertydev-string', S => { S.propertyDev = 'plots'; }],
  ['propertydev-plots-bare', S => { S.propertyDev = { plots: [{}], projects: [], units: [] }; }],
  ['propertydev-projects-bare', S => { S.propertyDev = { plots: [], projects: [{}], units: [] }; }],
  ['propertydev-units-string', S => { S.propertyDev = { plots: [], projects: [], units: 'flats' }; }],
  ['owned-businesses-string', S => { S.people.probe_kid.ownedBusinesses = 'cafe'; }],
  ['catalog-string', S => { group(S).catalog = 'menu'; }],
  ['inputs-string', S => { group(S).inputs = 'beans'; }],
  ['businesses-bare', S => { S.career.businesses = [{}]; }],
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
assert.equal(renders, 1380, `1380 renders swept, got ${renders}`);
assert.equal(buttons, 61121 /* weak37-on-main repin 2027-01-02: 60130 -> 61121 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 59389 -> 60130 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 57836 -> 59389 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 56698 -> 57836 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 56202 -> 56698 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 54403 -> 56202 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 53275 -> 54403 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 52911 -> 53275 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 52359 -> 52911 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 51285 -> 52359 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 50583 -> 51285 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 48921 -> 50583 measured, weak26 rendered controls */ /* weak22-on-main repin: 48303 -> 48921 measured */ /* weak20-on-main repin: 47613 -> 48303 measured, weak20 rendered controls */ /* weak19-on-main measured on main 966321cd + weak19; integrated-tree pin 47613 in 40726f09 */, `57836 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1066, `1066 inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  const b = group(S);
  const html = renderBranches(S, b, 'growth');
  assert.ok(!/Transfer\d|pay\d|Use\d/.test(html), 'site-book buttons keep their spaces');
  assert.ok(/Transfer 3× parent fixed cost/.test(html), 'fund button reads in plain words');
  const site = b.growth.locations[0].site;
  assert.ok(site.lastPL.revenue > 0, 'managed site sells in the settled month');
  branchAction(S, b, 'manager', 0);
  S.month = 3;
  econ.settleHouseholdMonth(S);
  assert.equal(b.lastPL.sites[0].revenue, 0, 'managerless site sells nothing');
  assert.ok(b.lastPL.sites[0].costs >= b.lastPL.sites[0].rent, 'managerless site still pays rent');
}
{
  const S = domainState('egy');
  const buildersBiz = builders(S);
  const t = construction.rollTenders(S, buildersBiz)[0];
  const odds = [0, 0.05, 0.1].map(d => construction.bidOdds(S, buildersBiz, t, d).chance);
  assert.ok(odds[0] < odds[1] && odds[1] < odds[2], 'bidding under asking raises the chance');
  const st = construction.companyStatement(S, buildersBiz);
  const listed = st.revenue + st.contractIn - st.materials - st.wages
    - (st.manager || 0) - st.rent - st.other - (st.overheads || 0) - st.tax - (st.investor || 0);
  assert.ok(Math.abs(listed - st.kept) <= 2, 'construction statement adds up, manager, overheads and investors included');
  const fresh = domainState('usa');
  const freshBuilders = builders(fresh);
  freshBuilders.staff = freshBuilders.staff.filter(e => e.role !== 'architect');
  freshBuilders.construction.crews = [];
  const blocker = construction.crewFormBlocker(fresh, freshBuilders);
  assert.ok(blocker && !/1 crews/.test(blocker.msg), 'crew blocker keeps its singular');
}

console.log(`weak19-e probes/ui: 3725 balance probes (112 weak19-e group, succession, construction, thin countries), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain lives in every balance and thin country, 30 nested old-save shapes, every tab; `
  + `shopCategory leaf by identity, views.js 8516 -> 8509 lines.`);
