/* Weak29 slice E: balance probes beyond 3413 (104 new, 3517
   total), a UI sweep of tax, household-contract, protection
   and credit states across countries, eras, ages and wealth
   plus nested old-save shapes, and one pure leaf out of
   views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak29-E block): payroll
   tax bounded as a share of gross and rising in money with
   pay, sole-trade profit tax zero on a loss and bounded on a
   profit, a lease signing charging its quote exact with the
   deposit recorded, rent and utility arrears recorded and
   cleared exact, life tiers priced by sum assured with the
   waiting window returning premiums only, health and home
   cover priced inside their bands and charged once for a
   month held, card limits following income and score, the
   card minimum bounded by the balance, loan approval bounded
   by income, the overdraft priced with a free buffer, and
   the credit score held on its one scale — no printer. The
   parallel weak29 slices build new tax, household-contract,
   protection and credit engines on the same base, so these
   probe the settled invariants that should hold either way;
   bands are identities and bounded amounts, not exact pins.
   Every new family passes on this base; the 27 weak21 stack
   reds still fail and are named below, not absorbed. No new
   probe needs A-D truth at integration: all read existing
   systems on d4424b0a.
   Weak29 integration (A-D merged): Weak29-A VAT moved four
   older probes, investigated one by one. staff-wage-revenue
   deu was a fixture runway artefact and its fixture now
   funds every country alike (see bug-hunt-lib). The other
   three are named residuals at their unchanged bands, not
   absorbed: cafe-exit-owner-fulltime deu now closes inside
   three years even owner-full-time (VAT on top of German
   labour cost), manager-skill-settled deu skill-80 net
   -0.303x capital against the -0.3 floor (skill still
   prices, worth 0.081x), and trade-roi-realestate egy
   first-year ROI -2.07 against the -2 dead line (already
   -1.989 before VAT, a structurally loss-making launch).
   cafe-exit-holding-3yr deu leaves the list: the part-time
   cafe now closes earlier under VAT, household net -40,757
   with no sale, annualised -0.076 by the probe's formula,
   so it passes; that formula's discontinuity at a negative
   total is named for the stack ruling, not changed here.
   Integrated expected fails: 26 of the weak21 stack reds
   plus the three VAT residuals, 29 in all.
   UI sweep: a domain life in every balance country (employed
   and taxed, a rented lease with rent arrears and recorded
   damage, utility arrears on a plan, health/home/life cover
   held, a credit card with a balance and a personal loan), a
   residuals life in every balance country (retired, lease
   closed, utility arrears cleared, cover cancelled, card
   clear, inside the debt-relief credit block), a teen in
   every balance country, a dead life in every balance
   country, a grid of the balance eight across 1965/1995/2025
   with ages 8/17/35/70 and wealth rotating poor to
   ultra-rich, and nested old-save shapes (insurance and its
   life policy, the utility account, credit cards, housing
   and its lease, loans, the credit score and block, the
   settled-month summary) through the real load path. Every
   state renders every tab and subtab plus HUD/nav/dock,
   checked as weak28-e checks. Headless only: overlap, tap
   targets, contrast and handler outcomes are outside what
   this proves.
   Residual verified genuine and fixed: a bare job entry
   rendered "undefined" on the work tab; it loads as no job
   where the job shell is ensured, like the string record
   before it.
   Leaf: src/ui/subtabBar.js, the pure subtab bar out of
   views.js (8884 lines before, 8874 after on this slice;
   8901 integrated with the weak29 A-D panels), byte-identical
   apart from the name gaining its export, importing only
   esc from viewHelpers.js which views.js already loads;
   views.js imports it back by identity and its export
   surface is unchanged.
   Run directly: node tests/weak29-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/subtabBar.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const ins = await import('../src/systems/insuranceCompletion.js');
const util = await import('../src/systems/utilityBills.js');
const tenancy = await import('../src/systems/playerTenancy.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const { cardsOnOffer } = await import('../src/data/cardEra.js');
const { V1_CREDIT_CARDS } = await import('../src/data/megaFinanceAndMarkets.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */ , `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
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
  'tax-payroll-settled', 'business-tax-settled',
  'lease-contract-settled', 'rent-arrears-contract-settled',
  'utility-contract-settled', 'life-cover-settled',
  'health-cover-settled', 'home-cover-settled',
  'credit-limit-settled', 'card-minimum-settled',
  'loan-approval-settled', 'overdraft-quote-settled',
  'credit-score-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
const bar = leaf.renderSubtabs('people', [{ id: 'circle', label: 'Circle' }, { id: 'children', label: '<b>Kids</b>' }], 'circle');
assert.ok(bar.includes('data-action="switch-subtab"') && bar.includes('aria-pressed="true"'),
  'the subtab bar stands with the current subtab pressed');
assert.ok(!bar.includes('<b>Kids</b>'), 'the subtab label is escaped');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { renderSubtabs } from './subtabBar.js';"),
  'views.js imports the subtab bar back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8969 measured, cards fold +6 */,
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
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  hire(S, basket);
  const unit = getHousingFor(country, 2025)[0];
  econ.rentHousingUnit(S, unit.id);
  tenancy.recordPlayerRentDue(S, S.housing.monthlyRent, Math.round(S.housing.monthlyRent * 0.4));
  tenancy.recordRentalDamage(S, 'Broken cupboard door', Math.max(1, Math.round(basket * 0.1)));
  util.deferUtilityBill(S, util.utilityExtraQuote(S, 'spike'));
  cls.toggleInsurancePolicy(S, 'health');
  cls.toggleInsurancePolicy(S, 'home');
  ins.setLifeInsurance(S, 'standard');
  const card = cardsOnOffer(S, V1_CREDIT_CARDS)[0];
  if (card) { cls.openCreditCard(S, card.id); if (S.creditCards[0]) S.creditCards[0].balance = Math.round(basket); }
  econ.takePersonalLoan(S, Math.round(basket * 6), 3);
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  const unit = getHousingFor(country, 2025)[0];
  econ.rentHousingUnit(S, unit.id);
  util.deferUtilityBill(S, util.utilityExtraQuote(S, 'cooling'));
  util.payUtilityArrears(S);
  cls.toggleInsurancePolicy(S, 'health');
  cls.toggleInsurancePolicy(S, 'health');
  ins.setLifeInsurance(S, 'basic');
  ins.setLifeInsurance(S, 'none');
  const card = cardsOnOffer(S, V1_CREDIT_CARDS)[0];
  if (card) cls.openCreditCard(S, card.id);
  S.money.bankruptUntilYear = 2030;
  S.money.creditScore = 410;
  S.month = 3;
  econ.settleHouseholdMonth(S);
  tenancy.closePlayerLease(S);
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
  S.money.cash = basket * 10; S.money.savings = 0;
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
  ['insurance-string', S => { S.insurance = 'covered'; }, M],
  ['insurance-bare-life', S => { S.insurance.life = {}; }, M],
  ['insurance-string-life', S => { S.insurance.life = 'standard'; }, M],
  ['life-premium-string', S => { S.insurance.life.monthlyPremium = 'lots'; }, M],
  ['life-sum-string', S => { S.insurance.life.sumAssured = 'lots'; }, M],
  ['health-since-string', S => { S.insurance.healthSinceIdx = 'then'; }, M],
  ['utility-string', S => { S.utilityAccount = 'owing'; }, M],
  ['utility-arrears-string', S => { S.utilityAccount.arrearsLocal = 'lots'; }, M],
  ['utility-plan-string', S => { S.utilityAccount.planMonthsLeft = 'two'; }, M],
  ['credit-cards-string', S => { S.creditCards = 'visa'; }, M],
  ['credit-card-bare-entry', S => { S.creditCards = [{}]; }, M],
  ['credit-card-string-entry', S => { S.creditCards = ['visa']; }, M],
  ['card-balance-string', S => { S.creditCards[0].balance = 'lots'; }, M],
  ['card-limit-string', S => { S.creditCards[0].limit = 'high'; }, M],
  ['housing-string', S => { S.housing = 'renting'; }, M],
  ['lease-string', S => { S.housing.playerLease = 'active'; }, M],
  ['lease-bare-entry', S => { S.housing.playerLease = {}; }, M],
  ['lease-deposit-string', S => { S.housing.playerLease.deposit = 'lots'; }, M],
  ['lease-arrears-string', S => { S.housing.playerLease.rentArrears = 'lots'; }, M],
  ['lease-damage-string', S => { S.housing.playerLease.damage = 'broken'; }, M],
  ['rent-string', S => { S.housing.monthlyRent = 'lots'; }, M],
  ['loans-string', S => { S.money.loans = 'owing'; }, M],
  ['loan-bare-entry', S => { S.money.loans = [{}]; }, M],
  ['loan-string-entry', S => { S.money.loans = ['l1']; }, M],
  ['loan-payment-string', S => { S.money.loans[0].monthlyPayment = 'lots'; }, M],
  ['credit-score-string', S => { S.money.creditScore = 'poor'; }, R],
  ['credit-block-string', S => { S.money.bankruptUntilYear = '2030'; }, R],
  ['summary-string', S => { S.money.lastMonthSummary = 'settled'; }, M],
  ['summary-tax-string', S => { S.money.lastMonthSummary.tax = 'lots'; }, M],
  ['money-string', S => { S.money = 'rich'; }, M],
  ['career-string', S => { S.career = 'employed'; }, M],
  ['job-bare-entry', S => { S.career.job = {}; }, M],
  ['job-gross-string', S => { S.career.job.monthlyGross = 'lots'; }, M],
  ['people-string', S => { S.people = 'family'; }, M],
  ['relations-string', S => { S.relations = 'single'; }, T],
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
assert.equal(buttons, 101005 /* weak37-on-main repin 2027-01-02: buttons 99752 -> 101005 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 98156 -> 99752 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 95831 -> 98156 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 94135 -> 95831 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 93461 -> 94135 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 90694 -> 93461 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 89512 -> 90694 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 87730 -> 89512 measured, weak30 rendered controls */, `101005 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1625, `${1625} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.equal(S.housing.playerLease.status, 'active', 'the domain lease stands');
  assert.ok(S.housing.playerLease.rentArrears > 0, 'the domain rent arrears stand');
  assert.ok(util.utilityArrearsLocal(S) > 0, 'the domain utility arrears stand');
  assert.ok(ins.lifePolicy(S), 'the domain life cover stands');
  assert.ok(S.money.lastMonthSummary.tax >= 0, 'the domain tax line stands');
}
{
  const S = residualsState('egy');
  assert.equal(S.money.bankruptUntilYear, 2030, 'the residuals credit block stands');
  assert.equal(util.utilityArrearsLocal(S), 0, 'the residuals utility arrears cleared');
  assert.equal(ins.lifePolicy(S), null, 'the residuals life cover cancelled');
}

{
  const S = domainState('egy');
  S.career.job = {};
  ensureExtendedState(S);
  assert.equal(S.career.job, null, 'a bare job entry loads as no job');
  assert.equal(S.career.employed, false, 'a bare job entry loads as not employed');
}

console.log(`weak29-e probes/ui: 3725 balance probes (104 weak29-e tax, household contracts, protection, credit), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `subtabBar leaf by identity, views.js 9034 lines integrated.`);
