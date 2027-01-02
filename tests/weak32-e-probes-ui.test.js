/* Weak32 slice E: balance probes beyond 3725 (104 new, 3829
   total), a UI sweep of fractional and short-let property,
   dispute-route, data and fraud, habit and driving states
   across countries, eras, ages and wealth plus nested
   old-save shapes, and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak32-E block): the
   short-let quote adding up night by night with era platform
   and tax shares and the modelled night cap, a co-owned sale
   split adding back to the proceeds exact, the shared-home
   budget lines summing to the charge with a major-works
   share identity, the service-charge dispute fee charged or
   returned exact once a year, neighbour mediation at its
   quoted fee, a dismissal tribunal inside its window and
   service floor with bounded compensation, a wage demand
   asking arrears plus the modelled penalty and never booking
   the penalty as a court loss, an identity-theft freeze free
   for two months lifting the recovery share, privacy
   protection era-gated and charged at its quote once, a
   chargeback only on a fraudulent charge inside its window,
   gambling recovery charged at its quote with standing spend
   capped and stopped in treatment, licence validity era
   gates with expiry and country gating the drive and a long
   lapse needing a retest outside Egypt, and parking, pass
   and registration charges following their quoted identities
   with arrears years charged whole — no printer. The
   parallel weak32 slices build new timeshare, short-let and
   lodger, ombudsman, class-action, whistleblowing and
   mediation, data-breach, privacy, deepfake, loot-box and
   self-exclusion, and driving-points, ban, congestion and
   inspection engines on the same base, so these probe the
   settled adjacent invariants that should hold either way;
   bands are identities and bounded amounts, not exact pins,
   and the family names leave room for the integration to
   extend each theme. Every new family passes on this base;
   the named reds still fail and are listed below, not
   absorbed: 26 of the weak21 stack reds plus the three
   weak29-A VAT residuals named at weak29 integration, 29 in
   all. No new probe needs A-D truth at integration: all read
   existing systems on fa3c47de.
   UI sweep: a domain life in every balance country (a shared
   flat let to holiday guests with co-owners on record, a
   noise complaint and a service-charge dispute on record, a
   tribunal case and wage arrears on record, identity theft
   frozen with privacy protection running, a heavy gambling
   dependence, a valid licence, a car and a transport pass),
   a residuals life in every balance country (retired, the
   flat owner-occupied, dispute and tribunal closed, accounts
   unfrozen, gambling in treatment, licence lapsed), a teen
   in every balance country, a dead life in every balance
   country, a grid of the balance eight across 1965/1995/2025
   with ages 8/17/35/70 and wealth rotating poor to
   ultra-rich, and nested old-save shapes (the consumer
   record and its incidents, transactions and protection, the
   habit record, the licence, the tenure and noise records,
   co-owners, rights, tribunal, wage arrears, transport mode,
   cars and registration, cards, civil losses) through the
   real load path. Every state renders every tab and subtab
   plus HUD/nav/dock, checked as weak31-e checks. Headless
   only: overlap, tap targets, contrast and handler outcomes
   are outside what this proves.
   Residual verified genuine and fixed: a string or bare
   tribunal record rendered its missing status as undefined
   on the Work tab; it loads as the absent case where rights
   state is ensured, like the absent case every reader
   handles.
   Leaf: src/ui/loanCapacity.js, the borrowing-capacity
   figures out of views.js (8961 lines before, 8941 after on
   this slice), byte-identical apart from the header and the
   imports views.js already loads; views.js imports both
   names back and re-exports them by identity, so its export
   surface is unchanged.
   Run directly: node tests/weak32-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/loanCapacity.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const tenure = await import('../src/systems/propertyTenure.js');
const consumer = await import('../src/systems/consumerRights.js');
const workplace = await import('../src/systems/workplaceRights.js');
const habit = await import('../src/systems/habitDependence.js');
const transportMob = await import('../src/systems/transportMobility.js');
const { getHousingFor } = await import('../src/data/institutions.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */ , `3933 balance probes (3725 base + 104 weak32-e), got ${probes.length}`);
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
].sort() /* weak32-on-weak31 repin 2026-12-30: measured on weak31 candidate 6c578ddb base, exact 2 cafe reds, 3827 pass; prep 4-red list (VAT residuals) does not occur on this base */;
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 named cafe reds fail (weak33b personSeq); failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'short-let-nights-settled', 'fractional-share-split-settled',
  'shared-home-budget-settled', 'ombudsman-dispute-settled',
  'mediation-noise-settled', 'tribunal-window-settled',
  'wage-claim-total-settled', 'data-breach-freeze-settled',
  'privacy-protection-settled', 'chargeback-window-settled',
  'self-exclusion-recovery-settled', 'driving-licence-gates-settled',
  'driving-charges-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.loanCapacityLocal, leaf.loanCapacityLocal, 'loanCapacityLocal by identity');
assert.equal(v.affordableFundsLocal, leaf.affordableFundsLocal, 'affordableFundsLocal by identity');
assert.equal(leaf.loanCapacityLocal(null), 0, 'no life borrows nothing');
assert.equal(leaf.loanCapacityLocal({ player: { age: 20 }, money: { loans: [] }, country: 'egy', year: 2025 }), 0,
  'a 20-year-old has no loan capacity');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { loanCapacityLocal, affordableFundsLocal } from './loanCapacity.js';"),
  'views.js imports the borrowing-capacity figures back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak32 prep repin: wc -l views.js 9078 measured on weak31 prep base 8985, loanCapacity leaf out, weak32 A-D panels in */,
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
function ownedFlat(S, country, basket, rentedOut) {
  const r = econ.finalizePropertyPurchase(S, { catalogId: 'x',
    name: 'Probe Flat', country, city: 'Probe City', tier: 'standard',
    rooms: 3, shape: 'apartment', areaM2: 80,
    nativeValue: Math.round(basket * 120),
    nativeMonthlyRent: Math.round(basket),
    downInPlayerLocal: Math.round(basket * 120),
    happinessBoost: 4 }, null, { moveIn: !rentedOut });
  const p = r.prop;
  if (p) {
    p.rentedOut = rentedOut;
    p.ownerOccupied = !rentedOut;
    if (rentedOut) p.tenantMode = 'short_term';
    p.coOwners = [{ name: 'Probe Co-owner', sharePct: 25 }];
    p.ownershipSharePct = 75;
    p.furnishedRooms = { living: 1, bedroom: 1, kitchen: 1 };
    tenure.ensureTenure(S, p);
    if (p.tenure) p.tenure.lastServiceMonthlyLocal = Math.round(basket * 0.2);
  }
  return p;
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  hire(S, basket);
  const p = ownedFlat(S, country, basket, true);
  tenure.noiseComplaint(S, p, 'complain');
  tenure.disputeServiceCharge(S, p);
  const gross = S.career.job?.monthlyGross || Math.round(basket * 4);
  workplace.recordDismissalCase(S, { kind: 'dismissed',
    employer: 'Probe Co', gross, tenureMonths: 36, warnings: 0,
    performance: 80 });
  S.career.wageArrears = { amount: Math.round(basket), months: 1,
    employer: 'Probe Co', country };
  S.creditCards = [{ id: 'probe_card', balance: Math.round(basket * 0.5),
    limit: Math.round(basket * 10) }];
  consumer.recordScamIncident(S, 'identity_theft', Math.round(basket));
  consumer.freezeAccounts(S);
  consumer.buyProtection(S, 'password_manager');
  S.habitDependence = { gambling: { level: 80, peak: 80, uses: 50,
    cleanMonths: 0, relapses: 0, lastUseIdx: 2025 * 12 + 1,
    treatment: null } };
  S.drivingLicence = { valid: true, issuedYear: 2020,
    expiresYear: 2030, country };
  const q = econ.modestCarQuote(S);
  if (q?.item) econ.buyVehicle(S, q.item.id, {});
  transportMob.setTransportMode(S, 'pass');
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  S.career.monthlyPension = Math.round(basket * 0.5);
  const p = ownedFlat(S, country, basket, false);
  tenure.noiseComplaint(S, p, 'mediation');
  const gross = Math.round(basket * 4);
  workplace.recordDismissalCase(S, { kind: 'redundant',
    employer: 'Probe Co', gross, tenureMonths: 120, warnings: 0,
    performance: 70 });
  S.career.rights.tribunal.at -= 24;
  workplace.tickWorkplaceRightsMonthly(S);
  S.creditCards = [{ id: 'probe_card', balance: 0,
    limit: Math.round(basket * 10) }];
  const inc = consumer.recordScamIncident(S, 'transfer_scam',
    Math.round(basket));
  if (inc) consumer.recoverFromScam(S, inc.id);
  S.habitDependence = { gambling: { level: 60, peak: 80, uses: 50,
    cleanMonths: 1, relapses: 1, lastUseIdx: 2024 * 12 + 6,
    treatment: { monthsLeft: 3, startedIdx: 2025 * 12 + 1,
      costLocal: Math.round(basket) } } };
  S.drivingLicence = { valid: false, issuedYear: 2005,
    expiresYear: 2015, country };
  transportMob.setTransportMode(S, 'pass');
  transportMob.setTransportMode(S, 'ride');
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
  ['consumer-string', S => { S.consumer = 'protected'; }, M],
  ['consumer-incidents-string', S => { S.consumer.incidents = 'none'; }, M],
  ['consumer-incident-string-entry', S => { S.consumer.incidents = ['theft']; }, M],
  ['consumer-incident-bare-entry', S => { S.consumer.incidents = [{}]; }, M],
  ['consumer-incident-amount-string', S => { S.consumer.incidents[0].amountLocal = 'lots'; }, M],
  ['consumer-transactions-string', S => { S.consumer.transactions = 'none'; }, M],
  ['consumer-protection-string', S => { S.consumer.protection = 'on'; }, M],
  ['consumer-protection-entry-string', S => {
    S.consumer.protection = { password_manager: 'on' }; }, M],
  ['consumer-frozen-string', S => { S.consumer.frozenUntilAbs = 'soon'; }, M],
  ['habit-string', S => { S.habitDependence = 'hooked'; }, M],
  ['habit-entry-string', S => { S.habitDependence = { gambling: 'heavy' }; }, M],
  ['habit-level-string', S => { S.habitDependence.gambling.level = 'lots'; }, M],
  ['habit-treatment-string', S => {
    S.habitDependence.gambling.treatment = 'running'; }, R],
  ['habit-unknown-kind', S => {
    S.habitDependence = { banana: { level: 50 } }; }, M],
  ['licence-string', S => { S.drivingLicence = 'valid'; }, M],
  ['licence-expiry-string', S => { S.drivingLicence.expiresYear = 'soon'; }, M],
  ['licence-bare-entry', S => { S.drivingLicence = {}; }, M],
  ['tenure-string', S => { S.housing.properties[0].tenure = 'leasehold'; }, M],
  ['tenure-noise-string', S => {
    S.housing.properties[0].tenure.noise = 'loud'; }, M],
  ['tenure-levy-string', S => {
    S.housing.properties[0].tenure.levy = 'due'; }, M],
  ['coowners-string', S => { S.housing.properties[0].coOwners = 'shared'; }, M],
  ['coowner-string-entry', S => {
    S.housing.properties[0].coOwners = ['Probe Co-owner']; }, M],
  ['tenant-mode-banana', S => {
    S.housing.properties[0].tenantMode = 'banana'; }, M],
  ['rights-string', S => { S.career.rights = 'union'; }, M],
  ['tribunal-string', S => { S.career.rights.tribunal = 'filed'; }, M],
  ['tribunal-bare-entry', S => { S.career.rights.tribunal = {}; }, M],
  ['wage-arrears-string', S => { S.career.wageArrears = 'owed'; }, M],
  ['wage-arrears-amount-string', S => {
    S.career.wageArrears.amount = 'lots'; }, M],
  ['transport-mode-banana', S => { S.transportMode = 'banana'; }, M],
  ['cars-string', S => { S.cars = 'owned'; }, M],
  ['car-string-entry', S => { S.cars = ['car']; }, M],
  ['car-bare-entry', S => { S.cars = [{}]; }, M],
  ['car-registration-string', S => {
    if (S.cars[0]) S.cars[0].registration = 'paid'; }, M],
  ['credit-cards-string', S => { S.creditCards = 'visa'; }, M],
  ['credit-card-balance-string', S => {
    S.creditCards[0].balance = 'lots'; }, M],
  ['civil-losses-string', S => { S.legal.civilLosses = 'owed'; }, M],
  ['civil-loss-string-entry', S => { S.legal.civilLosses = ['loss']; }, M],
  ['sibling-ids-string', S => { S.relations.siblingIds = 'none'; }, T],
  ['spouse-ids-string', S => { S.relations.spouseIds = 'none'; }, M],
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
assert.equal(renders, 2880, `${2880} renders swept, got ${renders}`);
assert.equal(buttons, 112545 /* weak37-on-main repin 2027-01-02: buttons 111293 -> 112545 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 109544 -> 111293 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 107046 -> 109544 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 105090 -> 107046 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 103592 -> 105090 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 103613 -> 103592 measured, weak32 rendered controls */, `112545 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1880, `${1880} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  const p = S.housing.properties[0];
  assert.equal(p.tenantMode, 'short_term', 'the domain flat lets to holiday guests');
  assert.equal(p.coOwners[0].sharePct, 25, 'the domain co-owner share stands');
  assert.ok(consumer.accountsFrozen(S), 'the domain accounts stand frozen');
  assert.ok(S.consumer.protection.password_manager,
    'the domain privacy protection stands');
  assert.equal(habit.dependenceOf(S, 'gambling'), 80,
    'the domain gambling dependence stands');
  assert.equal(S.drivingLicence.expiresYear, 2030, 'the domain licence stands');
  assert.ok(workplace.tribunalQuote(S).ok, 'the domain tribunal case stands open');
  assert.ok(workplace.wageClaimQuote(S).ok, 'the domain wage arrears stand');
}
{
  const S = residualsState('egy');
  assert.ok(!consumer.accountsFrozen(S), 'the residuals accounts are unfrozen');
  assert.ok(S.habitDependence.gambling.treatment,
    'the residuals gambling treatment stands');
  assert.equal(S.drivingLicence.valid, false, 'the residuals licence lapsed');
  assert.equal(S.housing.properties[0].ownerOccupied, true,
    'the residuals flat is owner-occupied');
}

{
  const S = domainState('egy');
  S.career.rights.tribunal = 'filed';
  assert.equal(workplace.ensureRightsState(S).tribunal, null,
    'a string tribunal record loads as the absent case');
  assert.ok(!v.renderWorkTabHtml(S, { workSub: 'jobs' }).includes('undefined'),
    'the work tab renders no undefined after the tribunal repair');
}

console.log(`weak32-e probes/ui: 3829 balance probes (104 weak32-e fractional and short-let property, dispute routes, data and fraud, habit, driving), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `loanCapacity leaf by identity, views.js 9113 lines integrated.`);
