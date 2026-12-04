/* era-c1 0012: SMEG rows moved off the 1960 floor to a dated first year. Before: all 14 SMEG rows sat at 1960 (FAB28 fridge buyable from 1960, a 1997 product). */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C } = await import('../src/data/megaCarsAndShop.js');
const want = { sh_379: 1997, sh_353: 2014, sh_357: 2014, sh_372: 2017 };
for (const [id, y] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.brand, 'SMEG', id);
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  if (sig) assert.equal(sig.yearFrom, y, id + '_sig follows its base');
}
console.log('smeg years ok');
