/* era-c1 0036: the Samsung Bespoke French Door Fridge is dated 2019, the year Samsung introduced the Bespoke line.
   The Bespoke Microwave stays: Samsung states no year for a Bespoke microwave, and the line's 2019 start does not date it. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E } = await import('../src/data/megaCarsAndShop.js');
const get = id => C.find(i => i.id === id);
assert.equal(get('sh_375').name, 'Bespoke French Door Fridge');
assert.equal(get('sh_375').yearFrom, 2019);
assert.equal(get('sh_375_sig').yearFrom, 2019, 'the twin follows its base');
assert.ok(!E.has('sh_375') && !E.has('sh_375_sig'));
/* era-c1 0053: the floor is gone, so these three Samsung rows take their type years (grill microwave 1947, 400L
   fridge 1913) or their line year (Bespoke microwave 2021). The guarantee kept: each carries a decided year, none
   sits on the 1960 default, and each twin carries its base row's year. */
for (const [id, year] of [['sh_348', 1947], ['sh_349', 2021], ['sh_374', 1913]]) {
  assert.equal(get(id).yearFrom, year, id + ' carries its decided year');
  assert.notEqual(get(id).yearFrom, 1960, id + ' no longer sits on the 1960 default');
  const sg = C.find(x => x.id === id + '_sig');
  if (sg) assert.equal(sg.yearFrom, year, id + '_sig carries its base row year');
}
console.log('samsung years ok');
