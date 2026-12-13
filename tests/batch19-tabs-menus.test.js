/* Batch19 slice B: the tabs that still printed as long pages now read
   as tap cards and menus first. Where to live, Land & building and
   Trips are one-line closed cards with the buttons inside; the home
   styles grid, the Looks pickers and the Start-a-business list fold
   into tap sections. Every action stays on the page, a search never
   hides its own results, and no button is dead. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  renderLifeTabHtml, renderEducationTabHtml, renderPeopleTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderMedicalTabHtml, renderLifestyleTabHtml, renderWorldTabHtml
} from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const count = (h, re) => (h.match(re) || []).length;

/* What the player sees before any tap: closed <details> keep only
   their summary, open ones show all of it. */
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
const visibleButtons = h => count(visibleHtml(h), /<button/g);
const visibleWords = h => visibleHtml(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').length;

function life(country, birthYear, seed, age, cash) {
  const S = createNewLifeState({ country, birthYear, seed, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.pacing = 'monthly';
  S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
const S = life('egy', 1992, 7, 34, 900000);

/* Every tab and subtab renders, for an adult and for a child. */
const SUBTABS = [
  ['Timeline', (s) => renderLifeTabHtml(s, {})],
  ['Education', (s) => renderEducationTabHtml(s, {})],
  ['People/family', (s) => renderPeopleTabHtml(s, { peopleSub: 'circle' })],
  ['People/marriage', (s) => renderPeopleTabHtml(s, { peopleSub: 'marriage' })],
  ['People/children', (s) => renderPeopleTabHtml(s, { peopleSub: 'children' })],
  ['Career/jobs', (s) => renderWorkTabHtml(s, { workSub: 'jobs' })],
  ['Career/businesses', (s) => renderWorkTabHtml(s, { workSub: 'ventures', bizDesk: 'owned' })],
  ['Career/start', (s) => renderWorkTabHtml(s, { workSub: 'ventures', bizDesk: 'start' })],
  ['Career/buy', (s) => renderWorkTabHtml(s, { workSub: 'ventures', bizDesk: 'buy' })],
  ['Career/part-time', (s) => renderWorkTabHtml(s, { workSub: 'gigs' })],
  ['Home/my home', (s) => renderRealEstateTabHtml(s, { reSub: 'myhome' })],
  ['Home/companies', (s) => renderRealEstateTabHtml(s, { reSub: 'companies' })],
  ['Home/where to live', (s) => renderRealEstateTabHtml(s, { reSub: 'compounds' })],
  ['Home/land', (s) => renderRealEstateTabHtml(s, { reSub: 'lands' })],
  ['Home/build', (s) => renderRealEstateTabHtml(s, { reSub: 'develop' })],
  ['Finance/money', (s) => renderFinanceTabHtml(s, { finSub: 'cashflow' })],
  ['Finance/banks', (s) => renderFinanceTabHtml(s, { finSub: 'banks' })],
  ['Finance/cards', (s) => renderFinanceTabHtml(s, { finSub: 'cards' })],
  ['Finance/gold', (s) => renderFinanceTabHtml(s, { finSub: 'markets' })],
  ['Medical', (s) => renderMedicalTabHtml(s)],
  ['Lifestyle/cars', (s) => renderLifestyleTabHtml(s, { lifeSub: 'cars' })],
  ['Lifestyle/trips', (s) => renderLifestyleTabHtml(s, { lifeSub: 'travel' })],
  ['Lifestyle/shopping', (s) => renderLifestyleTabHtml(s, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' })],
  ['Lifestyle/looks', (s) => renderLifestyleTabHtml(s, { lifeSub: 'appearance' })],
  ['Lifestyle/pets', (s) => renderLifestyleTabHtml(s, { lifeSub: 'pets' })],
  ['Passport/passports', (s) => renderWorldTabHtml(s, { worldSub: 'passports' })],
  ['Passport/gulf', (s) => renderWorldTabHtml(s, { worldSub: 'gulf' })],
  ['Passport/study', (s) => renderWorldTabHtml(s, { worldSub: 'global' })],
  ['Passport/courts', (s) => renderWorldTabHtml(s, { worldSub: 'legal' })],
];
const allActions = new Set();
for (const [who, s] of [['adult Egypt', S], ['adult USA', life('usa', 1986, 3, 40, 250000)], ['child Egypt', life('egy', 2016, 5, 10, 500)]]) {
  for (const [name, fn] of SUBTABS) {
    const h = fn(s);
    assert.ok(h.length > 40 && !/\bNaN\b|undefined|\[object Object\]/.test(h), `${who} ${name} renders clean`);
    for (const m of h.matchAll(/data-action="([a-z0-9-]+)"/g)) allActions.add(m[1]);
    /* a button with no action is a dead button */
    assert.equal(count(h, /<button(?![^>]*data-action)/g), 0, `${who} ${name}: every button has an action`);
  }
  console.log(`ok - ${who}: all ${SUBTABS.length} tabs and subtabs render, no dead buttons`);
}
/* Every action on those pages is handled in main.js. */
{
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const dead = [...allActions].filter(a => !main.includes(`'${a}'`));
  ok(dead.length === 0, `every one of ${allActions.size} actions is handled${dead.length ? ': ' + dead.join(',') : ''}`);
}

/* Where to live: closed tap cards, styles folded, sticky bar. */
{
  const h = renderRealEstateTabHtml(S, { reSub: 'compounds' });
  const cards = count(h, /<details class="item-row" data-panel="home-/g);
  ok(cards >= 50, `${cards} places are closed tap cards`);
  ok(count(h, /data-panel="home-(?!styles")[^"]*"[^>]* open/g) === 0, 'no place card starts open');
  ok(count(h, /data-action="buy-compound-unit"/g) === cards, 'every place keeps its buy button inside the card');
  ok(count(h, /data-action="compare-listing"/g) >= cards, 'compare stays inside the card');
  ok(h.includes('data-panel="home-styles"') && h.includes('Home styles here')
    && count(h, /data-action="choose-property-style"/g) > 0,
    'home styles fold into a tap section, style buttons inside');
  ok(h.includes('catalog-filter-bar tap-bar') && h.includes('Cash <strong>')
    && h.includes('data-filter="reQuery"'), 'sticky bar carries the cash and the search');
  ok(visibleButtons(h) < 40, `only ${visibleButtons(h)} buttons show before any tap (was 336)`);
  ok(visibleWords(h) < 1600, `the closed page reads ${visibleWords(h)} words of one-line cards (was 4339)`);
  const none = renderRealEstateTabHtml(S, { reSub: 'compounds', reQuery: 'zzzznope' });
  ok(count(none, /data-panel="home-(?!styles")/g) === 0, 'place search still narrows the list');
}

/* Land & building: tap cards and the search the list never had. */
{
  const h = renderRealEstateTabHtml(S, { reSub: 'lands' });
  const cards = count(h, /data-panel="land-/g);
  ok(cards >= 10, `${cards} plots are closed tap cards`);
  ok(count(h, /data-panel="land-[^"]*"[^>]* open/g) === 0, 'no plot card starts open');
  ok(count(h, /data-action="buy-land"/g) === cards, 'every plot keeps its Buy plot button inside');
  ok(h.includes('data-filter="landQuery"') && h.includes('Find a plot')
    && h.includes('catalog-filter-bar tap-bar'), 'sticky bar with a plot search');
  ok(visibleButtons(h) < 25, `only ${visibleButtons(h)} buttons show before any tap (was 93)`);
  const none = renderRealEstateTabHtml(S, { reSub: 'lands', landQuery: 'zzzznope' });
  ok(count(none, /data-panel="land-/g) === 0
    && none.includes('Nothing matches. Clear the search to see every plot.'),
    'plot search with no match says so plainly');
  const name = ((h.match(/data-action="save-for-listing" data-kind="land"[^>]*data-name="([^"]+)"/) || [])[1] || '').split(' ')[0];
  const some = renderRealEstateTabHtml(S, { reSub: 'lands', landQuery: name });
  const someCards = count(some, /data-panel="land-/g);
  ok(name && someCards >= 1 && someCards < cards, `plot search "${name}" narrows ${cards} cards to ${someCards}`);
}

/* Trips: closed tap cards inside their sections, plain words. */
{
  const h = renderLifestyleTabHtml(S, { lifeSub: 'travel' });
  const cards = count(h, /data-panel="trip-/g);
  ok(cards >= 50, `${cards} places are closed tap cards`);
  ok(count(h, /data-panel="trip-[^"]*"[^>]* open/g) === 0, 'no trip card starts open');
  ok(count(h, /data-action="take-trip"/g) === cards, 'every place keeps its Travel button inside');
  ok(count(h, /data-action="plan-trip"/g) === cards && h.includes('Plan it') && !h.includes('Plan It'),
    'Plan it, in plain words, inside every card');
  ok(!h.includes('Advance the month or fund the full cost'), 'no hard lock words on the trips page');
  ok(h.includes('catalog-filter-bar tap-bar') && h.includes('Cash <strong>')
    && h.includes('placeholder="Find a place"'), 'sticky bar carries the cash and the search');
  ok(visibleButtons(h) < 25, `only ${visibleButtons(h)} buttons show before any tap (was 54)`);
  const none = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: 'zzzznope' });
  ok(count(none, /data-panel="trip-/g) <= 2
    && none.includes('Nothing matches. Clear the search to see every place.'),
    'trip search with no match says so plainly');
}

/* Looks: the pickers fold, the portrait and the buttons stay. */
{
  const h = renderLifestyleTabHtml(S, { lifeSub: 'appearance' });
  for (const panel of ['looks-portrait', 'looks-face', 'looks-skin', 'looks-hair', 'looks-glasses', 'looks-barber', 'looks-clothes']) {
    assert.ok(h.includes(`data-panel="${panel}"`), `${panel} is a tap section`);
  }
  console.log('ok - portrait, face, skin, hair, glasses, barber and clothes are tap sections');
  ok(count(h, /data-panel="looks-[^"]*"[^>]* open/g) === 0, 'no looks section starts open');
  ok(count(h, /data-action="edit-appearance"/g) > 50, 'every picker button is still on the page');
  ok(visibleButtons(h) <= 8, `only ${visibleButtons(h)} buttons show before any tap (was 71)`);
}

/* Start a business: two closed sections; a search opens them. */
{
  const h = renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'start' });
  ok(h.includes('data-panel="biz-start-shops"') && h.includes('data-panel="biz-start-companies"'),
    'shops and companies are tap sections');
  ok(count(h, /data-panel="biz-start-[^"]*"[^>]* open/g) === 0, 'neither section starts open');
  const rows = count(h, /data-action="biz-plan"/g);
  ok(rows >= 40, `${rows} businesses still on the page, inside the sections`);
  ok(visibleButtons(h) < 20, `only ${visibleButtons(h)} buttons show before any tap (was 77)`);
  const searched = renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'start', bizQuery: 'shop' });
  ok(count(searched, /data-panel="biz-start-[^"]*" open/g) >= 1
    && count(searched, /data-action="biz-plan"/g) >= 1,
    'a search opens the sections so its results show');
  const none = renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'start', bizQuery: 'zzzznope' });
  ok(none.includes('No businesses match. Clear the search to see every business.'),
    'business search with no match says so plainly');
}

/* A second life, another country: the same cards, nothing Egypt-only. */
{
  const U = life('usa', 1986, 3, 40, 250000);
  const homes = renderRealEstateTabHtml(U, { reSub: 'compounds' });
  const land = renderRealEstateTabHtml(U, { reSub: 'lands' });
  const trips = renderLifestyleTabHtml(U, { lifeSub: 'travel' });
  ok(count(homes, /data-panel="home-(?!styles")/g) >= 20
    && count(land, /data-panel="land-/g) >= 5
    && count(trips, /data-panel="trip-/g) >= 50,
    'USA life gets the same closed cards on homes, land and trips');
}

console.log('batch19 tabs menus: all assertions passed');
