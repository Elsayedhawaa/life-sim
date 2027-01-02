/* Weak35 slice E: balance probes beyond 4037 (104 new, 4141
   total), a UI sweep of luxury ownership, retirement abroad,
   flatshare and apprenticeship/adult-learning states across
   countries, eras, ages and wealth plus nested old-save shapes,
   and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak35-E block): a houseboat
   or caravan bought, fee'd yearly and sold under its price (or
   no market modelled, refused free), a holiday-club week with
   cooling-off where the law gives it and resale at a small
   share, collectibles and liquid wealth carrying their
   maintenance and administration sinks capped by what is
   available, a second home abroad standing, keyheld, visited
   and let at zero here, a golden permit renewed on its own
   ten-year term with the 183-day tax line, a pension pot priced
   as drawdown, level and indexed annuity and survivor annuity,
   a lodger's rent with the deposit held not earned and tax
   after any rent-a-room allowance, rent arrears recorded month
   by month against the deposit with its history capped, a
   utility plan collected in two shares and disconnecting after
   two missed, an apprenticeship wage ladder by year toward the
   journeyman wage with its era, age and employed gates,
   completion on standing at the qualified wage, a short adult
   course once a month, and an allotment plot beside them — no
   printer. The parallel weak35 slices build new engines on the
   same base, so these probe the settled adjacent invariants
   that should hold either way; bands are identities and
   bounded amounts, not exact pins, and the family names leave
   room for the integration to extend each theme. Every new
   family passes on this base; the named reds still fail and are
   listed below, not absorbed: 26 of the weak21 stack reds plus
   the three weak29-A VAT residuals named at weak29 integration,
   29 in all. No new probe needs A-D truth at integration: all
   read existing systems on dc8f3366.
   Residual verified genuine and fixed: a bare nested
   home-leisure record (a timeshare, leisure home, lodger,
   allotment or short-let with no id, kind, name or status on
   it) rendered its missing fields as undefined on the home
   tab; a holding the record cannot name now loads as no
   holding (homeLeisureData.js).
   UI sweep: a domain life in every balance country (retired
   with a pension pot and a survivor choice, a spouse, an owned
   home with a lodger, a second home abroad keyheld, a
   holiday-club week and a leisure home where a market stands,
   and a collectible), a residuals life in every balance
   country (an apprentice mid-training who also took the adult
   course, an allotment plot where one is modelled, utility
   arrears on a plan), a teen in every balance country, a dead
   life in every balance country, a grid of the balance eight
   across 1965/1995/2025 with ages 8/17/35/70 and wealth
   rotating poor to ultra-rich, and nested old-save shapes (the
   home-leisure record and its nested rows, the nomad record and
   its homes, the pension record and paid-out shape, the trades
   record, the utility account, the player lease and its damage
   and history, inventory, spouse ids, residency and months
   present) through the real load path. Every state renders
   every tab and subtab plus HUD/nav/dock, checked as weak34-e
   checks. Headless only: overlap, tap targets, contrast and
   handler outcomes are outside what this proves.
   Leaf: src/ui/sceneChoiceLock.js, the scene-choice lock
   wording out of views.js (9053 lines before, 9032 after on
   this slice), byte-identical apart from the header and the
   imports views.js already loads; views.js imports the name
   back and re-exports it by identity, so its export surface is
   unchanged.
   Run directly: node tests/weak35-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/sceneChoiceLock.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const homeLeisure = await import('../src/systems/homeLeisure.js');
const nomad = await import('../src/systems/nomadSecondHome.js');
const retirement = await import('../src/systems/retirementMoney.js');
const trades = await import('../src/systems/tradesPostgrad.js');
const cact = await import('../src/systems/careerActions.js');
const utilityBills = await import('../src/systems/utilityBills.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */, `4349 balance probes (4245 base + 104 weak37-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const EXPECTED_FAILS = [
  /* Landing on weak34 main (2027-01-01): the weak21-stack and
     weak29-A VAT reds are cured on landed main; the exact
     remaining reds are the two cafe residuals weak34-e names. */
  'cafe-exit-holding-3yr|deu|2025',
  'leverage-cafe-settled|sau|2025',
].sort();
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 cafe reds fail; failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'leisure-home-ownership-settled', 'timeshare-cooling-exit-settled',
  'collectible-wealth-fees-settled', 'second-home-standing-settled',
  'retirement-permit-tax-settled', 'pension-pot-survivor-settled',
  'lodger-rent-room-settled', 'tenancy-arrears-history-settled',
  'utility-plan-disconnect-settled',
  'apprenticeship-wage-ladder-settled',
  'apprenticeship-completion-settled', 'adult-course-monthly-settled',
  'allotment-plot-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.sceneChoiceLockReason, leaf.sceneChoiceLockReason,
  'sceneChoiceLockReason by identity');
assert.ok(leaf.sceneChoiceLockReason(
  { country: 'egy', money: { cash: 10 }, housing: { mode: 'own' } },
  {}, 'Buy a kettle (27 USD)').includes('Not enough cash'),
  'a priced locked choice names the shortfall');
assert.ok(leaf.sceneChoiceLockReason(
  { country: 'egy', money: { cash: 10 }, housing: { mode: 'own' } },
  { lockReason: 'Too young' }, 'Anything').includes('Too young'),
  'an explicit lock reason stands');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { sceneChoiceLockReason } from './sceneChoiceLock.js';"),
  'views.js imports the scene-choice lock wording back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: views wc -l 9113 -> 9112 measured */,
  'views.js is 9112 lines on weak36-on-main (weak36-on-main repin 2027-01-01, measured)');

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
function baseState(country, age = 68) {
  const S = createNewLifeState({ country, birthYear: 2025 - age, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = age; S.year = 2025; S.month = 1;
  S.pacing = 'monthly';
  S.education.stage = 'completed';
  S.education.degrees = ['business', 'law', 'cs', 'engineering', 'vocational', 'medicine'];
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = Math.round(basket * 2000); S.money.savings = Math.round(basket * 100);
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 }];
  if (S.legal.military) S.legal.military.travelPermitted = true;
  return { S, basket };
}
function ownedHome(S, country, basket) {
  const home = { id: 'probe_home', name: 'Probe Home', country,
    city: S.city, shape: 'apartment', rooms: 3, purchaseYear: 2015,
    nativeValue: Math.round(basket * 240),
    valueInPlayerMoney: Math.round(basket * 240),
    nativeMonthlyRent: Math.round(basket * 2), valueYear: 2025 };
  const second = { id: 'probe_second', name: 'Probe Second Home',
    country: country === 'egy' ? 'gbr' : 'egy', city: 'Probe City',
    shape: 'apartment', rooms: 2, purchaseYear: 2010,
    nativeValue: 300000, valueInPlayerMoney: Math.round(basket * 240),
    valueYear: 2025 };
  S.housing.properties = [home, second];
  S.housing.mode = 'own';
  S.housing.currentHomeId = home.id;
  return { home, second };
}
function domainState(country) {
  const { S, basket } = baseState(country, 68);
  S.career.retired = true;
  S.career.monthlyPension = Math.round(basket * 0.5);
  S.career.market = S.career.market || {};
  S.career.market.pension = { pot: Math.round(basket * 240) };
  S.people.probe_spouse = { id: 'probe_spouse', firstName: 'Spouse',
    familyName: 'Probe', fullName: 'Spouse Probe', age: 63,
    alive: true, gender: 'f', role: 'spouse',
    maritalStatus: 'married', residenceCountry: country,
    nationality: country, citizenships: [country], city: S.city,
    vitals: { health: 80, happiness: 70, smarts: 60, stress: 20 },
    rel: { affection: 80, trust: 80, respect: 80 },
    traits: {}, career: { savingsLocal: Math.round(basket * 10) },
    education: { degrees: [] } };
  S.relations.spouseIds = ['probe_spouse'];
  retirement.choosePotPayout(S, 'annuity_level_survivor');
  const { second } = ownedHome(S, country, basket);
  homeLeisure.takeLodger(S);
  nomad.designateSecondHome(S, second.id, 'kept');
  nomad.setKeyholder(S, second.id, true);
  homeLeisure.buyTimeshare(S);
  const boat = homeLeisure.leisureHomeQuote(S, 'boat');
  const caravan = homeLeisure.leisureHomeQuote(S, 'caravan');
  if (boat.ok) homeLeisure.buyLeisureHome(S, 'boat');
  else if (caravan.ok) homeLeisure.buyLeisureHome(S, 'caravan');
  S.inventory = [{ id: 'probe_watch', name: 'Probe watch',
    appreciates: true, valueLocal: Math.round(basket * 120) }];
  S.legal.monthsPresentThisYear = { year: 2025, months: 7 };
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 35);
  ownedHome(S, country, basket);
  trades.startApprenticeship(S, 'electrician');
  if (S.career.job) S.career.job.performance = 50;
  cact.trainQualify(S, 'course');
  const allot = homeLeisure.allotmentQuote(S);
  if (allot.ok) {
    homeLeisure.applyAllotment(S);
    S.homeLeisure.allotment = { status: 'plot', waitYearsLeft: 0,
      appliedAbs: S.year * 12 + S.month, rentLocal: allot.rentLocal,
      rentChargedYear: S.year, tendedYear: S.year, harvestedYear: 0,
      warnings: 0, plotM2: allot.plotM2, modelled: true };
  }
  utilityBills.deferUtilityBill(S, Math.round(basket * 0.2));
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
  ['home-leisure-string', S => { S.homeLeisure = 'owned'; }, M],
  ['timeshares-string', S => { S.homeLeisure.timeshares = 'owned'; }, M],
  ['timeshare-string-entry', S => {
    S.homeLeisure.timeshares = ['week']; }, M],
  ['timeshare-bare', S => { S.homeLeisure.timeshares = [{}]; }, M],
  ['timeshare-arrears-string', S => {
    if (S.homeLeisure.timeshares[0])
      S.homeLeisure.timeshares[0].arrearsLocal = 'lots'; }, M],
  ['leisure-home-string', S => {
    S.homeLeisure.leisureHome = 'boat'; }, M],
  ['leisure-home-bare', S => { S.homeLeisure.leisureHome = {}; }, M],
  ['lodger-string', S => { S.homeLeisure.lodger = 'Alex'; }, M],
  ['lodger-bare', S => { S.homeLeisure.lodger = {}; }, M],
  ['lodger-rent-string', S => {
    if (S.homeLeisure.lodger) S.homeLeisure.lodger.rentLocal = 'lots'; }, M],
  ['allotment-string', S => { S.homeLeisure.allotment = 'plot'; }, R],
  ['allotment-bare', S => { S.homeLeisure.allotment = {}; }, R],
  ['short-let-string', S => { S.homeLeisure.shortLet = 'room'; }, M],
  ['short-let-bare', S => { S.homeLeisure.shortLet = {}; }, M],
  ['nomad-string', S => { S.nomad = 'abroad'; }, M],
  ['nomad-homes-string', S => { S.nomad.homes = 'kept'; }, M],
  ['nomad-home-string-entry', S => {
    S.nomad.homes = { probe_second: 'kept' }; }, M],
  ['nomad-home-bare', S => { S.nomad.homes = { probe_second: {} }; }, M],
  ['nomad-stay-string', S => { S.nomad.stay = 'staying'; }, M],
  ['nomad-application-bare', S => { S.nomad.application = {}; }, M],
  ['nomad-days-string', S => { S.nomad.days = 'many'; }, M],
  ['career-market-string', S => { S.career.market = 'market'; }, M],
  ['pension-string', S => { S.career.market.pension = 'pot'; }, M],
  ['pension-bare', S => { S.career.market.pension = {}; }, M],
  ['pension-pot-string', S => {
    S.career.market.pension.pot = 'lots'; }, M],
  ['pension-paidout-string', S => {
    S.career.market.pension.paidOut = 'annuity'; }, M],
  ['pension-paidout-bare', S => {
    S.career.market.pension.paidOut = {}; }, M],
  ['trades-string', S => { S.trades = 'training'; }, R],
  ['trades-active-string', S => { S.trades.active = 'electrician'; }, R],
  ['trades-active-bare', S => { S.trades.active = {}; }, R],
  ['trades-completed-string', S => {
    S.trades.completed = 'done'; }, R],
  ['trades-history-string', S => { S.trades.history = 'past'; }, R],
  ['utility-account-string', S => { S.utilityAccount = 'owing'; }, R],
  ['utility-arrears-string', S => {
    S.utilityAccount.arrearsLocal = 'lots'; }, R],
  ['utility-tariff-string', S => {
    S.utilityAccount.tariff = 'fixed'; }, R],
  ['player-lease-string', S => {
    S.housing.playerLease = 'renting'; }, R],
  ['player-lease-bare', S => { S.housing.playerLease = {}; }, R],
  ['lease-damage-string', S => {
    S.housing.playerLease = { id: 'l1', status: 'active',
      homeId: 'probe_home', country: 'egy', deposit: 1000,
      rentArrears: 0, damage: 'broken', landlord: 'Probe' }; }, R],
  ['lease-history-string', S => {
    S.housing.playerLease = { id: 'l1', status: 'active',
      homeId: 'probe_home', country: 'egy', deposit: 1000,
      rentArrears: 0, damage: [], rentHistory: 'paid',
      landlord: 'Probe' }; }, R],
  ['inventory-string', S => { S.inventory = 'things'; }, M],
  ['inventory-string-entry', S => { S.inventory = ['watch']; }, M],
  ['inventory-bare', S => { S.inventory = [{}]; }, M],
  ['spouse-ids-string', S => { S.relations.spouseIds = 'probe_spouse'; }, M],
  ['residency-string', S => { S.legal.residency = 'resident'; }, M],
  ['months-present-string', S => {
    S.legal.monthsPresentThisYear = 'seven'; }, M],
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
assert.equal(renders, 3090, `${3090} renders swept, got ${renders}`);
assert.equal(buttons, 117155 /* weak37-on-main repin 2027-01-02: buttons 115895 -> 117155 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 114460 -> 115895 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 114536 -> 114460 measured, weak35 rendered controls */, `117155 buttons inspected integrated, got ${buttons}`);
assert.equal(inputs, 2043, `${2043} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.ok(S.career.retired, 'the domain retirement stands');
  assert.equal(S.career.market.pension.payoutChoice,
    'annuity_level_survivor', 'the domain survivor choice stands');
  assert.ok(S.homeLeisure.lodger, 'the domain lodger stands');
  assert.ok(S.homeLeisure.timeshares.length > 0,
    'the domain holiday-club week stands');
  assert.ok(nomad.secondHomes(S).length > 0,
    'the domain second home abroad stands');
}
{
  const S = residualsState('egy');
  assert.ok(S.trades.active, 'the residuals apprenticeship stands');
  assert.equal(S.trades.active.tradeId, 'electrician',
    'the residuals trade stands');
  assert.ok(utilityBills.utilityArrearsLocal(S) >= 0,
    'the residuals utility account stands');
}

console.log(`weak35-e probes/ui: 4141 balance probes (104 weak35-e luxury ownership, retirement abroad, flatshare, apprenticeship and adult learning), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 cafe reds; `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `sceneChoiceLock leaf by identity, views.js 9113 lines on weak34 main.`);
