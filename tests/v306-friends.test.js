// v3 S4d — friends in the cast: the roster reports friendship state
// honestly (close friend, or the length of the silence), capped at two,
// dead friends leave the cast.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { castMembers } = await import('../src/systems/worldRoster.js');

function adult(seed = 4) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2010; S.month = 3; S.player.age = 40;
  return S;
}
function addFriend(S, id, name, affection, lastContactYear, lastContactMonth) {
  S.people[id] = {
    id, firstName: name.split(' ')[0], familyName: name.split(' ')[1] || '', fullName: name,
    gender: 'm', birthYear: 1970, alive: true, role: 'friend', relationLabel: 'Friend',
    nationality: 'egy', residenceCountry: 'egy',
    rel: { affection, lastContactYear, lastContactMonth, lastContactTurn: 0 },
  };
  S.relations.friendIds.push(id);
}

// 1. A close friend shows as a close friend; a neglected one shows the
//    silence.
{
  const S = adult();
  addFriend(S, 'f1', 'Karim Adel', 85, 2009, 3);
  addFriend(S, 'f2', 'Mona Samy', 40, 2006, 3);
  ensureExtendedState(S);
  const cast = castMembers(S);
  const close = cast.find(c => c.name === 'Karim Adel');
  const drifted = cast.find(c => c.name === 'Mona Samy');
  assert.equal(close?.state, 'A close friend');
  assert.equal(drifted?.state, 'Not spoken in 4 years');
  assert.equal(close?.role, 'Your friend');
}

// 2. At most two friend cards, best first.
{
  const S = adult();
  addFriend(S, 'f1', 'Karim Adel', 50, 2009, 3);
  addFriend(S, 'f2', 'Mona Samy', 90, 2009, 3);
  addFriend(S, 'f3', 'Hany Fouad', 70, 2009, 3);
  ensureExtendedState(S);
  const cards = castMembers(S).filter(c => c.role === 'Your friend');
  assert.equal(cards.length, 2, 'cap of two friends');
  assert.equal(cards[0].name, 'Mona Samy', 'highest affection first');
}

// 3. A dead friend leaves the cast.
{
  const S = adult();
  addFriend(S, 'f1', 'Karim Adel', 85, 2009, 3);
  S.people.f1.alive = false; S.people.f1.deathYear = 2008;
  ensureExtendedState(S);
  assert.ok(!castMembers(S).some(c => c.name === 'Karim Adad' || c.name === 'Karim Adel'), 'no card for a dead friend');
}

// 4. Recent contact shows no warning line.
{
  const S = adult();
  addFriend(S, 'f1', 'Karim Adel', 50, 2010, 2);
  ensureExtendedState(S);
  const card = castMembers(S).find(c => c.name === 'Karim Adel');
  assert.ok(card, 'friend card present');
  assert.equal(card.state, null, 'no drift line for a friendship in contact');
}

console.log('v3 S4d friends: all checks passed');
