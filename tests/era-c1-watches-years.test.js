/* era-c1 0009: watch rows moved off the 1960 floor to a dated first year. Before: all sat at 1960 (e.g. Casio F-91W buyable from 1960, a 1989 watch). */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C } = await import('../src/data/megaCarsAndShop.js');
const want = { sh_176: 1989, sh_177: 1988, sh_178: 1987, sh_206: 1993, sh_210: 1963, sh_215: 1972, sh_216: 1996 };
for (const [id, y] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  if (sig) assert.equal(sig.yearFrom, y, id + '_sig follows its base');
}
console.log('watch years ok');
