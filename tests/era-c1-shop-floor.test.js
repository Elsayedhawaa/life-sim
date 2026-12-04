/* era-c1 0008: yearFrom 1960 is a floor (estimate), not a launch year. Before: in 1960 the shop pill read "575 new" and 1997 showed no marker. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_FLOOR, SHOP_YEAR_FROM_ESTIMATED, shopLaunchedIn } = await import('../src/data/megaCarsAndShop.js');
const onFloor = C.filter(i => i.yearFrom === 1960);
assert.equal(SHOP_YEAR_FROM_FLOOR, 1960);
assert.equal(SHOP_YEAR_FROM_ESTIMATED.size, onFloor.length, 'every row still on the floor is listed as an estimate');
assert.ok(onFloor.length >= 1, 'floor rows exist');
assert.equal(C.filter(i => shopLaunchedIn(i, 1960)).length, 0, 'nothing is "new" in 1960 just for sitting on the floor');
const real = C.find(i => i.yearFrom > 1960);
assert.ok(real && shopLaunchedIn(real, real.yearFrom), 'a row with a recorded year is launched in that year');
assert.ok(!shopLaunchedIn(real, real.yearFrom + 1));
console.log('shop floor ok: ' + onFloor.length + ' floor rows of ' + C.length);
