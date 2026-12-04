/* era-c1 0035: the Submariner Date is dated 1969 from Rolex's own account of the model. The four Rolex models that
   predate the 1960 floor (Oyster Perpetual 1931, Datejust 1945, Submariner 1953, Day-Date 1956) stay on it, as the rule says. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E } = await import('../src/data/megaCarsAndShop.js');
const get = id => C.find(i => i.id === id);
assert.equal(get('sh_cur_11').name, 'Submariner Date Oystersteel');
assert.equal(get('sh_cur_11').yearFrom, 1969, 'the Submariner Date was released in 1969');
assert.ok(!E.has('sh_cur_11'));
/* the pre-1960 models keep the floor */
for (const id of ['sh_207', 'sh_208', 'sh_209', 'sh_823']) {
  assert.equal(get(id).yearFrom, 1960, id + ' predates the floor and keeps it');
  assert.ok(E.has(id), id + ' stays a floor row');
}
/* Datejust 41 has no maker-stated year, so it stays too */
assert.equal(get('sh_cur_12').yearFrom, 1960);
assert.ok(E.has('sh_cur_12'));
console.log('rolex years ok');
