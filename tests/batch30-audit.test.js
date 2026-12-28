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
   (plan/furnish-compact pins, so My Home still opens long), a pending ask and
   urgent uninsured cover open (the choice waiting), shop shelf
   ranges exact (real cheapest/dearest item on the shelf), the
   compounds "deposits within reach ... Pay is not checked" line
   (v676 pins), insurance law words "third-party/compulsory" (c23
   pin), and hard words with no plain swap that keeps the fact:
   Nisab, Gam'iya, hawala, Wasiyyah, gross pay, promotion rungs.
   Slice D category-first supersedes the catalogue folds pinned
   here: shop, travel and cars open on category / region / type
   cards with zero rows and zero catalogue folds, and a chosen
   category, region or type pages its rows 12 at a time. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { renderPeopleTabHtml, renderRealEstateTabHtml,
  renderLifestyleTabHtml } from '../src/ui/views.js';
import { declineHeadhunterOffer } from '../src/systems/careerMarket.js';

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
    /* A recruiter offer stops the skip until it is answered, exactly as
       a scene does; the seeded driver answers it (declines) or the life
       freezes in the offer month and never reaches the stop year. */
    if (S.career?.market?.offer) declineHeadhunterOffer(S);
    fastForwardTurns(S, 12);
  }
  if (!S.gameOver && S.year < stopYear) throw new Error(`play harness stopped at ${S.year}, target ${stopYear}`);
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

const S = play('egy', 1986, 'rich', 3, 2026, 2) /* seeded life had two older siblings; exact pins below read that family */;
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
  const usa = play('usa', 1990, 'middle', 11, 2026, 2);
  const cars = renderLifestyleTabHtml(usa, { lifeSub: 'cars' });
  const names = panelsOf(cars);
  /* Category-first: no car rows and no kind/brand folds before a
     type is chosen, and no panel name is shared. */
  const usaTotal = Number((strip(cars).match(/New cars \((\d+) cars?\) · choose a type, or search, to see cars/) || [])[1]);
  ok(usaTotal > 100 && (cars.match(/data-panel="car-/g) || []).length === 0
    && !cars.includes('data-panel="cars-by-class-') && !cars.includes('data-panel="cars-by-brand-'),
    `usa cars: no car rows or kind/brand folds before a type is chosen (${usaTotal} counted)`);
  ok(new Set(names).size === names.length,
    `usa cars: ${names.length} tap cards, each named once`);
  const usaSuv = Number((cars.match(/data-action="car-class-pick" data-class="suv"><span>SUVs<\/span><span class="muted">(\d+) cars?<\/span>/) || [])[1]);
  const usaChosen = renderLifestyleTabHtml(usa, { lifeSub: 'cars', carClass: 'suv' });
  const usaChosenNames = panelsOf(usaChosen);
  ok(usaSuv > 12 && (usaChosen.match(/data-panel="car-/g) || []).length === 12
    && usaChosen.includes(`Showing 1–12 of ${usaSuv} cars · page 1 of ${Math.ceil(usaSuv / 12)}`)
    && new Set(usaChosenNames).size === usaChosenNames.length,
    'usa cars: choosing SUVs shows one page of 12 cars, each tap card still named once');
  const people = screens[0][1];
  const personPanels = panelsOf(people).filter(n => n.startsWith('person'));
  ok(new Set(personPanels).size === personPanels.length,
    `no shared person panel on main (${personPanels.length} person panels)`);
}

/* Category-first catalogues; fold heads that remain read about, and
   the tap inside still names the exact price. */
{
  const cars = screens[4][1], vis = strip(visibleHtml(cars)), txt = strip(cars);
  const carTotal = Number((txt.match(/New cars \((\d+) cars?\) · choose a type, or search, to see cars/) || [])[1]);
  const carTypes = [...cars.matchAll(/data-action="car-class-pick" data-class="([^"]+)"><span>([^<]+)<\/span><span class="muted">(\d+) cars?<\/span>/g)]
    .map(m => ({ cls: m[1], label: m[2], count: Number(m[3]) }));
  ok(carTotal > 100 && (cars.match(/data-panel="car-/g) || []).length === 0
    && !cars.includes('data-panel="cars-by-class-') && !cars.includes('data-panel="cars-by-brand-'),
    `cars: no car rows or kind/brand folds before a type is chosen (${carTotal} counted)`);
  ok(carTypes.length >= 5 && carTypes.reduce((a, t) => a + t.count, 0) === carTotal,
    `cars: type cards first, counts add up: ${carTypes.map(t => t.label).join(', ')}`);
  const suv = carTypes.find(t => t.cls === 'suv');
  const carsChosen = renderLifestyleTabHtml(S, { lifeSub: 'cars', carClass: 'suv' });
  ok(suv.count > 12 && (carsChosen.match(/data-panel="car-/g) || []).length === 12
    && carsChosen.includes(`Showing 1–12 of ${suv.count} cars · page 1 of ${Math.ceil(suv.count / 12)}`),
    'cars: choosing SUVs shows one page of 12 cars, pager naming the whole count');
  const shop = screens[5][1];
  const shopPill = Number((shop.match(/hud-pill">(\d+) items/) || [])[1]);
  const shopCats = [...shop.matchAll(/data-action="shop-category" data-cat="([^"]+)">[\s\S]*?<span>([^<]+)<\/span><span class="muted">(\d+) items?<\/span>/g)]
    .map(m => ({ cat: m[1], label: m[2], count: Number(m[3]) }));
  ok(shopPill > 500 && (shop.match(/data-shop-item="/g) || []).length === 0
    && !shop.includes('data-catalogue-group="shop"') && !shop.includes('data-panel="shop-cat-fold'),
    `shop: no item rows or catalogue folds before a category is chosen (${shopPill} counted)`);
  ok(shop.includes(`Choose a category, or search, to see items. ${shopPill} items on sale in ${S.year}.`)
    && shopCats.length >= 10 && shopCats.reduce((a, c) => a + c.count, 0) === shopPill,
    'shop: category cards first, counts add up to the header count');
  const furn = shopCats.find(c => c.cat === 'furniture');
  const shopChosen = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'furniture' });
  ok(furn.count > 12 && (shopChosen.match(/data-shop-item="/g) || []).length === 12
    && shopChosen.includes(`Showing 1–12 of ${furn.count} items · page 1 of ${Math.ceil(furn.count / 12)}`),
    'shop: choosing Furniture shows one page of 12 items, pager naming the whole count');
  ok(txt.includes('Your licence card') && vis.includes('Your licence card No licence yet')
    && !vis.includes('DRIVING LICENCE') && txt.includes('DRIVING LICENCE'),
    'licence card folds with its state on the head, card inside');
  ok(visibleWords(cars) > 0,
    `cars page visible words on main: ${visibleWords(cars)} (fold word-count pin belongs to batches 25-29)`);
  /* This life is Muslim, so the pilgrimage card prints its own rows;
     leisure destinations are the ones with a Travel cost. */
  const travelHtml = screens[6][1];
  const travelTotal = Number((strip(travelHtml).match(/(\d+) destinations? · calendar/) || [])[1]);
  const regions = [...travelHtml.matchAll(/data-action="travel-region" data-region="([^"]+)"><span>([^<]+)<\/span><span class="muted">(\d+) destinations?<\/span>/g)]
    .map(m => ({ region: m[1], label: m[2], count: Number(m[3]) }));
  ok(travelTotal > 100 && !travelHtml.includes('Travel cost:')
    && !travelHtml.includes('data-catalogue-group="travel"'),
    `travel: no destination rows or catalogue folds before a region is chosen (${travelTotal} counted)`);
  ok(strip(travelHtml).includes('Choose a region, or search, to see destinations.')
    && regions.length > 5 && regions[0].label === 'At home'
    && regions.reduce((a, r) => a + r.count, 0) === travelTotal,
    'travel: region cards first, home leading, counts add up to the header count');
  const homeRegion = regions[0];
  const travelChosen = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacRegion: 'home' });
  ok(homeRegion.count > 12 && (travelChosen.match(/Travel cost:/g) || []).length === 12
    && travelChosen.includes(`Showing 1–12 of ${homeRegion.count} destinations · page 1 of ${Math.ceil(homeRegion.count / 12)}`)
    && /Alexandria Weekend \(3 days\) Travel cost: [\d,]+ EGP/.test(strip(travelChosen)),
    'travel: choosing At home shows one page of 12 destinations, the trip row keeping its exact price');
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
  ok(!screens[7][1].includes('data-panel="pets-adopt"') && /Adoption/.test(pets)
    && (screens[7][1].match(/data-action="adopt-pet"/g) || []).length > 0,
    'pets is not category-first: no pets-adopt fold head, adoption rows print with exact fees');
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
