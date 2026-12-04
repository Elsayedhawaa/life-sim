/* era-c1 0030: two more SMEG rows move off the 1960 floor to a dated first year (4-Slice Retro Toaster 2014, Bean to Cup Machine 2021) and eight stay on it. Before: both sat at 1960. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E } = await import('../src/data/megaCarsAndShop.js');
const want = { sh_358: 2014, sh_369: 2021 };
for (const [id, y] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.brand, 'SMEG', id);
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  assert.equal(sig.yearFrom, y, id + '_sig follows its base');
  assert.ok(!E.has(id) && !E.has(id + '_sig'), id + ' is no longer a floor estimate');
}
const stay = ['sh_343', 'sh_344', 'sh_350', 'sh_354', 'sh_368', 'sh_371', 'sh_380', 'sh_386'];
for (const id of stay) assert.ok(E.has(id) && E.has(id + '_sig'), id + ' stays on the floor: no dated maker source reached');
console.log('smeg years 2 ok');
