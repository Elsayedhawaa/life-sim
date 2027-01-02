/* Weak8 slice E: the headless UI sweep, expanded past weak6-E.
   Weak6-E (base 0758d7f7): 3,067 renders / 92,072 buttons / 2,993
   inputs / 0 problems over a rotating country matrix, 17 lived
   states, 10 old-save strips and the new-life modal/preview.
   This slice renders different, wider families:
   1. era x country matrix: every country at 1960/1985/2010/2026,
      age 30, middle wealth (72 states);
   2. wealth tiers: four countries x two eras x poor/middle/rich/
      ultra-rich (32 states);
   3. age boundaries: 0,1,5,6,11,12,15,16,17,18,21,65,80,95,105 in
      Egypt 2026 and USA 1970 (30 states);
   4. old-save shapes: every top-level record deleted in turn from a
      lived state, through ensureExtendedState (the load path), plus
      twenty corrupted shapes on a married business owner (null and
      wrong-type fields, empty education, no vitals, extreme and
      fractional cash, twelve children, dead family, jailed, dead
      player);
   5. deeper surfaces weak6-E rotated or searched with no match:
      matching catalogue queries (shop/cars/travel/jobs/gigs/
      ventures/compounds/lands), invalid subtab values, journal and
      ledger filters, business desks, direct card renders (portrait
      wall, memorial garden, credentials, school file, deed box,
      ticket wallet, desk, licence, garage, pet corner, medicine
      cabinet, prescription desk, courts, statement, passbook,
      family ledger, parents' gift, retirement, getting around, car
      insurance, used cars), nav and dock for every tab, and the
      new-life modal/preview for every country in three eras at two
      wealth tiers.
   Checks per render: crashes, undefined/NaN/Infinity/null/
   [object Object]/Invalid Date, bracket plurals ("booklet(s)"),
   wrong plurals (childs, peoples), scientific notation, raw ISO
   dates, doubled words in one text node, singular counts
   ("1 bathrooms", "1 years old"), duplicate exact buttons,
   duplicate ids, duplicate or empty h2/h3 headings, empty summary
   or option text, dead controls (data-action with no handler in
   main.js, empty data-action, enabled buttons wired to nothing,
   nested buttons, unlabelled buttons/links/images, bad
   aria-pressed, inline onclick, dead or javascript: links),
   unlabelled inputs/selects/textareas, labels pointing at no id,
   bad input values (undefined/NaN, min > max, non-numeric number
   inputs), empty folded panels, details with no summary, selects
   with no/duplicate options or multiple selected, and progress/
   meter values outside their range. Disabled buttons are counted.
   Genuine defects found and fixed, each pinned below:
   - a save missing its money, housing, education, career or
     legal.military record, an empty education block, a medical
     block with conditions: null, or a player with no vitals threw
     in up to twenty-five renders (ensure itself threw on
     housing.lands). ensureExtendedState now seeds those shells,
     only where absent or the wrong type. Deleting each top-level
     record in turn now renders clean.
   - a departed person with no birth year on record printed
     "undefined–" on their memorial-garden stone; only recorded
     years print now ("Died 2025" when only the death year is held).
   - a one-year-old read "1 years old" on the Education tab (school
     file and its fold head), and a one-year-old furnishing item
     read the same in My home; the word follows the count.
   - every shop row repeated the exact same "Cards" and "Bank loan"
     buttons (twelve of each on a matching search), indistinguishable
     to a screen reader; each now carries an aria-label naming the
     item it would pay for.
   - a finished life still showed hundreds of live-looking controls
     on every tab except Finance (apply for a job, commit a crime,
     adopt a pet) that deadLifeGuard refused on tap. Every tab now
     renders read-only after death, disabling exactly the actions
     the guard blocks, with the reason at the top; Finance keeps
     its own wording and stricter switch-only rule.
   - a player record with neither name part left an empty heading
     on the legacy and chapter screens; ensure now falls back to
     the family name, or a plain placeholder.
   Named false positives: the dead player's bottom dock renders
   empty by design; exact-duplicate switch-tab / zoom-floorplan
   buttons are one control per story line / plan; 'mazda mazda' and
   'at at' are a real name and an ASCII-scan artefact.
   Headless only: layout, overlap, tap targets, colour contrast,
   scroll behaviour and whether a handler's outcome is right are
   outside what this proves. Run directly:
   node tests/weak8-e-ui-sweep.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const { DEAD_LIFE_ALLOWED_ACTIONS } = await import('../src/core/deadLifeGuard.js');
const v = await import('../src/ui/views.js');
const econ = await import('../src/systems/economyEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');

/* ---- dead controls, statically: handled actions in main.js ---- */
const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
const handled = new Set([...mainSrc.matchAll(/action\s*===\s*'([^']+)'/g)].map(m => m[1]));
for (const m of mainSrc.matchAll(/\[([^\]]*)\]\.includes\(action\)/g))
  for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
const devView = fs.readFileSync(path.join(ROOT, 'src/ui/propertyDevView.js'), 'utf8');
for (const a of (devView.match(/DEV_CLOSED_ACTIONS = \[([^\]]*)\]/) || [])[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);

const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const TABS = [
  ['life', 'renderLifeTabHtml', null, [null]],
  ['education', 'renderEducationTabHtml', null, [null]],
  ['people', 'renderPeopleTabHtml', 'peopleSub', ['circle', 'marriage', 'children']],
  ['work', 'renderWorkTabHtml', 'workSub', ['jobs', 'ventures', 'gigs']],
  ['realestate', 'renderRealEstateTabHtml', 'reSub', ['myhome', 'companies', 'compounds', 'lands', 'develop']],
  ['finance', 'renderFinanceTabHtml', 'finSub', ['cashflow', 'banks', 'cards', 'markets']],
  ['lifestyle', 'renderLifestyleTabHtml', 'lifeSub', ['cars', 'appearance', 'shop', 'pets', 'travel', 'medical', 'legal']],
  ['world', 'renderWorldTabHtml', 'worldSub', ['passports', 'gulf', 'global', 'legal']],
];
const DOUBLED_OK = new Set(['mazda mazda', 'at at']);
const DUP_BUTTON_OK = new Set(['switch-tab', 'zoom-floorplan']);
const SINGULAR = /(?<![\d.])1 (hours|minutes|months|years|days|weeks|rooms|bedrooms|bathrooms|cars|children|people|men|women|pets|jobs|businesses|properties|flats|shops|floors|guests|nights|items|payments|instalments|installments|certificates|degrees|passports|visas|loans|cards|accounts|tenants|employees|branches|units|plots|shares|tickets|seats|beds|trips|flights|countries|cities|families|parents|friends|partners|spouses|babies|students|teachers|workers|options|choices|questions|stories|chapters|courses|exams|subjects|schools|universities|hospitals|doctors|patients|treatments|medicines|visits|houses|apartments|buildings|homes|offices|banks|cafes|restaurants|markets|towers|villas|kitchens|toilets|balconies|garages|windows|doors|times|ways|things|events|scenes|letters|messages|calls|meetings|offers|contracts|documents|files|photos|keys|bags|boxes|phones|watches|rings|shoes|cats|dogs|trees|flowers|gardens|parks|beaches|mountains|rivers|lakes|islands|glasses|mirrors|lamps|sofas|wardrobes|booklets|residents|members|owners|drivers|passengers|customers|clients|operations|surgeries|injuries|diseases|symptoms|skills|languages|companies|products|services|orders|deliveries|packages|emails|notifications|alerts|warnings|errors|accidents|crimes|cases|courts|judges|lawyers|witnesses|prisoners|guards|officers|soldiers|farmers|artists|musicians|writers|actors|athletes|players|teams|games|matches|goals|points|levels|stages|steps|parts|pieces|groups|classes|lessons|lectures|workshops|conferences|parties|weddings|funerals|births|deaths|marriages|divorces|pregnancies|adoptions|guardians|orphans|widows|siblings|brothers|sisters|cousins|uncles|aunts|nephews|nieces|grandparents|grandchildren|generations|centuries|decades|seasons|winters|summers|springs|autumns|mornings|evenings|afternoons|seconds|moments|periods|terms|semesters|quarters|percentages|rates|amounts|sums|totals|balances|incomes|salaries|wages|bonuses|pensions|taxes|fees|charges|costs|prices|discounts|refunds|debts|credits|deposits|withdrawals|transfers|transactions|statements|receipts|invoices|bills|budgets|expenses|revenues|profits|losses|assets|investments|stocks|bonds|funds|dividends|mortgages|rents|leases|tenancies|landlords|estates|lands|acres|hectares|metres|meters|kilometres|miles|yards|feet|inches|litres|gallons|kilograms|grams|tonnes|tons|pounds|ounces)\b/i;

let renders = 0, buttons = 0, inputs = 0, disabledButtons = 0;
const problems = [];
function inspect(html, ctx, allowEmpty = false) {
  renders++;
  if (typeof html !== 'string' || (!allowEmpty && html.trim().length <= 30)) {
    problems.push(`${ctx}: empty render (length ${html?.length})`); return;
  }
  for (const bad of ['undefined', 'NaN', 'Infinity', 'null', '[object Object]', 'Invalid Date'])
    if (new RegExp(`\\b${bad.replace(/[[\]]/g, '\\$&')}\\b`).test(html)) problems.push(`${ctx}: renders ${bad}`);
  if (/\bonclick=/.test(html)) problems.push(`${ctx}: inline onclick present`);
  const noStyle = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  for (const node of noStyle.matchAll(/>([^<]+)</g)) {
    const t = node[1];
    if (/\(s\)/.test(t)) problems.push(`${ctx}: bracket plural in "${t.trim().slice(0, 120)}"`);
    if (/\b(childs|mans|womans|peoples|moneys|informations|advices|furnitures|equipments|sheeps|deers|fishes|mouses|gooses|tooths|foots|lifes|wifes|knifes|leafs|wolfs)\b/i.test(t))
      problems.push(`${ctx}: wrong plural in "${t.trim().slice(0, 120)}"`);
    if (/\b\d+e[+-]\d+\b/i.test(t)) problems.push(`${ctx}: scientific notation in "${t.trim().slice(0, 120)}"`);
    if (/\b(19|20)\d\d-\d\d-\d\dT/.test(t)) problems.push(`${ctx}: raw ISO date in "${t.trim().slice(0, 120)}"`);
    const words = [...t.matchAll(/[A-Za-z][A-Za-z'-]*/g)];
    for (let i = 1; i < words.length; i++) {
      const a = words[i - 1][0].toLowerCase(), b = words[i][0].toLowerCase();
      if (a === b && a.length > 1
        && /^\s+$/.test(t.slice(words[i - 1].index + words[i - 1][0].length, words[i].index))
        && !DOUBLED_OK.has(`${a} ${b}`))
        problems.push(`${ctx}: doubled word "${a} ${b}" in "${t.trim().slice(0, 100)}"`);
    }
    const sing = t.match(SINGULAR);
    if (sing) problems.push(`${ctx}: singular count "${sing[0]}" in "${t.trim().slice(0, 100)}"`);
  }
  const seenBtn = new Set();
  for (const [, attrs, inner] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    buttons++;
    if (/\bdisabled\b/.test(attrs)) disabledButtons++;
    const label = strip(inner);
    const act = (attrs.match(/data-action="([^"]*)"/) || [])[1];
    if (act === '') problems.push(`${ctx}: empty data-action "${label.slice(0, 50)}"`);
    if (act && !handled.has(act)) problems.push(`${ctx}: dead control ${act} "${label.slice(0, 50)}" has no handler in main.js`);
    if (!/\bdisabled\b/.test(attrs) && !(act || /data-save=/.test(attrs) || /type="submit"/.test(attrs) || /onclick=/.test(attrs)))
      problems.push(`${ctx}: enabled button "${label.slice(0, 50)}" is wired to nothing`);
    if (!label && !/aria-label=|title=/.test(attrs)) problems.push(`${ctx}: button with no label (${attrs.slice(0, 80)})`);
    if (/<button\b/.test(inner)) problems.push(`${ctx}: nested button "${label.slice(0, 50)}"`);
    if (/aria-pressed="(?!(true|false)")[^"]*"/.test(attrs)) problems.push(`${ctx}: bad aria-pressed ${attrs.slice(0, 100)}`);
    const key = attrs.replace(/\s+/g, ' ').trim() + '||' + label;
    if (seenBtn.has(key) && !DUP_BUTTON_OK.has(act)) problems.push(`${ctx}: duplicate button ${act} "${label.slice(0, 50)}"`);
    seenBtn.add(key);
  }
  const ids = [...html.matchAll(/(?<![-\w])id="([^"]+)"/g)].map(m => m[1]);
  if (ids.some(x => !x.trim())) problems.push(`${ctx}: empty id`);
  if (new Set(ids).size !== ids.length)
    problems.push(`${ctx}: duplicate ids ${ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 5).join(', ')}`);
  const labelFors = new Set([...html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)].map(m => m[1]));
  for (const m of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    inputs++;
    const attrs = m[2];
    const val = (attrs.match(/\bvalue="([^"]*)"/) || [])[1];
    if (val !== undefined && /undefined|NaN|Infinity|null|\[object/.test(val))
      problems.push(`${ctx}: bad input value ${m[0].slice(0, 120)}`);
    const min = (attrs.match(/\bmin="([^"]*)"/) || [])[1];
    const max = (attrs.match(/\bmax="([^"]*)"/) || [])[1];
    if (min !== undefined && max !== undefined && Number(min) > Number(max))
      problems.push(`${ctx}: input min>max ${m[0].slice(0, 120)}`);
    if (/type="number"/.test(attrs) && val !== undefined && val !== '' && !/^-?\d+(\.\d+)?$/.test(val))
      problems.push(`${ctx}: number input non-numeric value ${m[0].slice(0, 120)}`);
    if (/type="(hidden|submit|button|reset|image)"/.test(attrs)) continue;
    const id = (attrs.match(/(?<![-\w])id="([^"]+)"/) || [])[1];
    if (/aria-label=|aria-labelledby=|title=/.test(attrs) || (id && labelFors.has(id))) continue;
    const before = html.slice(Math.max(0, m.index - 300), m.index);
    if (before.lastIndexOf('<label') > before.lastIndexOf('</label>')) continue;
    problems.push(`${ctx}: unlabelled ${m[1]} ${m[0].slice(0, 120)}`);
  }
  for (const f of labelFors) if (!ids.includes(f)) problems.push(`${ctx}: label for="${f}" points at no id`);
  for (const m of html.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)) {
    const body = m[2].replace(/<summary[\s\S]*?<\/summary>/, '');
    if (strip(body).length < 3 && !/<button|<input|<select/.test(body))
      problems.push(`${ctx}: empty folded panel ${strip(m[2]).slice(0, 60)}`);
    if (!/<summary/.test(m[2])) problems.push(`${ctx}: folded panel with no summary ${strip(m[2]).slice(0, 60)}`);
    const summ = (m[2].match(/<summary[^>]*>([\s\S]*?)<\/summary>/) || [])[1];
    if (summ !== undefined && !strip(summ)) problems.push(`${ctx}: empty summary`);
  }
  for (const tag of ['h2', 'h3']) {
    const all = [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))];
    const heads = all.map(m => strip(m[1])).filter(Boolean);
    if (new Set(heads).size !== heads.length)
      problems.push(`${ctx}: duplicate ${tag} heading ${heads.filter((x, i) => heads.indexOf(x) !== i).join(', ')}`);
    for (const h of all) if (!strip(h[1])) problems.push(`${ctx}: empty ${tag}`);
  }
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const href = (m[1].match(/href="([^"]*)"/) || [])[1];
    if (href === '#' || href === '') problems.push(`${ctx}: dead link href=${href} "${strip(m[2]).slice(0, 50)}"`);
    if (href && /^javascript:/i.test(href)) problems.push(`${ctx}: javascript href`);
    if (!strip(m[2]) && !/aria-label=/.test(m[1])) problems.push(`${ctx}: link with no label (${m[1].slice(0, 80)})`);
  }
  for (const m of html.matchAll(/<img\b([^>]*)>/g)) {
    if (!/alt=/.test(m[1])) problems.push(`${ctx}: image with no alt (${m[0].slice(0, 100)})`);
    if (!/src="[^"]+"/.test(m[1])) problems.push(`${ctx}: image with no src (${m[0].slice(0, 100)})`);
    if (/src="[^"]*(undefined|NaN|null)/.test(m[1])) problems.push(`${ctx}: image bad src (${m[0].slice(0, 100)})`);
  }
  for (const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
    const opts = [...m[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)];
    if (!opts.length) problems.push(`${ctx}: select with no options (${m[1].slice(0, 80)})`);
    const vals = opts.map(o => (o[1].match(/value="([^"]*)"/) || [])[1]).filter(x => x !== undefined);
    if (new Set(vals).size !== vals.length)
      problems.push(`${ctx}: duplicate option values ${vals.filter((x, i) => vals.indexOf(x) !== i).join(', ')}`);
    for (const o of opts) if (!strip(o[2])) problems.push(`${ctx}: empty option text (${m[1].slice(0, 60)})`);
    if (opts.filter(o => /\bselected\b/.test(o[1])).length > 1)
      problems.push(`${ctx}: select with multiple selected options`);
  }
  for (const m of html.matchAll(/<(progress|meter)\b([^>]*)>/g)) {
    const val = Number((m[2].match(/\bvalue="([^"]*)"/) || [])[1]);
    const max = Number((m[2].match(/\bmax="([^"]*)"/) || [])[1] || 1);
    if (Number.isFinite(val) && Number.isFinite(max) && (val < 0 || val > max))
      problems.push(`${ctx}: ${m[1]} value ${val} outside 0..${max}`);
  }
}
function render(fn, ctx, allowEmpty = false) {
  try { inspect(fn(), ctx, allowEmpty); }
  catch (e) { renders++; problems.push(`${ctx}: render threw: ${e.message}`); }
}
function sweep(S, name, { allowEmptyChrome = false } = {}) {
  for (const [tab, fn, key, subs] of TABS)
    for (const sub of subs)
      render(() => v[fn](S, key ? { [key]: sub } : {}), `${name}/${tab}${sub ? ':' + sub : ''}`);
  for (const [fn, args] of [['renderHudHtml', [S]], ['renderNavTabsHtml', [S, 'life']],
    ['renderBottomDockHtml', [S, 'life', {}]], ['renderStorybookHeroHtml', [S]],
    ['renderYearReviewHtml', [S, S.year - 1]], ['renderLegacyScreenHtml', [S]],
    ['renderChapterOneHtml', [S]]])
    render(() => v[fn](...args), `${name}/${fn}`, allowEmptyChrome);
}
const base = (country, year, age, wealth = 'middle', seed = 77) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed, wealthClass: wealth });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6;
  S.education.stage = age < 6 ? 'infancy' : age < 12 ? 'primary' : age < 18 ? 'high' : 'completed';
  S.education.highSchoolScore = age >= 18 ? 85 : null;
  return S;
};
const hireBest = S => {
  const elig = career.listAvailableJobs(S)
    .filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross);
  if (elig.length) career.applyForJob(S, elig[0]);
  return elig[0] || null;
};
function married(country = 'egy', year = 2025, age = 38, cash = 5e7, seed = 42) {
  const S = base(country, year, age, 'rich', seed);
  S.money.cash = cash;
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
  if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
  partner.mind = { ...(partner.mind || {}), wantsChildren: true };
  hireBest(S);
  if (S.legal.military) S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
  try { econ.rentHousingUnit(S, getHousingFor(country, year)[0].id); } catch (_) { /* housing is not the fixture */ }
  fam.proposeEngagement(S); S.month = 8; fam.celebrateWedding(S);
  return S;
}

/* ---- 1. era x country matrix ---- */
let matrixStates = 0;
for (const country of COUNTRY_IDS)
  for (const year of [1960, 1985, 2010, 2026]) {
    matrixStates++;
    sweep(base(country, year, 30, 'middle', 200 + year), `${country}-${year}-a30-middle`);
  }

/* ---- 2. wealth tiers ---- */
let wealthStates = 0;
for (const country of ['egy', 'usa', 'sau', 'jpn'])
  for (const year of [1965, 2026])
    for (const wealth of ['poor', 'middle', 'rich', 'ultra_rich']) {
      wealthStates++;
      sweep(base(country, year, 35, wealth, 300), `${country}-${year}-${wealth}`);
    }

/* ---- 3. age boundaries ---- */
let ageStates = 0;
for (const age of [0, 1, 5, 6, 11, 12, 15, 16, 17, 18, 21, 65, 80, 95, 105]) {
  ageStates += 2;
  sweep(base('egy', 2026, age, 'middle', 400 + age), `egy-2026-a${age}`);
  sweep(base('usa', 1970, age, 'poor', 500 + age), `usa-1970-a${age}`);
}

/* ---- 4a. old-save: every top-level record deleted in turn ---- */
const light = base('egy', 2026, 38, 'middle', 17);
light.money.cash = 250000;
hireBest(light);
const topKeys = Object.keys(JSON.parse(JSON.stringify(light)))
  .filter(k => !['player', 'country', 'year', 'month', 'seed'].includes(k));
for (const k of topKeys) {
  const S = JSON.parse(JSON.stringify(light));
  delete S[k];
  try { ensureExtendedState(S); }
  catch (e) { renders++; problems.push(`oldsave-del-${k}: ensure threw: ${e.message}`); continue; }
  sweep(S, `oldsave-del-${k}`);
}

/* ---- 4b. corrupted shapes on a married business owner ---- */
const M = married();
biz.createBusiness(M, 'cafe', 'Probe Cafe');
for (let i = 0; i < 3; i++) {
  const id = `probe_kid_${i}`;
  M.people[id] = { id, firstName: `Kid${i}`, familyName: 'Probe', fullName: `Kid${i} Probe`,
    age: 5 + i * 6, alive: true, gender: i % 2 ? 'male' : 'female', residenceCountry: 'egy',
    nationality: 'egy', citizenships: ['egy'], city: M.city, rel: { affection: 80, trust: 80 } };
  M.relations.childIds.push(id);
}
assert.equal(M.marriage.status, 'married', 'married fixture is married');
const SHAPES = [
  ['null-money-fields', S => { S.money.cash = null; S.money.savings = null; S.money.loans = null; S.money.certificates = null; }],
  ['string-money', S => { S.money.cash = '5000'; S.money.creditScore = '700'; }],
  ['empty-people', S => { S.people = {}; }],
  ['null-relations-lists', S => { S.relations.childIds = null; S.relations.spouseIds = null; S.relations.friendIds = null; }],
  ['null-housing-fields', S => { S.housing.properties = null; S.housing.lands = null; S.housing.mode = null; }],
  ['null-career-fields', S => { S.career.businesses = null; S.career.job = null; S.career.employed = false; }],
  ['null-legal-fields', S => { S.legal.citizenships = null; S.legal.passports = null; S.legal.residency = null; S.legal.military = null; }],
  ['empty-education', S => { S.education = {}; }],
  ['null-medical-conditions', S => { S.medical = { conditions: null }; }],
  ['bare-marriage', S => { S.marriage = { status: 'married' }; }],
  ['player-no-vitals', S => { delete S.player.vitals; delete S.player.appearance; delete S.player.traits; }],
  ['player-no-name', S => { delete S.player.fullName; delete S.player.firstName; }],
  ['extreme-cash-negative', S => { S.money.cash = -1e9; }],
  ['extreme-cash-huge', S => { S.money.cash = 1e15; S.money.savings = 1e15; }],
  ['zero-cash', S => { S.money.cash = 0; S.money.savings = 0; }],
  ['fractional-cash', S => { S.money.cash = 123.456; }],
  ['many-children', S => {
    for (let i = 0; i < 12; i++) {
      const id = `many_${i}`;
      S.people[id] = { id, firstName: `Many${i}`, fullName: `Many${i} Probe`, age: i, alive: true,
        gender: i % 2 ? 'male' : 'female', residenceCountry: 'egy', nationality: 'egy',
        citizenships: ['egy'], rel: { affection: 80, trust: 80 } };
      S.relations.childIds.push(id);
    }
  }],
  ['dead-family', S => {
    for (const id of [S.relations.fatherId, S.relations.motherId, ...S.relations.spouseIds, ...S.relations.childIds])
      if (S.people[id]) S.people[id].alive = false;
  }],
  ['jailed', S => { S.legal.jail = { untilYear: S.year + 2, untilMonth: 6, reason: 'Probe' }; S.legal.inJail = true; }],
  ['dead-player', S => { S.gameOver = true; S.player.dead = true; S.player.alive = false; }],
];
for (const [name, fn] of SHAPES) {
  const S = JSON.parse(JSON.stringify(M));
  fn(S);
  try { ensureExtendedState(S); }
  catch (e) { renders++; problems.push(`shape-${name}: ensure threw: ${e.message}`); continue; }
  sweep(S, `shape-${name}`, { allowEmptyChrome: name === 'dead-player' });
}
{ /* NaN cash cannot survive JSON; it arrives in memory only. */
  const S = structuredClone(M);
  S.money.cash = NaN;
  ensureExtendedState(S);
  assert.equal(S.money.cash, 0, 'NaN cash is shelled to 0 on load, never rendered');
  sweep(S, 'shape-nan-cash');
}

/* ---- 5. deeper surfaces and matching queries ---- */
{
  const S = married('egy', 2025, 38, 5e7, 1234);
  biz.createBusiness(S, 'cafe', 'Probe Cafe');
  const variants = [
    ['invalid-peopleSub', () => v.renderPeopleTabHtml(S, { peopleSub: 'zzz' })],
    ['invalid-workSub', () => v.renderWorkTabHtml(S, { workSub: 'zzz' })],
    ['invalid-reSub', () => v.renderRealEstateTabHtml(S, { reSub: 'zzz' })],
    ['invalid-finSub', () => v.renderFinanceTabHtml(S, { finSub: 'zzz' })],
    ['invalid-lifeSub', () => v.renderLifestyleTabHtml(S, { lifeSub: 'zzz' })],
    ['invalid-worldSub', () => v.renderWorldTabHtml(S, { worldSub: 'zzz' })],
    ['jobs-query-a', () => v.renderWorkTabHtml(S, { workSub: 'jobs', jobQuery: 'a', jobShowAll: true })],
    ['gigs-query-a', () => v.renderWorkTabHtml(S, { workSub: 'gigs', gigQuery: 'a' })],
    ['ventures-buy', () => v.renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'buy' })],
    ['ventures-start-a', () => v.renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'start', bizQuery: 'a' })],
    ['ventures-plan-retail', () => v.renderWorkTabHtml(S, { workSub: 'ventures', bizView: 'plan', bizPlan: 'retail' })],
    ['journal-search-a', () => v.renderLifeTabHtml(S, { journalShowAll: true, journalQuery: 'a' })],
    ['journal-year', () => v.renderLifeTabHtml(S, { journalYear: S.year, journalType: 'all' })],
    ['shop-query-a', () => v.renderLifestyleTabHtml(S, { lifeSub: 'shop', shopQuery: 'a' })],
    ['cars-query-a', () => v.renderLifestyleTabHtml(S, { lifeSub: 'cars', carQuery: 'a' })],
    ['travel-query-a', () => v.renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: 'a' })],
    ['compounds-query-a', () => v.renderRealEstateTabHtml(S, { reSub: 'compounds', reQuery: 'a' })],
    ['lands-query-a', () => v.renderRealEstateTabHtml(S, { reSub: 'lands', landQuery: 'a' })],
    ['ledger-all', () => v.renderFinanceTabHtml(S, { finSub: 'cashflow', ledgerFilter: 'all' })],
    ['ledger-income', () => v.renderFinanceTabHtml(S, { finSub: 'cashflow', ledgerFilter: 'income' })],
    ['gulf-target', () => v.renderWorldTabHtml(S, { worldSub: 'gulf', gulfTarget: 'sau' })],
    ['year-review-pos', () => v.renderYearReviewHtml(S, S.year - 1, 2, 3)],
    ['portrait-wall', () => v.renderPortraitWallHtml(S, Object.values(S.people).filter(p => p && p.alive))],
    ['memorial-garden', () => v.renderMemorialGardenHtml(S, Object.values(S.people).filter(p => p && !p.alive))],
    ['credentials-wall', () => v.renderCredentialsWallHtml(S)],
    ['school-file', () => v.renderSchoolFileHtml(S)],
    ['deed-box', () => v.renderDeedBoxHtml(S)],
    ['ticket-wallet', () => v.renderTicketWalletHtml(S)],
    ['the-desk', () => v.renderTheDeskHtml(S)],
    ['licence-card', () => v.renderLicenceCardHtml(S)],
    ['garage', () => v.renderGarageHtml(S)],
    ['pet-corner', () => v.renderPetCornerHtml(S)],
    ['medicine-cabinet', () => v.renderMedicineCabinetHtml(S)],
    ['prescription-desk', () => v.renderPrescriptionDeskHtml(S)],
    ['courts', () => v.renderCourtsAndCrimeSubtabHtml(S)],
    ['statement-history', () => v.renderStatementWithHistoryHtml(S, {})],
    ['bank-passbook', () => v.renderBankPassbookHeaderHtml(S)],
    ['family-ledger', () => v.renderFamilyLedgerCardHtml(S)],
    ['parents-gift', () => v.renderParentsHomeGiftHtml(S)],
    ['retirement-card', () => v.renderRetirementCardHtml(S)],
    ['getting-around', () => v.renderGettingAroundHtml(S)],
    ['car-insurance', () => v.renderCarInsuranceHtml(S)],
    ['used-cars', () => v.renderUsedCarsHtml(S)],
  ];
  for (const [name, fn] of variants) render(fn, `ui-${name}`, true);
  for (const tab of ['life', 'education', 'people', 'work', 'realestate', 'finance', 'lifestyle', 'world', 'medical'])
    render(() => v.renderNavTabsHtml(S, tab), `ui-nav-${tab}`);
  for (const tab of ['life', 'education', 'people', 'work', 'realestate', 'finance', 'lifestyle', 'world'])
    render(() => v.renderBottomDockHtml(S, tab, {}), `ui-dock-${tab}`);
  const owned = (S.career.businesses || []).find(b => b && !b.dead);
  if (owned)
    for (const area of ['overview', 'money', 'team', 'places'])
      render(() => v.renderWorkTabHtml(S, { workSub: 'ventures', bizView: 'detail', bizCompany: owned.id, bizTab: area }),
        `ui-biz-${area}`);
}
/* New-life modal and preview, every country, three eras, two tiers. */
for (const country of COUNTRY_IDS)
  for (const year of [1960, 1990, 2026])
    for (const wealthClass of ['poor', 'ultra_rich']) {
      render(() => v.renderNewLifeModalHtml({ country, birthYear: year, wealthClass }), `newlife-${country}-${year}-${wealthClass}`);
      render(() => v.renderNewLifePreviewInnerHtml({ country, birthYear: year, wealthClass }), `newlife-preview-${country}-${year}-${wealthClass}`);
    }

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
/* Exact pins: renders/buttons/inputs/disabled move when a tab, a
   catalogue or a control is added or removed; re-measure and name
   the cause before moving them, never to absorb a failure. */
assert.equal(renders, 9065 /* weak37-on-main repin 2027-01-02: 8995 -> 9065 measured, weak37 panels/controls in */ /* weak36-on-main repin 2027-01-02: 8925 -> 8995 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 8785 -> 8925 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 8715 -> 8785 measured, weak34 rendered states */ /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; renders 8680 -> 8715 measured, seeded render state moves */ /* weak33-on-weak32 repin 2026-12-31: 8540 -> 8680 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 8435 -> 8540 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 8400 -> 8435 measured, weak31 panels/subtabs in */ /* weak29-on-main repin 2026-12-30: 8365 -> 8400 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 8330 -> 8365 measured, weak28 rendered controls */ /* weak26-on-main repin 2026-12-29: 8295 -> 8330 measured, weak26 rendered controls */ /* weak25 gate repin 2026-12-29: 8225 -> 8295 measured, two new top-level records (giving, habitDependence) deleted in turn x 35 renders a sweep */ /* weak20-on-main repin: 8155 -> 8225 measured, weak20 sweep states */ /* weak17-on-main repin: 8120 -> 8155 measured */, `8715 renders swept, got ${renders}`); /* weak14 declaration: weak13/14 UI slices on main */
assert.equal(buttons, 432665 /* weak37-on-main repin 2027-01-02: 424421 -> 432665 measured, weak37 panels/controls in */ /* weak36-on-main repin 2027-01-02: 415533 -> 424421 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 399446 -> 415533 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 391453 -> 399446 measured, weak34 rendered controls */ /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; buttons 389253 -> 391453 measured, seeded render state moves */ /* weak33-on-weak32 repin 2026-12-31: 378338 -> 389253 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 364448 -> 378338 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 357570 -> 364448 measured, weak31 panels in */ /* weak30-on-main repin 2026-12-30: 354690 -> 357570 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 349949 -> 354690 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 345543 -> 349949 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 342705 -> 345543 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 337609 -> 342705 measured, weak26 rendered controls */ /* weak25 gate repin 2026-12-29: 328818 -> 337609 measured, weak25 rendered controls */ /* weak24-on-main repin: 326820 -> 328818 measured, weak24 rendered controls */ /* weak20-on-main repin: 319730 -> 326820 measured, weak20 rendered controls */ /* weak19-on-main repin: 315137 -> 319730 measured, weak19 rendered controls in this sweep */ /* weak17-on-main repin: 311942 -> 315137 measured, +3195 weak17 rendered controls in this sweep */, `391453 buttons inspected, got ${buttons}`); /* weak15-on-main repin: 299060 -> 311942 measured (+2126 weak15 rendered controls across the sweep) */
assert.equal(inputs, 9406 /* weak37-on-main repin 2027-01-02: 9360 -> 9406 measured, weak37 panels/controls in */ /* weak36-on-main repin 2027-01-02: 9314 -> 9360 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 9222 -> 9314 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 9176 -> 9222 measured, weak34 rendered controls */ /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; inputs 9153 -> 9176 measured, seeded render state moves */ /* weak33-on-weak32 repin 2026-12-31: 9061 -> 9153 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 8992 -> 9061 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 8969 -> 8992 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: 8946 -> 8969 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 8923 -> 8946 measured, weak28 rendered controls */ /* weak26-on-main repin 2026-12-29: 8900 -> 8923 measured, weak26 rendered controls */ /* weak25 gate repin 2026-12-29: 8854 -> 8900 measured, weak25 inputs */ /* weak20-on-main repin: 8808 -> 8854 measured, weak20 inputs */ /* weak17-on-main repin: 8785 -> 8808 measured */, `9176 inputs inspected, got ${inputs}`);
assert.equal(disabledButtons, 182262 /* weak37-on-main repin 2027-01-02: 179925 -> 182262 measured, weak37 panels/controls in */ /* weak36-on-main repin 2027-01-02: 177950 -> 179925 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 173993 -> 177950 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 170489 -> 173993 measured, weak34 rendered controls */ /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no longer consume shared S.seq, seeded person ids/choices move; disabledButtons 169512 -> 170489 measured, seeded render state moves */ /* weak33-on-weak32 repin 2026-12-31: 165071 -> 169512 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 160755 -> 165071 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 159526 -> 160755 measured, weak31 panels in */ /* weak30-on-main repin 2026-12-30: 159518 -> 159526 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 157989 -> 159518 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 156436 -> 157989 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 155050 -> 156436 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 153227 -> 155050 measured, weak26 rendered controls */ /* weak25 gate repin 2026-12-29: 147974 -> 153227 measured, weak25 disabled controls */ /* weak20-on-main repin: 143203 -> 147974 measured, weak20 disabled controls */ /* weak19-on-main repin: 139990 -> 143203 measured */ /* weak17-on-main repin: 119436 -> 139990 measured, +20554 disabled weak17 controls: voting/council locks and creator-post locks (age/era/jail/health-degree/cooldown) now on the button face instead of click-fail, across the sweep */, `170489 disabled buttons inspected, got ${disabledButtons}`); /* weak15-on-main repin: 113454 -> 119436 measured (+1118 disabled weak15 controls, locked doors naming their reason) */

/* ---- named regressions ---- */
/* Missing whole records on a married owner: shells seeded, renders draw. */
for (const key of ['money', 'housing', 'education', 'career', 'legal']) {
  const S = JSON.parse(JSON.stringify(M));
  delete S[key];
  ensureExtendedState(S);
  assert.ok(S[key] && typeof S[key] === 'object', `${key} shell seeded on load`);
  for (const [label, fn] of [
    ['life', () => v.renderLifeTabHtml(S)],
    ['education', () => v.renderEducationTabHtml(S)],
    ['work jobs', () => v.renderWorkTabHtml(S, { workSub: 'jobs' })],
    ['my home', () => v.renderRealEstateTabHtml(S, { reSub: 'myhome' })],
    ['finance banks', () => v.renderFinanceTabHtml(S, { finSub: 'banks' })],
    ['medical', () => v.renderMedicalTabHtml(S)],
    ['world passports', () => v.renderWorldTabHtml(S, { worldSub: 'passports' })],
    ['hud', () => v.renderHudHtml(S)],
  ]) {
    const html = fn();
    assert.ok(html.length > 30 && !/\bundefined\b|\bNaN\b/.test(html),
      `save with no ${key} record renders ${label} clean`);
  }
}
{
  const S = JSON.parse(JSON.stringify(M));
  delete S.money; delete S.housing; delete S.education; delete S.career; delete S.legal;
  ensureExtendedState(S);
  assert.equal(S.money.cash, 0, 'missing money shells to no cash, not an invented balance');
  assert.deepEqual(S.money.loans, [], 'missing money shells to no loans');
  assert.deepEqual(S.housing.properties, [], 'missing housing shells to no properties');
  assert.equal(S.education.stage, 'completed', 'missing education at 38 shells to completed');
  assert.deepEqual(S.education.degrees, [], 'missing education invents no degree');
  assert.equal(S.career.employed, false, 'missing career shells to not employed');
  assert.deepEqual(S.career.businesses, [], 'missing career invents no business');
  assert.equal(S.legal.residency.kind, 'citizen', 'missing legal shells to citizen residency');
  assert.equal(S.legal.military.status, 'liable',
    'missing legal for an Egyptian man of 38 shells to liable, not exempt');
  const E = JSON.parse(JSON.stringify(M));
  E.education = {}; E.medical = { conditions: null }; delete E.player.vitals;
  ensureExtendedState(E);
  assert.deepEqual(E.education.degrees, [], 'empty education block gains its degree list');
  assert.deepEqual(E.medical.conditions, [], 'null conditions shell to an empty list');
  assert.ok(Number.isFinite(E.player.vitals.health), 'missing vitals shell to finite numbers');
  assert.ok(v.renderEducationTabHtml(E).length > 30, 'empty education block renders');
  assert.ok(v.renderMedicalTabHtml(E).length > 30, 'null conditions render');
  assert.ok(v.renderHudHtml(E).length > 30, 'missing vitals render the HUD');
}
/* Memorial stone with unrecorded years. */
{
  const S = base('egy', 2026, 40, 'middle', 31);
  const noYears = { id: 'gone1', firstName: 'Gone', fullName: 'Gone Probe', alive: false, age: 9 };
  const deathOnly = { id: 'gone2', firstName: 'Lost', fullName: 'Lost Probe', alive: false, age: 70, deathYear: 2025 };
  const both = { id: 'gone3', firstName: 'Known', fullName: 'Known Probe', alive: false, age: 70, birthYear: 1950, deathYear: 2020 };
  const html = v.renderMemorialGardenHtml(S, [noYears, deathOnly, both]);
  assert.ok(!html.includes('undefined'), 'memorial garden never prints undefined years');
  assert.ok(strip(html).includes('Gone Probe'), 'stone with no recorded years still names the person');
  assert.ok(strip(html).includes('Died 2025'), 'stone with only a death year says so');
  assert.ok(strip(html).includes('1950–2020'), 'stone with both years prints the range');
}
/* One year old, in words. */
{
  const S = base('egy', 2026, 1, 'middle', 32);
  const html = strip(v.renderEducationTabHtml(S));
  assert.ok(html.includes('1 year old'), 'a one-year-old reads "1 year old" on Education');
  assert.ok(!html.includes('1 years old'), 'a one-year-old never reads "1 years old"');
}
/* Shop finance buttons name their item. */
{
  const S = base('egy', 2026, 35, 'poor', 33);
  S.money.cash = 1000;
  const html = v.renderLifestyleTabHtml(S, { lifeSub: 'shop', shopQuery: 'a' });
  const financeBtns = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .filter(m => /data-action="shop-finance"/.test(m[1]));
  assert.ok(financeBtns.length >= 12, `matching shop search shows its finance buttons (${financeBtns.length})`);
  for (const [, attrs] of financeBtns)
    assert.ok(/aria-label="(Cards|Bank loan), to pay for .+"/.test(attrs),
      `shop finance button names its item: ${attrs.slice(0, 120)}`);
  const keys = financeBtns.map(([, attrs, inner]) => attrs + '||' + strip(inner));
  assert.equal(new Set(keys).size, keys.length, 'no two shop finance buttons are exact duplicates');
}
/* A finished life is read-only on every tab, not only Finance. */
{
  const S = base('egy', 2026, 60, 'middle', 34);
  S.money.cash = 1e6;
  S.gameOver = true; S.player.dead = true; S.player.alive = false;
  for (const [tab, fn, key, subs] of TABS)
    for (const sub of subs) {
      const html = v[fn](S, key ? { [key]: sub } : {});
      assert.ok(strip(html).includes('This life has ended.'),
        `dead ${tab}${sub ? ':' + sub : ''} says the life has ended`);
      assert.ok(strip(html).includes('read-only now'),
        `dead ${tab}${sub ? ':' + sub : ''} says it is read-only`);
      for (const [, attrs, inner] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
        if (/\bdisabled\b/.test(attrs)) continue;
        const act = (attrs.match(/data-action="([^"]*)"/) || [])[1];
        assert.ok(DEAD_LIFE_ALLOWED_ACTIONS.has(act),
          `dead ${tab}${sub ? ':' + sub : ''} leaves "${strip(inner).slice(0, 40)}" (${act}) live-looking`);
      }
    }
  const alive = base('egy', 2026, 60, 'middle', 34);
  assert.ok(!strip(v.renderWorkTabHtml(alive, { workSub: 'jobs' })).includes('read-only now'),
    'a living player sees no read-only notice on Work');
}
/* No name on record: headings still say something. */
{
  const S = JSON.parse(JSON.stringify(M));
  const family = S.player.familyName;
  delete S.player.fullName; delete S.player.firstName;
  ensureExtendedState(S);
  assert.equal(S.player.fullName, family, 'missing player name falls back to the family name');
  const legacy = v.renderLegacyScreenHtml(S);
  assert.ok(strip(legacy).includes(family), 'legacy heading names the player');
  assert.ok(!/<h2\b[^>]*>\s*<\/h2>/.test(legacy), 'legacy heading is not empty');
  assert.ok(!/<h2\b[^>]*>\s*<\/h2>/.test(v.renderChapterOneHtml(S)), 'chapter heading is not empty');
}

console.log(`weak8-e ui sweep: ${renders} renders, ${buttons} buttons (${disabledButtons} disabled), ${inputs} inputs, 0 problems; `
  + `${matrixStates} era x country states (18 countries x 1960/1985/2010/2026) + ${wealthStates} wealth-tier states `
  + `+ ${ageStates} age-boundary states + ${topKeys.length} top-level records deleted in turn `
  + `+ ${SHAPES.length + 1} corrupted shapes + matching-query and direct surfaces `
  + `+ new-life modal/preview (18 countries x 3 eras x 2 tiers), every tab/subtab + chrome. Headless render coverage only.`);
