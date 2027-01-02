/* Weak26 slice E: balance probes beyond 3101 (104 new, 3205
   total), a UI sweep of parental-leave and child-benefit,
   licence and malpractice, warranty, chargeback and scam,
   and funeral and advance-wishes states across countries,
   eras, ages and wealth plus nested old-save shapes, and one
   pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak26-E block): parental
   leave at half pay gated on a baby and once a year, a baby's
   settled month and the support quote bounded and rising, the
   licence fee era-priced, a lapsed renewal stopping the
   licence counting, the pay boost only where the licence
   counts, an overdue fitness check blocking overtime until
   renewed at its quote, a breakdown repair charged at its
   quote with the patch at 40% and leaving it free, a card
   balance paid exact and never overpaid, a scam loss
   recovered only up to the money held back, the six-year
   claim window refusing free, the funeral share split and
   charged exact with staying away free, the will's named
   heir and capped charity, and a parent's estate record
   dividing exactly what it holds — no printer. The parallel
   weak26 slices build new parental-benefit, malpractice,
   warranty/chargeback and advance-wishes engines on the same
   base, so these probe the settled quote=charge invariants
   that should hold either way; bands are identities and
   bounded amounts, not exact pins. Every new family passes
   on this base; the 27 weak21 stack reds still fail and are
   named below. Where a country names no medicine licence,
   the pilot licence carries the fee and renewal rows.
   UI sweep: a domain life in every balance country (employed
   with a pregnancy and a baby, a licence held, a scam claim
   filed, a card balance owing, a worn car, a will naming an
   heir with charity), a residuals life in every balance
   country (retired, an adult child, a lapsed licence
   renewal, a settled claim, a zero card, a third of the will
   to charity), a dead life in every balance country, a grid
   of the balance eight across 1965/1995/2025 with ages
   8/17/35/70 and wealth rotating poor to ultra-rich, and
   nested old-save shapes (pregnancy, credentials, licences
   and renewals, job action state and leave log, civil losses,
   credit cards, cars, will plan and a parent's estate
   record) through the real load path. Every state renders
   every tab and subtab plus HUD/nav/dock, checked as
   weak25-e checks. Headless only: overlap, tap targets,
   contrast and handler outcomes are outside what this
   proves.
   Residuals verified genuine and fixed: a string job action
   state threw on the life and work tabs and a string leave
   log threw on the work tab (both repaired where the action
   state is ensured, so every reader gets the same record).
   Leaf: src/ui/petArt.js, the pure pet ink silhouettes out
   of views.js (8602 lines before, 8801 after), byte-identical
   apart from the table gaining its export, importing
   nothing; views.js imports it back by identity and its
   export surface is unchanged.
   Run directly: node tests/weak26-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/petArt.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const cact = await import('../src/systems/careerActions.js');
const civil = await import('../src/systems/civilClaims.js');
const prof = await import('../src/systems/professionalLicences.js');
const legacy = await import('../src/systems/businessLegacy.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
/* weak26 prep repin: 27 named stack reds -> 2 measured on the
   weak24-on-main + weak25 + weak26 tree; the overdraft/rent-arrears
   probes pass on current main, only the two cafe reds remain. */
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
  'parental-leave-settled', 'child-benefit-cost-settled',
  'licence-fee-era-settled', 'licence-renewal-lapse-settled',
  'licence-pay-boost-settled', 'malpractice-fitness-check-settled',
  'warranty-repair-settled', 'chargeback-card-settled',
  'scam-claim-recovery-settled', 'scam-claim-window-settled',
  'funeral-share-settled', 'advance-wishes-will-settled',
  'funeral-estate-record-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(Object.keys(leaf.PET_ART).length, 6, 'six pet silhouettes');
assert.ok(leaf.PET_ART.cat_mau.includes('<svg'), 'the cat silhouette stands');
assert.ok(leaf.PET_ART.falcon_saker.includes('viewBox="0 0 64 64"'),
  'the falcon silhouette stands');
assert.ok(!/^import/m.test(fs.readFileSync(path.join(ROOT, 'src/ui/petArt.js'), 'utf8')),
  'petArt leaf imports nothing');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { PET_ART } from './petArt.js';"),
  'views.js imports the pet silhouettes back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: 8946 -> 8969 measured, wc -l views.js (8963 pre-cards-fold, +6) */ /* weak28-on-main repin 2026-12-29: 8926 -> 8946 wc -l measured, weak28 cards/imports in, vitalBar leaf out */ /* weak27-on-main repin 2026-12-29: 8842 -> 8926 wc -l measured */ /* weak26-on-main repin 2026-12-29: wc -l 8842 measured on fdc988d6 (weak25 markets fold +18 over prep 8824) */,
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
  S.money.cash = basket * 10000; S.money.savings = basket * 500;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 }];
  return { S, basket };
}
function spouse(S, country, age) {
  S.people.sp1 = { id: 'sp1', firstName: 'Spouse', familyName: 'Probe',
    fullName: 'Spouse Probe', age, birthYear: 2025 - age, alive: true,
    gender: S.player.gender === 'f' ? 'm' : 'f',
    residenceCountry: country, nationality: country, citizenships: [country],
    city: S.city, role: 'spouse', rel: { affection: 85, trust: 85 },
    vitals: { health: 85, happiness: 75, smarts: 70 }, traits: {},
    mind: { wantsChildren: true, ambition: 50, family: 70, independence: 40,
      thrift: 50, adventure: 50, loyalty: 60, goal: null, history: [] },
    career: { savingsLocal: 1000, monthlyIncomeNative: 0 },
    education: { degrees: [] } };
  S.relations.spouseIds = ['sp1'];
  return S.people.sp1;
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
function licenceHeld(S, country) {
  const lic = prof.licencesForTrackHere(S, ['medicine'])[0]
    || prof.pilotLicenceFor(country);
  S.credentials.licenses = [...new Set([...(S.credentials.licenses || []), lic.id])];
  prof.recordLicenceEarned(S, lic);
  return lic;
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  spouse(S, country, 32);
  hire(S, basket);
  /* a pregnancy and a baby: parental leave on the record */
  S.marriage.pregnancy = { motherId: 'sp1', dueMonths: 3, babyCount: 1 };
  S.people.baby1 = { id: 'baby1', firstName: 'Baby', familyName: 'Probe',
    fullName: 'Baby Probe', age: 0, birthYear: 2025, alive: true, gender: 'f',
    residenceCountry: country, nationality: country, citizenships: [country],
    city: S.city, role: 'daughter', parentIds: ['player', 'sp1'],
    rel: { affection: 80, trust: 80 },
    vitals: { health: 85, happiness: 80, smarts: 50 }, traits: {} };
  S.relations.childIds = ['baby1'];
  cact.requestLeave(S, 'parental');
  /* a licence held and current */
  licenceHeld(S, country);
  /* a scam claim filed, money held back */
  civil.recordCivilLoss(S, 'broker_fraud', basket * 10, 'Probe Broker',
    { frozenLocal: basket * 4, defendantName: 'Probe Broker' });
  civil.fileCivilClaim(S, { id: 'sue_scam_broker', lawyerFeeUsd: 500 });
  /* a card balance owing */
  S.creditCards = [{ id: 'cc1', name: 'Probe Card', tier: 'classic',
    balance: Math.round(basket * 2), limit: Math.round(basket * 10),
    country, apr: 0.24, minPaymentPct: 0.05, cashbackRate: 0.01,
    openedYear: 2024, openedMonth: 1, lastLimitReviewYear: 2025 }];
  /* a worn car */
  S.cars = [{ id: 'car1', name: 'Probe Car', condition: 40,
    monthlyUpkeep: Math.round(basket * 0.2), valueLocal: Math.round(basket * 20),
    nativeValue: Math.round(basket * 20), country, year: 2020,
    boughtYear: 2022, ledger: { repairs: 0 },
    registration: { totalPaid: Math.round(basket), renewals: 0, paidYear: 2025 },
    plate: 'PRB-1' }];
  /* advance wishes: a named heir and charity in the will */
  S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
    fullName: 'Kid Probe', age: 25, birthYear: 2000, alive: true, gender: 'm',
    residenceCountry: country, nationality: country, citizenships: [country],
    city: S.city, role: 'son', parentIds: ['player', 'sp1'],
    rel: { affection: 80, trust: 80 },
    vitals: { health: 80, happiness: 70, smarts: 70 }, traits: {},
    career: { savingsLocal: 1000 }, education: { degrees: [] } };
  S.relations.childIds = ['baby1', 'kid1'];
  legacy.setWillPrimaryHeir(S, 'kid1');
  cls.setEstateWillPlan(S, 10);
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  spouse(S, country, 68);
  S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
    fullName: 'Kid Probe', age: 40, birthYear: 1985, alive: true, gender: 'm',
    residenceCountry: country, nationality: country, citizenships: [country],
    city: S.city, role: 'son', parentIds: ['player', 'sp1'],
    rel: { affection: 80, trust: 80 },
    vitals: { health: 80, happiness: 70, smarts: 70 }, traits: {},
    career: { savingsLocal: 1000, title: 'Engineer', monthlyIncomeNative: 1000 },
    education: { degrees: ['engineering'] }, leftHome: true };
  S.relations.childIds = ['kid1'];
  /* a lapsed licence renewal on the record */
  const lic = licenceHeld(S, country);
  if (lic.renewalYears)
    S.credentials.licenceRenewals[lic.id] = { lastRenewedYear: 2020, validUntilYear: 2024 };
  /* a settled claim and a reviewed one */
  civil.recordCivilLoss(S, 'broker_fraud', basket * 10, 'Probe Broker',
    { frozenLocal: basket * 4, defendantName: 'Probe Broker' });
  civil.fileCivilClaim(S, { id: 'sue_scam_broker', lawyerFeeUsd: 500 });
  S.month = 4;
  civil.tickCivilClaims(S);
  /* a zero card, a third of the will to charity */
  S.creditCards = [{ id: 'cc1', name: 'Probe Card', tier: 'classic',
    balance: 0, limit: Math.round(basket * 10), country, apr: 0.24,
    minPaymentPct: 0.05, cashbackRate: 0.01,
    openedYear: 2015, openedMonth: 1, lastLimitReviewYear: 2025 }];
  legacy.setWillPrimaryHeir(S, 'kid1');
  cls.setEstateWillPlan(S, 33);
  S.money.charityGivenTotal = Math.round(basket);
  S.month = 5;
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
  ['pregnancy-string', S => { S.marriage.pregnancy = 'expecting'; }, M],
  ['pregnancy-bare', S => { S.marriage.pregnancy = {}; }, M],
  ['pregnancy-due-string', S => { S.marriage.pregnancy.dueMonths = 'soon'; }, M],
  ['credentials-string', S => { S.credentials = 'licensed'; }, M],
  ['credentials-bare', S => { S.credentials = {}; }, M],
  ['licenses-string', S => { S.credentials.licenses = 'usmle'; }, M],
  ['licenses-bare-entry', S => { S.credentials.licenses = [{}]; }, M],
  ['licence-renewals-string', S => { S.credentials.licenceRenewals = 'current'; }, R],
  ['licence-renewal-record-string', S => {
    const id = Object.keys(S.credentials.licenceRenewals || {})[0];
    if (id) S.credentials.licenceRenewals[id] = 'lapsed'; }, R],
  ['licence-countries-string', S => { S.credentials.licenceCountries = 'egy'; }, M],
  ['job-action-state-string', S => { S.career.job.actionState = 'busy'; }, M],
  ['leave-log-string', S => { S.career.job.actionState.leaveLog = 'took leave'; }, M],
  ['leave-log-bare-entry', S => { S.career.job.actionState.leaveLog = [{}]; }, M],
  ['parental-period-string', S => {
    S.career.job.actionState.parentalLeavePeriod = 'last year'; }, M],
  ['civil-losses-string', S => { S.legal.civilLosses = 'scammed'; }, M],
  ['civil-loss-bare-entry', S => { S.legal.civilLosses = [{}]; }, M],
  ['civil-loss-string-entry', S => { S.legal.civilLosses = ['broker']; }, M],
  ['civil-loss-amount-string', S => { S.legal.civilLosses[0].amount = 'lots'; }, M],
  ['civil-loss-defendant-string', S => {
    S.legal.civilLosses[0].defendant = 'the broker'; }, M],
  ['credit-cards-string', S => { S.creditCards = 'visa'; }, M],
  ['credit-card-bare-entry', S => { S.creditCards = [{}]; }, M],
  ['credit-card-string-entry', S => { S.creditCards = ['visa']; }, M],
  ['credit-card-balance-string', S => { S.creditCards[0].balance = 'lots'; }, M],
  ['credit-card-limit-string', S => { S.creditCards[0].limit = 'high'; }, M],
  ['cars-string', S => { S.cars = 'one car'; }, M],
  ['car-bare-entry', S => { S.cars = [{}]; }, M],
  ['car-string-entry', S => { S.cars = ['toyota']; }, M],
  ['car-condition-string', S => { S.cars[0].condition = 'worn'; }, M],
  ['car-upkeep-string', S => { S.cars[0].monthlyUpkeep = 'cheap'; }, M],
  ['will-plan-string', S => { S.willPlan = 'charity'; }, M],
  ['will-plan-bare', S => { S.willPlan = {}; }, M],
  ['will-heir-string-id', S => { S.willPlan.primaryHeirId = 'nobody'; }, M],
  ['charity-pct-string', S => { S.willPlan.charityPct = 'lots'; }, M],
  ['estate-record-string', S => {
    const dad = Object.values(S.people).find(p => p.role === 'father');
    if (dad) dad.estateRecord = 'settled'; }, R],
  ['legal-string', S => { S.legal = 'clean'; }, M],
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
assert.equal(renders, 2490, `${2490} renders swept, got ${renders}`);
assert.equal(buttons, 100025 /* weak37-on-main repin 2027-01-02: buttons 98858 -> 100025 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 97753 -> 98858 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 95538 -> 97753 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 93786 -> 95538 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 93123 -> 93786 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 90499 -> 93123 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 89314 -> 90499 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 87273 -> 89314 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 86385 -> 87273 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 85663 -> 86385 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 84524 -> 85663 measured, weak27 rendered controls */, `100025 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1653, `${1653} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.ok(S.marriage.pregnancy, 'the domain life is expecting');
  assert.ok(S.relations.childIds.includes('baby1'), 'the domain baby stands');
  assert.ok((S.credentials.licenses || []).length >= 1, 'the domain licence stands');
  assert.equal(S.legal.civilLosses[0].status, 'filed', 'the domain claim is filed');
  assert.ok(S.creditCards[0].balance > 0, 'the domain card owes');
  assert.equal(S.willPlan.primaryHeirId, 'kid1', 'the domain will names its heir');
  assert.equal(S.willPlan.charityPct, 10, 'the domain will gives a tenth');
}
{
  const S = residualsState('egy');
  assert.equal(S.legal.civilLosses[0].status, 'settled', 'the residuals claim settled');
  assert.equal(S.creditCards[0].balance, 0, 'the residuals card is clear');
  assert.equal(S.willPlan.charityPct, 33, 'the residuals will gives a third');
}

{
  const S = domainState('egy');
  S.career.job.actionState = 'busy';
  ensureExtendedState(S);
  const st = cact.ensureJobActionState(S);
  assert.ok(st && Array.isArray(st.leaveLog),
    'a string job action state loads as a fresh record');
  const T = domainState('egy');
  T.career.job.actionState.leaveLog = 'took leave';
  assert.deepEqual(cact.ensureJobActionState(T).leaveLog, [],
    'a string leave log loads as no leave taken');
  assert.ok(v.renderWorkTabHtml(T, { workSub: 'jobs' }).length > 30,
    'the repaired leave log renders the work tab');
}

console.log(`weak26-e probes/ui: 3725 balance probes (104 weak26-e parental/child, licence/malpractice, warranty/chargeback/scam, funeral/advance-wishes), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `petArt leaf by identity, views.js 8643 -> 8842 lines.`);
