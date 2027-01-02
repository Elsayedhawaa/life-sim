/* fold-pages: cars, education, passports and jobs folds only, carried
   from batch28 (cars/education/jobs) and batch29 (passports). People,
   my home, shop and visas assertions stay on their branches. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { declineHeadhunterOffer } from '../src/systems/careerMarket.js';
import { renderEducationTabHtml, renderWorkTabHtml,
  renderLifestyleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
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
/* Deterministic scene choice, seeded by the scene itself: a hash of
   the life seed, the scene identity and how many times THIS scene
   has been answered in this life. Neither the iteration counter nor
   the total scene count enters it, so adding unrelated scenes cannot
   shift the choice made on a later scene the way i % 3 did; a scene
   that repeats, or whose first answer is unavailable, still rotates
   through its choices via its own count, so a many-choice card
   cannot cycle on one answer forever. */
const sceneChoice = (seen, S) => {
  const sc = S.activeScene, n = sc.choices?.length || 1;
  const id = `${sc.baseId || sc.key || sc.title || 'scene'}|${sc.speakerId || ''}`;
  const k = seen.get(id) || 0; seen.set(id, k + 1);
  let h = 2166136261;
  for (const ch of `${S.seed}|${id}|${k}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0) % n;
};
function play(country, birth, tier, seed, stopYear, siblingCount) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm', siblingCount });
  ensureExtendedState(S); S.pacing = 'yearly';
  const seenScenes = new Map();
  /* Drive to the target year: scenes consume iterations without
     advancing the year, so an iteration cap silently compares
     different ages as content grows. The guard only stops a
     genuinely stuck life, and failing it is a failure. */
  for (let i = 0; !S.gameOver && S.year < stopYear; i++) {
    if (i > 10000) throw new Error(`play harness stuck before ${stopYear}: year ${S.year}`);
    if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
    /* A recruiter offer stops the skip by design (it is a decision with
       a deadline, and its expiry is paused while skipping), so the
       harness answers it like a player instead of spinning on it for
       the rest of the loop. Refusing keeps the seeded job and life. */
    if (S.career?.market?.offer) declineHeadhunterOffer(S);
    fastForwardTurns(S, 12);
  }
  if (!S.gameOver && S.year < stopYear) throw new Error(`play harness stopped at ${S.year}, target ${stopYear}`);
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
const panelCount = (h, p) => (h.match(new RegExp(`data-panel="${p}"`, 'g')) || []).length;
function uniquePanels(h, label) {
  const names = [...h.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  ok(dupes.length === 0, `${label}: every data-panel unique (${names.length} panels${dupes.length ? ', dupes ' + dupes : ''})`);
}
function plainWords(h, label) {
  const vis = strip(visibleHtml(h));
  ok(!/\b1 (destinations|items|years|months|cars|jobs|places|countries)\b/.test(vis),
    `${label}: no singular count with a plural word`);
  ok(!/\b[a-z]+_[a-z_]+\b/.test(vis), `${label}: no record ids in visible copy`);
}

const egy = play('egy', 1986, 'rich', 3, 2026, 2) /* seeded life had two older siblings; exact pins below read that family */;

/* Cars: getting around and garage fold with counts; insurance open. */
{
  const html = renderLifestyleTabHtml(egy, { lifeSub: 'cars' });
  const vis = strip(visibleHtml(html)), txt = strip(html);
  for (const panel of ['cars-getting-around', 'cars-garage', 'cars-insurance']) {
    ok(panelCount(html, panel) === 1, `${panel} appears exactly once`);
  }
  ok(/data-panel="cars-insurance" open/.test(html),
    'insurance fold stays open, the cover choice stays visible');
  /* Weak14: the seeded home moved with the weak12-14 money changes;
     the guard reads the count and home on the closed head, not one
     trajectory's district. */
  ok(/Getting around 1 car · You live in .+/.test(vis)
    && vis.includes('The Garage 1 car · Mitsubishi Lancer CS' /* weak37-on-main repin 2027-01-02: Hyundai Elantra XD -> Mitsubishi Lancer CS measured, same seeded life driven to 2026. Cause: weak37-C schoolConductYear (src/systems/schoolYouth.js via tickSchoolYouthYearly) gives this life one detention in 1999 at 13, standingMove -1 and happiness -1, shifting the school/career trajectory (parents hold 6,522,180 -> 6,665,823 EGP in fold28-29). Bisected by slice: A/B/D ticks disabled leaves the Mitsubishi; tickSchoolYouthYearly or schoolConductYear alone disabled restores exactly the Hyundai. */),
    'fold heads carry their counts');
  ok(vis.includes('Third-party only (required by law)')
    && /<button[^>]*data-action="set-auto-insurance"/.test(visibleHtml(html)),
    'cover tiers are visible choices, not a printed list');
  ok(!vis.includes('WHAT A CAR GIVES YOU') && txt.includes('WHAT A CAR GIVES YOU'),
    'getting-around facts inside the fold, still on the page');
  ok(vis.includes('Paint colour:') && !txt.includes('Paint for your car'),
    'preview paint is not "your car"');
  ok(visibleWords(html) < 350,
    `cars opens short: ${visibleWords(html)} visible words (was about 524)`);
  uniquePanels(html, 'cars'); plainWords(html, 'cars');
}

/* Education: past school file folds, intake note gone for a graduate,
   licences fold; a child in school keeps the file open. */
{
  const html = renderEducationTabHtml(egy, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  for (const panel of ['edu-school-file', 'edu-licences']) {
    ok(panelCount(html, panel) === 1, `${panel} appears exactly once`);
  }
  /* The seeded exam score has moved with every choice-policy change
     (78, 74, 79, 74 under i % 3 as batches added scenes). Under the
     scene-seeded choice, driven to 2026, it is 77. Pin the exact
     score for the life this harness now deterministically walks.
     weak37-on-main repin 2027-01-02: 78 -> 77 measured. Cause:
     weak37-C schoolConductYear (src/systems/schoolYouth.js) gives
     this life one detention in 1999 at 13, standingMove -1; the
     exam score carries that point. Disabling schoolConductYear
     alone restores 78 with the Hyundai and 6,522,180 EGP. */
  ok(vis.includes('Your school file and reviews 39 years old · 2026 · Studies completed · secondary exam 77/100'),
    'school file head carries stage and exam score 77');
  ok(!vis.includes('School file') || txt.includes('School reviews'),
    'school file and reviews inside the fold, still on the page');
  ok(txt.includes('School reviews') && txt.includes('IELTS Academic'),
    'reviews and licence cards still inside their folds');
  ok(!txt.includes('school year starts in September')
    && !txt.includes('next intake is September'),
    'September intake note gone from the graduate page');
  ok(visibleWords(html) < 240 && visibleWords(html) < 230,
    `adult and graduate education opens short: ${visibleWords(html)} visible words (was about 314)`);
  uniquePanels(html, 'education'); plainWords(html, 'education');

  const child = play('egy', 2013, 'middle', 13, 2025);
  const childHtml = renderEducationTabHtml(child, {});
  ok(panelCount(childHtml, 'edu-school-file') === 0
    && strip(visibleHtml(childHtml)).includes('School file'),
    'a child in school keeps the file open');
  uniquePanels(childHtml, 'child education');
}

/* Passports: world map is a tap card with visited counts on the head. */
{
  const html = renderWorldTabHtml(egy, { worldSub: 'passports' });
  const txt = strip(html);
  ok(panelCount(html, 'world-map') === 1, 'world-map appears exactly once');
  ok(/Where you have been, drawn map \d+ visited · \d+ not yet/.test(txt),
    'world map head carries visited and not-yet counts');
  ok(txt.includes('Drawn diagram'), 'map and legend still inside the fold');
  ok(visibleWords(html) < 260,
    `passports opens short: ${visibleWords(html)} visible words (was about 346)`);
  uniquePanels(html, 'passports'); plainWords(html, 'passports');
}

/* Jobs: current job and hiring list fold; a search re-opens hiring. */
{
  /* Repin (Elsayed, 2026-12-16): seeded life is unemployed in 2026. */
  egy.career.employed = true;
  egy.career.job = { title: 'Analyst', employer: 'Nile Trading Co.',
    track: 'finance', level: 2, monthlyGross: 30000, performance: 80,
    monthsInRole: 12 };
  const html = renderWorkTabHtml(egy, { workSub: 'jobs' });
  const vis = strip(visibleHtml(html)), txt = strip(html);
  for (const panel of ['jobs-current', 'jobs-hiring']) {
    ok(panelCount(html, panel) === 1, `${panel} appears exactly once`);
  }
  ok(/My Job · pay, contract, promotion and actions .+ · .+ [\d,]+ EGP gross a month/.test(vis),
    'current job head carries title, firm and exact gross pay');
  ok(/See the \d+ jobs listed/.test(vis), 'hiring list folds with its count');
  ok(txt.includes('Payslip'), 'payslip still inside the current-job fold');
  ok(visibleWords(html) < 400,
    `jobs opens short: ${visibleWords(html)} visible words (was about 518; weak18-on-main trajectory repin 380 -> 400, measured 387)`);
  /* Repin (Elsayed, 2026-12-16): seeded life has no degree now,
     so the one-match search is Sales Associate, not Psychologist. */
  const searched = renderWorkTabHtml(egy, { workSub: 'jobs', jobQuery: 'sales' });
  ok(/data-panel="jobs-hiring" open/.test(searched)
    && strip(visibleHtml(searched)).includes('Sales Associate'),
    'a job search re-opens the hiring list with its matches');
  uniquePanels(html, 'jobs'); uniquePanels(searched, 'jobs searched');
  plainWords(html, 'jobs');

  /* An open recruiter offer folds too: its head carries the post, firm,
     pay and answer-by date, the detail and buttons sit inside, and the
     page still opens under the same guard. Unfolded, this card alone
     took the page to 451 visible words. */
  egy.career.market = egy.career.market || {};
  egy.career.market.offer = { recruiterName: 'Heba Nassar', title: 'Finance Manager',
    employer: 'QNB Alahli', monthlyGross: 6473, city: egy.city, hasNonCompete: false,
    tradeoffs: [{ text: 'The manager there is demanding.' }], status: 'open',
    expiresMonthIndex: egy.year * 12 + egy.month + 3 };
  const offered = renderWorkTabHtml(egy, { workSub: 'jobs' });
  const offeredVis = strip(visibleHtml(offered));
  ok(panelCount(offered, 'jobs-offer') === 1
    && !/data-panel="jobs-offer" open/.test(offered),
    'recruiter offer folds, exactly once, closed on opening');
  ok(offeredVis.includes('A recruiter called, a real offer is open Finance Manager at QNB Alahli')
    && /Answer by [A-Z][a-z]+ 2026 \(3 months left\)/.test(offeredVis), /* weak14: seeded month moved; head still carries the answer-by date */
    'offer head carries post, firm and answer-by date');
  ok(!offeredVis.includes('Accept, move to QNB Alahli')
    && strip(offered).includes('Accept, move to QNB Alahli'),
    'offer buttons inside the fold, still on the page');
  ok(visibleWords(offered) < 440,
    `jobs with an open offer opens short: ${visibleWords(offered)} visible words (weak18-on-main trajectory repin 380 -> 440, measured 419)`);
  uniquePanels(offered, 'jobs with offer'); plainWords(offered, 'jobs with offer');
}
console.log('fold-pages cars+education+passports+jobs ok');
