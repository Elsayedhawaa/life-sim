/* era-c1 0031: two IKEA rows move off the 1960 floor to a dated first year (STOCKHOLM Wool Rug 2006, TERTIAL Table Lamp 1998) and fifteen stay on it. Before: every IKEA row sat at 1960. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E } = await import('../src/data/megaCarsAndShop.js');
const want = { sh_444: 2006, sh_449: 1998 };
for (const [id, y] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.brand, 'IKEA', id);
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  if (sig) assert.equal(sig.yearFrom, y, id + '_sig follows its base');
  assert.ok(!E.has(id) && !E.has(id + '_sig'), id + ' is no longer a floor estimate');
}
const stay = ['sh_407', 'sh_408', 'sh_416', 'sh_417', 'sh_422', 'sh_423', 'sh_428', 'sh_432', 'sh_436'];
/* era-c1 0053: the floor is gone, so a row with no dated maker source is off the shelf (yearFrom 3000) rather
   than sitting on a default. The guarantee kept here: none of these rows sits on the 1960 default, and each twin
   carries its base row's year. */
for (const id of stay) {
  const b = C.find(i => i.id === id);
  assert.notEqual(b.yearFrom, 1960, id + ' is decided, not left on the 1960 default');
  const sig = C.find(i => i.id === id + '_sig');
  if (sig) assert.equal(sig.yearFrom, b.yearFrom, id + '_sig carries its base row year');
}
console.log('ikea years ok');
