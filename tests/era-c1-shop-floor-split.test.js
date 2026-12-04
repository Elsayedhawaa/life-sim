/* era-c1 0015: the 1960 floor is split into timeless generic goods and named products still to source. Before: one list, SHOP_YEAR_FROM_ESTIMATED, mixed both, so "no year exists" read the same as "year not found yet". */
import assert from 'node:assert/strict';
const M = await import('../src/data/megaCarsAndShop.js');
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E, SHOP_YEAR_FROM_TIMELESS: T, SHOP_YEAR_FROM_UNSOURCED: U, SHOP_YEAR_FROM_DESIGN_YEAR: D, shopLaunchedIn } = M;
const byId = id => C.find(i => i.id === id);
assert.ok(T.size > 0 && U.size > 0, 'both lists are non-empty');
assert.equal(T.size + U.size, E.size, 'the two lists add up to every floor row');
assert.ok([...T].every(id => !U.has(id)), 'no row is in both');
assert.ok([...T, ...U].every(id => E.has(id) && byId(id).yearFrom === 1960), 'both lists hold only rows still on the floor');
assert.ok(T.has('sh_607'), 'Home basics microwave is timeless');
assert.ok(T.has('sh_667'), 'Home Basics bed frame is timeless');
assert.ok(U.has('sh_407'), 'IKEA KIVIK is a named product still to source');
assert.ok(U.has('sh_767'), 'Hermes Kelly (1956) is named, so not timeless');
assert.ok(![...T].some(id => /^(IKEA|Gucci|Rolex|Hermes|Cartier|Samsung|LG)$/i.test(byId(id).brand)), 'no named maker is in the timeless list');
assert.equal(shopLaunchedIn(byId('sh_607'), 1960), false, 'neither list makes a row "new" in 1960');
assert.deepEqual([...D].sort(), ['sh_413', 'sh_415', 'sh_451', 'sh_452']);
for (const id of D) assert.ok(!E.has(id) && byId(id).yearFrom > 1960, id + ' has a recorded design year and is off the floor');
console.log('floor split ok: timeless ' + T.size + ', unsourced ' + U.size + ', floor ' + E.size);
