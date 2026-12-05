/* era-c1 0015 split the 1960 floor into timeless generic goods and named products still to source.
   era-c1 0053 removed the floor itself: every row the two lists held is now decided, a timeless form carries
   yearFrom 1900 with timeless: true, and a row with no sourced year carries yearFrom 3000 and fails every filter.
   So both lists are empty, and what this file guards is that they stay empty, that the timeless rows carry the
   flag rather than a list membership, and that the recorded design years are untouched. */
import assert from 'node:assert/strict';
const M = await import('../src/data/megaCarsAndShop.js');
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E, SHOP_YEAR_FROM_TIMELESS: T, SHOP_YEAR_FROM_UNSOURCED: U, SHOP_YEAR_FROM_DESIGN_YEAR: D, shopLaunchedIn } = M;
const byId = id => C.find(i => i.id === id);
assert.equal(T.size, 0, 'the timeless list is empty: a timeless row is marked on the row, not listed');
assert.equal(U.size, 0, 'the unsourced list is empty: an unsourced row carries yearFrom 3000 instead');
assert.equal(T.size + U.size, E.size, 'the two lists still add up to the floor list, which is empty');
assert.ok(C.filter(i => i.timeless === true).length > 0, 'timeless rows exist and carry the flag');
assert.ok(C.filter(i => i.timeless === true).every(i => i.yearFrom === 1900), 'a timeless row passes every year filter');
assert.equal(byId('sh_607').yearFrom, 1947, 'Home basics microwave takes the type year (1947), not the floor');
assert.equal(byId('sh_667').timeless, true, 'Home Basics bed frame is a timeless form');
assert.equal(byId('sh_407').yearFrom, 2010, 'IKEA KIVIK takes its sourced range year (2010)');
assert.equal(byId('sh_767').yearFrom, 1930, 'Hermes Kelly carries the 1930 family year the review gave it');
assert.ok(!C.some(i => i.timeless === true && /^(IKEA|Gucci|Rolex|Hermes|Cartier|Samsung|LG)$/i.test(i.brand)), 'no named maker is timeless');
assert.equal(shopLaunchedIn(byId('sh_607'), 1960), false, 'a timeless row never reads as new');
assert.deepEqual([...D].sort(), ['sh_413', 'sh_415', 'sh_451', 'sh_452']);
for (const id of D) assert.ok(!E.has(id) && byId(id).yearFrom > 1960, id + ' has a recorded design year and is off the floor');
console.log('floor split ok: timeless rows ' + C.filter(i => i.timeless === true).length + ', floor ' + E.size);
