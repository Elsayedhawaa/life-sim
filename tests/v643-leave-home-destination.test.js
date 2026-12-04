/* v643 - A MOVE INSIDE ONE COUNTRY NAMES THE CITY, NOT THE COUNTRY.
   The leave-home line built its destination as "City, Country" every time, so a
   child who moved from the family home in Cairo to New Cairo was announced as
   "moving to New Cairo, Egypt" - and in a save whose household was already in
   Egypt, the parent read a move abroad. The country is now named only when the
   move crosses a border; inside one country the line names the city. When no
   city is recorded for the move, the line gives no destination at all instead
   of printing "moving to , Egypt".
   This drives the yearly NPC tick (no private export) and reads the journal the
   game writes: the fixture sets the child's birth year, never an age band, and
   the child is injected at 19 so the leave-home window is open. */
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickNpcAutonomyYearly } = await import('../src/systems/soulEngine.js');
const { getCountry } = await import('../src/data/countries.js');

const EGY_CITIES = getCountry('egy').cities;

/* One child, in an Egyptian household, at the age the leave-home window opens.
   `married` gives the child a spouse who has no city recorded, which is the
   case that used to print an empty destination. */
function leaveHomeLine({ married }) {
  for (let sd = 1; sd <= 40; sd++) {
    const S = createNewLifeState({ seed: sd, country: 'egy', birthYear: 1960, gender: 'm' });
    ensureExtendedState(S);
    S.year = 2005;
    const src = Object.values(S.people).find(p => p.role === 'sibling');
    if (!src) continue;
    const kid = JSON.parse(JSON.stringify(src));
    Object.assign(kid, {
      id: 'kid_v643', role: 'child', firstName: 'Wael', age: 19, alive: true,
      leftHome: false, householdWith: 'player', city: '', residenceCountry: 'egy',
      maritalStatus: 'single', spouseIds: [], spouseId: null, parentFundedCourse: null
    });
    if (married) {
      const spouse = JSON.parse(JSON.stringify(src));
      Object.assign(spouse, {
        id: 'kid_v643_spouse', role: 'child', firstName: 'Hana', age: 19, alive: true,
        city: '', residenceCountry: 'egy', maritalStatus: 'married',
        spouseIds: ['kid_v643'], spouseId: 'kid_v643', parentFundedCourse: null
      });
      S.people[spouse.id] = spouse;
      kid.spouseIds = [spouse.id];
      kid.spouseId = spouse.id;
      kid.maritalStatus = 'married';
    }
    S.people[kid.id] = kid;
    S.relations.childIds = [kid.id];
    for (let y = 0; y < 12 && !kid.leftHome; y++) { S.year++; kid.age = 19; tickNpcAutonomyYearly(S); }
    const line = S.journal.map(j => j.text).find(t => /Your son Wael is leaving home/.test(t));
    if (!line) continue;
    if (married && !/for marriage\.$/.test(line)) continue; /* the couple divorced first: not this case */
    return line;
  }
  return null;
}

/* 1. A move inside the country names the city and never the country. */
{
  const line = leaveHomeLine({ married: false });
  assert.ok(line, 'the child left home and the game wrote a line for it');
  assert.match(line, /^Your son Wael is leaving home and moving to .+ for (university|work)\.$/, 'the line names a destination and a reason');
  assert.ok(!/Egypt/.test(line), `a move inside Egypt does not name Egypt: ${line}`);
  const dest = line.replace(/^Your son Wael is leaving home and moving to /, '').replace(/ for (university|work)\.$/, '');
  assert.ok(!dest.includes(','), `the destination is a city, not "City, Country": ${dest}`);
  assert.ok(EGY_CITIES.includes(dest), `the destination is one of Egypt's cities: ${dest}`);
}

/* 2. No city recorded: the line carries no destination at all. */
{
  const line = leaveHomeLine({ married: true });
  assert.ok(line, 'the married child left home and the game wrote a line for it');
  assert.equal(line, 'Your son Wael is leaving home for marriage.', 'no city means no destination, not an empty one');
  assert.ok(!/moving to/.test(line), 'the line does not claim a destination it does not have');
  assert.ok(!/,\s*Egypt/.test(line), 'and it does not fall back to the country');
}

console.log('ok v643 leave-home destination');
