/* Playtest sweep: six seeded lives - different countries, family
   tiers, genders and seeds - walked through every tab and subtab the
   game renders, failing when the copy leaks or reads wrong:
   - record ids in visible copy (snake_case tokens like
     emerging_pc_support reaching the page)
   - undefined, NaN, Infinity or [object in visible copy
   - singular counts with a plural word ("1 destinations", "1 items",
     "1 years", "1 bedrooms", "1 bathrooms", "1 months", "1 places",
     "1 cars", "1 flats", "1 pets", "1 homes", "1 people", "1 rooms",
     "1 jobs", "1 units", "1 visas", "1 shops", "1 offices")
   The six seeded lives all carry many people, rooms and homes, so a
   count of 1 never appeared for those words and the closeness fold
   head shipped reading "1 people". A seventh, one-of-each life
   below trims a played life to one person in the circle, one who
   has died, one room, one home with one flat, one car, and searches
   that list one job and one item, so the singular path is exercised.
   ("1 person" is the correct singular and is not in the bad list.)
   Shape from batch29/reapplied tests/batch29-playtest.test.js.
   Found on main 252f4fb5 and fixed, copy only:
   - Jobs (egy, ind lives): the employer's sector printed as the
     record id ("An emerging_pc_support employer",
     "An emerging_ai_automation employer") and spaced in the head
     ("emerging pc support"). sectorWords says it plain:
     "computer support", "AI automation".
   - People/circle (sau life): the parents-home list printed the
     home kind as "compound_apt". It now reads "Flat in a compound"
     (apartment/villa capitalised plain words).
   - Travel (bra life): a region group head said "1 destinations".
     The word now agrees with the count.
   No undefined/NaN/Infinity/[object and no other singular-count
   faults were found on any page of the six lives. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { sectorWords } from '../src/systems/npcCompanies.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<title[\s\S]*?<\/title>/g, ' ')
  .replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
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
function play(country, birth, tier, seed, stopYear, gender, siblingCount) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender, siblingCount });
  ensureExtendedState(S); S.pacing = 'yearly';
  const seenScenes = new Map();
  /* Drive to the target year: scenes consume iterations without
     advancing the year, so an iteration cap silently compares
     different ages as content grows. The guard only stops a
     genuinely stuck life, and failing it is a failure. */
  for (let i = 0; !S.gameOver && S.year < stopYear; i++) {
    if (i > 10000) throw new Error(`play harness stuck before ${stopYear}: year ${S.year}`);
    if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
    fastForwardTurns(S, 12);
  }
  if (!S.gameOver && S.year < stopYear) throw new Error(`play harness stopped at ${S.year}, target ${stopYear}`);
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

ok(sectorWords('emerging_pc_support') === 'computer support'
  && sectorWords('emerging_ai_automation') === 'AI automation'
  && sectorWords('legacy_mainframe') === 'mainframe'
  && sectorWords('') === 'business',
  'sector ids read plain, empty sector is business');

const SINGULAR_BAD = /\b1 (destinations|items|years|bedrooms|bathrooms|months|places|cars|flats|pets|homes|people|rooms|jobs|units|visas|shops|offices)\b/;
const singularFault = txt => (txt.match(SINGULAR_BAD) || [])[0] || null;
ok(singularFault('1 people \u00b7 tap to open') === '1 people'
  && singularFault('1 rooms') === '1 rooms' && singularFault('1 jobs') === '1 jobs'
  && !singularFault('1 person \u00b7 tap to open') && !singularFault('2 people'),
  'singular check goes red on the old "1 people" head, green on "1 person"');

const lives = [
  ['egy', 1986, 'rich', 3, 2026, 'm'], ['usa', 1960, 'poor', 5, 2020, 'f'],
  ['gbr', 1975, 'middle', 9, 2026, 'm'], ['sau', 1990, 'middle', 4, 2026, 'f'],
  ['bra', 1955, 'ultra_rich', 10, 2010, 'm'], ['ind', 2000, 'poor', 13, 2026, 'f'],
];
const pages = S => [
  ['life', renderLifeTabHtml(S, {})],
  ['people/circle', renderPeopleTabHtml(S, { peopleSub: 'circle' })],
  ['people/marriage', renderPeopleTabHtml(S, { peopleSub: 'marriage' })],
  ['people/children', renderPeopleTabHtml(S, { peopleSub: 'children' })],
  ['education', renderEducationTabHtml(S, {})],
  ['work/jobs', renderWorkTabHtml(S, { workSub: 'jobs' })],
  ['work/ventures', renderWorkTabHtml(S, { workSub: 'ventures' })],
  ['work/gigs', renderWorkTabHtml(S, { workSub: 'gigs' })],
  ['realestate/myhome', renderRealEstateTabHtml(S, { reSub: 'myhome' })],
  ['realestate/compounds', renderRealEstateTabHtml(S, { reSub: 'compounds' })],
  ['realestate/lands', renderRealEstateTabHtml(S, { reSub: 'lands' })],
  ['realestate/develop', renderRealEstateTabHtml(S, { reSub: 'develop' })],
  ['finance/cashflow', renderFinanceTabHtml(S, { finSub: 'cashflow' })],
  ['finance/banks', renderFinanceTabHtml(S, { finSub: 'banks' })],
  ['finance/cards', renderFinanceTabHtml(S, { finSub: 'cards' })],
  ['finance/markets', renderFinanceTabHtml(S, { finSub: 'markets' })],
  ['lifestyle/cars', renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
  ['lifestyle/travel', renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
  ['lifestyle/shop', renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
  ['lifestyle/appearance', renderLifestyleTabHtml(S, { lifeSub: 'appearance' })],
  ['lifestyle/pets', renderLifestyleTabHtml(S, { lifeSub: 'pets' })],
  ['medical', renderMedicalTabHtml(S)],
  ['world/passports', renderWorldTabHtml(S, { worldSub: 'passports' })],
  ['world/gulf', renderWorldTabHtml(S, { worldSub: 'gulf' })],
  ['world/global', renderWorldTabHtml(S, { worldSub: 'global' })],
  ['world/legal', renderWorldTabHtml(S, { worldSub: 'legal' })],
];
for (const [c, birth, tier, seed, stop, gender] of lives) {
  const S = play(c, birth, tier, seed, stop, gender);
  for (const [name, html] of pages(S)) {
    const txt = strip(html);
    assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt),
      `${c} ${name} clean tokens: ${(txt.match(/\bundefined\b|\bNaN\b|Infinity|\[object/) || [])[0]}`);
    assert.ok(!/\b[a-z]+_[a-z_]+\b/.test(txt),
      `${c} ${name} no record ids: ${(txt.match(/\b[a-z]+_[a-z_]+\b/) || [])[0]}`);
    assert.ok(!singularFault(txt),
      `${c} ${name} singular counts: ${singularFault(txt)}`);
  }
  ok(true, `${c} life (${tier}, ${gender}, seed ${seed}): every tab and subtab clean`);
}
/* One of each: the singular path the six lives never reach. */
{
  const S = play('egy', 1986, 'rich', 3, 2026, 'm', 1) /* seeded life had one older sibling */;
  const mother = S.people[S.relations.motherId];
  mother.alive = false; mother.deathYear = S.year - 1;
  /* Repin (Elsayed, 2026-12-16): seeded father dies in 2018 now;
     keep him alive so one person / one remembered still holds. */
  const father = S.people[S.relations.fatherId];
  father.alive = true; delete father.deathYear;
  for (const id of S.relations.siblingIds) delete S.people[id]; /* one-person fixture: siblings out of the record, not just the ring */
  S.relations.siblingIds = []; S.relations.friendIds = [];
  S.relations.colleagueIds = []; S.relations.bossId = null;
  S.relations.inLawIds = []; S.relations.extendedKinIds = [];
  /* Repin (Elsayed, 2026-12-17): orphan pending asks now stand in
     People, and spouse/child records join the circle; clear both so
     the one-person singular fixture is one person again. */
  S.relations.spouseIds = []; S.relations.childIds = [];
  S.relations.widowedSpouseIds = [];
  for (const p of Object.values(S.people)) if (p.mind?.pending) delete p.mind.pending;
  S.cars = S.cars.slice(0, 1);
  /* Repin (Elsayed, 2026-12-16): seeded life owns no home now. */
  if (!S.housing.properties.length) S.housing.properties = [{ id: 'own1',
    name: 'Cairo home', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 80, rooms: 5, bedrooms: 2, bathrooms: 1, finishing: 'standard',
    nativeValue: 500000, valueInPlayerMoney: 500000, conditionPct: 100,
    canLive: true, rentedOut: false, ownerOccupied: true, landlord: null,
    insurance: { cover: 'none', lapsed: false, claims: [] },
    salePending: null, furnishedRooms: {}, upgrades: [] }];
  S.housing.mode = 'owned'; S.housing.currentHomeId = S.housing.properties[0].id;
  S.housing.properties = S.housing.properties.slice(0, 1);
  const pr = S.housing.properties[0];
  pr.rooms = 1;
  pr.units = [{ id: 'one_u1', buildingId: pr.id, isUnit: true,
    name: 'Flat 1, ' + pr.name, unitLabel: 'Flat 1', floor: 1, unitNo: 1,
    shape: 'apartment', country: 'egy', city: 'Cairo', areaM2: 80,
    bedrooms: 2, bathrooms: 1, rooms: 5, nativeValue: 500000,
    valueInPlayerMoney: 500000, conditionPct: 100, canLive: true,
    rentedOut: false, ownerOccupied: false, landlord: null,
    nativeMonthlyRent: 0, salePending: null, furnishedRooms: {}, upgrades: [] }];
  const onePages = [...pages(S),
    ['work/jobs searched', renderWorkTabHtml(S, { workSub: 'jobs', jobQuery: 'sales' })],
    ['lifestyle/shop searched', renderLifestyleTabHtml(S, { lifeSub: 'shop', shopQuery: 'rice' })]];
  const seen = {};
  for (const [name, html] of onePages) {
    const txt = strip(html); seen[name] = txt;
    assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt),
      `one-of-each ${name} clean tokens`);
    assert.ok(!/\b[a-z]+_[a-z_]+\b/.test(txt),
      `one-of-each ${name} no record ids: ${(txt.match(/\b[a-z]+_[a-z_]+\b/) || [])[0]}`);
    assert.ok(!singularFault(txt),
      `one-of-each ${name} singular counts: ${singularFault(txt)}`);
  }
  ok(seen['people/circle'].includes('1 person \u00b7 tap to open')
    && seen['people/circle'].includes('1 remembered'),
    'one person in the circle, one remembered, heads agree');
  ok(seen['lifestyle/cars'].includes('1 car')
    && seen['realestate/myhome'].includes('1 room')
    && seen['realestate/myhome'].includes('1 flat')
    && seen['realestate/myhome'].includes('1 home \u00b7 tap to open'),
    'one car, one room, one flat, one home, heads agree');
  ok(seen['work/jobs searched'].includes('See the 1 job listed')
    && seen['lifestyle/shop searched'].includes('1 item'),
    'one job and one item listed, heads agree');
}
console.log('sweep playtest: all ok');
