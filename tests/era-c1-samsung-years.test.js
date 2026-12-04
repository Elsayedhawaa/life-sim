/* era-c1 0036: the Samsung Bespoke French Door Fridge is dated 2019, the year Samsung introduced the Bespoke line.
   The Bespoke Microwave stays: Samsung states no year for a Bespoke microwave, and the line's 2019 start does not date it. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E } = await import('../src/data/megaCarsAndShop.js');
const get = id => C.find(i => i.id === id);
assert.equal(get('sh_375').name, 'Bespoke French Door Fridge');
assert.equal(get('sh_375').yearFrom, 2019);
assert.equal(get('sh_375_sig').yearFrom, 2019, 'the twin follows its base');
assert.ok(!E.has('sh_375') && !E.has('sh_375_sig'));
for (const id of ['sh_348', 'sh_349', 'sh_374']) {
  assert.equal(get(id).yearFrom, 1960, id + ' stays on the floor');
  assert.ok(E.has(id) && E.has(id + '_sig'), id + ' and its twin stay floor rows');
}
console.log('samsung years ok');
