/* era-c1 0013: appliance rows (Bosch, Miele, LG, De'Longhi, George Foreman) moved off the 1960 floor to a dated first year. Before: all sat at 1960 (e.g. the i-DOS washer, from 2010, was buyable from 1960). */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C } = await import('../src/data/megaCarsAndShop.js');
const want = { sh_332: ['Bosch', 2010], sh_383: ['Bosch', 2016], sh_385: ['Miele', 2018], sh_378: ['LG', 2016], sh_364: ["De'Longhi", 2021], sh_360: ['George Foreman', 1994] };
for (const [id, [brand, y]] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.brand, brand, id);
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  if (sig) assert.equal(sig.yearFrom, y, id + '_sig follows its base');
}
console.log('appliance years ok');
