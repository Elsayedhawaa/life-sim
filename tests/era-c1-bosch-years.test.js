/* era-c1 0034: the Bosch Serie 8 built-in oven moves off the 1960 floor to 2014, the year Bosch announced the Serie 8 ovens.
   Before: the row sat at 1960, so a 1960 kitchen could buy a Serie 8 oven. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_ESTIMATED: E } = await import('../src/data/megaCarsAndShop.js');
const base = C.find(i => i.id === 'sh_342'), sig = C.find(i => i.id === 'sh_342_sig');
assert.equal(base.brand, 'Bosch');
assert.equal(base.name, 'Built-In Oven Serie 8');
assert.equal(base.yearFrom, 2014, 'Serie 8 ovens are announced in 2014');
assert.ok(!E.has('sh_342'), 'the oven is no longer a floor estimate');
assert.equal(sig.yearFrom, 2014, 'the twin follows its base');
assert.ok(!E.has('sh_342_sig'));
/* the four generic Bosch specs stay: no maker source dates the row itself */
/* era-c1 0053: the floor is gone, so these four generic Bosch specs are decided rows now (a type year where the
   type has one, timeless or off the shelf where it does not). The guarantee kept here: none of them sits on the 1960
   default any more, and each twin carries its base row's year. */
for (const id of ['sh_331', 'sh_338', 'sh_370', 'sh_382']) {
  const b = C.find(i => i.id === id);
  assert.notEqual(b.yearFrom, 1960, id + ' is decided, not left on the 1960 default');
  const sg = C.find(i => i.id === id + '_sig');
  if (sg) assert.equal(sg.yearFrom, b.yearFrom, id + '_sig carries its base row year');
}
console.log('bosch years ok');
