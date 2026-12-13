/* Batch29 slice A playtest: seeded lives played headless across
   countries, eras and wealth (12 lives, every tab and subtab rendered
   in the lived-in state), read for long straight pages, hard words,
   doubled words, singular counts and choices that do not match the
   record. Roots found and fixed:
   - An adult Life page opened at about 440-503 visible words: the
     life-by-age charts and the chapter shelf printed straight under
     the stakes. Both fold with their fact on the head (about 300-383);
     stakes, numbers, routines and the journal head stay open. A locked
     routine printed its price twice (in the lock reason and after it),
     and cash below zero read "You hold 0 USD" beside "Your cash is
     below zero"; the reason now agrees with the record.
   - Jobs printed the employer's sector as a record id
     ("ITWorx · emerging_pc_support", "A emerging_pc_support employer")
     and each work choice printed its trade-off above its label, so
     every description read as belonging to the choice above it. The
     sector is plain words and the label leads its own trade-off.
   - Travel said "1 destinations"; a thrifty parent in India
     said "Every pound of it" in a rupee life; the parents-home list
     printed the home kind as "compound_apt".
   - Where to live listed one builder twice, as TMG and as Talaat
     Moustafa Group. One builder, one name on the page.
   - Build & rent out in a city with no plot said no plot three times
     and ended "Buy a plot above to start" with no plot above. The
     refusal is said once and the dead instruction is gone.
   Left, named: the owned-home plan and first furnish room and the
   shop's new-this-year shelf stay open (plan, furnish-compact and
   catalogue-grouping pins; a villa opens at about 1,150, shopping at
   about 679), Doctors "No cover from this job, no cover, a serious
   illness..." (doctors-cover-consistency pin pins the doubled words),
   "What Is At Stake Right Now" (life-tab-duplicates pin),
   "Staff since" on the badge (w361 pin), generic school names like
   "France Public School" (batch22 pin), and doubled words that are
   only neighbours (banner beside pill beside heading, passport
   document labels). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { activityAvailability } from '../src/systems/completeLifeSystems.js';
import { sectorWords } from '../src/systems/npcCompanies.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<title[\s\S]*?<\/title>/g, ' ')
  .replace(/<select[\s\S]*?<\/select>/g, ' ')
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
  for (let i = 0; i < 100 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Life: charts and shelf fold, urgent cards stay, lock words agree. */
{
  const S = play('usa', 1960, 'poor', 5, 2020);
  const html = renderLifeTabHtml(S, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(html.includes('data-panel="life-by-age"') && html.includes('data-panel="life-so-far"')
    && /Your life by age \(18 to 36\) Worth about/.test(vis)
    && vis.includes('Your life so far First Steps · chapter 3 of 7'),
    'charts and shelf fold, age range, net worth and chapter on the heads');
  ok(txt.includes('Health 55 to 22') && txt.includes('Now reading')
    && vis.includes('What Is At Stake Right Now') && vis.includes('Open your journal'),
    'charts and chapters still inside; stakes and journal stay open');
  ok(visibleWords(html) < 420,
    `adult Life opens short: ${visibleWords(html)} visible words (was about 503)`);
  ok(vis.includes('Gym session Needs 15 USD. Your cash is below zero.')
    && !vis.includes('You hold 0 USD') && !/below zero\. · 15 USD/.test(vis),
    'locked routine: price once, cash below zero said as it is');
  const gate = activityAvailability(S, 'gym');
  ok(!gate.ok && gate.locked === 'money' && /Your cash is below zero\.$/.test(gate.reason),
    'the engine lock reason agrees with the record: ' + gate.reason);
}

/* Jobs: plain sector, each label leads its own trade-off. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderWorkTabHtml(S, { workSub: 'jobs' });
  const txt = strip(html);
  ok(txt.includes('ITWorx · computer support') && !/emerging_|_support/.test(txt),
    'employer sector in plain words, no record id on the page');
  ok(sectorWords('emerging_pc_support') === 'computer support'
    && sectorWords('legacy_mainframe') === 'mainframe'
    && sectorWords('') === 'business',
    'sector ids read plain, empty sector is business');
  const labelAt = html.indexOf('Take the payment bug yourself');
  const tradeoffAt = html.indexOf('Quick gain now');
  ok(labelAt > 0 && tradeoffAt > labelAt,
    'work choice label comes before its own trade-off');
}

/* Travel singular, one builder one name, no-plot said once. */
{
  const bra = play('bra', 1955, 'ultra_rich', 10, 2010);
  const travel = strip(renderLifestyleTabHtml(bra, { lifeSub: 'travel' }));
  ok(travel.includes('South America · 1 destination · from')
    && !/\b1 destinations\b/.test(travel),
    'one destination is singular');
  const egy = play('egy', 1986, 'rich', 3, 2026);
  const compounds = renderRealEstateTabHtml(egy, { reSub: 'compounds' });
  const heads = [...compounds.matchAll(/data-panel="places-by-builder"><summary><span>([^<]+)<\/span>/g)]
    .map(m => m[1]);
  ok(heads.filter(h => h === 'Talaat Moustafa Group').length === 1
    && !heads.includes('TMG') && new Set(heads).size === heads.length,
    'one builder, one head: ' + heads.join(', '));
  const gbr = play('gbr', 1975, 'middle', 9, 2026);
  const develop = strip(renderRealEstateTabHtml(gbr, { reSub: 'develop' }));
  ok(develop.split('No plot for sale in London').length - 1 === 1
    && develop.includes('Nothing built yet.')
    && !develop.includes('Buy a plot above') && !develop.includes('No plot is offered'),
    'no plot in London said once, no dead buy-above instruction');
}

/* People: home kind in plain words, no pound in a rupee life. */
{
  const sau = play('sau', 1990, 'middle', 4, 2026);
  const circle = strip(renderPeopleTabHtml(sau, { peopleSub: 'circle' }));
  ok(circle.includes('Flat in a compound') && !circle.includes('compound_apt'),
    'parents-home list says flat in a compound, not the record id');
  const ind = play('ind', 2000, 'poor', 13, 2026);
  const indCircle = strip(renderPeopleTabHtml(ind, { peopleSub: 'circle' }));
  ok(!indCircle.includes('Every pound'),
    'no pound wording in a rupee life');
}

/* Sweep: seeded lives, every page clean of record ids and bad tokens. */
{
  const lives = [
    ['egy', 1986, 'rich', 3, 2026], ['usa', 1960, 'poor', 5, 2020],
    ['gbr', 1975, 'middle', 9, 2026], ['sau', 1990, 'middle', 4, 2026],
    ['bra', 1955, 'ultra_rich', 10, 2010], ['ind', 2000, 'poor', 13, 2026],
  ];
  for (const [c, birth, tier, seed, stop] of lives) {
    const S = play(c, birth, tier, seed, stop);
    for (const [name, html] of [
      ['life', renderLifeTabHtml(S, {})],
      ['circle', renderPeopleTabHtml(S, { peopleSub: 'circle' })],
      ['marriage', renderPeopleTabHtml(S, { peopleSub: 'marriage' })],
      ['children', renderPeopleTabHtml(S, { peopleSub: 'children' })],
      ['education', renderEducationTabHtml(S, {})],
      ['jobs', renderWorkTabHtml(S, { workSub: 'jobs' })],
      ['ventures', renderWorkTabHtml(S, { workSub: 'ventures' })],
      ['gigs', renderWorkTabHtml(S, { workSub: 'gigs' })],
      ['myhome', renderRealEstateTabHtml(S, { reSub: 'myhome' })],
      ['compounds', renderRealEstateTabHtml(S, { reSub: 'compounds' })],
      ['lands', renderRealEstateTabHtml(S, { reSub: 'lands' })],
      ['develop', renderRealEstateTabHtml(S, { reSub: 'develop' })],
      ['cashflow', renderFinanceTabHtml(S, { finSub: 'cashflow' })],
      ['banks', renderFinanceTabHtml(S, { finSub: 'banks' })],
      ['cards', renderFinanceTabHtml(S, { finSub: 'cards' })],
      ['markets', renderFinanceTabHtml(S, { finSub: 'markets' })],
      ['cars', renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
      ['travel', renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
      ['shop', renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
      ['appearance', renderLifestyleTabHtml(S, { lifeSub: 'appearance' })],
      ['pets', renderLifestyleTabHtml(S, { lifeSub: 'pets' })],
      ['medical', renderMedicalTabHtml(S)],
      ['passports', renderWorldTabHtml(S, { worldSub: 'passports' })],
      ['gulf', renderWorldTabHtml(S, { worldSub: 'gulf' })],
      ['global', renderWorldTabHtml(S, { worldSub: 'global' })],
      ['legal', renderWorldTabHtml(S, { worldSub: 'legal' })],
    ]) {
      const txt = strip(html);
      assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt), `${c} ${name} clean tokens`);
      assert.ok(!/\b[a-z]+_[a-z_]+\b/.test(txt), `${c} ${name} no record ids: ${(txt.match(/\b[a-z]+_[a-z_]+\b/) || [])[0]}`);
      assert.ok(!/\b1 (destinations|items|years|bedrooms|bathrooms|months|places|cars|flats|pets|homes)\b/.test(txt),
        `${c} ${name} singular counts`);
    }
  }
  ok(true, 'six seeded lives, every tab and subtab: no record ids, clean tokens, singular counts');
}
console.log('batch29 playtest: all ok');
