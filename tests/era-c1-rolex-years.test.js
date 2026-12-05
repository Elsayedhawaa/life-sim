/* era-c1 0035: the Submariner Date is dated 1969 from Rolex's own account of the model.
   era-c1 0053 removed the 1960 floor the four pre-1960 Rolex models used to sit on. They now carry the year their
   own family began (Oyster Perpetual 1931, Datejust 1945, Submariner 1953, Day-Date 1956), which is the rule the
   review set: a row that names a family takes the family's year, and a row that names a modern reference takes the
   reference's own year (Datejust 41 is 2016, not 1945). The guarantee kept here is that each Rolex row carries the
   year of the thing it names, and that none of them sits on the old default. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C } = await import('../src/data/megaCarsAndShop.js');
const get = id => C.find(i => i.id === id);
assert.equal(get('sh_cur_11').name, 'Submariner Date Oystersteel');
assert.equal(get('sh_cur_11').yearFrom, 1969, 'the Submariner Date was released in 1969');
const FAMILY = { sh_207: [1931, 'Oyster Perpetual'], sh_208: [1953, 'Submariner'], sh_209: [1945, 'Datejust 36'], sh_823: [1956, 'Day-Date 36mm'] };
for (const [id, [year, name]] of Object.entries(FAMILY)) {
  assert.equal(get(id).yearFrom, year, name + ' takes the year the family began');
  assert.notEqual(get(id).yearFrom, 1960, name + ' no longer sits on the 1960 default');
}
assert.equal(get('sh_cur_12').yearFrom, 2016, 'Datejust 41 is a 2016 reference, not the 1945 family year');
console.log('rolex years ok');
