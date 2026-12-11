// Item 1, slice one: the block. A shop's premises gains a short, stable cast of
// neighbours - a type and a name from the game's own trades, and how long each has
// been there - shown on the Places tab. No economics: nothing in this slice is read
// by a month, a price, a wage or a door, and the test proves the month does not move
// when the block is read.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { streetNeighbours, BLOCK_SIZE } = await import('../src/systems/streetNeighbours.js');

const life = () => {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000; S.city = 'Cairo';
  return S;
};
const shop = (S, street = 'Heliopolis') => {
  const r = createBusiness(S, 'cafe', 'Block Fixture', { runBy: 'self', mode: 'full_time' });
  assert.ok(r.ok, r.msg);
  const b = S.career.businesses[0];
  b.premises = { ...(b.premises || {}), kind: 'rented', unitId: 'comm_shop', district: street, rentDistrict: street, city: 'Cairo' };
  b.city = 'Cairo';
  return b;
};

/* 1. the cast exists, is a street's worth of shops, and every row says what it is and how long it has been there */
{
  const S = life(); const b = shop(S);
  const block = streetNeighbours(S, b);
  assert.equal(block.length, BLOCK_SIZE, `a block is ${BLOCK_SIZE} shops`);
  for (const n of block) {
    assert.ok(n.name && /\s/.test(n.name), 'a neighbour has a name over the door: ' + n.name);
    assert.ok(n.tradeId && n.trade, 'and a kind of shop: ' + JSON.stringify(n));
    assert.ok(Number(n.years) >= 2, 'and a plausible number of years on the street: ' + n.years);
    assert.ok(n.side === 'left' || n.side === 'right', 'and a side of the street');
  }
  const trades = new Set(block.map(n => n.tradeId));
  assert.equal(trades.size, block.length, 'no two neighbours are the same kind of shop');
}

/* 2. the same shop has the same block, and a save that has been through JSON has it too */
{
  const S = life(); const b = shop(S);
  const once = streetNeighbours(S, b);
  assert.deepEqual(streetNeighbours(S, b), once, 'the block does not change between reads');
  const reloaded = JSON.parse(JSON.stringify(S));
  assert.deepEqual(streetNeighbours(reloaded, reloaded.career.businesses[0]), once, 'and it survives the save round trip');
}

/* 3. a different street is a different block: the cast belongs to the address */
{
  const S = life(); const b = shop(S, 'Heliopolis');
  const here = streetNeighbours(S, b).map(n => n.name);
  const b2 = shop(life(), 'Maadi');
  const there = streetNeighbours(life(), b2).map(n => n.name);
  assert.notDeepEqual(here, there, 'a shop in another district does not stand on the same street');
}

/* 4. a shop with no street to stand on has no block, and says nothing rather than inventing one */
{
  const S = life();
  const r = createBusiness(S, 'cafe', 'Home Fixture', { runBy: 'self', mode: 'full_time' });
  assert.ok(r.ok, r.msg);
  const b = S.career.businesses[0];
  b.premises = { kind: 'home' };
  assert.deepEqual(streetNeighbours(S, b), [], 'a shop run from home has no block');
}

/* 5. NO ECONOMICS: reading the block does not move the month, and the month does not read the block */
{
  /* two copies of the same save, one that has read the block and one that has not: a settle consumes the shelf it sold, so
     settling the same state twice measures the second month, not the read. */
  const S = life(); shop(S);
  const withBlock = JSON.parse(JSON.stringify(S));
  const without = JSON.parse(JSON.stringify(S));
  streetNeighbours(withBlock, withBlock.career.businesses[0]);
  const before = computeBusinessMonthFull(without, without.career.businesses[0], { varianceOff: true });
  const after = computeBusinessMonthFull(withBlock, withBlock.career.businesses[0], { varianceOff: true });
  assert.deepEqual(
    { revenue: Math.round(after.revenue), costs: Math.round(after.costs), net: Math.round(after.net), limit: after.chain && after.chain.limit },
    { revenue: Math.round(before.revenue), costs: Math.round(before.costs), net: Math.round(before.net), limit: before.chain && before.chain.limit },
    'the block is a cast, not a competitor: the month settles the same with it read or not',
  );
}
console.log('street-neighbours-block ok');
