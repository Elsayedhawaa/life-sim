// The launch crew follows the door for the two trades the brief names, and
// every other trade hires exactly what it hired before that change.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { launchOpeningRoster } from '../src/systems/businessPremises.js';
import { launchPreviewMonth } from '../src/ui/businessScreens.js';

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.money.cash = 1e9; S.player.age = 35;
  return S;
}
const heads = (S, id, mode = 'full_time', areaM2 = 45) =>
  (launchOpeningRoster(S, id, { areaM2, mode, runBy: 'self', floorTrim: true, country: 'egy', monthlyRev: null, capitalInvested: null }) || {}).heads;

// The two trades the brief names: the crew is what the door feeds, and the
// month says the door is what limits it.
for (const id of ['cafe', 'roastery_chain']) {
  const S = life();
  assert.equal(heads(S, id), 2, `${id}: two hands at 45 m2, the owner and one to leave it to`);
  const m = launchPreviewMonth(S, id, null, { mode: 'full_time', runBy: 'self' });
  assert.equal(m && m.pl && m.pl.chain && m.pl.chain.limit, 'people', `${id}: the door is what limits its month`);
}

// Every other trade hires exactly the crew it hired before the change.
// These are the pre-change figures on this same save, same unit, same mode.
{
  const S = life();
  const before = { bakery: 4, restaurant: 4, salon: 4, bookstore: 4, retail: 3, retail_shop: 3, gym: 4 };
  for (const [id, was] of Object.entries(before)) {
    assert.equal(heads(S, id), was, `${id}: still ${was} hands, exactly as before the change`);
  }
}

// And the floor still matters where the door grows with it: a 250 m2 cafe
// hires at least what a 45 m2 one does.
{
  const S = life();
  assert.ok(heads(S, 'cafe', 'full_time', 250) >= heads(S, 'cafe'), 'a bigger cafe never hires fewer hands');
}

console.log('PASS launch-crew-follows-the-door-only-where-the-door-limits');
