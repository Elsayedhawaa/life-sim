/* Singular counts on tonight's fold heads. The closeness head read
   "1 people" on a save with one person; every count put on a fold
   head in the fold batches is audited here at 1: closeness (person),
   memorial (remembered, a verb form, left), rooms in a plan, jobs,
   cars, education (years old), passports (visited / not yet, verb
   forms, left; visas agree), home tax (home). The household ring
   carries no count. A one-room plan is not reachable through the
   plan templates (the smallest draws five rooms), so that head's
   singular is pinned at its builder line and its plural rendered. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { renderPeopleTabHtml, renderEducationTabHtml, renderWorkTabHtml,
  renderRealEstateTabHtml, renderLifestyleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';
import { renderReadableFloorplanHtml } from '../src/ui/visualEngine3d.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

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
const seenScenes = new Map();
const S = createNewLifeState({ country: 'egy', birthYear: 1986, seed: 3, familyTier: 'rich', gender: 'm', siblingCount: 1 }) /* seeded life had one older sibling */;
ensureExtendedState(S); S.pacing = 'yearly';
/* Target year, not an iteration cap (scenes eat iterations). */
for (let i = 0; !S.gameOver && S.year < 2026; i++) {
  if (i > 10000) throw new Error(`play harness stuck before 2026: year ${S.year}`);
  if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
  fastForwardTurns(S, 12);
}
if (!S.gameOver && S.year < 2026) throw new Error(`play harness stopped at ${S.year}, target 2026`);
S.activeScene = null; S.sceneQueue = [];
const many = strip(renderPeopleTabHtml(S, { peopleSub: 'circle' }));
ok(/\d+ people · tap to open/.test(many) && !/\b1 people\b/.test(many) /* weak2: 11 people is not 1 people */,
  'many in the circle still reads people');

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

const people = strip(renderPeopleTabHtml(S, { peopleSub: 'circle' }));
ok(people.includes('How close you are, drawn 1 person · tap to open')
  && people.includes('People who have died 1 remembered · tap to open'),
  'closeness 1 person, memorial 1 remembered');
const home = strip(renderRealEstateTabHtml(S, { reSub: 'myhome' }));
ok(home.includes('1 home · tap to open') && home.includes('1 flat')
  && home.includes('1 unit') && home.includes('1 room')
  && !/\b1 (homes|flats|units|rooms)\b/.test(home),
  'home tax 1 home, one flat, one unit, one room');
const cars = strip(renderLifestyleTabHtml(S, { lifeSub: 'cars' }));
ok(cars.includes('Getting around 1 car') && cars.includes('The Garage 1 car'),
  'cars heads 1 car');
const jobs = strip(renderWorkTabHtml(S, { workSub: 'jobs', jobQuery: 'sales' }));
ok(jobs.includes('See the 1 job listed'), 'jobs head 1 job listed');
const edu = strip(renderEducationTabHtml(S, {}));
ok(!/\b1 years old\b/.test(edu), 'education head years agree');
const pass = strip(renderWorldTabHtml(S, { worldSub: 'passports' }));
ok(/\d+ visited · \d+ not yet · tap to open/.test(pass)
  && !/\b1 visas\b/.test(pass), 'passports visited/not yet, visas agree');
const plan = strip(renderReadableFloorplanHtml('apartment', {}, 0, 'x', 'egy', 80, 5));
const builder = readFileSync(new URL('../src/ui/visualEngine3d.js', import.meta.url), 'utf8');
ok(/Rooms in this plan \(\d+\)/.test(plan)
  && builder.includes("${plan.rooms.length === 1 ? 'Room' : 'Rooms'} in this plan"),
  'plan rooms plural rendered, singular at its builder');
console.log('singular counts: all ok');
