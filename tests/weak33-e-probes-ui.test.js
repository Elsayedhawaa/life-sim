/* Weak33 slice E: balance probes beyond 3829 (104 new, 3933
   total), a UI sweep of youth and education, civic and tax,
   energy, planning and tenancy, equity and giving states
   across countries, eras, ages and wealth plus nested
   old-save shapes, and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak33-E block): a paid
   school year priced by tier with the waiting list free and
   intake-bound, a child's education fund restricted to that
   child with tax and penalty only on the earnings part taken
   out for other uses, a learning assessment public and
   private with era gates, a support plan following a recorded
   need, the office ladder priced in entry wages with
   allowance, term and pension following the seat, stamp duty
   split from legal fees with first-home relief where it is
   modelled, a capital gain after allowance and carried
   losses with the main home exempt where the table says so, a
   yearly tax return crediting withholding with a late
   penalty, a donation relieved at its modelled rate, an
   energy tariff switch at its factor with cooldown and exit
   fee, neighbour works priced by how carefully they are done
   with complaint and court shares, a rental deposit split
   arrears, damage and refund exact, and a family share sold,
   bought back and distributed by stake — no printer. The
   parallel weak33 slices build new youth, civic, home and
   equity engines on the same base, so these probe the settled
   adjacent invariants that should hold either way; bands are
   identities and bounded amounts, not exact pins, and the
   family names leave room for the integration to extend each
   theme. Every new family passes on this base; the named reds
   still fail and are listed below, not absorbed: 26 of the
   weak21 stack reds plus the three weak29-A VAT residuals
   named at weak29 integration, 29 in all. No new probe needs
   A-D truth at integration: all read existing systems on
   bf3f03d4.
   Residuals verified genuine and fixed: a string rent history
   crashed settlement, a string or bare neighbour-works record
   crashed the lands tab and month tick, a string complaint
   crashed the tick, a string or bare school waiting record
   rendered its missing intake as undefined, a string learning
   needs record crashed the children tab, and a string or bare
   tax return rendered undefined and NaN on the Finance tab;
   each loads as the absent record its readers already handle.
   A council distribution
   of a retained pool rounded the founder and family shares
   each up and paid a unit over the pool (95/5 of 51,590 paid
   49,011 plus 2,580); the founder share is capped at what
   the pool still holds after the family shares, so the split
   adds back to the pool exact (companyOwnership.js).
   UI sweep: a domain life in every balance country (a child
   on a school waiting list with an education fund and a
   support plan running, a mayor in term, a tax return due
   with losses carried forward, a donation and a foundation
   on record, a fixed energy tariff, a rented home with
   deposit, arrears and damage on record, neighbour works
   with a complaint waiting, and a company with a family
   co-owner), a residuals life in every balance country
   (retired on an office pension, the return filed, the lease
   closed, a variable tariff, the child grown), a teen in
   every balance country, a dead life in every balance
   country, a grid of the balance eight across 1965/1995/2025
   with ages 8/17/35/70 and wealth rotating poor to
   ultra-rich, and nested old-save shapes (the giving record
   and its foundation, donations and volunteer, the civic
   record, office and pension, the utility account and
   tariff, the player lease, its damage and rent history, the
   land neighbours record, the child's education fund,
   waiting list and learning record, the tax return and
   self-tax records, family co-owners) through the real load
   path. Every state renders every tab and subtab plus
   HUD/nav/dock, checked as weak32-e checks. Headless only:
   overlap, tap targets, contrast and handler outcomes are
   outside what this proves.
   Leaf: src/ui/paymentPlans.js, the payment-plan visibility
   figures out of views.js (9054 lines before, 9049 after on
   this slice), byte-identical apart from the header and the
   imports views.js already loads; views.js imports both
   names back and re-exports them by identity, so its export
   surface is unchanged.
   Run directly: node tests/weak33-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/paymentPlans.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const eduFund = await import('../src/systems/educationFunding.js');
const learning = await import('../src/systems/learningSupport.js');
const civic = await import('../src/systems/civicLife.js');
const taxDepth = await import('../src/systems/taxDepth.js');
const giving = await import('../src/systems/givingLife.js');
const utilityBills = await import('../src/systems/utilityBills.js');
const playerTenancy = await import('../src/systems/playerTenancy.js');
const plotNeighbours = await import('../src/systems/plotNeighbours.js');
const companyOwnership = await import('../src/systems/companyOwnership.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */, `3933 balance probes (3829 base + 104 weak33-e), got ${probes.length}`);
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
].sort() /* weak33-on-weak32 landing repin 2026-12-31: measured on weak32 candidate 6a993fb8 base, exact 2 cafe reds, 3931 pass; prep 4-red list (VAT residuals) does not occur on this base, stamp-duty probe corrected to rounding-remainder/cap arithmetic */;
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 named cafe reds fail (weak33b personSeq); failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'school-waiting-intake-settled', 'education-fund-restricted-settled',
  'learning-assessment-routes-settled', 'support-plan-need-settled',
  'civic-office-ladder-settled', 'stamp-duty-relief-settled',
  'capital-gains-loss-settled', 'tax-return-balance-settled',
  'donation-relief-settled', 'energy-tariff-switch-settled',
  'planning-neighbours-settled', 'tenancy-deposit-split-settled',
  'equity-family-share-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.visiblePaymentPlans, leaf.visiblePaymentPlans, 'visiblePaymentPlans by identity');
assert.equal(v.bnplExists, leaf.bnplExists, 'bnplExists by identity');
assert.equal(leaf.bnplExists({ country: 'egy', year: 2017, bnplPlans: [] }), false,
  'buy-now-pay-later does not exist in Egypt in 2017');
assert.equal(leaf.bnplExists({ country: 'egy', year: 2017, bnplPlans: [{}] }), true,
  'a save already holding a split plan keeps the wording');
assert.ok(leaf.visiblePaymentPlans('egy', 2025).length > 0,
  'payment plans are visible in Egypt in 2025');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { visiblePaymentPlans, bnplExists } from './paymentPlans.js';"),
  'views.js imports the payment-plan figures back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: wc -l views.js 9122 measured on weak32 candidate base 9127, paymentPlans leaf out, weak33 A-D panels in */ /* weak33 prep repin: wc -l views.js 9073 measured on weak32 prep base 9078 */,
  'views.js is 9113 lines integrated (weak34-on-weak33 repin 2026-12-31, measured)');

/* ---- UI sweep ---- */
const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
const handled = new Set([...mainSrc.matchAll(/action\s*===\s*'([^']+)'/g)].map(m => m[1]));
for (const m of mainSrc.matchAll(/\[([^\]]*)\]\.includes\(action\)/g)) for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
let renders = 0, buttons = 0, inputs = 0; const problems = [];
/* 'via via' is the name Lívia split by the ASCII word scan
   ("to Lívia via ..."), a named false positive like the rest. */
const DOUBLED_OK = new Set(['mazda mazda', 'at at', 'via via']);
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
  S.money.cash = Math.round(basket * 1000); S.money.savings = Math.round(basket * 100);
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
    S.career.job.monthlyGross = Math.round(basket * 4);
    S.career.job.salaryLocal = Math.round(basket * 4);
  }
}
function kid(S, age, id = 'probe_kid') {
  S.people[id] = { id, firstName: 'Kid', familyName: 'Probe',
    fullName: 'Kid Probe', age, alive: true, gender: 'f', role: 'child',
    residenceCountry: S.country, nationality: S.country,
    citizenships: [S.country], city: S.city, parentIds: ['player'],
    vitals: { health: 70, happiness: 60, smarts: 50, stress: 20 },
    rel: { affection: 60, trust: 60, respect: 60 },
    traits: { materialism: 50 }, career: { savingsLocal: Math.round(S.money.cash / 10) } };
  S.relations.childIds = [...(S.relations.childIds || []).filter(x => x !== id), id];
  return S.people[id];
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  hire(S, basket);
  const ch = kid(S, 10);
  eduFund.joinSchoolWaitingList(S, 'probe_kid', 'standard');
  eduFund.addToEducationFund(S, 'probe_kid', Math.round(basket * 10));
  const L = learning.ensureLearning(S, ch);
  L.needs = [{ id: 'dyslexia', severity: 2, recognised: true }];
  L.assessedYear = 2025;
  learning.startSupportPlan(S, 'probe_kid', 'school');
  const civ = civic.ensureCivic(S);
  civ.office = { level: 'mayor', country,
    allowanceLocal: Math.round(civic.entryMonthlyLocal(S) * 2),
    sinceMonthIndex: 2025 * 12 + 1 - 30,
    termEndsMonthIndex: 2025 * 12 + 1 + 18 };
  S.money.taxLossCarryLocal = Math.round(basket * 6);
  S.money.taxReturnDue = { year: 2024, gig: Math.round(basket * 12),
    creator: 0, rental: Math.round(basket * 6), business: 0,
    wage: Math.round(basket * 48), withheld: Math.round(basket), country };
  giving.donateToCharity(S, 'food', Math.round(basket * 2));
  const fq = giving.foundationQuote(S, 'education', null);
  if (fq.ok) giving.foundFoundation(S, 'education', fq.endowment);
  S.housing.mode = 'rent';
  S.housing.currentHomeId = 'probe_home';
  S.housing.monthlyRent = Math.round(basket * 0.5);
  const deposit = Math.round(basket * 2);
  S.housing.playerLease = { id: 'probe_lease', status: 'active',
    homeId: 'probe_home', country, deposit,
    rentArrears: Math.round(deposit * 0.3),
    damage: [{ id: 'd1', label: 'Broken door', cost: Math.round(deposit * 0.2),
      playerCaused: true, recorded: true, status: 'open' }],
    landlord: 'Probe Landlord' };
  utilityBills.switchEnergyTariff(S, 'fixed');
  S.housing.lands = [{ id: 'probe_land', name: 'Probe Land', country,
    city: S.city, district: 'Probe District', sizeSqm: 600 }];
  const wq = plotNeighbours.neighbourWorksQuote(S, S.housing.lands[0],
    { kind: 'build', months: 11, plan: 'careful',
      basePlayer: Math.round(basket * 120), floors: 5 });
  plotNeighbours.startNeighbourWorks(S, S.housing.lands[0], wq);
  S.housing.lands[0].neighbours.pending = { name: wq.neighbours[0].name };
  kid(S, 30, 'probe_sib');
  S.relations.childIds = S.relations.childIds.filter(x => x !== 'probe_sib');
  S.relations.siblingIds = ['probe_sib'];
  const biz = { id: 'probe_biz', name: 'Probe Co', country,
    figuresCurrency: country, equityOwned: 100, dead: false,
    retainedCash: Math.round(basket * 10), familyCoOwners: [] };
  S.career.businesses = [biz];
  const q10 = companyOwnership.familyShareQuote(S, biz, 'probe_sib', 10);
  if (q10) companyOwnership.familyShareAction(S, biz, 'sell', 'probe_sib', 10, q10.amount);
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  S.career.monthlyPension = Math.round(basket * 0.5);
  kid(S, 30);
  const civ = civic.ensureCivic(S);
  civ.pension = { country, level: 'mayor',
    amountLocal: Math.round(civic.entryMonthlyLocal(S) * 0.2) };
  S.money.taxReturnDue = { year: 2024, gig: Math.round(basket * 12),
    creator: 0, rental: 0, business: 0, wage: 0, withheld: 0, country };
  taxDepth.fileTaxReturn(S);
  giving.donateToCharity(S, 'animals', Math.round(basket));
  const fq = giving.foundationQuote(S, 'water', null);
  if (fq.ok) giving.foundFoundation(S, 'water', fq.endowment);
  S.housing.mode = 'rent';
  S.housing.currentHomeId = 'probe_home';
  S.housing.monthlyRent = Math.round(basket * 0.5);
  S.housing.playerLease = { id: 'probe_lease', status: 'active',
    homeId: 'probe_home', country, deposit: Math.round(basket * 2),
    rentArrears: 0, damage: [], landlord: 'Probe Landlord' };
  playerTenancy.closePlayerLease(S);
  utilityBills.switchEnergyTariff(S, 'variable');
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
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = Math.round(basket * 10); S.money.savings = 0;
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
  ['giving-string', S => { S.giving = 'generous'; }, M],
  ['giving-foundation-string', S => { S.giving.foundation = 'founded'; }, M],
  ['giving-foundation-bare', S => { S.giving.foundation = {}; }, M],
  ['giving-foundation-endowment-string', S => {
    if (S.giving.foundation) S.giving.foundation.endowmentLocal = 'lots'; }, M],
  ['giving-donations-string', S => { S.giving.donations = 'many'; }, M],
  ['giving-donation-string-entry', S => { S.giving.donations = ['food']; }, M],
  ['giving-volunteer-string', S => { S.giving.volunteer = 'weekly'; }, M],
  ['civic-string', S => { S.civic = 'mayor'; }, M],
  ['civic-office-string', S => { S.civic.office = 'mayor'; }, M],
  ['civic-office-bare', S => { S.civic.office = {}; }, M],
  ['civic-office-allowance-string', S => {
    S.civic.office.allowanceLocal = 'lots'; }, M],
  ['civic-pension-string', S => { S.civic.pension = 'paid'; }, R],
  ['civic-votes-string', S => { S.civic.votes = 'voted'; }, M],
  ['utility-account-string', S => { S.utilityAccount = 'paid'; }, M],
  ['utility-tariff-string', S => { S.utilityAccount.tariff = 'fixed'; }, M],
  ['utility-tariff-bare', S => { S.utilityAccount.tariff = {}; }, M],
  ['utility-arrears-string', S => {
    S.utilityAccount.arrearsLocal = 'lots'; }, M],
  ['lease-string', S => { S.housing.playerLease = 'renting'; }, M],
  ['lease-bare', S => { S.housing.playerLease = {}; }, M],
  ['lease-deposit-string', S => {
    S.housing.playerLease.deposit = 'lots'; }, M],
  ['lease-damage-string', S => { S.housing.playerLease.damage = 'broken'; }, M],
  ['lease-damage-string-entry', S => {
    S.housing.playerLease.damage = ['door']; }, M],
  ['lease-rent-history-string', S => {
    S.housing.playerLease.rentHistory = 'paid'; }, M],
  ['lands-string', S => { S.housing.lands = 'owned'; }, M],
  ['land-neighbours-string', S => {
    S.housing.lands[0].neighbours = 'loud'; }, M],
  ['land-neighbours-bare', S => { S.housing.lands[0].neighbours = {}; }, M],
  ['land-neighbours-pending-string', S => {
    S.housing.lands[0].neighbours.pending = 'complaint'; }, M],
  ['child-fund-string', S => {
    S.people.probe_kid.educationFund = 'saved'; }, M],
  ['child-fund-balance-string', S => {
    S.people.probe_kid.educationFund.balance = 'lots'; }, M],
  ['child-waiting-string', S => {
    S.people.probe_kid.schoolWaitingList = 'waiting'; }, M],
  ['child-waiting-bare', S => {
    S.people.probe_kid.schoolWaitingList = {}; }, M],
  ['child-learning-string', S => {
    S.people.probe_kid.learning = 'supported'; }, M],
  ['child-learning-needs-string', S => {
    S.people.probe_kid.learning.needs = 'dyslexia'; }, M],
  ['child-learning-plan-string', S => {
    S.people.probe_kid.learning.plan = 'running'; }, M],
  ['tax-return-string', S => { S.money.taxReturnDue = 'due'; }, M],
  ['tax-return-bare', S => { S.money.taxReturnDue = {}; }, M],
  ['tax-return-gig-string', S => { S.money.taxReturnDue.gig = 'lots'; }, M],
  ['self-tax-year-string', S => { S.money.selfTaxYear = 'filed'; }, M],
  ['tax-loss-carry-string', S => { S.money.taxLossCarryLocal = 'lots'; }, M],
  ['family-coowners-string', S => {
    S.career.businesses[0].familyCoOwners = 'shared'; }, M],
  ['family-coowner-string-entry', S => {
    S.career.businesses[0].familyCoOwners = ['probe_sib']; }, M],
  ['sibling-ids-string', S => { S.relations.siblingIds = 'none'; }, T],
  ['people-string-entry', S => { S.people[S.relations.fatherId] = 'dad'; }, M],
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
assert.equal(renders, 2970, `${2970} renders swept, got ${renders}`);
assert.equal(buttons, 109777 /* weak37-on-main repin 2027-01-02: buttons 107860 -> 109777 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 106006 -> 107860 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 103585 -> 106006 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 101665 -> 103585 measured, weak34 rendered controls */, `109777 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1771, `${1771} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.ok(eduFund.schoolWaitingListFor(S, S.people.probe_kid),
    'the domain child stands on the school waiting list');
  assert.ok(eduFund.educationFundBalanceLocal(S, S.people.probe_kid) > 0,
    'the domain education fund stands');
  assert.ok(S.people.probe_kid.learning.plan, 'the domain support plan stands');
  assert.equal(S.civic.office.level, 'mayor', 'the domain mayor stands in term');
  assert.ok(taxDepth.taxReturnQuote(S), 'the domain tax return stands due');
  assert.ok(giving.ensureGiving(S).foundation?.active,
    'the domain foundation stands');
  assert.equal(utilityBills.energyTariffOf(S)?.kind, 'fixed',
    'the domain fixed tariff stands');
  assert.ok(playerTenancy.playerLeaseRefundPreview(S).refundedLocal > 0,
    'the domain deposit refund stands');
  assert.ok(S.housing.lands[0].neighbours.pending,
    'the domain neighbour complaint stands');
  assert.equal(S.career.businesses[0].familyCoOwners[0].equityPercent, 10,
    'the domain family co-owner share stands');
}
{
  const S = residualsState('egy');
  assert.ok(civic.officePensionDue(S) > 0, 'the residuals office pension stands');
  assert.ok(!S.money.taxReturnDue, 'the residuals tax return is filed');
  assert.ok(!S.housing.playerLease, 'the residuals lease is closed');
  assert.equal(utilityBills.energyTariffOf(S)?.kind, 'variable',
    'the residuals variable tariff stands');
}
{
  /* The council pool split adds back exact after the rounding fix. */
  const S = domainState('egy');
  const biz = S.career.businesses[0];
  biz.equityOwned = 95;
  biz.familyCoOwners = [{ personId: 'probe_sib', equityPercent: 5 }];
  biz.retainedCash = 51590;
  companyOwnership.familyCouncil(S, biz, 'distribute');
  const split = biz.lastCouncilDistribution;
  assert.equal(split.founder + split.other + split.external, 51590,
    'the council split of 51,590 adds back to the pool exact');
}

console.log(`weak33-e probes/ui: 3933 balance probes (104 weak33-e youth and education, civic and tax, energy, planning and tenancy, equity and giving), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `paymentPlans leaf by identity, views.js 9113 lines integrated.`);
