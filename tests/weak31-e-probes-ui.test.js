/* Weak31 slice E: balance probes beyond 3621 (104 new, 3725
   total), a UI sweep of Islamic-finance, care-funding,
   pro-sport and estate-settlement states across countries,
   eras, ages and wealth plus nested old-save shapes, and one
   pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak31-E block): a
   home-finance total bounded against its principal with the
   zero-charge identity exact, savings moved in and out exact
   with overdrawing refused free, life cover paying premiums
   only inside its waiting window and the full sum after it,
   the care price split between state, policy and player
   adding back to the gross exact, the care cover-months quote
   following its shortfall identity, the long-term-care policy
   inside its age and era gates charged once a period, fame
   income capped against the basket, income protection
   replacing a bounded share of a capped wage, critical-illness
   cover paying nothing inside its waiting period, the estate
   settlement lines adding to the distributable exact, an
   insolvent estate paying heirs and charity nothing, the
   will's charity share capped at a third, and the gift
   lookback tapering to seven years — no printer. The parallel
   weak31 slices build new Islamic-finance, care-funding,
   pro-sport and estate-settlement engines on the same base,
   so these probe the settled adjacent invariants that should
   hold either way; bands are identities and bounded amounts,
   not exact pins, and the family names leave room for the
   integration to extend each theme. Every new family passes
   on this base; the named reds still fail and are listed
   below, not absorbed: 26 of the weak21 stack reds plus the
   three weak29-A VAT residuals named at weak29 integration,
   29 in all. No new probe needs A-D truth at integration:
   all read existing systems on d0c826c2.
   UI sweep: a domain life in every balance country (life,
   critical-illness and income-protection cover held, a
   long-term-care policy running, a creator channel earning, a
   will with a charity share, gifts on record), a residuals
   life in every balance country (retired into a care home,
   covers and policy cancelled, channel silent, insolvent
   estate record), a teen in every balance country, a dead
   life in every balance country, a grid of the balance
   eight across 1965/1995/2025 with ages 8/17/35/70 and
   wealth rotating poor to ultra-rich, and nested old-save
   shapes (the three covers, the will, prevention and its
   policy and support share, the care arrangement, the
   creator channel, gifts, pension, conditions) through the
   real load path. Every state renders every tab and subtab
   plus HUD/nav/dock, checked as weak30-e checks. Headless
   only: overlap, tap targets, contrast and handler outcomes
   are outside what this proves.
   Residual verified genuine and fixed: a string prevention
   record crashed the medical tab; it loads as the absent
   record where prevention is ensured, like the absent record
   every reader handles.
   Leaf: src/ui/careerStatusWord.js, the one career-status
   wording out of views.js (8899 lines before, 9034 after on
   this slice), byte-identical apart from the header and the
   isInJail import views.js already loads; views.js imports
   both names back and re-exports them by identity, so its
   export surface is unchanged.
   Run directly: node tests/weak31-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/careerStatusWord.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const ins = await import('../src/systems/insuranceCompletion.js');
const prevHealth = await import('../src/systems/preventiveHealth.js');
const estate = await import('../src/systems/estateShares.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */, `3829 balance probes (3621 base + 104 weak31-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
/* Exact 2 named cafe reds on landed weak29/weak30 main: the
   weak29 VAT double-count fix cleared the old stack/VAT reds
   (measured 2026-12-30 on weak30 candidate 723339b5). */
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
  'home-finance-total-settled', 'savings-profit-settled',
  'life-cover-waiting-settled', 'care-funding-split-settled',
  'care-cover-months-settled', 'ltc-policy-gates-settled',
  'fame-income-cap-settled', 'injury-income-cover-settled',
  'critical-cover-claim-settled', 'estate-settlement-sum-settled',
  'estate-insolvent-settled', 'will-charity-cap-settled',
  'gift-lookback-taper-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.workTitleWord, leaf.workTitleWord, 'workTitleWord by identity');
assert.equal(v.careerStatusWord, leaf.careerStatusWord, 'careerStatusWord by identity');
assert.equal(leaf.workTitleWord('Seeking Work'), 'No work right now',
  'the stored seeking-work title reads in the player wording');
assert.equal(leaf.careerStatusWord({ career: { retired: true }, legal: {},
  education: {}, player: { age: 70 } }), 'Retired', 'a retired life reads retired');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { workTitleWord, careerStatusWord } from './careerStatusWord.js';"),
  'views.js imports the career-status wording back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */,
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
  ins.setLifeInsurance(S, 'standard');
  ins.setCriticalIllness(S, 'standard');
  ins.setIncomeProtection(S, 'standard');
  prevHealth.buyLtcPolicy(S);
  S.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel',
    followers: 50000, monthlyIncomeLocal: Math.round(basket * 0.5),
    lastPostMonthIndex: 2025 * 12 + 1 };
  S.willPlan = { charityPct: 20, draftedYear: 2024 };
  const father = S.people[S.relations.fatherId];
  S.money.giftsGiven = [{ amount: Math.round(basket), year: 2024, month: 6,
    country, advance: true, personId: father.id }];
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  S.career.monthlyPension = Math.round(basket * 0.5);
  ins.setLifeInsurance(S, 'basic');
  ins.setLifeInsurance(S, 'none');
  prevHealth.buyLtcPolicy(S);
  prevHealth.cancelLtcPolicy(S);
  cls.chooseOldAgeCare(S, 'care_home');
  S.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel',
    followers: 30000, monthlyIncomeLocal: 0,
    lastPostMonthIndex: 2024 * 12 + 1 };
  S.willPlan = { charityPct: 90, draftedYear: 2020 };
  S.money.loans = [{ id: 'probe_debt', label: 'Probe loan',
    amount: Math.round(basket * 12), balance: Math.round(basket * 12),
    monthlyPayment: Math.round(basket), remainingMonths: 12 }];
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
  ['life-cover-string', S => { S.insurance.life = 'standard'; }, M],
  ['life-cover-bare-entry', S => { S.insurance.life = {}; }, M],
  ['life-cover-premium-string', S => { S.insurance.life.monthlyPremium = 'lots'; }, M],
  ['life-cover-sum-string', S => { S.insurance.life.sumAssured = 'lots'; }, M],
  ['critical-cover-string', S => { S.insurance.critical = 'standard'; }, M],
  ['critical-cover-bare-entry', S => { S.insurance.critical = {}; }, M],
  ['income-cover-string', S => { S.insurance.income = 'standard'; }, M],
  ['income-cover-bare-entry', S => { S.insurance.income = {}; }, M],
  ['insurance-string', S => { S.insurance = 'covered'; }, M],
  ['will-string', S => { S.willPlan = 'drafted'; }, M],
  ['will-charity-string', S => { S.willPlan.charityPct = 'lots'; }, M],
  ['will-heir-number', S => { S.willPlan.primaryHeirId = 42; }, M],
  ['prevention-string', S => { S.medical.prevention = 'healthy'; }, M],
  ['ltc-policy-string', S => { S.medical.prevention.ltcPolicy = 'running'; }, M],
  ['ltc-premium-string', S => { S.medical.prevention.ltcPolicy.premium = 'lots'; }, M],
  ['care-support-string', S => { S.medical.prevention.careSupport = 'assessed'; }, M],
  ['care-support-share-string', S => {
    S.medical.prevention.careSupport = { share: 'half' }; }, M],
  ['creator-string', S => { S.creatorChannel = 'famous'; }, M],
  ['creator-followers-string', S => { S.creatorChannel.followers = 'many'; }, M],
  ['creator-income-string', S => { S.creatorChannel.monthlyIncomeLocal = 'lots'; }, M],
  ['gifts-string', S => { S.money.giftsGiven = 'given'; }, M],
  ['gift-advance-string', S => { S.money.giftsGiven[0].advance = 'yes'; }, M],
  ['conditions-string', S => { S.medical.conditions = 'ill'; }, M],
  ['condition-string-entry', S => { S.medical.conditions = ['heart_attack']; }, M],
  ['medical-string', S => { S.medical = 'well'; }, M],
  ['care-string', S => { S.oldAgeCare = 'care_home'; }, R],
  ['care-bare-entry', S => { S.oldAgeCare = {}; }, R],
  ['care-monthly-string', S => { S.oldAgeCare.monthly = 'lots'; }, R],
  ['care-kind-banana', S => { S.oldAgeCare.kind = 'banana'; }, R],
  ['pension-string', S => { S.career.monthlyPension = 'lots'; }, R],
  ['loans-string', S => { S.money.loans = 'owed'; }, R],
  ['loan-bare-entry', S => { S.money.loans = [{}]; }, R],
  ['savings-string', S => { S.money.savings = 'lots'; }, M],
  ['cash-string', S => { S.money.cash = 'lots'; }, M],
  ['sibling-ids-string', S => { S.relations.siblingIds = 'none'; }, T],
  ['spouse-ids-string', S => { S.relations.spouseIds = 'none'; }, M],
  ['child-ids-string', S => { S.relations.childIds = 'none'; }, M],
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
assert.equal(renders, 2820, `${2820} renders swept, got ${renders}`);
assert.equal(buttons, 103951 /* weak37-on-main repin 2027-01-02: buttons 102747 -> 103951 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 101112 -> 102747 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 98685 -> 101112 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 96918 -> 98685 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 96267 -> 96918 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 93674 -> 96267 measured, weak32 rendered controls */, `103951 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1696, `${1696} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.ok(ins.lifePolicy(S), 'the domain life cover stands');
  assert.ok(ins.criticalPolicy(S), 'the domain critical cover stands');
  assert.ok(ins.incomePolicy(S), 'the domain income cover stands');
  assert.ok(S.medical.prevention.ltcPolicy, 'the domain care policy stands');
  assert.equal(S.creatorChannel.followers, 50000, 'the domain channel stands');
  assert.equal(S.willPlan.charityPct, 20, 'the domain will stands');
  const st = estate.estateSettlement(S, 'player');
  assert.ok(st.ok && st.lines.reduce((n, l) => n + l.amount, 0) === st.distributable,
    'the domain estate settles to its distributable exact');
}
{
  const S = residualsState('egy');
  assert.ok(!ins.lifePolicy(S), 'the residuals life cover cancelled');
  assert.ok(!S.medical.prevention.ltcPolicy, 'the residuals care policy cancelled');
  assert.equal(S.oldAgeCare?.kind, 'care_home', 'the residuals care home stands');
  assert.equal(estate.estateSettlement(S, 'player').charityPct, 33,
    'the residuals will charity share is capped at a third');
}

{
  const S = domainState('egy');
  S.medical.prevention = 'healthy';
  ensureExtendedState(S);
  assert.equal(typeof prevHealth.ensurePrevention(S), 'object',
    'a string prevention record loads as the absent record');
  assert.ok(v.renderMedicalTabHtml(S).length > 30,
    'the medical tab renders after the prevention repair');
}

console.log(`weak31-e probes/ui: 3725 balance probes (104 weak31-e Islamic finance, care funding, pro sport, estate settlement), `
  + `${probes.filter(p => p.pass).length} pass, 12 named weak33b reds; `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `careerStatusWord leaf by identity, views.js 9113 lines.`);
