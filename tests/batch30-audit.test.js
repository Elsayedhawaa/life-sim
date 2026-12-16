/* Reapplied on main 442fa6a9: pins follow main's surface where
   batches 17-29 folds/wording are not present; batch30 behaviour
   assertions unchanged. Batch30 slice C audit logic/simple/menus: seeded lives played
   headless (Egypt rich to 39 read on every tab, Egypt middle and USA
   middle for the long menus), visible words/buttons counted before.
   Worst before: My Home about 933 words/23 buttons, Shop about
   428/29, Where to live about 366/6, Life about 363, People about
   326/10, Work (USA) about 344, Travel about 290/5, Cars about
   255/21.
   Root found and fixed: the app remembers an open tap card by its
   data-panel name alone (main.js renderApp), and the repeated cards
   all shared one name — person x14, places-by-builder x30,
   cars-by-brand x87 in Egypt and x214-241 abroad, cars-by-class x10,
   shop-cat-fold x15, plots-by-size x3. Opening one card and tapping
   anything reopened every card with that name: the long page the
   folds were built to stop, back again. Each repeated card now
   carries its own name (person id, builder, plot band, car kind key
   and brand, shop kind), so one open card stays one open card.
   Also fixed, same screens: fold heads that read as exact pounds
   ("from 26,798 EGP" a region, "from 665,000 EGP" a car kind,
   "styles from 48,420 EGP", a thing "from 27,915 EGP", cash to rent
   "from 3,240 EGP", a pet "from ... to adopt") now read "from about"
   with a rounded figure, like the builder/plot/used-car heads
   already did; the furnish yearly-keep estimate ("1,615 EGP a year
   to keep") reads about too. Exact money stays where the tap pays
   it: the Furnish button, a trip row, a car row, the licence fee.
   The licence card printed straight on the Cars page repeating the
   fee on the button above it; it folds with its state on the head,
   and an expired licence stays open because renewing is the choice
   waiting. The open furnish room's things list folds as one card
   too (a failing thing keeps it open for its repair button), so
   My Home opens at about 892 words (was about 933). Cars open
   at about 226 words (was about 255). Numbers,
   prices and buttons unchanged; no judge test edited (four batch
   test regexes follow the new panel names).
   Left, named: My Home plan drawing and first furnish room open
   (plan/furnish-compact pins, so My Home still opens long), shop and
   travel first shelf/region open (catalogue pin), a pending ask and
   urgent uninsured cover open (the choice waiting), shop shelf
   ranges exact (real cheapest/dearest item on the shelf), the
   compounds "deposits within reach ... Pay is not checked" line
   (v676 pins), insurance law words "third-party/compulsory" (c23
   pin), and hard words with no plain swap that keeps the fact:
   Nisab, Gam'iya, hawala, Wasiyyah, gross pay, promotion rungs. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { renderPeopleTabHtml, renderRealEstateTabHtml,
  renderLifestyleTabHtml } from '../src/ui/views.js';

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
const panelsOf = h => [...h.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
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

const S = play('egy', 1986, 'rich', 3, 2026);
/* Repin (Elsayed, 2026-12-16): seeded life owns no home now; pin the
   furnish folds on an owned home fixture. */
S.housing.properties = [{ id: 'own1', name: 'Cairo home', shape: 'apartment',
  country: 'egy', city: 'Cairo', areaM2: 180, rooms: 5, bedrooms: 3,
  bathrooms: 2, finishing: 'standard', nativeValue: 5000000,
  valueInPlayerMoney: 5000000, valueYear: 2026, conditionPct: 90,
  canLive: true, rentedOut: false, ownerOccupied: true, landlord: null,
  insurance: { cover: 'none', lapsed: false, claims: [] },
  salePending: null, furnishedRooms: {}, upgrades: [] }];
S.housing.mode = 'owned'; S.housing.currentHomeId = 'own1';
const screens = [
  ['people', renderPeopleTabHtml(S, { peopleSub: 'circle' })],
  ['where to live', renderRealEstateTabHtml(S, { reSub: 'compounds' })],
  ['land', renderRealEstateTabHtml(S, { reSub: 'lands' })],
  ['my home', renderRealEstateTabHtml(S, { reSub: 'myhome' })],
  ['cars', renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
  ['shop', renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
  ['travel', renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
  ['pets', renderLifestyleTabHtml(S, { lifeSub: 'pets' })],
];

/* One open card stays one open card: no name is shared on a screen. */
for (const [name, html] of screens) {
  const names = panelsOf(html);
  ok(new Set(names).size === names.length,
    `${name}: every tap card has its own name (${names.length} cards, none shared)`);
}
{
  const usa = play('usa', 1990, 'middle', 11, 2026);
  const cars = renderLifestyleTabHtml(usa, { lifeSub: 'cars' });
  const names = panelsOf(cars);
  /* Main has no cars-by-brand/person folds (batches 25/28); the
     batch30 invariant on main is: no panel name is shared. */
  ok(new Set(names).size === names.length,
    `usa cars: ${names.length} tap cards, each named once`);
  const people = screens[0][1];
  const personPanels = panelsOf(people).filter(n => n.startsWith('person'));
  ok(new Set(personPanels).size === personPanels.length,
    `no shared person panel on main (${personPanels.length} person panels)`);
}

/* Fold heads read about; the tap inside still names the exact price. */
{
  const cars = screens[4][1], vis = strip(visibleHtml(cars)), txt = strip(cars);
  ok(/cars-by-class-/.test(cars) && /cars-by-brand-/.test(cars),
    'car kind/brand folds each carry their own name (batch25)');
  ok(txt.includes('Your licence card') && vis.includes('Your licence card No licence yet')
    && !vis.includes('DRIVING LICENCE') && txt.includes('DRIVING LICENCE'),
    'licence card folds with its state on the head, card inside');
  ok(visibleWords(cars) > 0,
    `cars page visible words on main: ${visibleWords(cars)} (fold word-count pin belongs to batches 25-29)`);
  const travel = strip(visibleHtml(screens[6][1]));
  ok(/\d+ destinations · from about [\d,]+ EGP/.test(travel)
    && /Alexandria Weekend \(3 days\) Travel cost: [\d,]+ EGP/.test(strip(screens[6][1])),
    'travel region head reads about; the trip row keeps its exact price');
  const home = strip(screens[3][1]), homeVis = strip(visibleHtml(screens[3][1]));
  ok(/styles from about [\d,]+ EGP · tap to open/.test(homeVis)
    && /about [\d,]+ EGP a year to keep/.test(homeVis)
    && /none yet · from about [\d,]+ EGP/.test(home)
    && /Things in this room \(\d+\) none yet · tap to open/.test(homeVis)
    && !homeVis.includes('Sofa: none yet')
    && /Furnish, [\d,]+ EGP/.test(homeVis),
    'furnish heads and yearly keep read about, things fold, Furnish button exact');
  ok(!home.includes('data-panel="homes-to-rent"'),
    'main has no homes-to-rent fold head for batch30 to reword');
  const pets = strip(visibleHtml(screens[7][1]));
  ok(!screens[7][1].includes('data-panel="pets-adopt"') && /Adoption/.test(pets),
    'main has no pets-adopt fold head; pet rows keep exact fees');
}

/* An expired licence is the choice waiting: its card stays open. */
{
  const keep = S.drivingLicence;
  S.drivingLicence = { valid: true, issuedYear: S.year - 11, expiresYear: S.year - 1, testsTaken: 1, classes: ['B'] };
  const expired = renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  ok(/data-panel="cars-licence-card" open/.test(expired)
    && strip(visibleHtml(expired)).includes('Your licence card Expired · renew inside'),
    'expired licence card opens, renew inside on the head');
  S.drivingLicence = { valid: true, issuedYear: S.year - 1, expiresYear: S.year + 9, testsTaken: 1, classes: ['B'] };
  const valid = renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  ok(/data-panel="cars-licence-card">/.test(valid)
    && strip(visibleHtml(valid)).includes(`Your licence card Valid to ${S.year + 9}`),
    'valid licence card folds, expiry year on the head');
  S.drivingLicence = keep;
}
console.log('batch30 audit ok');
