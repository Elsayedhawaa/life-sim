/* fold-pages: cars, education, passports and jobs folds only, carried
   from batch28 (cars/education/jobs) and batch29 (passports). People,
   my home, shop and visas assertions stay on their branches. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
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
function play(country, birth, tier, seed, stopYear) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'yearly';
  for (let i = 0; i < 400 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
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

const egy = play('egy', 1986, 'rich', 3, 2026);

/* Cars: getting around and garage fold with counts; insurance open. */
{
  const html = renderLifestyleTabHtml(egy, { lifeSub: 'cars' });
  const vis = strip(visibleHtml(html)), txt = strip(html);
  for (const panel of ['cars-getting-around', 'cars-garage', 'cars-insurance']) {
    ok(panelCount(html, panel) === 1, `${panel} appears exactly once`);
  }
  ok(/data-panel="cars-insurance" open/.test(html),
    'insurance fold stays open, the cover choice stays visible');
  ok(vis.includes('Getting around 1 car · You live in a village near Cairo')
    && vis.includes('The Garage 1 car · Mitsubishi Lancer CS'),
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
  /* Repin (Elsayed, 2026-12-17): seeded life now stops in 2015 at 29,
     secondary exam still 78/100. */
  ok(vis.includes('Your school file and reviews 29 years old · 2015 · Studies completed · secondary exam 78/100'),
    'school file head carries stage and exam score');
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
  /* Repin (Elsayed, 2026-12-17): seeded life stops in 2015, jobs
     page opens at 451 visible words. */
  ok(visibleWords(html) === 451,
    `jobs opens short: ${visibleWords(html)} visible words (was about 518)`);
  /* Repin (Elsayed, 2026-12-16): seeded life has no degree now,
     so the one-match search is Sales Associate, not Psychologist. */
  const searched = renderWorkTabHtml(egy, { workSub: 'jobs', jobQuery: 'sales' });
  ok(/data-panel="jobs-hiring" open/.test(searched)
    && strip(visibleHtml(searched)).includes('Sales Associate'),
    'a job search re-opens the hiring list with its matches');
  uniquePanels(html, 'jobs'); uniquePanels(searched, 'jobs searched');
  plainWords(html, 'jobs');
}
console.log('fold-pages cars+education+passports+jobs ok');
