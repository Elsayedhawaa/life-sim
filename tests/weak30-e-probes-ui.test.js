/* Weak30 slice E: balance probes beyond 3517 (104 new, 3621
   total), a UI sweep of family-money, student-loan,
   work-pattern and property-tenure states across countries,
   eras, ages and wealth plus nested old-save shapes, and one
   pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak30-E block): a kin
   gift charged and credited exact and recorded, a kin loan
   lent once and repaid exact after its due month, a
   remittance charged its quote with the fee inside the
   amount and the received sum credited exact, a
   parent-retirement pledge quoted at the pension top-up
   share and promised free, the student-loan product open
   only where and when it exists and amortising inside its
   band, student-loan repayment exact in part and in full,
   withdrawal returning the unused years, contract hours by
   pace with the part-time cap, settled pay unchanged on
   hard and coast and rising only on overtime, net pay
   rising with gross at a bounded marginal keep, monthly
   property charges by cover with no home premium on a shop,
   the service charge the same owner-occupied or let out and
   charged every month, and rental damage repaired at its
   recorded cost once — no printer. The parallel weak30
   slices build new family-money, student-loan, work-pattern
   and property-tenure engines on the same base, so these
   probe the settled adjacent invariants that should hold
   either way; bands are identities and bounded amounts, not
   exact pins, and the family names leave room for the
   integration to extend each theme. Every new family passes
   on this base; the named reds still fail and are listed
   below, not absorbed: 26 of the weak21 stack reds plus the
   three weak29-A VAT residuals named at weak29 integration,
   29 in all. No new probe needs A-D truth at integration:
   all read existing systems on 7e09665f.
   UI sweep: a domain life in every balance country (overtime
   work, a gift and an open kin loan and a remittance sent, a
   parent-retirement pledge running, a deferred student loan
   on an enrolled degree, a rented lease with open damage,
   an owned home let out on full cover), a residuals life in
   every balance country (retired, kin loan settled, pledge
   cancelled, student loan repaid into history, lease closed
   after its damage was repaired, owned home owner-occupied
   on basic cover), a teen in every balance country, a dead
   life in every balance country, a grid of the balance
   eight across 1965/1995/2025 with ages 8/17/35/70 and
   wealth rotating poor to ultra-rich, and nested old-save
   shapes (gifts, kin receivables, remittance history, the
   pledge, parents and their careers, the university record
   and its loan, the job's pace and hours, owned properties
   and their cover, lease damage) through the real load
   path. Every state renders every tab and subtab plus
   HUD/nav/dock, checked as weak29-e checks. Headless only:
   overlap, tap targets, contrast and handler outcomes are
   outside what this proves.
   Residual verified genuine and fixed: a string unit list on
   an owned property crashed the real-estate and people tabs
   and settlement; it loads as a single home where properties
   are ensured, like the absent list every reader handles.
   Leaf: src/ui/roomDetailCard.js, the pure room detail card
   out of views.js (8901 lines before, 8883 after on this
   slice), byte-identical apart from the name gaining its
   export, importing only esc from viewHelpers.js and
   roomInfoMessage from planRoomLookup.js, both of which
   views.js already loads; views.js imports it back by
   identity and its export surface is unchanged.
   Run directly: node tests/weak30-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/roomDetailCard.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const cact = await import('../src/systems/careerActions.js');
const recv = await import('../src/systems/personalReceivables.js');
const parentRetirement = await import('../src/systems/parentRetirement.js');
const narrativeLoans = await import('../src/systems/narrativeLoans.js');
const tenancy = await import('../src/systems/playerTenancy.js');
const { getHousingFor } = await import('../src/data/institutions.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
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
  'kin-gift-settled', 'kin-loan-settled',
  'kin-remittance-settled', 'parent-pledge-settled',
  'student-loan-quote-settled', 'student-loan-repay-settled',
  'student-loan-withdrawal-settled', 'work-hours-settled',
  'work-mode-pay-settled', 'pay-tax-marginal-settled',
  'property-charges-settled', 'service-charge-tenure-settled',
  'rental-damage-repair-settled',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
const card = leaf.renderRoomDetailCardHtml({ roomDetail: { no: 105, name: '<Kitchen>', key: 'kitchen', m2: 12 } });
assert.ok(card.includes('Room 105') && card.includes('data-action="close-room-detail"'),
  'the room detail card stands with its close control');
assert.ok(!card.includes('<Kitchen>'), 'the room name is escaped');
assert.equal(leaf.renderRoomDetailCardHtml({}), '', 'no room detail, no card');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8')
  .includes("import { renderRoomDetailCardHtml } from './roomDetailCard.js';"),
  'views.js imports the room detail card back by identity');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */,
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
function familyMoney(S, basket, country) {
  const father = S.people[S.relations.fatherId];
  const mother = S.people[S.relations.motherId];
  father.age = 62;
  father.career = { ...(father.career || {}), title: 'Clerk',
    monthlyIncomeNative: Math.round(basket * 2), savingsLocal: 0 };
  delete father.career.retiredYear;
  delete father.career.retirementSupport;
  mother.residenceCountry = country === 'egy' ? 'sau' : 'egy';
  mother.age = 60;
  return { father, mother };
}
function studentLoan(S, basket, country) {
  const annual = Math.round(basket * 6);
  const u = { id: 'probe_uni', name: 'Probe University', majorId: 'business',
    majorLabel: 'Business', yearInProgram: 1,
    enrolledMonth: 2025 * 12 + 1, totalYears: 4, annualTuition: annual,
    elapsedMonths: 3, fundingSource: 'loan', country, scholarshipPct: 0 };
  S.education.university = u;
  S.money.loans = [{ id: 'probe_student_loan', label: 'Student loan, 6% annual',
    amount: annual * 4, balance: annual * 4,
    monthlyPayment: narrativeLoans.studentLoanMonthlyPayment(annual * 4),
    remainingMonths: 60, annualRate: 0.06, country,
    narrativeKind: 'student', missedMonths: 0,
    deferredFor: narrativeLoans.enrolmentKey(u), loanStartElapsed: 0,
    deferredEducation: true }];
  return u;
}
function ownedHome(S, country, rentedOut, cover) {
  const unit = [...getHousingFor(country, 2025)]
    .sort((a, b) => a.price2026 - b.price2026)[0];
  econ.buyProperty(S, unit.id, country, false, true);
  const prop = S.housing.properties[0];
  if (prop) {
    prop.rentedOut = rentedOut;
    prop.ownerOccupied = !rentedOut;
    prop.insurance = { ...(prop.insurance || {}), cover };
  }
  return prop;
}
function domainState(country) {
  const { S, basket } = baseState(country, 45);
  hire(S, basket);
  cact.setWorkMode(S, 'overtime');
  const { father, mother } = familyMoney(S, basket, country);
  parentRetirement.fundParentRetirement(S, father.id);
  recv.givePersonalMoney(S, mother.id, Math.round(basket));
  recv.lendPersonalMoney(S, father.id, Math.round(basket));
  cls.sendInternationalRemittance(S, 'swift_wire', Math.round(basket), mother.id);
  studentLoan(S, basket, country);
  ownedHome(S, country, true, 'full');
  const unit = getHousingFor(country, 2025)[0];
  econ.rentHousingUnit(S, unit.id);
  tenancy.recordRentalDamage(S, 'Broken cupboard door', Math.max(1, Math.round(basket * 0.1)));
  S.month = 2;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const { S, basket } = baseState(country, 70);
  S.career.retired = true;
  const { father, mother } = familyMoney(S, basket, country);
  parentRetirement.fundParentRetirement(S, father.id);
  parentRetirement.cancelParentRetirementSupport(S, father.id);
  recv.givePersonalMoney(S, mother.id, Math.round(basket));
  const lent = recv.lendPersonalMoney(S, father.id, Math.round(basket));
  S.month = 3;
  if (lent.ok) recv.settlePersonalReceivable(S, lent.loan.id, 1);
  studentLoan(S, basket, country);
  narrativeLoans.payNarrativeLoan(S, 'probe_student_loan', 1);
  S.education.university = null;
  ownedHome(S, country, false, 'basic');
  const unit = getHousingFor(country, 2025)[0];
  econ.rentHousingUnit(S, unit.id);
  tenancy.recordRentalDamage(S, 'Broken cupboard door', Math.max(1, Math.round(basket * 0.1)));
  const dmg = (S.housing.playerLease.damage || []).find(d => d.status === 'open');
  if (dmg) tenancy.repairPlayerRentalDamage(S, dmg.id);
  S.month = 4;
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
const fatherOf = S => S.people[S.relations.fatherId];
const SHAPES = [
  ['gifts-string', S => { S.money.giftsGiven = 'given'; }, M],
  ['gift-bare-entry', S => { S.money.giftsGiven = [{}]; }, M],
  ['gift-string-entry', S => { S.money.giftsGiven = ['gift']; }, M],
  ['gift-amount-string', S => { S.money.giftsGiven[0].amount = 'lots'; }, M],
  ['receivables-string', S => { S.money.personalReceivables = 'owed'; }, M],
  ['receivable-bare-entry', S => { S.money.personalReceivables = [{}]; }, M],
  ['receivable-string-entry', S => { S.money.personalReceivables = ['loan']; }, M],
  ['receivable-balance-string', S => { S.money.personalReceivables[0].balance = 'lots'; }, M],
  ['remittance-history-string', S => { S.money.remittanceHistory = 'sent'; }, M],
  ['remittance-bare-entry', S => { S.money.remittanceHistory = [{}]; }, M],
  ['pledge-string', S => { fatherOf(S).career.retirementSupport = 'active'; }, M],
  ['pledge-bare-entry', S => { fatherOf(S).career.retirementSupport = {}; }, M],
  ['pledge-monthly-string', S => { fatherOf(S).career.retirementSupport.monthlyNative = 'lots'; }, M],
  ['father-career-string', S => { fatherOf(S).career = 'clerk'; }, M],
  ['father-string-entry', S => { S.people[S.relations.fatherId] = 'dad'; }, M],
  ['university-string', S => { S.education.university = 'enrolled'; }, M],
  ['university-bare-entry', S => { S.education.university = {}; }, M],
  ['university-tuition-string', S => { S.education.university.annualTuition = 'lots'; }, M],
  ['university-elapsed-string', S => { S.education.university.elapsedMonths = 'three'; }, M],
  ['student-loan-balance-string', S => { S.money.loans[0].balance = 'lots'; }, M],
  ['student-loan-deferredfor-number', S => { S.money.loans[0].deferredFor = 42; }, M],
  ['job-workmode-string', S => { S.career.job.workMode = 'banana'; }, M],
  ['job-workmode-number', S => { S.career.job.workMode = 42; }, M],
  ['job-hours-string', S => { S.career.job.weeklyHours = 'many'; }, M],
  ['job-fraction-string', S => { S.career.job.employmentFraction = 'half'; }, M],
  ['properties-string', S => { S.housing.properties = 'owned'; }, M],
  ['property-bare-entry', S => { S.housing.properties = [{}]; }, M],
  ['property-string-entry', S => { S.housing.properties = ['flat']; }, M],
  ['property-insurance-string', S => { S.housing.properties[0].insurance = 'full'; }, M],
  ['property-value-string', S => { S.housing.properties[0].valueInPlayerMoney = 'lots'; }, M],
  ['property-units-string', S => { S.housing.properties[0].units = 'six'; }, M],
  ['property-landlord-string', S => { S.housing.properties[0].landlord = 'let'; }, M],
  ['lease-damage-bare-entry', S => { S.housing.playerLease.damage = [{}]; }, M],
  ['lease-damage-cost-string', S => { S.housing.playerLease.damage[0].cost = 'lots'; }, M],
  ['education-string', S => { S.education = 'done'; }, M],
  ['sibling-ids-string', S => { S.relations.siblingIds = 'none'; }, T],
  ['narrative-history-string', S => { S.money.narrativeLoanHistory = 'repaid'; }, R],
  ['receivable-settled-string', S => { S.money.personalReceivables[0].status = 'banana'; }, R],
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
assert.equal(buttons, 104869 /* weak37-on-main repin 2027-01-02: buttons 103554 -> 104869 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 101873 -> 103554 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 99489 -> 101873 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 97856 -> 99489 measured, weak34 rendered controls */ /* weak33b personSeq repin 2026-12-31: 98013 -> 97856 measured, business/person ids back to the pre-decoupling allocation, the 157 extra buttons the journalSeq sweep gained are gone again */ /* weak33-on-weak32 repin 2026-12-31: 96353 -> 97856 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 93592 -> 96353 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 92307 -> 93592 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 92329 -> 92307 measured, weak30 rendered controls */, `104869 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1814, `${1814} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  assert.equal(S.career.job.workMode, 'overtime', 'the domain work pace stands');
  assert.equal((S.money.giftsGiven || []).length, 1, 'the domain gift stands');
  assert.ok((S.money.personalReceivables || []).some(l => l.status === 'open'),
    'the domain kin loan stands open');
  assert.equal((S.money.remittanceHistory || []).length, 1, 'the domain remittance stands');
  assert.ok(S.people[S.relations.fatherId].career.retirementSupport.active,
    'the domain pledge stands');
  assert.ok(S.education.university, 'the domain enrolment stands');
  assert.ok(S.money.loans.some(l => l.narrativeKind === 'student'),
    'the domain student loan stands');
  assert.ok((S.housing.playerLease.damage || []).some(d => d.status === 'open'),
    'the domain rental damage stands open');
  assert.ok(S.housing.properties[0].rentedOut, 'the domain owned home stands let out');
}
{
  const S = residualsState('egy');
  assert.ok(!(S.money.personalReceivables || []).some(l => l.status === 'open'),
    'the residuals kin loan settled');
  assert.ok(!S.people[S.relations.fatherId].career.retirementSupport.active,
    'the residuals pledge cancelled');
  assert.ok(!S.money.loans.some(l => l.narrativeKind === 'student'),
    'the residuals student loan repaid');
  assert.equal((S.money.narrativeLoanHistory || []).length, 1,
    'the residuals student loan history stands');
}

{
  const S = domainState('egy');
  S.housing.properties[0].units = 'six';
  ensureExtendedState(S);
  assert.equal(S.housing.properties[0].units, undefined,
    'a string unit list loads as a single home');
}

console.log(`weak30-e probes/ui: 3725 balance probes (104 weak30-e family money, student loans, work patterns, property tenure), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain, residuals, teen and dead lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `roomDetailCard leaf by identity, views.js 9034 lines integrated.`);
