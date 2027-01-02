/* Weak6 slice E: the headless UI sweep, widened.
   Before (weak5-E, base 6c6a818a): 10 states x 25 tab/subtabs + 5
   chrome = 300 renders, 11,169 buttons, 0 problems. The weak4-D sweep
   beside it renders fresh teen/adult lives in every country.
   This slice renders three families of states through every tab and
   subtab the pills actually offer (real-estate companies/develop and
   world legal were in neither earlier sweep), the chrome, and a
   rotating set of deeper surfaces (business desks and workspace
   areas, search-with-no-match, statement and journal filters):
   1. a matrix: every country x three rotating era/age/wealth points
      (1960 newborn poor to 2025 elder poor, ultra-rich included);
   2. lived states: married business owner with children of five
      ages, divorce pending, widowed, dead with an estate, pregnant
      spouse, engaged, two more business owners in other eras, four
      migrants (Gulf iqama, student visa, overstay, dual citizen),
      a medical elder, a debtor, a landlord with a tenant in arrears,
      an orphan child and a retired elder;
   3. old-save shapes: records stripped of whole systems, run through
      ensureExtendedState (the load path) and then rendered, plus the
      new-life modal and preview for every country in two eras.
   Checks per render: crashes, undefined/NaN/Infinity/null/
   [object Object]/Invalid Date, doubled words in one text node,
   singular counts ("1 children"), duplicate exact buttons,
   duplicate ids, duplicate h2/h3 headings, dead controls
   (data-action with no handler in main.js, enabled buttons wired to
   nothing, nested buttons, unlabelled buttons/links/images),
   unlabelled inputs/selects/textareas (aria-label, aria-labelledby,
   a label-for that resolves, or a wrapping label), labels pointing
   at no id, empty folded panels, details with no summary, dead
   href="#" links, and selects with no or duplicate option values.
   Genuine defects found and fixed, each pinned below:
   - a save missing whole top-level systems (marriage, cooldowns,
     journal, ledger, cars, city, homeCountry...) threw in fourteen
     renders after ensureExtendedState; ensure now seeds the empty
     shells a new life starts with, deriving married/widowed/divorced
     from the surviving spouse lists. The same state then renders
     47/47 with 2,204 buttons where 1,533 rendered before.
   - a legal block with no residency/passports inside it threw in
     seven renders on residency.kind; ensure seeds the citizen shell.
   - the household-staff fold opened onto nothing when every role
     was refused for the home (a rented-out villa); it now says
     "No staff can be hired for this home right now."
   - the business Start list re-priced nearly every row on every
     re-render (measured Egypt 2025, employed married owner: first
     render ~35-52 s, second ~11 s, because the bounded launch
     caches evict one another across 65 ventures). The row's whole
     answer (evaluation + facts) is now memoised as one question;
     the second render of that state measured ~0.8 s, same figures.
     The first render still prices 65 dry runs and stays slow: that
     is the remaining cost, named here, not hidden.
   Named false positives: the dead player's bottom dock renders
   empty by design; exact-duplicate switch-tab / zoom-floorplan
   buttons are one control per story line / plan; 'mazda mazda' and
   'at at' are a real name and an ASCII-scan artefact.
   Headless only: layout, overlap, tap targets, colour contrast and
   whether a handler's outcome is right are outside what this
   proves. Run directly: node tests/weak6-e-ui-sweep.test.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { createNewLifeState, ensureExtendedState, closeCouple } = await import('../src/core/schema.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const v = await import('../src/ui/views.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const { normalizeLandlordState } = await import('../src/systems/propertyLandlord.js');
const { startRowFacts } = await import('../src/ui/businessScreens.js');
const { evaluateBusinessLaunch, listAllBusinessVentures } = biz;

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
const SINGULAR = /(?<![\d.])1 (hours|minutes|months|years|days|weeks|rooms|bedrooms|bathrooms|cars|children|people|men|women|pets|jobs|businesses|properties|flats|shops|floors|guests|nights|items|payments|instalments|installments|certificates|degrees|passports|visas|loans|cards|accounts|tenants|employees|branches|units|plots|shares|tickets|seats|beds|trips|flights|countries|cities|families|parents|friends|partners|spouses|babies|students|teachers|workers|options|choices|questions|stories|chapters|courses|exams|subjects|schools|universities|hospitals|doctors|patients|treatments|medicines|visits|houses|apartments|buildings|homes|offices|banks|cafes|restaurants|markets|towers|villas|kitchens|toilets|balconies|garages|windows|doors|times|ways|things|events|scenes|letters|messages|calls|meetings|offers|contracts|documents|files|photos|keys|bags|boxes|phones|watches|rings|shoes|cats|dogs|trees|flowers|gardens|parks|beaches|mountains|rivers|lakes|islands|glasses|mirrors|lamps|sofas|wardrobes)\b/i;

let renders = 0, buttons = 0, inputs = 0;
const problems = [];
function inspect(html, ctx, allowEmpty = false) {
  renders++;
  if (typeof html !== 'string' || (!allowEmpty && html.trim().length <= 30)) {
    problems.push(`${ctx}: empty render (length ${html?.length})`); return;
  }
  for (const bad of ['undefined', 'NaN', 'Infinity', 'null', '[object Object]', 'Invalid Date'])
    if (new RegExp(`\\b${bad.replace(/[[\]]/g, '\\$&')}\\b`).test(html)) problems.push(`${ctx}: renders ${bad}`);
  const noStyle = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  for (const node of noStyle.matchAll(/>([^<]+)</g)) {
    const t = node[1];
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
    const label = strip(inner);
    const act = (attrs.match(/data-action="([^"]*)"/) || [])[1];
    if (act && !handled.has(act)) problems.push(`${ctx}: dead control ${act} "${label.slice(0, 50)}" has no handler in main.js`);
    if (!/\bdisabled\b/.test(attrs) && !(act || /data-save=/.test(attrs) || /type="submit"/.test(attrs) || /onclick=/.test(attrs)))
      problems.push(`${ctx}: enabled button "${label.slice(0, 50)}" is wired to nothing`);
    if (!label && !/aria-label=|title=/.test(attrs)) problems.push(`${ctx}: button with no label (${attrs.slice(0, 80)})`);
    if (/<button\b/.test(inner)) problems.push(`${ctx}: nested button "${label.slice(0, 50)}"`);
    const key = attrs.replace(/\s+/g, ' ').trim() + '||' + label;
    if (seenBtn.has(key) && !DUP_BUTTON_OK.has(act)) problems.push(`${ctx}: duplicate button ${act} "${label.slice(0, 50)}"`);
    seenBtn.add(key);
  }
  const ids = [...html.matchAll(/(?<![-\w])id="([^"]+)"/g)].map(m => m[1]);
  if (new Set(ids).size !== ids.length)
    problems.push(`${ctx}: duplicate ids ${ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 5).join(', ')}`);
  const labelFors = new Set([...html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)].map(m => m[1]));
  for (const m of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    inputs++;
    const attrs = m[2];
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
  }
  for (const tag of ['h2', 'h3']) {
    const heads = [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))]
      .map(m => strip(m[1])).filter(Boolean);
    if (new Set(heads).size !== heads.length)
      problems.push(`${ctx}: duplicate ${tag} heading ${heads.filter((x, i) => heads.indexOf(x) !== i).join(', ')}`);
  }
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const href = (m[1].match(/href="([^"]*)"/) || [])[1];
    if (href === '#' || href === '') problems.push(`${ctx}: dead link href=${href} "${strip(m[2]).slice(0, 50)}"`);
    if (!strip(m[2]) && !/aria-label=/.test(m[1])) problems.push(`${ctx}: link with no label (${m[1].slice(0, 80)})`);
  }
  for (const m of html.matchAll(/<img\b([^>]*)>/g)) {
    if (!/alt=/.test(m[1])) problems.push(`${ctx}: image with no alt (${m[0].slice(0, 100)})`);
    if (!/src="[^"]+"/.test(m[1])) problems.push(`${ctx}: image with no src (${m[0].slice(0, 100)})`);
  }
  for (const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
    const opts = [...m[2].matchAll(/<option\b([^>]*)>/g)].map(o => (o[1].match(/value="([^"]*)"/) || [])[1]);
    if (!opts.length) problems.push(`${ctx}: select with no options (${m[1].slice(0, 80)})`);
    const vals = opts.filter(x => x !== undefined);
    if (new Set(vals).size !== vals.length)
      problems.push(`${ctx}: duplicate option values ${vals.filter((x, i) => vals.indexOf(x) !== i).join(', ')}`);
  }
}
function render(fn, ctx, allowEmpty = false) {
  try { inspect(fn(), ctx, allowEmpty); }
  catch (e) { renders++; problems.push(`${ctx}: render threw: ${e.message}`); }
}
const EXTRAS = [
  ['medical-tab', S => v.renderMedicalTabHtml(S)],
  ['ventures-buy', S => v.renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'buy' })],
  ['ventures-plan-cafe', S => v.renderWorkTabHtml(S, { workSub: 'ventures', bizView: 'plan', bizPlan: 'cafe' })],
  ['ventures-start-cafe', S => v.renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'start', bizQuery: 'cafe' })],
  ['jobs-no-match', S => v.renderWorkTabHtml(S, { workSub: 'jobs', jobQuery: 'zzz-no-match' })],
  ['journal-search', S => v.renderLifeTabHtml(S, { journalQuery: 'zzz', journalShowAll: true })],
  ['shop-no-match', S => v.renderLifestyleTabHtml(S, { lifeSub: 'shop', shopQuery: 'zzz' })],
  ['cars-no-match', S => v.renderLifestyleTabHtml(S, { lifeSub: 'cars', carQuery: 'zzz' })],
  ['travel-no-match', S => v.renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: 'zzz' })],
  ['compounds-affordable', S => v.renderRealEstateTabHtml(S, { reSub: 'compounds', reQuery: 'zzz', reAffordableOnly: true })],
  ['lands-no-match', S => v.renderRealEstateTabHtml(S, { reSub: 'lands', landQuery: 'zzz' })],
  ['statement-filter', S => v.renderFinanceTabHtml(S, { finSub: 'cashflow', ledgerFilter: 'all' })],
];
let extraCursor = 0;
function sweep(S, name, { allowEmptyChrome = false, extras = 0 } = {}) {
  for (const [tab, fn, key, subs] of TABS)
    for (const sub of subs)
      render(() => v[fn](S, key ? { [key]: sub } : {}), `${name}/${tab}${sub ? ':' + sub : ''}`);
  for (const [fn, args] of [['renderHudHtml', [S]], ['renderNavTabsHtml', [S, 'life']],
    ['renderBottomDockHtml', [S, 'life', {}]], ['renderStorybookHeroHtml', [S]],
    ['renderYearReviewHtml', [S, S.year - 1]], ['renderLegacyScreenHtml', [S]],
    ['renderChapterOneHtml', [S]]])
    render(() => v[fn](...args), `${name}/${fn}`, allowEmptyChrome);
  for (let i = 0; i < extras; i++) {
    const [label, fn] = EXTRAS[extraCursor++ % EXTRAS.length];
    render(() => fn(S), `${name}/${label}`);
  }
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

/* ---- 1. matrix: every country x rotating era/age/wealth ---- */
const COMBOS = [[1960, 0, 'poor'], [1965, 8, 'middle'], [1975, 16, 'rich'], [1985, 25, 'poor'],
  [1995, 35, 'ultra_rich'], [2005, 45, 'middle'], [2015, 60, 'rich'], [2025, 80, 'poor'],
  [2026, 30, 'middle'], [1990, 18, 'ultra_rich']];
let matrixStates = 0;
COUNTRY_IDS.forEach((country, i) => {
  for (let k = 0; k < 3; k++) {
    const [year, age, wealth] = COMBOS[(i + k * 3) % COMBOS.length];
    matrixStates++;
    sweep(base(country, year, age, wealth, 100 + i * 10 + k), `${country}-${year}-a${age}-${wealth}`);
  }
});

/* ---- 2. lived states ---- */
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
const lived = {};
{
  const S = married();
  assert.equal(S.marriage.status, 'married', 'married fixture is married');
  for (const age of [0, 2, 9, 16, 19]) {
    const id = `probe_kid_${age}`;
    S.people[id] = { id, firstName: `Kid${age}`, familyName: 'Probe', fullName: `Kid${age} Probe`,
      age, alive: true, gender: age % 2 ? 'male' : 'female', residenceCountry: 'egy', nationality: 'egy',
      citizenships: ['egy'], city: S.city, rel: { affection: 80, trust: 80 } };
    S.relations.childIds.push(id);
  }
  biz.createBusiness(S, 'cafe', 'Probe Cafe');
  const pet = cls.petCatalogFor(S)[0];
  if (pet) cls.adoptCompanionPet(S, pet.id);
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 };
  econ.setAutoInsuranceTier(S, 'tp');
  econ.buyModestCarOutright(S);
  lived.marriedBizKids = S;

  const D = structuredClone(S);
  assert.equal(fam.initiateDivorce(D).ok, true, 'divorce fixture opens');
  lived.divorcePending = D;

  const W = structuredClone(S);
  const spouseId = W.relations.spouseIds[0];
  W.people[spouseId].alive = false;
  const couple = (W.marriage.couples || []).find(c => (c.partners || []).includes(spouseId));
  if (couple) closeCouple(W, couple, 'widowed');
  else {
    W.relations.spouseIds = [];
    W.relations.widowedSpouseIds = [spouseId];
    W.marriage.status = 'widowed';
  }
  lived.widowed = W;

  const Dead = structuredClone(S);
  Dead.gameOver = true; Dead.player.dead = true; Dead.player.alive = false;
  lived.deadEstate = Dead;

  const P = structuredClone(S);
  assert.equal(fam.startPregnancy(P, P.relations.spouseIds[0], { babyCount: 1 }).ok, true, 'pregnancy fixture starts');
  lived.pregnantSpouse = P;
}
{
  const S = base('egy', 2025, 29, 'middle', 9);
  S.money.cash = 2e6;
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
  if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
  hireBest(S);
  if (S.legal.military) S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
  fam.proposeEngagement(S);
  lived.engaged = S;
}
for (const [country, year] of [['usa', 1995], ['sau', 2025]]) {
  const S = base(country, year, 45, 'ultra_rich', 7);
  S.money.cash = 1e9;
  hireBest(S);
  biz.createBusiness(S, 'cafe', 'Probe Cafe');
  biz.createBusiness(S, 'retail', 'Probe Shop');
  lived[`bizOwner-${country}${year}`] = S;
}
for (const [name, spec] of [
  ['migrant-gulf-iqama', { home: 'egy', country: 'sau', kind: 'gulf_iqama', cit: ['egy'] }],
  ['migrant-student-visa', { home: 'egy', country: 'deu', kind: 'student_visa', cit: ['egy'] }],
  ['migrant-overstay', { home: 'egy', country: 'gbr', kind: 'work_visa', cit: ['egy'], expired: true }],
  ['migrant-dual-citizen', { home: 'egy', country: 'usa', kind: 'citizen', cit: ['egy', 'usa'] }],
]) {
  const S = base(spec.country, 2025, 34, 'middle', 11);
  S.homeCountry = spec.home;
  S.legal.citizenships = spec.cit;
  S.legal.residency = { kind: spec.kind, country: spec.country,
    expiresYear: spec.expired ? 2024 : 2027, expiresMonth: spec.expired ? 1 : 12,
    permitName: spec.kind === 'gulf_iqama' ? 'Iqama' : 'Permit' };
  S.legal.passports = spec.cit.map(c => ({ country: c, issuedYear: 2020, expiresYear: 2030 }));
  hireBest(S);
  lived[name] = S;
}
{
  const S = base('egy', 2025, 55, 'middle', 3);
  S.money.cash = 500000; hireBest(S);
  S.medical.conditions = [
    { id: 'ckd', label: 'Long-lasting kidney disease', stage: 'stage 3', sinceYear: 2024, severity: 'moderate', managed: false },
    { id: 'diabetes', label: 'Diabetes', stage: '2', sinceYear: 2020, severity: 'severe', managed: true },
  ];
  lived.medicalElder = S;
}
{
  const S = base('usa', 2025, 40, 'poor', 3);
  S.money.cash = 100000; hireBest(S);
  econ.takePersonalLoan(S, 50000, 5);
  S.money.cash = -5000;
  lived.debtor = S;
}
{
  const S = base('egy', 2025, 48, 'rich', 5);
  S.money.cash = 2e6; hireBest(S);
  const p = { id: 'prop_probe', name: 'Probe Villa', shape: 'villa', country: 'egy', city: S.city,
    valueLocal: 3698049, nativeValue: 3698049, valueYear: 2025, conditionPct: 85, rentedOut: true,
    tenantMode: 'long_term', areaM2: 390, rooms: 8, gardenM2: 400, footprintM2: 200, nativeMonthlyRent: 9250 };
  S.housing.properties = [p];
  const st = normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 9000,
    reliability: 40, relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: 39000,
    arrearsNoted: true, jobLost: false, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 9250, signedYear: 2024 };
  S.people.tp = { id: 'tp', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 40, role: 'tenant',
    nationality: 'egy', residenceCountry: 'egy', rel: { affection: 40, trust: 40 } };
  lived.landlordArrears = S;
}
{
  const S = createNewLifeState({ country: 'egy', birthYear: 2016, seed: 21, familyStructure: 'orphan' });
  ensureExtendedState(S);
  S.player.age = 9; S.year = 2025; S.month = 6;
  S.education.stage = 'primary';
  lived.orphanChild = S;
}
{
  const S = base('gbr', 2025, 78, 'middle', 13);
  S.career.retired = true;
  S.career.monthlyPension = 1400;
  S.money.cash = 80000;
  lived.retiredElder = S;
}
for (const [name, S] of Object.entries(lived)) {
  sweep(S, name, { allowEmptyChrome: name === 'deadEstate', extras: 6 });
  const owned = (S.career.businesses || []).find(b => b && !b.dead);
  if (owned)
    for (const area of ['overview', 'money', 'team', 'places'])
      render(() => v.renderWorkTabHtml(S, { workSub: 'ventures', bizView: 'detail', bizCompany: owned.id, bizTab: area }),
        `${name}/biz:${area}`);
}

/* ---- 3. old-save shapes through the load path ---- */
const STRIPS = [
  ['no-money-arrays', S => { delete S.money.loans; delete S.money.certificates; delete S.money.deposits; }],
  ['no-creditCards-pets', S => { delete S.creditCards; delete S.pets; }],
  ['no-legal-residency', S => { delete S.legal.residency; delete S.legal.passports; }],
  ['no-medical', S => { delete S.medical; }],
  ['no-housing-properties', S => { delete S.housing.properties; delete S.housing.lands; }],
  ['no-relations-lists', S => { delete S.relations.childIds; delete S.relations.exSpouseIds; }],
  ['no-journal-goals-prefs', S => { delete S.journal; delete S.goals; delete S.prefs; delete S.cooldowns; }],
  ['people-no-rel', S => { for (const p of Object.values(S.people)) { delete p.rel; delete p.mind; delete p.citizenships; delete p.fullName; } }],
  ['no-marriage', S => { delete S.marriage; }],
  ['minimal', S => {
    const kept = ['player', 'country', 'year', 'month', 'money', 'people', 'relations', 'legal', 'education', 'career', 'housing', 'seed'];
    for (const k of Object.keys(S)) if (!kept.includes(k)) delete S[k];
  }],
];
for (const [name, stripFn] of STRIPS) {
  const S = JSON.parse(JSON.stringify(lived.marriedBizKids));
  stripFn(S);
  ensureExtendedState(S);
  sweep(S, `oldsave-${name}`, { extras: 3 });
}
/* New-life modal and preview, every country, two eras. */
for (const country of COUNTRY_IDS)
  for (const year of [1960, 2026]) {
    render(() => v.renderNewLifeModalHtml({ country, birthYear: year }), `newlife-${country}-${year}`);
    render(() => v.renderNewLifePreviewInnerHtml({ country, birthYear: year, wealthClass: 'poor' }), `newlife-preview-${country}-${year}`);
  }

assert.deepEqual(problems, [], `UI sweep problems (${problems.length}):\n${problems.slice(0, 20).join('\n')}`);
assert.equal(renders, 3067, `3067 renders swept, got ${renders}`);
assert.equal(buttons, 117751 /* weak37-on-main repin 2027-01-02: 116215 -> 117751 measured, weak37 panels/controls in */ /* weak36-on-main repin 2027-01-02: 115154 -> 116215 measured, weak36 rendered controls */ /* weak35-on-main repin 2027-01-01: 112886 -> 115154 measured, weak35 rendered controls */ /* weak34 carrier repin 2026-12-31: 111403 -> 112886 measured, weak34 rendered controls */ /* weak33-on-weak32 repin 2026-12-31: 110532 -> 111403 measured, weak33 rendered controls */ /* weak32-on-weak31 repin 2026-12-30: 107970 -> 110532 measured, weak32 rendered controls */ /* weak31-on-weak30 repin 2026-12-30: 106480 -> 107970 measured, weak31 panels in */ /* weak30-on-main repin 2026-12-30: 105894 -> 106480 measured, weak30 rendered controls */ /* weak29-on-main repin 2026-12-30: 104960 -> 105894 measured, weak29 rendered controls */ /* weak28-on-main repin 2026-12-29: 103786 -> 104960 measured, weak28 rendered controls */ /* weak27-on-main repin 2026-12-29: 102737 -> 103786 measured, weak27 rendered controls */ /* weak26-on-main repin 2026-12-29: 101656 -> 102737 measured, weak26 rendered controls */ /* weak25 gate repin 2026-12-29: 99902 -> 101656 measured, weak25 rendered controls net (adoption/fostering, recovery, office ladder, crypto custody, giving card) */ /* weak24-on-main repin: 99219 -> 99902 measured, weak24 rendered controls */ /* weak23-on-main repin: 99238 -> 99219 measured, covered-year renew button gone */ /* weak22-on-main repin: 99212 -> 99238 measured, weak22 rendered controls */ /* weak21-on-main repin: 99194 -> 99212, citizenship/parenting/retirement buttons measured */ /* weak20-on-main repin: 98154 -> 99194 measured, weak20 rendered controls */ /* weak19-on-main repin: 96240 -> 98154 measured, weak19 rendered controls */ /* weak17-on-main repin: 95809 -> 96240 measured, +431 weak17 rendered controls */, `106480 buttons inspected, got ${buttons}`); /* weak15-on-main repin: 93165 -> 93988 measured (+823 weak15 rendered controls; stale stack pin was 93987, main's find-home-rentals button is the +1) */

/* ---- named regressions ---- */
/* The minimal old save: shells seeded, marriage read from the spouse
   list, city and home country restored, and the fourteen renders
   that threw now draw. */
{
  const S = JSON.parse(JSON.stringify(lived.marriedBizKids));
  const kept = ['player', 'country', 'year', 'month', 'money', 'people', 'relations', 'legal', 'education', 'career', 'housing', 'seed'];
  for (const k of Object.keys(S)) if (!kept.includes(k)) delete S[k];
  ensureExtendedState(S);
  assert.equal(S.marriage.status, 'married', 'a surviving spouse list still reads married after ensure');
  assert.equal(S.marriage.contracts.length, 1, 'the marriage migration rebuilds one contract from the spouse list');
  assert.equal(S.marriage.contracts[0].spouseId, S.relations.spouseIds[0], 'rebuilt contract names the surviving spouse');
  assert.equal(S.marriage.contracts[0].active, true, 'rebuilt contract is the active marriage');
  assert.deepEqual(S.marriage.divorceOrders, [], 'divorce orders shell seeded');
  assert.equal(S.homeCountry, 'egy', 'home country restored from the country on record');
  assert.ok(S.city, 'city restored');
  assert.deepEqual(S.cooldowns, {}, 'cooldowns shell seeded');
  assert.ok(Array.isArray(S.journal) && Array.isArray(S.ledger) && Array.isArray(S.cars), 'journal, ledger and cars shells seeded');
  for (const [label, fn] of [
    ['people marriage', () => v.renderPeopleTabHtml(S, { peopleSub: 'marriage' })],
    ['people children', () => v.renderPeopleTabHtml(S, { peopleSub: 'children' })],
    ['work gigs', () => v.renderWorkTabHtml(S, { workSub: 'gigs' })],
    ['real estate compounds', () => v.renderRealEstateTabHtml(S, { reSub: 'compounds' })],
    ['finance cashflow', () => v.renderFinanceTabHtml(S, { finSub: 'cashflow' })],
    ['medical', () => v.renderMedicalTabHtml(S)],
    ['world passports', () => v.renderWorldTabHtml(S, { worldSub: 'passports' })],
    ['legacy', () => v.renderLegacyScreenHtml(S)],
    ['real estate develop', () => v.renderRealEstateTabHtml(S, { reSub: 'develop' })],
    ['ventures plan cafe', () => v.renderWorkTabHtml(S, { workSub: 'ventures', bizView: 'plan', bizPlan: 'cafe' })],
  ]) assert.ok(fn().length > 30, `minimal old save renders ${label}`);
}
/* A legal block with no residency inside it, and the staff fold. */
{
  const S = JSON.parse(JSON.stringify(lived.marriedBizKids));
  delete S.legal.residency; delete S.legal.passports;
  ensureExtendedState(S);
  assert.equal(S.legal.residency.kind, 'citizen', 'residency shell seeded as citizen');
  assert.deepEqual(S.legal.passports, [], 'passports shell seeded');
  assert.ok(v.renderWorldTabHtml(S, { worldSub: 'passports' }).length > 30, 'passports tab renders without a residency record');
  const staff = strip(v.renderRealEstateTabHtml(lived.landlordArrears, { reSub: 'myhome' }));
  assert.ok(staff.includes('Staff for this home 0 hired · tap to open No staff can be hired for this home right now.'),
    'staff fold says why it has no hire buttons');
}
/* The Start row's answer is memoised whole: the same question asked
   again returns the same figures without re-pricing the dry run. */
{
  const S = married('egy', 2025, 38, 5e7, 1234);
  biz.createBusiness(S, 'cafe', 'Probe Cafe');
  const bp = listAllBusinessVentures(S).find(b => b.id === 'cafe');
  const ev = evaluateBusinessLaunch(S, bp);
  const t0 = Date.now();
  const first = startRowFacts(S, bp, ev, {});
  const firstMs = Date.now() - t0;
  const t1 = Date.now();
  const second = startRowFacts(S, bp, ev, {});
  const secondMs = Date.now() - t1;
  assert.equal(second.cost, first.cost, 'memoised row cost is the dry run cost');
  assert.equal(second.first?.net, first.first?.net, 'memoised row first month is the dry run month');
  assert.ok(secondMs < Math.max(250, firstMs / 2),
    `second row answer is served from the memo (${secondMs} ms after ${firstMs} ms)`);
  const changed = structuredClone(S);
  changed.month = 9;
  const repriced = startRowFacts(changed, bp, evaluateBusinessLaunch(changed, bp), {});
  assert.ok(Number.isFinite(repriced.cost) && repriced.cost > 0, 'a changed month prices again and still answers');
}

console.log(`weak6-e ui sweep: ${renders} renders, ${buttons} buttons, ${inputs} inputs, 0 problems; `
  + `${matrixStates} matrix states (18 countries x 3 era/age/wealth) + ${Object.keys(lived).length} lived states `
  + `+ ${STRIPS.length} old-save shapes + new-life modal/preview, every tab/subtab + chrome + rotating deeper surfaces. Headless render coverage only.`);
