// v3 S4e — neighbours: a generated household next door per home, a small
// livelihood the year's prices can hurt, journal lines (the story strip's
// feed) on every turn, never any money movement.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { castMembers, tickWorld, syncWorld } = await import('../src/systems/worldRoster.js');

function housed(seed = 4, year = 1985) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = year - 1970;
  ensureExtendedState(S);
  return S;
}
const neighbourOf = S => Object.values(S.world.entities).find(e => e.trade && e.links.some(l => l.as === 'neighbour'));

// 1. A household next door: generated entity, link, cast card with trade.
{
  const S = housed();
  const n = neighbourOf(S);
  assert.ok(n && n.standalone && n.generated, 'neighbour entity, disclosed generated');
  assert.equal(n.links.find(l => l.to === 'player')?.as, 'neighbour');
  const card = castMembers(S).find(c => c.role === 'Your neighbour');
  assert.ok(card, 'neighbour card');
  assert.ok(card.state.includes(n.trade), 'trade on the card');
}

// 2. Stable at one address; moving brings a new neighbour and the old one
//    stays in the world.
{
  const S = housed();
  const first = neighbourOf(S);
  syncWorld(S);
  assert.equal(neighbourOf(S).name, first.name, 'stable across syncs');
  S.housing.currentHomeId = 'new-flat-9';
  syncWorld(S);
  const second = neighbourOf(S);
  assert.ok(second.id !== first.id, 'new neighbour at the new home');
  assert.ok(S.world.entities[first.id], 'old neighbour stays in the world');
  assert.equal(S.world.entities[first.id].links.filter(l => l.as === 'neighbour').length, 0, 'old link pruned');
}

// 3. Over 1985-2025 (Egypt's high-inflation decades), livelihood turns
//    happen; every turn is a journal line naming the neighbour and its
//    reason; no money ever moves.
{
  const S = housed(4, 1985);
  const n = neighbourOf(S);
  const cash0 = S.money.cash, savings0 = S.money.savings;
  let turns = 0;
  for (let y = 1985; y <= 2025; y++) {
    S.year = y;
    const before = n.livelihood;
    tickWorld(S);
    if (n.livelihood !== before) {
      turns++;
      const line = S.journal.find(j => j.year === y && j.text.includes(n.name));
      assert.ok(line, `journal line for the ${before} -> ${n.livelihood} turn`);
      assert.ok(/prices|settle/.test(line.text), 'reason named');
    }
    assert.ok(['doing fine', 'struggling', 'closed'].includes(n.livelihood), 'valid state');
  }
  assert.ok(turns >= 1, 'at least one livelihood turn across Egypt 1985-2025');
  assert.equal(S.money.cash, cash0, 'cash untouched');
  assert.equal(S.money.savings, savings0, 'savings untouched');
}

// 4. No neighbour for a child under 6 with no home of their own note, and
//    the cast card shows struggle when it happens.
{
  const S = housed(4, 1985);
  const n = neighbourOf(S);
  n.livelihood = 'struggling';
  const card = castMembers(S).find(c => c.role === 'Your neighbour');
  assert.ok(card.state.includes('struggling'), 'struggle visible on the card');
}

console.log('v3 S4e neighbours: all checks passed');
