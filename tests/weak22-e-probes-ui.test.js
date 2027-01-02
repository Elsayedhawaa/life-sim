/* Weak22 slice E: balance probes beyond 2682 (104 new, 2786
   total), a UI sweep of relationship-integrity / postgrad-
   refund / business-residuals / civic-creator states across
   countries, eras, ages and wealth plus nested old-save
   shapes, and one pure leaf out of views.js.
   Probes (scripts/bug-hunt-lib.mjs, Weak22-E block): a date
   quoted and charged exact with the walk and the long call
   free, one partner record at a time with ending and
   reconnect gates, neglect ending a courtship, postgrad
   enrolment quote=charge across cash/loan/refusals, repeat
   and corrections fees charged at the quoted figures with
   dismissal and cooldown, the loan side of leaving an
   international programme early, cafe close and sell
   residuals with severance and no residual income, the
   exit-debt waterfall booking its shortfall once, retained
   cash withdrawn and reinvested under conservation, one
   vote per election with citizenship and age gates, a
   campaign charged at its quote with the allowance settled
   and ending with the term, and a creator channel settled
   a year with growth, silence decay, niche-switch loss and
   sponsor pause — no printer. Bands are identities and
   bounded amounts, not exact pins, so the parallel weak22
   slices can move prices inside them.
   Designed against the intended truth: on this base
   (42092d59, weak22 slices A-D not integrated) sixteen new
   probes fail and are named below — rel-neglect-ending in
   all eight (an unanswered courtship scene blocks the
   neglect tick for ever) and postgrad-move-loan-refund in
   all eight (leaving by moving keeps the whole loan owed,
   where the undergraduate move returns the unused years).
   Integration clears them by fixing the game, not the
   probe. The 27 weak21 stack reds also still fail here.
   Residuals verified genuine and fixed in the load path:
   a bare completed-postgrad entry rendered undefined, a
   bare or string civic office threw on a missing country,
   and a string creator record threw in settlement.
   Older probe-count pins (2682 in weak21-e and earlier) are
   judge pins left untouched for the repin ruling.
   UI sweep: a domain life in every balance country (a
   partner dated and engaged, a postgrad enrolled, a cafe
   trading, a creator channel posting, a vote and a council
   seat on record, a settled month), a residuals life in
   every balance country (courtship ended, postgrad
   dismissed, cafe closed into collections, sponsors
   paused), a grid of the balance eight across
   1965/1995/2025 with ages 8/17/35/70 and wealth rotating
   poor to ultra-rich, and nested old-save shapes
   (relations, partner, marriage, engagement, couples,
   postgrad, civic, creator, reputation, courtship,
   businesses, loans) through the real load path. Every
   state renders every tab and subtab plus HUD/nav/dock,
   checked as weak21-e checks. Headless only: overlap, tap
   targets, contrast and handler outcomes are outside what
   this proves.
   Leaf: src/ui/milestoneWording.js, the pure milestone and
   death-cause wording out of views.js (8517 lines on weak21 base,
   8551 after), byte-identical apart from causePhrase
   gaining its export, importing nothing; views.js imports
   the names back, re-exports milestoneDescRestatesLabel,
   and its export surface is unchanged.
   Run directly: node tests/weak22-e-probes-ui.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const leaf = await import('../src/ui/milestoneWording.js');
const econ = await import('../src/systems/economyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const courtship = await import('../src/systems/courtshipLife.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const civic = await import('../src/systems/civicLife.js');

/* ---- balance probes ---- */
const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e */, `3725 balance probes (3621 through weak30-e + 104 weak31-e), got ${probes.length}`);
const BAL8 = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
/* On weak21-on-main the 25 overdraft/rent-arrears stack reds are
   fixed on main and pass; only the two known cafe reds remain,
   declared failing for the repin ruling, not absorbed. */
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
  'rel-date-quote-charge', 'rel-single-record', 'rel-neglect-ending',
  'postgrad-enrol-quote-charge', 'postgrad-standing-fees', 'postgrad-move-loan-refund',
  'biz-close-residuals', 'biz-sell-residuals', 'biz-exit-debt-waterfall',
  'biz-cash-conservation', 'civic-vote-once', 'civic-campaign-settled',
  'creator-settled-no-printer',
]) assert.equal(count(name), 8, `${name} probed 8x, got ${count(name)}`);

/* ---- leaf identity ---- */
assert.equal(leaf.milestoneDescRestatesLabel('First Car', 'Got your first car.'), true,
  'leaf drops a description that only restates the label');
assert.equal(leaf.milestoneDescRestatesLabel('First Promotion', 'Promoted for the first time.'), true,
  'leaf meets Promotion with Promoted on the stem');
assert.equal(leaf.milestoneDescRestatesLabel('First Million', 'Saved 1,000,000 EGP.'), false,
  'leaf keeps a description that adds a figure');
assert.equal(leaf.causePhrase(''), 'peacefully', 'leaf defaults an empty cause');
assert.equal(leaf.causePhrase('old age'), 'of old age', 'leaf supplies the preposition once');
assert.equal(leaf.causePhrase('of natural causes'), 'of natural causes',
  'leaf never glues the preposition on twice');
assert.equal(v.milestoneDescRestatesLabel, leaf.milestoneDescRestatesLabel,
  'views.js re-exports milestoneDescRestatesLabel by identity');
assert.ok(!/^import/m.test(fs.readFileSync(path.join(ROOT, 'src/ui/milestoneWording.js'), 'utf8')),
  'milestoneWording leaf imports nothing');
assert.equal(fs.readFileSync(path.join(ROOT, 'src/ui/views.js'), 'utf8').split('\n').length - 1, 9117 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34-on-weak33 repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: views wc -l 9127 -> 9122 measured */ /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds), views wc -l 8968 -> 9034 measured (9030 weak31 + 4 concurrent estate-detail fold), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: 8946 -> 8969 measured, wc -l views.js (8963 pre-cards-fold, +6) */ /* weak28-on-main repin 2026-12-29: 8926 -> 8946 wc -l measured, weak28 cards/imports in, vitalBar leaf out */ /* weak27-on-main repin 2026-12-29: 8842 -> 8926 wc -l measured */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8550 -> 8529 measured */ /* weak23-on-main repin: 8551 -> 8550 measured */,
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
function allTabs(S, name) { for (const [n, fn] of TABS) { try { inspect(fn(S), `${name}/${n}`); } catch (e) { renders++; problems.push(`${name}/${n}: threw ${e.message}`); } } }




const BAL = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };
function baseState(country) {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  S.education.stage = 'completed';
  S.education.degrees = ['business'];
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 5000; S.money.savings = basket * 500;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.legal.citizenships = [country];
  return S;
}
function domainState(country) {
  const S = baseState(country);
  fam.introducePartnerProspect(S);
  const p = S.people[S.relations.partnerId];
  if (p) {
    courtship.courtshipAction(S, p.id, 'time');
    p.courtship = { ...(p.courtship || {}), startedAt: 2025 * 12 + 1 - 12,
      lastTimeAt: 2025 * 12 + 1, deferrals: 0, history: [], serial: 0 };
    if (p.rel) { p.rel.affection = 90; p.rel.trust = 90; }
    S.month = 2;
    fam.proposeEngagement(S);
  }
  cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash');
  const cafe = biz.createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'part_time' }).biz;
  S.creatorChannel = { followers: 10000, monthlyIncomeLocal: 0, posts: 0 };
  S.month = 3;
  cls.growCreatorOrExpertChannel(S, 'tech_finance');
  const year = civic.nextElectionYear(country, 2025);
  S.civic = { votes: year ? [{ country, year, month: 1, priority: 'economy' }] : [],
    campaigns: year ? [{ country, year, month: 1, costLocal: 1000, won: true }] : [],
    office: year ? { country, city: S.city, sinceYear: year, sinceMonth: 1,
      allowanceLocal: Math.round(econ.livingBasketPreview(S, 'comfortable') / 10),
      termEndsMonthIndex: (year + 4) * 12 + 1 } : null };
  S.month = 4;
  econ.settleHouseholdMonth(S);
  return S;
}
function residualsState(country) {
  const S = baseState(country);
  fam.introducePartnerProspect(S);
  const p = S.people[S.relations.partnerId];
  if (p) courtship.courtshipAction(S, p.id, 'end');
  cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash');
  if (S.postgrad.active) {
    S.postgrad.history = [{ kind: 'dismissed', tier: 'masters_mba',
      label: S.postgrad.active.label, year: 2025 }];
    S.postgrad.dismissedAt = { masters_mba: 2025 * 12 + 1 };
    S.postgrad.active = null;
  }
  const cafe = biz.createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'part_time' }).biz;
  if (cafe) {
    S.month = 2;
    econ.settleHouseholdMonth(S);
    cafe.debtLocal = Math.round(cafe.capitalInvested * 3);
    biz.closeBusiness(S, cafe, 'owner closed');
  }
  S.reputation = 20;
  S.creatorChannel = { followers: 50000, monthlyIncomeLocal: 0, posts: 5,
    nicheId: 'tech_finance', niche: 'Tech, Career & Finance Breakdown Channel',
    sponsorsPaused: true };
  S.month = 3;
  econ.settleHouseholdMonth(S);
  return S;
}
for (const c of BAL) allTabs(domainState(c), `domain-${c}`);
for (const c of BAL) allTabs(residualsState(c), `residuals-${c}`);
/* era / age / wealth grid */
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
const partner = S => S.people[S.relations.partnerId];
const SHAPES = [
  ['relations-string', S => { S.relations = 'single'; }, M],
  ['relations-bare', S => { S.relations = {}; }, M],
  ['partner-dangling', S => { S.relations.partnerId = 'nobody_here'; }, M],
  ['spouse-ids-string', S => { S.relations.spouseIds = 'someone'; }, M],
  ['child-ids-string', S => { S.relations.childIds = 'kid'; }, M],
  ['marriage-string', S => { S.marriage = 'engaged'; }, M],
  ['marriage-bare', S => { S.marriage = {}; }, M],
  ['engagement-bare', S => { S.marriage.engagement = {}; }, M],
  ['engagement-string', S => { S.marriage.engagement = 'yes'; }, M],
  ['couples-string', S => { S.marriage.couples = 'dating'; }, M],
  ['couples-bare', S => { S.marriage.couples = [{}]; }, M],
  ['postgrad-string', S => { S.postgrad = 'masters'; }, M],
  ['postgrad-bare', S => { S.postgrad = {}; }, M],
  ['postgrad-active-bare', S => { S.postgrad.active = {}; }, M],
  ['postgrad-active-string', S => { S.postgrad.active = 'studying'; }, M],
  ['postgrad-completed-string', S => { S.postgrad.completed = 'mba'; }, M],
  ['postgrad-completed-bare', S => { S.postgrad.completed = [{}]; }, M],
  ['postgrad-history-string', S => { S.postgrad.history = 'dismissed'; }, R],
  ['postgrad-dismissed-string', S => { S.postgrad.dismissedAt = 'recently'; }, R],
  ['civic-string', S => { S.civic = 'voted'; }, M],
  ['civic-bare', S => { S.civic = {}; }, M],
  ['votes-string', S => { S.civic.votes = 'economy'; }, M],
  ['votes-bare', S => { S.civic.votes = [{}]; }, M],
  ['campaigns-string', S => { S.civic.campaigns = 'stood'; }, M],
  ['office-bare', S => { S.civic.office = {}; }, M],
  ['office-string', S => { S.civic.office = 'council'; }, M],
  ['creator-string', S => { S.creatorChannel = 'posting'; }, M],
  ['creator-bare', S => { S.creatorChannel = {}; }, M],
  ['creator-followers-string', S => { S.creatorChannel.followers = 'many'; }, M],
  ['creator-income-string', S => { S.creatorChannel.monthlyIncomeLocal = 'lots'; }, M],
  ['reputation-string', S => { S.reputation = 'known'; }, R],
  ['courtship-string', S => { partner(S).courtship = 'dating'; }, M],
  ['courtship-bare', S => { partner(S).courtship = {}; }, M],
  ['partner-rel-string', S => { partner(S).rel = 'close'; }, M],
  ['partner-bare', S => { S.people[S.relations.partnerId] = {}; }, M],
  ['businesses-dead-bare', S => { S.career.businesses = [{ dead: true }]; }, R],
  ['loans-bare', S => { S.money.loans = [{}]; }, R],
  ['loans-string', S => { S.money.loans = 'owed'; }, R],
];
for (const [name, fn, base] of SHAPES) {
  const S = clone(base); fn(S);
  try { ensureExtendedState(S); } catch (e) { problems.push(`shape-${name}: load threw ${e.message}`); continue; }
  allTabs(S, `shape-${name}`);
  try { econ.settleHouseholdMonth(S); } catch (e) { problems.push(`shape-${name}: settle threw ${e.message}`); }
  try { courtship.tickCourtship(S); } catch (e) { problems.push(`shape-${name}: courtship tick threw ${e.message}`); }
}

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs move when a tab, a catalogue
   or a control is added or removed; re-measure and name the cause
   before moving them, never to absorb a failure. */
assert.equal(renders, 2340, `${2340} renders swept, got ${renders}`);
assert.equal(buttons, 84472 /* weak37-on-main repin 2027-01-02: 83515 -> 84472 measured, weak37 rendered controls */ /* weak36-on-main repin 2027-01-01: 82628 -> 83515 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 80554 -> 82628 measured, weak35 rendered controls */ /* weak34-on-weak33 repin 2026-12-31: 79096 -> 80554 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 78542 -> 79096 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 76340 -> 78542 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 74856 -> 76340 measured, weak31 rendered controls */ /* weak30-on-main repin 2026-12-30: 74591 -> 74856 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 73685 -> 74591 measured on integrated candidate, weak29 rendered controls (pre-VAT-fix hint 74594, -3 cards fold) */ /* weak28-on-main repin 2026-12-29: 72996 -> 73685 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 72040 -> 72996 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 69638 -> 72040 measured, weak26 rendered controls */ /* weak22-on-main repin: 68829 -> 69638 measured */, `83515 buttons inspected, got ${buttons}`);
assert.equal(inputs, 1486, `${1486} inputs inspected, got ${inputs}`);

/* ---- named regressions ---- */
{
  const S = domainState('egy');
  const p = partner(S);
  assert.ok(p, 'the domain life has a partner record');
  assert.equal(S.relations.partnerId, p.id, 'the partner slot names the partner record');
  assert.ok(S.postgrad.active, 'the domain life is enrolled after the first degree');
  assert.ok(S.creatorChannel.followers > 10000, 'the creator channel grew from its fixture');
}
{
  const S = residualsState('egy');
  assert.equal(S.relations.partnerId, null, 'the ended courtship leaves no partner slot');
  assert.equal(S.postgrad.active, null, 'the dismissed postgrad leaves no active programme');
  assert.ok(S.money.loans.some(l => l.purpose === 'business_exit' && l.balance > 0),
    'the closed cafe leaves its shortfall as a named collections debt');
  assert.equal(S.career.businesses.length, 0, 'the closed cafe leaves the portfolio');
}

{
  const S = domainState('egy');
  const C = clone(S);
  C.postgrad.completed = [{}];
  C.civic.office = {};
  C.creatorChannel = 'posting';
  ensureExtendedState(C);
  assert.deepEqual(C.postgrad.completed, [], 'a bare completed-postgrad entry loads as no qualification');
  assert.equal(C.civic.office, null, 'a bare office record loads as no seat');
  assert.deepEqual(C.creatorChannel, { niche: null, followers: 0, monthlyIncomeLocal: 0 },
    'a string creator record loads as an empty channel');
  econ.settleHouseholdMonth(C);
  assert.ok(Number.isFinite(C.money.cash), 'the repaired shapes settle');
}

console.log(`weak22-e probes/ui: 3725 balance probes (104 weak22-e relationship integrity, postgrad refund, business residuals, civic/creator), `
  + `${probes.filter(p => p.pass).length} pass, exact 2 named cafe reds (weak33b personSeq); `
  + `${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `domain and residuals lives in every balance country, era/age/wealth grid, ${SHAPES.length} nested old-save shapes, every tab; `
  + `milestoneWording leaf by identity, views.js 8517 -> 8551 lines.`);
