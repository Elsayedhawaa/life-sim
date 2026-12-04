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
for (const id of ['sh_331', 'sh_338', 'sh_370', 'sh_382']) {
  assert.ok(E.has(id), id + ' stays on the floor');
  const s = C.find(i => i.id === id + '_sig');
  assert.ok(s && E.has(id + '_sig') && s.yearFrom === 1960, id + '_sig stays with its base');
}
console.log('bosch years ok');
