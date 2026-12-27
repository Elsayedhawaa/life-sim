/* Weak11 slice C: visas fold + outcome clarity.
   Remaining fold work on the visa pages: premium/golden/opportunity rows
   fold with a truthful head, every fold head counts what is inside, the
   chosen country/category is never folded, and nothing is removed.
   Outcome probe (six-lives follow-up): decisions vanished for a citizen
   at home and past the last four abroad, waiting applications showed on
   no subtab but passports, a dateless application printed NaN, an
   unknown outcome printed its raw code, and a withdrawal recorded no
   decision at all. Whole sentences, singular counts. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const views = await import('../src/ui/views.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function visibleHtml(h) {
  const tokens = h.split(/(<details\b[^>]*>|<\/details>|<summary\b[^>]*>|<\/summary>)/g);
  let out = ''; const stack = [];
  const hidden = () => stack.some(d => !d.open && !d.inSummary);
  for (const t of tokens) {
    if (/^<details/.test(t)) { const open = /\sopen[\s>]/.test(t); if (!hidden()) out += t; stack.push({ open, inSummary: false }); }
    else if (t === '</details>') { stack.pop(); if (!hidden()) out += t; }
    else if (/^<summary/.test(t)) { if (stack.length) stack[stack.length - 1].inSummary = true; if (!hidden()) out += t; }
    else if (t === '</summary>') { if (!hidden()) out += t; if (stack.length) stack[stack.length - 1].inSummary = false; }
    else if (!hidden()) out += t;
  }
  return out;
}
const visibleWords = h => strip(visibleHtml(h)).trim().split(' ').filter(Boolean).length;
const panelCount = (h, p) => (h.match(new RegExp(`data-panel="${p}"`, 'g')) || []).length;
function uniquePanels(h, label) {
  const names = [...h.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  ok(dupes.length === 0, `${label}: every data-panel unique (${names.length} panels${dupes.length ? ', dupes ' + dupes : ''})`);
}
function plainWords(h, label) {
  const vis = strip(visibleHtml(h));
  ok(!/\b1 (visas|decisions|routes|countries|months|ways)\b/.test(vis),
    `${label}: no singular count with a plural word`);
  ok(!/NaN|undefined|pending_review/.test(strip(h)),
    `${label}: no NaN, undefined or raw outcome code anywhere on the page`);
}
const fresh = (cash = 500000) => {
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 7, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 36; S.year = 2026; S.month = 6; S.money.cash = cash; S.money.savings = cash;
  S.legal.passports = [{ country: 'egy', issuedYear: 2023, expiresYear: 2030, renewals: 1 }];
  return S;
};

/* 1. Citizen at home: waiting and decided outcomes on every subtab. */
{
  const S = fresh();
  S.legal.visaDecisions = [
    { label: 'UK Standard Visitor visa', outcome: 'refused', reason: 'the officer was not persuaded you would return', year: 2025, month: 3 },
    { label: 'Canada visitor visa', outcome: 'granted', reason: '10-year visa stamped', year: 2026, month: 1 },
  ];
  S.legal.pendingVisaApplications = [
    { key: 'tourist_us', kind: 'tourist', label: 'US B1/B2 visitor visa', readyMonth: S.year * 12 + S.month + 2, interview: true },
  ];
  for (const sub of ['passports', 'gulf', 'global']) {
    const html = views.renderWorldTabHtml(S, { worldSub: sub });
    const vis = strip(visibleHtml(html)), txt = strip(html);
    ok(vis.includes('Waiting: US B1/B2 visitor visa — decision due August 2026 (about 2 months left, interview first). You do not hold it until the decision lands.'),
      `${sub}: the waiting application is in sight with its decision date, never folded`);
    ok(/data-action="withdraw-visa"/.test(visibleHtml(html)),
      `${sub}: the withdraw choice is in sight beside the waiting application`);
    ok(vis.includes('Your visa applications and decisions 1 waiting · 2 decisions on record'),
      `${sub}: the outcomes head counts 1 waiting and 2 decisions before any tap`);
    ok(vis.includes('Decisions on your record 2 decisions · latest: Canada visitor visa — granted, January 2026 · tap to open'),
      `${sub}: the decisions fold head names the latest outcome before the tap`);
    ok(!vis.includes('the officer was not persuaded you would return')
      && txt.includes('UK Standard Visitor visa: refused — the officer was not persuaded you would return (March 2025).'),
      `${sub}: the older refusal is inside the fold, still on the page in a whole sentence`);
    ok(panelCount(html, 'visa-decisions') === 1, `${sub}: visa-decisions appears exactly once`);
    uniquePanels(html, sub); plainWords(html, sub);
  }
}

/* 2. Singular counts: 1 waiting, 1 decision, latest on the head. */
{
  const S = fresh();
  S.legal.visaDecisions = [{ label: 'Schengen visitor visa', outcome: 'refused', reason: 'ties', year: 2026, month: 5 }];
  S.legal.pendingVisaApplications = [{ key: 'k', kind: 'gulf', label: 'UAE work visa', readyMonth: S.year * 12 + S.month + 1 }];
  const vis = strip(visibleHtml(views.renderWorldTabHtml(S, { worldSub: 'gulf' })));
  ok(vis.includes('Your visa applications and decisions 1 waiting · 1 decision on record'),
    'one waiting and one decision read in the singular');
  ok(vis.includes('Decisions on your record 1 decision · latest: Schengen visitor visa — refused, May 2026 · tap to open'),
    'the fold head reads 1 decision, singular, with the latest outcome');
  ok(vis.includes('Waiting: UAE work visa — decision due July 2026 (about 1 month left). You do not hold it until the decision lands.'),
    'one month left reads in the singular');
}

/* 3. Abroad, more than four decisions: none vanish. */
{
  const S = fresh();
  S.country = 'uae';
  S.legal.residency = { kind: 'gulf_iqama', permitName: 'Work Iqama', expiresYear: 2027, expiresMonth: 6, legalMonths: 36, studentMonths: 0, sponsorName: 'Acme' };
  S.legal.visaDecisions = Array.from({ length: 9 }, (_, i) => ({
    label: `Route ${i + 1} visa`, outcome: i % 2 ? 'granted' : 'refused', reason: `reason ${i + 1}`, year: 2020 + i, month: 2,
  }));
  const html = views.renderWorldTabHtml(S, { worldSub: 'passports' });
  const txt = strip(html);
  ok([1, 2, 3, 4, 5, 6, 7, 8, 9].every(i => txt.includes(`Route ${i} visa:`)),
    'all 9 decisions are on the page, not only the last four');
  ok(strip(visibleHtml(html)).includes('9 decisions · latest: Route 9 visa — refused, February 2028 · tap to open'),
    'the fold head counts all 9 and names the latest');
}

/* 4. Unknown outcome, missing date and label, dateless waiting: plain words. */
{
  const S = fresh();
  S.legal.visaDecisions = [
    { label: 'Old visa', outcome: 'pending_review', year: 2024, month: 13 },
    { kind: 'family', outcome: 'granted' },
  ];
  S.legal.pendingVisaApplications = [{ key: 'mystery', kind: 'family' }];
  const html = views.renderWorldTabHtml(S, { worldSub: 'passports' });
  const txt = strip(html), vis = strip(visibleHtml(html));
  ok(txt.includes('Old visa: outcome not named on the record (2024).'),
    'an unknown outcome says so instead of printing its raw code');
  ok(txt.includes('Family / spouse residence: granted (date not on the record).'),
    'a decision with no label or date reads by kind and says the date is not on the record');
  ok(vis.includes('Waiting: Family / spouse residence — no decision date is on the record, so it is decided when time next moves. You do not hold it until the decision lands.'),
    'a waiting application with no date says so, never NaN months');
  ok(visa.pendingApplicationsView(S)[0].monthsLeft === null
    && visa.pendingApplicationsView(S)[0].decisionDate === '',
    'the waiting view reports no date as null and empty, not NaN');
  plainWords(html, 'unknown outcomes');

  /* A waiting Gulf record with no destination or date locks in plain
     words instead of crashing the page, and a destination-less route
     refuses on the record when time moves instead of crashing the tick. */
  const G = fresh();
  G.legal.pendingVisaApplications = [{ key: 'g', kind: 'gulf' }];
  ok(visa.gulfChannelLock(G, 'uae', 'direct_hire') ===
    'Your Gulf work visa application is already being processed. No decision date is on the record, so it is decided when time next moves.',
    'the gulf lock names what the waiting record does not hold');
  ok(strip(visibleHtml(views.renderWorldTabHtml(G, { worldSub: 'gulf' })))
    .includes('Waiting: Gulf work visa — no decision date is on the record, so it is decided when time next moves.'),
    'the gulf page still opens with a destination-less waiting application');
  ok(visa.visaApplicationBlock(G, 'g', 'Gulf work visa') ===
    'Your Gulf work visa application is already being processed. No decision date is on the record, so it is decided when time next moves.',
    'the repeat-apply block also names the missing date instead of printing NaN');
  visa.processPendingVisaApplications(G);
  ok(G.legal.pendingVisaApplications.length === 0
    && G.legal.visaDecisions.at(-1).outcome === 'refused'
    && G.legal.visaDecisions.at(-1).reason === 'no destination country was on the application record',
    'a destination-less application refuses on the record, never stays open or crashes');
}

/* 5. Withdrawing records the outcome; it does not vanish. */
{
  const S = fresh();
  S.legal.pendingVisaApplications = [{ key: 'k1', kind: 'tourist', label: 'Canada visitor visa', readyMonth: S.year * 12 + S.month + 1 }];
  const res = visa.withdrawVisaApplication(S, 'k1');
  ok(res.ok && S.legal.pendingVisaApplications.length === 0, 'the withdrawal closes the waiting application');
  ok(S.legal.visaDecisions.length === 1 && S.legal.visaDecisions[0].outcome === 'withdrawn',
    'the withdrawal is recorded as a decision');
  const txt = strip(views.renderWorldTabHtml(S, { worldSub: 'passports' }));
  ok(txt.includes('Canada visitor visa: withdrawn — you withdrew it before a decision, and the fee was not returned (June 2026).'),
    'the withdrawn outcome reads on the page in a whole sentence');
}

/* 6. Premium/golden/opportunity fold: truthful head, nothing removed,
      open when a route can be applied for now. */
{
  const poor = views.renderWorldTabHtml(fresh(500000), { worldSub: 'global' });
  const vis = strip(visibleHtml(poor)), txt = strip(poor);
  ok(panelCount(poor, 'premium-visas') === 1 && !/data-panel="premium-visas" open/.test(poor),
    'premium routes fold, exactly once, closed when none can be applied for');
  ok(vis.includes('Premium, golden and opportunity-card routes 4 routes · none you can apply for yet · tap to open'),
    'the premium fold head counts 4 routes and says none can be applied for yet');
  for (const label of ['Saudi Premium Residency (permanent)', 'Saudi Premium Residency (1 year)',
    'UAE Investor Golden Visa (10 years)', 'Germany Chancenkarte (Opportunity Card)']) {
    ok(txt.includes(label) && !vis.includes(label), `${label} is inside the fold, still on the page`);
  }
  ok((poor.match(/data-action="apply-premium-res"/g) || []).length === 3
    && (poor.match(/data-action="apply-chancenkarte"/g) || []).length === 1,
    'every premium and Chancenkarte Apply button is still on the page');
  ok(visibleWords(poor) < 240, `global opens short: ${visibleWords(poor)} visible words (was about 261)`);
  uniquePanels(poor, 'global'); plainWords(poor, 'global');

  const rich = views.renderWorldTabHtml(fresh(50000000), { worldSub: 'global' });
  ok(/data-panel="premium-visas" open/.test(rich)
    && strip(visibleHtml(rich)).includes('Premium, golden and opportunity-card routes 4 routes · 3 you can apply for now · tap to open'),
    'the premium fold stands open with 3 routes you can apply for now on its head');
  ok(strip(visibleHtml(rich)).includes('Saudi Premium Residency (permanent)'),
    'a route you can apply for now is in sight, not hidden in the fold');
}

/* 7. Fold heads count what is inside: tourist, gulf, work abroad. */
{
  const S = fresh();
  const specs = visa.embassyDeskSpecs(S);
  S.legal.touristVisas = [{ id: specs[0].id, expiresYear: 2030 }];
  S.legal.pendingVisaApplications = [{ key: 't', kind: 'tourist', label: 'Canada visitor visa', readyMonth: S.year * 12 + S.month + 1 }];
  const pass = views.renderWorldTabHtml(S, { worldSub: 'passports' });
  ok(strip(visibleHtml(pass)).includes(`See the ${specs.length} visas 1 stamped · 1 waiting · tap to open`),
    'the tourist fold head counts 1 stamped and 1 waiting before the tap');
  ok((pass.match(/data-action="apply-tourist-visa"/g) || []).length === specs.length,
    'every embassy desk card is still inside the fold');

  const gulf = views.renderWorldTabHtml(fresh(), { worldSub: 'gulf' });
  const gulfPill = strip(visibleHtml(gulf)).match(/See the 6 ways in UAE · (\d+) of 6 open · tap to open/);
  const gulfEnabled = (gulf.match(/data-action="apply-gulf"[^>]*>/g) || []).filter(b => !/disabled/.test(b)).length;
  ok(gulfPill && Number(gulfPill[1]) === gulfEnabled,
    `the gulf fold head counts the open ways truthfully (${gulfEnabled} Apply buttons live inside)`);
  ok((gulf.match(/data-action="apply-gulf"/g) || []).length === 6,
    'all 6 gulf ways in are still inside the fold');

  const global = views.renderWorldTabHtml(fresh(), { worldSub: 'global' });
  const workPill = strip(visibleHtml(global)).match(/See the 10 countries (\d+) of 10 routes open · tap to open/);
  const workEnabled = (global.match(/data-action="apply-skilled-abroad"[^>]*>/g) || []).filter(b => !/disabled/.test(b)).length;
  ok(workPill && Number(workPill[1]) === workEnabled,
    `the work-abroad fold head counts the open routes truthfully (${workEnabled} buttons live inside)`);
  ok((global.match(/data-action="apply-skilled-abroad"/g) || []).length === 10,
    'all 10 work-abroad countries are still inside the fold');
}

/* 8. Chosen category is never folded: study selects, gulf country,
      sponsor-transfer form. */
{
  const global = views.renderWorldTabHtml(fresh(), { worldSub: 'global' });
  const visHtml = visibleHtml(global);
  for (const f of ['studyDest', 'studyUni', 'studyLevel', 'studyMajor', 'studyFunding']) {
    ok(visHtml.includes(`data-filter="${f}"`), `the study-abroad ${f} choice stays in sight, never folded`);
  }
  const gulf = views.renderWorldTabHtml(fresh(), { worldSub: 'gulf', gulfTarget: 'sau' });
  ok(/data-action="set-gulf-target" data-dest="uae"/.test(visibleHtml(gulf))
    && /data-action="set-gulf-target" data-dest="sau"/.test(visibleHtml(gulf)),
    'the chosen gulf country buttons stay in sight, never folded');
  ok(strip(visibleHtml(gulf)).includes('See the 6 ways in Saudi Arabia ·'),
    'the gulf fold head names the chosen country, Saudi Arabia');

  const S = fresh();
  S.country = 'uae';
  S.legal.residency = { kind: 'gulf_iqama', permitName: 'Work Iqama', sponsorName: 'Acme', expiresYear: 2027, expiresMonth: 6 };
  const iqama = views.renderWorldTabHtml(S, { worldSub: 'gulf' });
  ok(visibleHtml(iqama).includes('id="sponsor-transfer-employer"')
    && strip(visibleHtml(iqama)).includes('Transfer your sponsor'),
    'the sponsor-transfer form stays in sight, never folded');
}

/* 9. No outcomes, no empty card; pages open short. */
{
  const S = fresh();
  for (const sub of ['passports', 'gulf', 'global']) {
    const html = views.renderWorldTabHtml(S, { worldSub: sub });
    ok(!strip(html).includes('Your visa applications and decisions'),
      `${sub}: no outcomes card when nothing is waiting or decided`);
    uniquePanels(html, `${sub} clean`); plainWords(html, `${sub} clean`);
  }
  ok(visibleWords(views.renderWorldTabHtml(S, { worldSub: 'passports' })) < 135, /* weak21-on-main: citizenship/tax-residence lines measured 132 words */
    `passports opens short: ${visibleWords(views.renderWorldTabHtml(S, { worldSub: 'passports' }))} visible words`);
  ok(visibleWords(views.renderWorldTabHtml(S, { worldSub: 'gulf' })) < 80,
    `gulf opens short: ${visibleWords(views.renderWorldTabHtml(S, { worldSub: 'gulf' }))} visible words`);
}
console.log('weak11-c-visas ok');
