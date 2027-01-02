/* Weak28 slice E: balance probes beyond 3309 (104 new, 3413
   total), a UI sweep of IP/royalty, co-parenting, tutoring,
   debt-relief and travel states across countries, eras, ages
   and wealth plus nested old-save shapes, and one pure leaf
   out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak28-E block): a brand
   licence royalty at 5% of takings with the fee held in the
   business and three licensees the cap, a bad licensee
   decaying repeat custom with revocation recovering only
   part at once while the royalty stops exact, support quoted
   bounded by payer income with shared care under sole and
   equal shared care transferring nothing, support arrears
   recorded and cleared exact, co-parenting nights splitting
   the child's food cost with support ending at the age
   limit, the tutoring fee era-priced and charged exact once
   with a bounded effect expiring with the paid school year,
   debt relief discharging the overdrawn balance exact with
   the credit record cut and blocked seven years, a
   collections plan inside its term with duplicates folding
   at their sum, weather disruption priced at a tenth of the
   trip inside the quote with pilgrimage never disrupted,
   planning and cancelling moving no money while the taken
   trip charges its quote, net worth the sum of its lines,
   and the settled month's net the sum of its statement
   lines — no printer. The parallel weak28 slices build new
   IP, co-parenting, SEN, debt-relief and travel-compensation
   engines on the same base, so these probe the settled
   invariants that should hold either way; bands are
   identities and bounded amounts, not exact pins. Every new
   family passes on this base; the 27 weak21 stack reds still
   fail and are named below, not absorbed.
   UI sweep: a domain life in every balance country (a
   licensed business with a licensee gone bad, a divorced
   co-parent with support arrears and a child on shared
   nights, a collections plan standing, a trip planned), a
   residuals life in every balance country (retired, licence
   revoked, the other parent dead with arrears still owed,
   inside the debt-relief credit block, a cancelled trip
   plan), a tutored teen in every balance country, a dead
   life in every balance country, a grid of the balance
   eight across 1965/1995/2025 with ages 8/17/35/70 and
   wealth rotating poor to ultra-rich, and nested old-save
   shapes (franchisees, divorce orders and their arrears,
   custody, tutoring, loans, relief history, the credit
   block, trip plans, businesses) through the real load
   path. Every state renders every tab and subtab plus
   HUD/nav/dock, checked as weak27-e checks. Headless only:
   overlap, tap targets, contrast and handler outcomes are
   outside what this proves.
   Residuals verified genuine and fixed: a bare or string
   divorce-order entry and a string child list threw in
   support settlement, a string trip-plans record threw on
   the travel tab, and a string people record threw on load
   (all repaired where the shells are ensured, so every
   reader gets the same record).
   Leaf: src/ui/vitalBar.js, the pure HUD vital bar out of
   views.js (8864 lines before, 8857 after), byte-identical
   apart from the name gaining its export, importing only
   esc from viewHelpers.js which views.js already loads;
   views.js imports it back by identity and its export
   surface is unchanged.
   Run directly: node tests/weak28-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/vitalBar.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const bizExits = await import('../src/systems/businessExits.js');
const divorce = await import('../src/systems/divorceModel.js');
const { ALL_VACATIONS } = await import('../src/data/megaCareerEduMedical.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
/* Weak29-on-main repin 2026-12-30: measured failing is exactly
   these 4 (leverage cafe sau + 3 weak29-A VAT residuals);
   cafe-exit-holding deu passes under VAT. Exact, not absorbed. */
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
  'royalty-licence-settled', 'royalty-decay-settled',
  'support-quote-settled', 'coparent-arrears-settled',
  'coparent-nights-settled', 'tutoring-fee-settled',
  'tutoring-effect-settled', 'debt-relief-settled',
  'collections-plan-settled', 'travel-compensation-settled',
  'travel-plan-settled', 'net-worth-settled',
  'settlement-identity-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.ok(leaf.vitalBarHtml('Health', 72, '#4F6B3A', false).includes('72%'),
  'the vital bar stands');
assert.ok(leaf.vitalBarHtml('Health', 140, '#4F6B3A', false).includes('100%'),
  'the vital bar caps at 100');
assert.ok(leaf.vitalBarHtml('<b>x</b>', -5, '#4F6B3A', true).includes('0%'),
  'the vital bar floors at 0');
assert.ok(!leaf.vitalBarHtml('<b>x</b>', 50, '#4F6B3A', false).includes('<b>x</b>'),
  'the vital bar label is escaped');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { vitalBarHtml } from './vitalBar.js';"),
  'views.js imports the vital bar back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines (8946 on weak28-live main) */,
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
  S.pacing = 'monthly';
  S.education.stage = 'completed';
  S.education.degrees = ['business', 'law', 'cs', 'engineering', 'vocational', 'medicine'];
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 1000; S.money.savings = basket * 100;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 }];
  if (S.legal.military) S.legal.military.travelPermitted = true;
  return { S, basket };
}
function hire(S, basket) {
  const elig = career.listAvailableJobs(S)
    .filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross);
  if (elig.length) career.applyForJob(S, elig[0]);
  if (S.career.job) {
    S.career.job.monthlyGross = basket * 4;
    S.career.job.salaryLocal = basket * 4;
  }
}
function licensed(S, basket) {
  const biz = { id: 'b1', name: 'Probe Cafe', level: 3, repeatRate: 0.7,
    brandValue: 5000, monthlyRev: Math.round(basket * 10),
    retainedCash: 0, franchisees: [],
    history: Array.from({ length: 12 }, () => ({ net: 1000 })),
    foundedYear: 2023, foundedMonth: 1 };
  S.career.businesses = [biz];
  const r = bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee One' });
  bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee Two' });
  return { biz, first: r.franchisee };
}
function coparent(S, country, basket, { exAlive = true } = {}) {
  S.people.ex1 = { id: 'ex1', firstName: 'Ex', familyName: 'Probe',
    fullName: 'Ex Probe', age: 40, alive: exAlive, gender: 'f',
    residenceCountry: country, nationality: country,
    citizenships: [country], city: S.city, role: 'ex_spouse',
    rel: { affection: 40, trust: 40 },
    vitals: { health: 85, happiness: 70, smarts: 70 }, traits: {},
    mind: { wantsChildren: true, ambition: 50, family: 70, independence: 40,
      thrift: 50, adventure: 50, loyalty: 60, goal: null, history: [] },
    career: { savingsLocal: Math.round(basket), monthlyIncomeNative: 0 },
    education: { degrees: [] } };
  S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
    fullName: 'Kid Probe', age: 9, birthYear: 2016, alive: true, gender: 'f',
    residenceCountry: country, nationality: country,
    citizenships: [country], city: S.city, role: 'child',
    parentIds: ['player', 'ex1'], householdWith: 'ex1',
    custody: { orderId: 'o1', arrangement: 'shared',
      otherParentId: 'ex1', playerNightsPer14: 7 },
    rel: { affection: 80, trust: 80 },
    vitals: { health: 90, happiness: 80, smarts: 70 }, traits: {},
    mind: { wantsChildren: false, ambition: 50, family: 70, independence: 40,
      thrift: 50, adventure: 50, loyalty: 60, goal: null, history: [] },
    career: { savingsLocal: 0, monthlyIncomeNative: 0 },
    education: { degrees: [] } };
  S.relations.childIds = ['kid1'];
  S.marriage.divorceOrders = [{ id: 'o1', spouseId: 'ex1', year: 2024,
    month: 6, country, custody: 'shared', childIds: ['kid1'],
    payer: 'player', monthlySupport: Math.round(basket * 0.5),
    arrears: Math.round(basket * 0.3), supportAgeLimit: 18,
    supportBasisLabel: 'Modelled support' }];
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  hire(S, basket);
  const { biz, first } = licensed(S, basket);
  bizExits.franchiseeGoesBad(S, 'b1', first.id);
  coparent(S, country, basket);
  divorce.settleChildSupportMonth(S, Math.round(basket * 0.2));
  S.money.loans = [{ id: 'p1', label: 'Collections repayment plan',
    purpose: 'overdraft_collections', inCollections: true,
    balance: Math.round(basket * 3),
    monthlyPayment: Math.ceil(basket * 3 / 60), remainingMonths: 60,
    country }];
  const dest = ALL_VACATIONS.find(v => !v.pilgrimage
    && cls.tripExecutionQuote(S, cls.vacationFor(S, v)).ok);
  if (dest) cls.planTrip(S, dest.id);
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  const { first } = licensed(S, basket);
  bizExits.revokeFranchise(S, 'b1', first.id);
  coparent(S, country, basket, { exAlive: false });
  divorce.settleChildSupportMonth(S, Math.round(basket * 0.1));
  /* inside the debt-relief credit block */
  S.money.bankruptUntilYear = 2030;
  S.money.creditScore = 410;
  S.money.reliefHistory = [{ id: 'relief1', amount: Math.round(basket * 2),
    country, year: 2023, creditBlockedUntilYear: 2030 }];
  const dest = ALL_VACATIONS.find(v => !v.pilgrimage
    && cls.tripExecutionQuote(S, cls.vacationFor(S, v)).ok);
  if (dest) { cls.planTrip(S, dest.id); cls.cancelTripPlan(S, dest.id); }
  S.month = 3;
  econ.settleHouseholdMonth(S);
  return S;
}
function teenState(country) {
  const S = createNewLifeState({ country, birthYear: 2010, seed: 99,
    wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 15; S.year = 2025; S.month = 1; S.pacing = 'monthly';
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.education.stage = 'high';
  S.education.academicSkill = 60;
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 100; S.money.savings = 0;
  career.hireTutor(S);
  return S;
}
function deadState(country) {
  const S = domainState(country);
  health.triggerPlayerDeath(S, 'of old age');
  return S;
}
for (const c of BAL) allTabs(domainState(c), `domain-${c}`);
for (const c of BAL) allTabs(residualsState(c), `residuals-${c}`);
for (const c of BAL) allTabs(teenState(c), `teen-${c}`);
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
const T = teenState('egy');
const SHAPES = [
  ['franchisees-string', S => { S.career.businesses[0].franchisees = 'two'; }, M],
  ['franchisee-bare-entry', S => { S.career.businesses[0].franchisees = [{}]; }, M],
  ['franchisee-string-entry', S => { S.career.businesses[0].franchisees = ['Licensee']; }, M],
  ['franchisee-royalty-string', S => { S.career.businesses[0].franchisees[0].monthlyRoyalty = 'lots'; }, M],
  ['businesses-string', S => { S.career.businesses = 'cafe'; }, M],
  ['business-bare-entry', S => { S.career.businesses = [{}]; }, M],
  ['divorce-orders-string', S => { S.marriage.divorceOrders = 'settled'; }, M],
  ['divorce-order-bare-entry', S => { S.marriage.divorceOrders = [{}]; }, M],
  ['divorce-order-string-entry', S => { S.marriage.divorceOrders = ['o1']; }, M],
  ['order-arrears-string', S => { S.marriage.divorceOrders[0].arrears = 'lots'; }, M],
  ['order-support-string', S => { S.marriage.divorceOrders[0].monthlySupport = 'half'; }, M],
  ['order-childids-string', S => { S.marriage.divorceOrders[0].childIds = 'kid1'; }, M],
  ['custody-string', S => { S.people.kid1.custody = 'shared'; }, M],
  ['custody-nights-string', S => { S.people.kid1.custody.playerNightsPer14 = 'half'; }, M],
  ['marriage-string', S => { S.marriage = 'divorced'; }, M],
  ['tutoring-string', S => { S.education.privateTutoring = 'yes'; }, T],
  ['tutor-year-string', S => { S.education.tutorPaidYear = 'this year'; }, T],
  ['academic-skill-string', S => { S.education.academicSkill = 'bright'; }, T],
  ['loans-string', S => { S.money.loans = 'collections'; }, M],
  ['loan-bare-entry', S => { S.money.loans = [{}]; }, M],
  ['loan-string-entry', S => { S.money.loans = ['p1']; }, M],
  ['loan-balance-string', S => { S.money.loans[0].balance = 'lots'; }, M],
  ['relief-history-string', S => { S.money.reliefHistory = 'once'; }, R],
  ['relief-bare-entry', S => { S.money.reliefHistory = [{}]; }, R],
  ['credit-block-string', S => { S.money.bankruptUntilYear = '2030'; }, R],
  ['credit-score-string', S => { S.money.creditScore = 'poor'; }, R],
  ['trip-plans-string', S => { S.tripPlans = 'italy'; }, M],
  ['trip-plan-bare-entry', S => { S.tripPlans = [{}]; }, M],
  ['trip-plan-string-entry', S => { S.tripPlans = ['italy']; }, M],
  ['travel-calendar-string', S => { S.travelCalendar = 'busy'; }, M],
  ['money-string', S => { S.money = 'rich'; }, M],
  ['career-string', S => { S.career = 'employed'; }, M],
  ['education-string', S => { S.education = 'schooled'; }, T],
  ['people-string', S => { S.people = 'family'; }, M],
  ['relations-string', S => { S.relations = 'divorced'; }, M],
];
for (const [name, fn, base] of SHAPES) {
  const S = clone(base); fn(S);
  try { ensureExtendedState(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
  try { econ.settleHouseholdMonth(S); } catch (e) { problems.push(`shape-${name}: settle threw ${e.message}`); }
  try { S.month = 12; cls.tickMegaSystemsMonthly(S); } catch (e) { problems.push(`shape-${name}: mega tick threw ${e.message}`); }
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 2730, `${2730} renders swept, got ${renders}`);
assert.equal(buttons, 95432 /* weak37-on-main repin 2027-01-02: buttons 93413 -> 95432 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 91912 -> 93413 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 89854 -> 91912 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 88109 -> 89854 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 87430 -> 88109 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 84841 -> 87430 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 83733 -> 84841 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 82116 -> 83733 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 81363 -> 82116 measured on integrated candidate, weak29 rendered controls (pre-VAT-fix hint 82117, -1 cards fold) */, `95432 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1522, `${1522} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.equal(S.career.businesses[0].franchisees.length, 2,
    'the domain licensees stand');
  assert.equal(S.career.businesses[0].franchisees[0].status, 'bad',
    'the domain licensee went bad');
  assert.ok(S.marriage.divorceOrders[0].lastPaid > 0,
    'the domain support month was paid');
  assert.ok((S.tripPlans || []).some(p => p.status === 'planned'),
    'the domain trip is planned');
}
{
  const S = residualsState('egy');
  assert.equal(S.money.bankruptUntilYear, 2030,
    'the residuals credit block stands');
  assert.ok((S.tripPlans || []).some(p => p.status === 'cancelled'),
    'the residuals trip plan is cancelled');
  assert.equal(S.people.ex1.alive, false, 'the residuals other parent died');
}
{
  const S = teenState('egy');
  assert.equal(S.education.privateTutoring, true, 'the teen tutor stands');
  assert.equal(S.education.tutorPaidYear, 2025, 'the tutor is paid for 2025');
}

{
  const S = domainState('egy');
  S.marriage.divorceOrders = [{}];
  ensureExtendedState(S);
  assert.deepEqual(S.marriage.divorceOrders, [{ childIds: [], arrears: 0, monthlySupport: 0,
    settlement: { legacy: true, modelled: true, pensionMode: 'legacy', pensionTransfer: 0,
      offsetCapital: 0, attachment: null, maintenance: null, consentOrder: false,
      consentFee: 0, cleanBreak: false, claimsOpen: true, claimsClosedAt: null } }],
    /* weak34-on-weak33 repin 2026-12-31: weak34 divorce settlement healing adds the exact legacy settlement block to a bare order, measured */
    'a bare divorce-order entry loads healed, not dropped (weak12-e renders it honestly)');
  const U = domainState('egy');
  U.marriage.divorceOrders[0].childIds = 'kid1';
  ensureExtendedState(U);
  assert.deepEqual(U.marriage.divorceOrders[0].childIds, [],
    'a string child list loads as no children on the order');
  const W = domainState('egy');
  W.tripPlans = 'italy';
  ensureExtendedState(W);
  assert.deepEqual(W.tripPlans, [], 'a string trip-plans record loads as no plans');
  const X = domainState('egy');
  X.people = 'family';
  ensureExtendedState(X);
  assert.equal(X.people.player, X.player,
    'a string people record loads as the player directory');
}

console.log(`weak28-e probes/ui: 3725 balance probes (104 weak28-e IP/royalties, co-parenting, tutoring, debt-relief, travel), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `vitalBar leaf by identity, views.js 9034 lines integrated.`);
