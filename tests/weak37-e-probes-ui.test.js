/* Weak37 slice E: balance probes beyond 4245 (104 new, 4349
   total), a UI sweep of household-admin, credit, youth and
   death-admin states across countries, eras, ages and wealth
   plus nested old-save shapes, and one pure leaf out of
   views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak37-E block): a lease
   deposit previewed, closed and itemised on moving day with
   damage past the deposit becoming one interest-free loan, a
   flatshare's bills split to the unit with the early-exit fee
   capped at two shares, identity records written once and
   never overwritten, the meter base halved at the parents'
   and a tariff ending on a country move, a BNPL split with
   its markup, late fee, era gate and five-plan cap, a pawn
   ticket at half value redeemed with its interest or expiring
   owing nothing, an arranged overdraft priced by score and
   income with the fee only past the limit, duplicate
   collections plans folding into one at the same total, a
   junior account capped yearly and locked until 18, a
   boarding term with the means-tested bursary floored at a
   tenth of list, student halls for enrolled students only, a
   prepaid funeral plan's locked share and nine-tenths cancel
   refund, and bereavement leave granted once per death.
   The parallel weak37 slices build new engines on the same
   base, so these probe the settled adjacent invariants that
   should hold either way; bands are identities and bounded
   amounts, not exact pins, and the family names leave room
   for the integration to extend each theme. Every new family
   passes on this base; the named reds still fail and are
   listed below, not absorbed: 26 of the weak21 stack reds
   plus the three weak29-A VAT residuals named at weak29
   integration, 29 in all, verified on the weak36 base
   bddfc361 (4245 probes, 4216 pass, those 29 failing). No new
   probe needs A-D truth at integration: all read existing
   systems on bddfc361.
   Residuals verified genuine and fixed at the root: an energy
   tariff ended by moving country still quoted an exit fee in
   the new country, priced off the new country's bill
   (utilityBills.js), and the Saudi BNPL provider's name made
   the first-split journal line read "4-Split split"
   (economyEngine.js). Load-path repairs: a string BNPL record
   threw on .reduce across the finance tabs and a bare pawn
   ticket rendered its missing item as undefined (schema.js);
   a bare flatshare tenancy threw reading its bills total
   (flatshareData.js); a bare junior or boarding record named
   no country and the education tab threw pricing it
   (youthPathwaysData.js).
   UI sweep: a domain life in every balance country (a joined
   flatshare on a fixed tariff, a BNPL plan, a pawn ticket, an
   arranged overdraft, a folded collections plan, a junior
   account and a boarding place for the children, a prepaid
   funeral plan, a father's funeral arranged and bereavement
   leave taken), a residuals life in every balance country
   (student halls, utility arrears, damage past the deposit,
   duplicate collections plans, a grave plot and organ-donor
   record), a teen in every balance country, a dead life in
   every balance country, a grid of the balance eight across
   1965/1995/2025 with ages 8/17/35/70 and wealth rotating
   poor to ultra-rich, and nested old-save shapes (the
   flatshare tenancy and housemates, the player lease and its
   damage, the utility account and tariff, BNPL and pawn
   records, the arranged overdraft, collections loans, youth
   pathways with junior and boarding records, funeral wishes
   with plan and leave claims, identity records and lease
   history) through the real load path. Every state renders
   every tab and subtab plus HUD/nav/dock, checked as weak36-e
   checks. Headless only: overlap, tap targets, contrast and
   handler outcomes are outside what this proves.
   Leaf: src/ui/chapterAccent.js, the chapter accent colour
   out of views.js (9039 lines before, 9037 after on this
   slice), byte-identical apart from the header and the
   imports views.js already loads; views.js imports the name
   back and re-exports it by identity, so its export surface
   is unchanged.
   Run directly: node tests/weak37-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/chapterAccent.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const flatshare = await import('../src/systems/flatshare.js');
const utilityBills = await import('../src/systems/utilityBills.js');
const collectionsDebt = await import('../src/systems/collectionsDebt.js');
const youth = await import('../src/systems/youthPathways.js');
const funeral = await import('../src/systems/funeralWishes.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349, `4349 balance probes (4245 base + 104 weak37-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const EXPECTED_FAILS = [
  /* weak37-on-main repin 2027-01-02: measured 4349 probes,
     4347 pass; the weak21-stack overdraft/rent-arrears reds and
     the weak29-A VAT residuals do not occur on landed main
     (af62f152), and the exact remaining reds are the two cafe
     residuals, as weak36-e pins on main. */
  'cafe-exit-holding-3yr|deu|2025',
  'leverage-cafe-settled|sau|2025',
].sort();
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, EXPECTED_FAILS,
  `only the exact 2 cafe reds fail; failing: ${JSON.stringify(failing)}`);
const count = name => probes.filter(p => p.name === name).length;
for (const name of [
  'moving-lease-close-settled', 'flatshare-bills-split-exit-settled',
  'household-identity-records-settled', 'meter-base-move-settled',
  'bnpl-split-latefee-settled', 'pawn-ticket-redeem-settled',
  'arranged-overdraft-charge-settled',
  'collections-consolidate-once-settled',
  'junior-account-lock-settled', 'boarding-bursary-term-settled',
  'student-halls-term-settled', 'prepaid-funeral-plan-settled',
  'bereavement-leave-once-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(v.chapterAccentCssVar, leaf.chapterAccentCssVar,
  'chapterAccentCssVar by identity');
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  assert.match(leaf.chapterAccentCssVar(S), /^#[0-9A-Fa-f]{6}$/,
    'the chapter accent is a colour');
  assert.equal(leaf.chapterAccentCssVar(S), v.chapterAccentCssVar(S),
    'the leaf and the views export agree');
}
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { chapterAccentCssVar } from './chapterAccent.js';"),
  'views.js imports the chapter accent back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117,
  'views.js is 9117 lines on landed main (9112 base af62f152, chapterAccent leaf out, weak37 A-D panels in)');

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
function baseState(country, age = 35) {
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
function hire(S, basket, mult) {
  const elig = career.listAvailableJobs(S)
    .filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross);
  if (elig.length) career.applyForJob(S, elig[0]);
  if (S.career.job) {
    S.career.job.monthlyGross = Math.round(basket * mult);
    S.career.job.salaryLocal = S.career.job.monthlyGross;
    S.career.job.performance = 80;
    S.career.job.monthsAtFirm = 36; S.career.job.monthsInRole = 36;
  }
  return S.career.job;
}
function addKid(S, country, i, age) {
  const id = 'probe_kid_' + i;
  S.people[id] = { id, firstName: 'Kid' + i, familyName: 'Probe',
    fullName: 'Kid' + i + ' Probe', age, alive: true, gender: 'f',
    residenceCountry: country, nationality: country,
    citizenships: [country], city: S.city,
    vitals: { health: 80, happiness: 70, smarts: 60, stress: 20 },
    rel: { affection: 80, trust: 80, respect: 80 },
    traits: {}, career: {}, education: { degrees: [] } };
  S.relations.childIds.push(id);
  return id;
}
function domainState(country) {
  const { S, basket } = baseState(country, 35);
  hire(S, basket, 10);
  flatshare.joinFlatshare(S, 'flatshare', 'single');
  utilityBills.switchEnergyTariff(S, 'fixed');
  const bnplQ = econ.bnplQuote(S, Math.round(basket * 2));
  if (bnplQ.ok) econ.purchase(S, Math.round(basket * 2), 'Probe sofa',
    'bnpl', { bnpl: bnplQ });
  S.inventory = [{ id: 'inv_probe', name: 'Probe watch',
    catalogId: 'none', valueLocal: Math.round(basket * 4) }];
  econ.pawnItem(S, 'inv_probe');
  S.money.creditScore = 800;
  econ.arrangeOverdraft(S);
  const a = Math.round(basket * 3), b = Math.round(basket * 2);
  S.money.loans.push(
    { id: 'coll_1', label: 'Collections repayment plan',
      purpose: 'overdraft_collections', inCollections: true,
      balance: a, monthlyPayment: Math.ceil(a / 60),
      remainingMonths: 60, annualRate: 0, country },
    { id: 'coll_2', label: 'Collections repayment plan',
      inCollections: true, balance: b,
      monthlyPayment: Math.ceil(b / 60), remainingMonths: 60,
      annualRate: 0, country });
  collectionsDebt.consolidateOverdraftCollectionsPlans(S);
  const kid1 = addKid(S, country, 1, 10);
  const kid2 = addKid(S, country, 2, 12);
  youth.openJunior(S, kid1);
  youth.depositJunior(S, kid1, Math.round(basket));
  youth.startBoarding(S, kid2);
  funeral.buyPrepaidFuneralPlan(S, 'burial', 'standard', 36);
  const fid = S.relations.fatherId;
  if (fid && S.people[fid]) {
    S.people[fid].alive = false;
    funeral.arrangeFuneralFor(S, fid, 'burial', 'standard');
    funeral.claimBereavementLeave(S, fid);
  }
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 20);
  hire(S, basket, 10);
  S.education.university = { id: 'probe_uni', name: 'Probe University',
        country, majorId: 'business', majorLabel: 'Business',
        yearInProgram: 1, totalYears: 3, annualTuition: 0,
        scholarshipPct: 0, elapsedMonths: 0 };
  flatshare.joinFlatshare(S, 'halls', 'single');
  utilityBills.deferUtilityBill(S, Math.round(basket * 0.5));
  const dep = S.housing.playerLease?.deposit || Math.round(basket * 2);
  if (S.housing.playerLease) {
    S.housing.playerLease.rentArrears = Math.round(dep * 0.25);
    S.housing.playerLease.damage = [{ id: 'd1', label: 'Fire damage',
      cost: dep * 2, playerCaused: true, recorded: true, status: 'open' }];
  }
  const a = Math.round(basket * 3), b = Math.round(basket * 2);
  S.money.loans.push(
    { id: 'coll_1', label: 'Collections repayment plan',
      purpose: 'overdraft_collections', inCollections: true,
      balance: a, monthlyPayment: Math.ceil(a / 60),
      remainingMonths: 60, annualRate: 0, country },
    { id: 'coll_2', label: 'Collections repayment plan',
      inCollections: true, balance: b,
      monthlyPayment: Math.ceil(b / 60), remainingMonths: 60,
      annualRate: 0, country });
  funeral.buyGravePlot(S, false);
  funeral.registerOrganDonor(S);
  funeral.tellFamilyOrganDonor(S);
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
  ['flatshare-string', S => { S.flatshare = 'shared'; }, M],
  ['flatshare-tenancy-string', S => {
    if (S.flatshare) S.flatshare.tenancy = 'tenancy'; }, M],
  ['flatshare-tenancy-bare', S => {
    if (S.flatshare) S.flatshare.tenancy = {}; }, M],
  ['flatshare-housemates-string', S => {
    if (S.flatshare?.tenancy) S.flatshare.tenancy.housemates = 'mates'; }, M],
  ['flatshare-share-string', S => {
    if (S.flatshare?.tenancy) S.flatshare.tenancy.totalShareLocal = 'lots'; }, M],
  ['player-lease-string', S => { S.housing.playerLease = 'lease'; }, M],
  ['player-lease-bare', S => { S.housing.playerLease = {}; }, M],
  ['lease-deposit-string', S => {
    if (S.housing.playerLease) S.housing.playerLease.deposit = 'held'; }, R],
  ['lease-arrears-string', S => {
    if (S.housing.playerLease) S.housing.playerLease.rentArrears = 'late'; }, R],
  ['lease-damage-string', S => {
    if (S.housing.playerLease) S.housing.playerLease.damage = 'broken'; }, R],
  ['lease-damage-bare-entry', S => {
    if (S.housing.playerLease) S.housing.playerLease.damage = [{}]; }, R],
  ['lease-history-string', S => { S.housing.leaseHistory = 'past'; }, M],
  ['utility-account-string', S => { S.utilityAccount = 'account'; }, M],
  ['utility-arrears-string', S => {
    if (S.utilityAccount) S.utilityAccount.arrearsLocal = 'lots'; }, R],
  ['utility-tariff-string', S => {
    if (S.utilityAccount) S.utilityAccount.tariff = 'fixed'; }, M],
  ['utility-tariff-bare', S => {
    if (S.utilityAccount) S.utilityAccount.tariff = {}; }, M],
  ['utility-tariff-since-string', S => {
    if (S.utilityAccount?.tariff)
      S.utilityAccount.tariff.sinceMonthIndex = 'recent'; }, M],
  ['bnpl-plans-string', S => { S.bnplPlans = 'plans'; }, M],
  ['bnpl-plan-bare-entry', S => { S.bnplPlans = [{}]; }, M],
  ['bnpl-monthly-string', S => {
    if (S.bnplPlans?.[0]) S.bnplPlans[0].monthlyPay = 'lots'; }, M],
  ['bnpl-balance-string', S => {
    if (S.bnplPlans?.[0]) S.bnplPlans[0].balanceRemaining = 'lots'; }, M],
  ['pawn-tickets-string', S => { S.money.pawnTickets = 'tickets'; }, M],
  ['pawn-ticket-bare-entry', S => { S.money.pawnTickets = [{}]; }, M],
  ['pawn-loan-string', S => {
    if (S.money.pawnTickets?.[0])
      S.money.pawnTickets[0].loanLocal = 'lots'; }, M],
  ['arranged-overdraft-string', S => {
    S.money.arrangedOverdraft = 'agreed'; }, M],
  ['arranged-overdraft-bare', S => { S.money.arrangedOverdraft = {}; }, M],
  ['arranged-limit-string', S => {
    if (S.money.arrangedOverdraft)
      S.money.arrangedOverdraft.limitLocal = 'lots'; }, M],
  ['loans-string', S => { S.money.loans = 'debts'; }, M],
  ['loan-bare-entry', S => { S.money.loans = [{}]; }, M],
  ['loan-balance-string', S => {
    if (S.money.loans?.[0]) S.money.loans[0].balance = 'lots'; }, R],
  ['credit-score-string', S => { S.money.creditScore = 'good'; }, M],
  ['youth-pathways-string', S => { S.youthPathways = 'youth'; }, M],
  ['junior-string', S => {
    if (S.youthPathways) S.youthPathways.junior = 'saved'; }, M],
  ['junior-bare-entry', S => {
    if (S.youthPathways) S.youthPathways.junior = { probe_kid_1: {} }; }, M],
  ['junior-balance-string', S => {
    const j = S.youthPathways?.junior?.probe_kid_1;
    if (j) j.balanceLocal = 'lots'; }, M],
  ['boarding-string', S => {
    if (S.youthPathways) S.youthPathways.boarding = 'away'; }, M],
  ['boarding-bare-entry', S => {
    if (S.youthPathways) S.youthPathways.boarding = { probe_kid_2: {} }; }, M],
  ['funeral-wishes-string', S => { S.funeralWishes = 'wishes'; }, M],
  ['funeral-plan-string', S => {
    if (S.funeralWishes) S.funeralWishes.plan = 'prepaid'; }, M],
  ['funeral-plan-bare', S => {
    if (S.funeralWishes) S.funeralWishes.plan = {}; }, M],
  ['funeral-plan-paid-string', S => {
    if (S.funeralWishes?.plan) S.funeralWishes.plan.paidLocal = 'lots'; }, M],
  ['funeral-leave-claims-string', S => {
    if (S.funeralWishes) S.funeralWishes.leaveClaims = 'taken'; }, M],
  ['funeral-arrangements-string', S => {
    if (S.funeralWishes) S.funeralWishes.arrangements = 'done'; }, M],
  ['grave-plot-string', S => {
    if (S.funeralWishes) S.funeralWishes.gravePlot = 'plot'; }, R],
  ['organ-donor-string', S => {
    if (S.funeralWishes) S.funeralWishes.organDonor = 'yes'; }, R],
  ['driving-licence-string', S => { S.drivingLicence = 'licence'; }, M],
  ['passports-string', S => { S.legal.passports = 'passport'; }, M],
  ['passport-bare-entry', S => { S.legal.passports = [{}]; }, M],
  ['inventory-string', S => { S.inventory = 'things'; }, M],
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
assert.equal(renders, 3210, `${3210} renders swept, got ${renders}`);
assert.equal(buttons, 132160, `${132160} buttons inspected, got ${buttons}`);
assert.equal(inputs, 1995, `${1995} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.ok(S.flatshare?.tenancy, 'the domain flatshare stands');
  assert.ok((S.bnplPlans || []).length, 'the domain BNPL plan stands');
  assert.ok(S.money.arrangedOverdraft, 'the domain overdraft stands');
  assert.ok(S.funeralWishes?.plan?.active,
    'the domain prepaid funeral plan stands');
}
{
  const S = residualsState('egy');
  assert.ok(S.flatshare?.tenancy?.kind === 'halls',
    'the residuals student halls stand');
  assert.ok(utilityBills.utilityArrearsLocal(S) > 0,
    'the residuals utility arrears stand after the settled month');
}

console.log(`weak37-e probes/ui: 4349 balance probes (104 weak37-e household admin and moving, credit and enforcement, school and youth, death admin), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 cafe reds; `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `chapterAccent leaf by identity, views.js 9117 lines on landed main.`);
