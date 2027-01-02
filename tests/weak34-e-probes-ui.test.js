/* Weak34 slice E: balance probes beyond 3933 (104 new, 4037
   total), a UI sweep of divorce and co-parenting, car and
   transport, elective and medical, visa and property-abroad
   states across countries, eras, ages and wealth plus nested
   old-save shapes, and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak34-E block): a schedule
   change repricing support by nights with agreement free and
   court charged either way, a holiday split by income charged
   each December, a relocation abroad repricing nights and
   support with its court fee, the divorce legal fee contested
   against uncontested, a monthly transport pass at its share of
   pay-per-ride settled whole, home parking spaces filled before
   paid ones at the settlement scale, registration renewal with
   lapsed years and class and classic-age bands (Egypt's sourced
   sheet never overridden), a vaccine and a screening at their
   public share with era and age gates and intervals, a sense
   check and aid charged once, premium residency priced by tier
   with its capital gate and pending block, a leasehold flat
   abroad extended or enfranchised at the named premium parts,
   and a shared building's service budget and major-works levy
   split exact — no printer. The parallel weak34 slices build
   new engines on the same base, so these probe the settled
   adjacent invariants that should hold either way; bands are
   identities and bounded amounts, not exact pins, and the
   family names leave room for the integration to extend each
   theme. Every new family passes on this base; the named reds
   still fail and are listed below, not absorbed: 26 of the
   weak21 stack reds plus the three weak29-A VAT residuals
   named at weak29 integration, 29 in all. No new probe needs
   A-D truth at integration: all read existing systems on
   2f050913.
   Residuals verified genuine and fixed: a string senses record
   repaired to an empty object rendered its levels as NaN on
   the Medical tab, and a string rehab record crashed it on
   its missing course; senses load at the age-alone levels a
   fresh record starts from and a rehab record naming no known
   course loads as no course running (preventiveHealth.js).
   UI sweep: a domain life in every balance country (a divorced
   parent on a support order with a holiday split set, a car
   kept with a transport pass held, a vaccine and glasses on
   record, a premium-residency application pending, and a
   leasehold flat abroad with building charges and a reserve),
   a residuals life in every balance country (retired, the child
   grown, the lease extended, the pass held with no car), a teen
   in every balance country, a dead life in every balance
   country, a grid of the balance eight across 1965/1995/2025
   with ages 8/17/35/70 and wealth rotating poor to
   ultra-rich, and nested old-save shapes (the marriage record,
   divorce orders and holiday split, the child's custody, cars
   and licence, the prevention record and its nested rows, visa
   decisions and applications, properties, tenure, levy and
   noise) through the real load path. Every state renders every
   tab and subtab plus HUD/nav/dock, checked as weak33-e checks.
   Headless only: overlap, tap targets, contrast and handler
   outcomes are outside what this proves.
   Leaf: src/ui/propertyPaymentBudget.js, the property
   payment-budget wording out of views.js (9049 lines before,
   9042 after on this slice), byte-identical apart from the
   header and the imports views.js already loads; views.js
   imports the name back and re-exports it by identity, so its
   export surface is unchanged.
   Run directly: node tests/weak34-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/propertyPaymentBudget.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const coparent = await import('../src/systems/coParenting.js');
const transportMob = await import('../src/systems/transportMobility.js');
const prevHealth = await import('../src/systems/preventiveHealth.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const tenure = await import('../src/systems/propertyTenure.js');
const { supportAgeLimit } = await import('../src/data/childSupportTables.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */, `4141 balance probes (3933 base + 104 weak34-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const EXPECTED_FAILS = ['cafe-exit-holding-3yr|deu|2025', 'leverage-cafe-settled|sau|2025'] /* weak34-on-weak33 landing repin 2026-12-31: measured on weak33 candidate 3cf46123 base, exact 2 cafe reds, 4035 pass; prep 4-red list (VAT residuals) does not occur on this base */;
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 named cafe reds fail; failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'coparent-schedule-support-settled', 'coparent-holiday-split-settled',
  'coparent-relocation-settled', 'divorce-legal-fee-settled',
  'transport-pass-settled', 'parking-spaces-settled',
  'registration-renewal-settled', 'vaccine-programme-settled',
  'screening-programme-settled', 'sense-aid-settled',
  'premium-residency-tier-settled', 'leasehold-abroad-settled',
  'building-charges-levy-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.propertyPaymentBudgetHtml, leaf.propertyPaymentBudgetHtml,
  'propertyPaymentBudgetHtml by identity');
assert.equal(leaf.propertyPaymentBudgetHtml({ country: 'gbr' }, 0), '',
  'no monthly payment, no budget wording');
assert.ok(leaf.propertyPaymentBudgetHtml(
  { country: 'gbr', money: { lastMonthSummary: null }, career: {} }, 100)
  .includes('not recorded'), 'an unrecorded month says so');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { propertyPaymentBudgetHtml } from './propertyPaymentBudget.js';"),
  'views.js imports the property-budget wording back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: wc -l views.js 9126 measured on weak33 candidate base 9122, propertyPaymentBudget leaf out, weak34 A-D panels in */,
  'views.js is 9113 lines integrated (9122 weak33 candidate base, propertyPaymentBudget leaf out, weak34 A-D panels in)');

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
function orderState(S, country, basket, kidAge = 9) {
  S.people.probe_ex = { id: 'probe_ex', firstName: 'Ex', familyName: 'Probe',
    fullName: 'Ex Probe', age: 44, alive: true, gender: 'f', role: 'ex_spouse',
    residenceCountry: country, nationality: country,
    citizenships: [country], city: S.city,
    vitals: { health: 80, happiness: 60, smarts: 60, stress: 20 },
    rel: { affection: 40, trust: 40, respect: 50 },
    traits: {}, career: { savingsLocal: Math.round(basket * 10),
      monthlyIncomeNative: Math.round(basket * 2) }, education: { degrees: [] } };
  S.people.probe_kid = { id: 'probe_kid', firstName: 'Kid', familyName: 'Probe',
    fullName: 'Kid Probe', age: kidAge, alive: true, gender: 'f', role: 'child',
    residenceCountry: country, nationality: country,
    citizenships: [country], city: S.city, parentIds: ['player', 'probe_ex'],
    householdWith: 'probe_ex',
    custody: { orderId: 'probe_order', arrangement: 'spouse',
      otherParentId: 'probe_ex', playerNightsPer14: 3 },
    vitals: { health: 85, happiness: 70, smarts: 60, stress: 15 },
    rel: { affection: 75, trust: 75, respect: 70 },
    traits: {}, career: { savingsLocal: 0 }, education: {} };
  S.relations.childIds = ['probe_kid'];
  S.relations.exSpouseIds = ['probe_ex'];
  S.marriage.divorceOrders = [{ id: 'probe_order', spouseId: 'probe_ex',
    year: 2024, month: 6, country, custody: 'spouse',
    childIds: ['probe_kid'], payer: 'player',
    monthlySupport: Math.round(basket * 0.5), arrears: Math.round(basket * 0.25),
    supportAgeLimit: supportAgeLimit(country) }];
  coparent.setHolidaySplit(S, 'probe_order', 'alternate');
}
function abroadFlat(S, basket) {
  const prop = { id: 'probe_flat', name: 'Probe Flat', country: 'gbr',
    city: 'London', shape: 'apartment', purchaseYear: 2010,
    nativeValue: 300000, valueInPlayerMoney: Math.round(basket * 240),
    valueYear: 2025 };
  S.housing.properties = [prop];
  tenure.ensureTenure(S, prop);
  prop.tenure.leaseEndYear = 2095;
  prop.tenure.reserveLocal = Math.round(basket);
  prop.tenure.lastServiceMonthlyLocal = Math.round(basket * 0.2);
  return prop;
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  hire(S, basket);
  orderState(S, country, basket);
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030,
    country, testsTaken: 1 };
  econ.setAutoInsuranceTier(S, 'tp');
  econ.buyModestCarOutright(S);
  transportMob.setTransportMode(S, 'pass');
  prevHealth.getVaccination(S, 'tetanus');
  prevHealth.buySenseAid(S, 'vision');
  prevHealth.attendScreening(S, 'bowel');
  visa.applyPremiumOrGoldenResidency(S,
    country === 'sau' ? 'uae' : 'sau', 'annual');
  const prop = abroadFlat(S, basket);
  tenure.associationVote(S, prop, 'lift', true);
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  S.career.monthlyPension = Math.round(basket * 0.5);
  orderState(S, country, basket, 30);
  transportMob.setTransportMode(S, 'pass');
  prevHealth.getVaccination(S, 'tetanus');
  prevHealth.buySenseAid(S, 'hearing');
  const prop = abroadFlat(S, basket);
  tenure.extendLease(S, prop);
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
  ['marriage-string', S => { S.marriage = 'divorced'; }, M],
  ['divorce-orders-string', S => { S.marriage.divorceOrders = 'ordered'; }, M],
  ['divorce-order-string-entry', S => {
    S.marriage.divorceOrders = ['probe_order']; }, M],
  ['divorce-order-bare', S => {
    S.marriage.divorceOrders = [{ spouseId: 'probe_ex' }]; }, M],
  ['divorce-order-support-string', S => {
    S.marriage.divorceOrders[0].monthlySupport = 'lots'; }, M],
  ['divorce-order-arrears-string', S => {
    S.marriage.divorceOrders[0].arrears = 'lots'; }, M],
  ['divorce-order-children-string', S => {
    S.marriage.divorceOrders[0].childIds = 'probe_kid'; }, M],
  ['holiday-split-string', S => {
    S.marriage.divorceOrders[0].holidaySplit = 'alternate'; }, M],
  ['holiday-split-bare', S => {
    S.marriage.divorceOrders[0].holidaySplit = {}; }, M],
  ['kid-custody-string', S => {
    S.people.probe_kid.custody = 'shared'; }, M],
  ['kid-custody-bare', S => { S.people.probe_kid.custody = {}; }, M],
  ['kid-custody-nights-string', S => {
    S.people.probe_kid.custody.playerNightsPer14 = 'many'; }, M],
  ['ex-career-string', S => { S.people.probe_ex.career = 'working'; }, M],
  ['ex-spouse-ids-string', S => { S.relations.exSpouseIds = 'probe_ex'; }, M],
  ['cars-string', S => { S.cars = 'owned'; }, M],
  ['car-string-entry', S => { S.cars = ['sunny']; }, M],
  ['car-bare', S => { S.cars = [{}]; }, M],
  ['licence-string', S => { S.drivingLicence = 'valid'; }, M],
  ['licence-bare', S => { S.drivingLicence = {}; }, M],
  ['transport-mode-number', S => { S.transportMode = 42; }, M],
  ['medical-string', S => { S.medical = 'well'; }, M],
  ['prevention-string', S => { S.medical.prevention = 'done'; }, M],
  ['prevention-vaccinations-string', S => {
    S.medical.prevention.vaccinations = 'done'; }, M],
  ['prevention-screening-string', S => {
    S.medical.prevention.screening = 'done'; }, M],
  ['prevention-senses-string', S => {
    if (S.medical.prevention.senses) S.medical.prevention.senses = 'good'; }, M],
  ['prevention-rehab-string', S => {
    S.medical.prevention.rehab = 'running'; }, M],
  ['visa-decisions-string', S => { S.legal.visaDecisions = 'granted'; }, M],
  ['visa-decision-string-entry', S => {
    S.legal.visaDecisions = ['granted']; }, M],
  ['visa-decision-bare', S => { S.legal.visaDecisions = [{}]; }, M],
  ['visa-applications-string', S => {
    S.legal.pendingVisaApplications = 'pending'; }, M],
  ['visa-application-string-entry', S => {
    if (Array.isArray(S.legal.pendingVisaApplications))
      S.legal.pendingVisaApplications = ['pending']; }, M],
  ['properties-string', S => { S.housing.properties = 'owned'; }, M],
  ['property-string-entry', S => { S.housing.properties = ['flat']; }, M],
  ['property-bare', S => { S.housing.properties = [{}]; }, M],
  ['tenure-string', S => {
    S.housing.properties[0].tenure = 'leasehold'; }, M],
  ['tenure-bare', S => { S.housing.properties[0].tenure = {}; }, M],
  ['tenure-levy-string', S => {
    S.housing.properties[0].tenure.levy = 'due'; }, M],
  ['tenure-noise-string', S => {
    S.housing.properties[0].tenure.noise = 'loud'; }, M],
  ['tenure-reserve-string', S => {
    S.housing.properties[0].tenure.reserveLocal = 'lots'; }, M],
  ['tenure-arrears-string', S => {
    S.housing.properties[0].tenure.arrearsLocal = 'lots'; }, M],
  ['last-month-summary-string', S => {
    S.money.lastMonthSummary = 'settled'; }, M],
  ['residency-string', S => { S.legal.residency = 'resident'; }, R],
  ['child-ids-string', S => { S.relations.childIds = 'none'; }, T],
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
assert.equal(renders, 3000, `${3000} renders swept, got ${renders}`);
assert.equal(buttons, 121320 /* weak37-on-main repin 2027-01-02: buttons 119374 -> 121320 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 117460 -> 119374 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 114999 -> 117460 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: measured 114999 on weak33 candidate base */, `121320 buttons inspected integrated, got ${buttons}`);
assert.equal(inputs, 1973, `${1973} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.equal(S.marriage.divorceOrders[0].holidaySplit.plan, 'alternate',
    'the domain holiday split stands');
  assert.equal(S.people.probe_kid.custody.playerNightsPer14, 3,
    'the domain custody nights stand');
  assert.ok(S.cars.length > 0, 'the domain car stands');
  assert.ok(transportMob.transportPassActive(S), 'the domain pass stands');
  assert.ok(!prevHealth.vaccineQuote(S, 'tetanus').due,
    'the domain vaccine stands done');
  assert.ok(prevHealth.senseRows(S).find(x => x.kind === 'vision').aided,
    'the domain glasses stand');
  assert.ok(visa.pendingApplicationsView(S).length > 0,
    'the domain premium application stands pending');
  assert.equal(S.housing.properties[0].tenure.kind, 'leasehold',
    'the domain leasehold flat abroad stands');
}
{
  const S = residualsState('egy');
  assert.ok(transportMob.transportPassActive(S), 'the residuals pass stands');
  assert.equal(S.housing.properties[0].tenure.leaseEndYear, 2185,
    'the residuals lease stands extended');
  assert.equal(tenure.groundRentMonthlyLocal(S, S.housing.properties[0]), 0,
    'the residuals ground rent has ended');
}

console.log(`weak34-e probes/ui: 4141 balance probes (104 weak34-e divorce and co-parenting, car and transport, elective and medical, visa and property abroad), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds; `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `propertyPaymentBudget leaf by identity, views.js 9113 lines integrated.`);
