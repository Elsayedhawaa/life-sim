// v3 S3 — Your world cast: roster entities linked to the player, one honest
// state line each, capped at six.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { castMembers } = await import('../src/systems/worldRoster.js');

const { tickEducationYearly } = await import('../src/systems/careerEducationEngine.js');

function life(seed = 3) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1955, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  /* test updated for v711, not a fault fixed: a school belongs to an age now, so a life that skips straight to age 8 by hand has no school. The fixture takes the real path, the yearly tick at six that enrols him, then moves on to 1963 at eight. */
  S.year = 1961; S.month = 4; S.player.age = 6; tickEducationYearly(S);
  S.year = 1963; S.month = 4; S.player.age = 8;
  return S;
}

// 1. Child: parents, school and bank in the cast.
{
  const S = life();
  const cast = castMembers(S);
  const roles = cast.map(c => c.role);
  assert.ok(roles.some(r => /father/i.test(r)), 'father present');
  assert.ok(roles.includes('Your school'), 'school present');
  assert.ok(roles.includes('Your bank'), 'bank present');
  assert.ok(cast.length <= 6, 'cap of six');
  for (const c of cast) assert.ok(c.name && c.tab, 'every card has a name and a tab');
}

// 2. Dead parent stays in the cast, marked as died — the world remembers.
{
  const S = life();
  const mid = S.relations.motherId;
  S.people[mid].alive = false; S.people[mid].deathYear = 1962;
  ensureExtendedState(S);
  const mother = castMembers(S).find(c => c.id === `person:${mid}`);
  assert.ok(mother, 'dead mother still in the cast');
  assert.ok(/Died 1962/.test(mother.state), 'death marked');
}

// 3. Employed, renting adult: employer and landlord cards with state.
{
  const S = life();
  S.player.age = 30; S.year = 1990;
  S.education.schoolId = null;
  S.companies = { version: 1, byCountry: { egy: [{ id: 'c1', name: 'Port Authority', status: 'active', health: 62, founded: 1960 }] } };
  S.career.job = { companyId: 'c1', company: 'Port Authority', hiredYear: 1985 };
  S.career.employed = true;
  S.housing.mode = 'rent'; S.housing.monthlyRent = 200; S.housing.currentHomeId = 'flat-a';
  ensureExtendedState(S);
  const cast = castMembers(S);
  const emp = cast.find(c => c.role === 'Your employer');
  assert.ok(emp && !/\/100/.test(emp.state), 'v395: employer card shows the firm name, no health score');
  const ll = cast.find(c => c.role === 'Your landlord');
  assert.ok(ll && ll.name === S.world.entities['person:landlord:flat-a'].name, 'landlord named from roster');
}

// 4. No school card for an adult.
{
  const S = life();
  S.player.age = 40; S.year = 2000;
  ensureExtendedState(S);
  assert.ok(!castMembers(S).some(c => c.role === 'Your school'), 'school card is for school-age only');
}

console.log('v3 S3 cast: all checks passed');
