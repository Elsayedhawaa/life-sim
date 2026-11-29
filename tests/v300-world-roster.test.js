// v3 S1 — the living-world roster: every person, company, school, bank and
// landlord indexed once in S.world with links to the player; migration is
// idempotent and never loses a relationship from an old save.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const W = await import('../src/systems/worldRoster.js');

function life(country = 'egy', seed = 3) {
  const S = createNewLifeState({ seed, country, birthYear: 1955, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1963; S.month = 4;
  S.player.age = 8;
  return S;
}

// 1. Fresh life: family indexed with links matching the canonical records.
{
  const S = life();
  const e = id => S.world.entities[id];
  assert.ok(e('person:player'), 'player entity');
  assert.equal(e('person:player').links.filter(l => l.to === 'player').length, 0, 'no self-link');
  const father = e(`person:${S.relations.fatherId}`);
  const mother = e(`person:${S.relations.motherId}`);
  assert.ok(father && mother, 'parents indexed');
  assert.equal(father.links[0].as, 'father');
  assert.equal(mother.links[0].as, 'mother');
  assert.equal(father.name, S.people[S.relations.fatherId].fullName, 'name comes from the canonical person');
  assert.ok(Object.values(S.world.entities).some(x => x.kind === 'bank'), 'bank indexed');
}

// 2. Employer: company entity linked while employed, link pruned on job
//    change, entity kept.
{
  const S = life();
  S.player.age = 25; S.year = 1980;
  S.companies = { version: 1, byCountry: { egy: [{ id: 'c1', name: 'Port Authority', status: 'active', founded: 1960 }] } };
  S.career.job = { companyId: 'c1', company: 'Port Authority', hiredYear: 1978 };
  W.syncWorld(S);
  assert.equal(S.world.entities['company:c1'].links[0].as, 'employer');
  assert.equal(S.world.entities['company:c1'].links[0].since, 1978, 'hire year kept');
  S.career.job = { companyId: 'c2', company: 'Suez Canal Co', hiredYear: 1981 };
  S.companies.byCountry.egy.push({ id: 'c2', name: 'Suez Canal Co', status: 'active', founded: 1970 });
  W.syncWorld(S);
  assert.equal(S.world.entities['company:c1'].links.filter(l => l.as === 'employer').length, 0, 'old employer link pruned');
  assert.ok(S.world.entities['company:c1'], 'old employer entity kept');
  assert.equal(S.world.entities['company:c2'].links[0].as, 'employer');
}

// 3. Landlord: stable generated person while renting, link pruned after
//    buying, entity kept.
{
  const S = life();
  S.housing.mode = 'rent'; S.housing.monthlyRent = 200; S.housing.currentHomeId = 'flat-a';
  W.syncWorld(S);
  const ll = S.world.entities['person:landlord:flat-a'];
  assert.ok(ll && ll.standalone && ll.generated, 'landlord is a generated standalone person');
  assert.equal(ll.links[0].as, 'landlord');
  const name1 = ll.name;
  W.syncWorld(S); W.syncWorld(S);
  assert.equal(S.world.entities['person:landlord:flat-a'].name, name1, 'name stable across syncs');
  S.housing.mode = 'own'; S.housing.monthlyRent = 0;
  W.syncWorld(S);
  assert.equal(S.world.entities['person:landlord:flat-a'].links.filter(l => l.as === 'landlord').length, 0, 'link pruned after buying');
  assert.equal(S.world.entities['person:landlord:flat-a'].name, name1, 'landlord stays in the world');
}

// 4. Idempotent: two syncs change nothing.
{
  const S = life();
  W.syncWorld(S);
  const snap = JSON.stringify(S.world);
  W.syncWorld(S);
  assert.equal(JSON.stringify(S.world), snap, 'second sync is a no-op');
}

// 5. Old-save regression: a save serialized before S.world existed loads
//    with every person indexed and alive/dead state preserved.
{
  const S = life();
  S.people[S.relations.motherId].alive = false; S.people[S.relations.motherId].deathYear = 1962;
  const raw = JSON.parse(JSON.stringify(S));
  delete raw.world;
  ensureExtendedState(raw);
  assert.ok(raw.world && raw.world.version === 1, 'roster rebuilt on load');
  const mother = raw.world.entities[`person:${raw.relations.motherId}`];
  assert.ok(mother && mother.alive === false, 'dead mother preserved in the roster');
  assert.equal(mother.links[0].as, 'mother', 'dead mother keeps her link — she stays in the story');
  const personEntities = Object.values(raw.world.entities).filter(e => e.kind === 'person' && !e.standalone);
  assert.equal(personEntities.length, Object.keys(raw.people).length, 'every person indexed');
}

// 6. tickWorld ages standalone people and keeps the roster in sync.
{
  const S = life();
  S.housing.mode = 'rent'; S.housing.monthlyRent = 200; S.housing.currentHomeId = 'flat-b';
  W.tickWorld(S);
  const ll = S.world.entities['person:landlord:flat-b'];
  assert.equal(ll.age, S.year - ll.bornYear, 'landlord age follows the calendar');
}

console.log('v3 S1 world roster: all checks passed');
