/* era-c1 0008: yearFrom 1960 was a floor (estimate), not a launch year, so a 1960 kitchen could buy anything.
   era-c1 0053 removed the floor: the review decided every row that sat on it (a sourced year, a timeless form, or
   off the shelf), so no row may sit on the 1960 default any more. What this file guards now is that the floor stays
   empty and that a row with its own recorded year still reads as launched in that year. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_FLOOR, SHOP_YEAR_FROM_ESTIMATED, shopLaunchedIn } = await import('../src/data/megaCarsAndShop.js');
const onFloor = C.filter(i => i.yearFrom === 1960);
assert.equal(SHOP_YEAR_FROM_FLOOR, 1960, 'the old floor constant stays, because the data still names it');
assert.equal(onFloor.length, 0, 'no row sits on the 1960 default any more (era-c1 0053)');
assert.equal(SHOP_YEAR_FROM_ESTIMATED.size, onFloor.length, 'the floor list matches the rows on the floor, which is none');
assert.equal(C.filter(i => shopLaunchedIn(i, 1960)).length, 0, 'nothing is "new" in 1960');
const real = C.find(i => !i.timeless && i.yearFrom > 1960 && i.yearFrom < 9999);
assert.ok(real && shopLaunchedIn(real, real.yearFrom), 'a row with a recorded year is launched in that year');
assert.ok(!shopLaunchedIn(real, real.yearFrom + 1));
console.log('shop floor ok: ' + onFloor.length + ' floor rows of ' + C.length);
