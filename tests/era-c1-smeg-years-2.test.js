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
/* era-c1 0053: the floor is gone; a SMEG row with no dated maker source is off the shelf rather than on a default.
   The guarantee kept: none of them sits on the 1960 default and each twin carries its base row's year. */
for (const id of stay) {
  const b = C.find(i => i.id === id), sg = C.find(i => i.id === id + '_sig');
  assert.notEqual(b.yearFrom, 1960, id + ' is decided, not left on the 1960 default');
  if (sg) assert.equal(sg.yearFrom, b.yearFrom, id + '_sig carries its base row year');
}
console.log('smeg years 2 ok');
