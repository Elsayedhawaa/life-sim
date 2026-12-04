/* era-c1 0016: more fashion, scent and watch rows moved off the 1960 floor to a dated first year. Before: all sat at 1960 (the Ultraboost, from 2015, and the Triple S, from 2017, were on sale in 1960). */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C } = await import('../src/data/megaCarsAndShop.js');
const want = {"sh_726": ["Adidas", 2015], "sh_753": ["Balenciaga", 2017], "sh_775": ["Balenciaga", 2001], "sh_760": ["Prada", 2007], "sh_759": ["Prada", 1984], "sh_778": ["Yves Saint Laurent", 2017], "sh_781": ["Celine", 2018], "sh_774": ["Dior", 1999], "sh_791": ["Dior", 2015], "sh_790": ["Chanel", 2010], "sh_755": ["Christian Louboutin", 2004], "sh_185": ["Tissot", 1981], "sh_186": ["Tissot", 2003]};
for (const [id, [brand, y]] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.brand, brand, id);
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  if (sig) assert.equal(sig.yearFrom, y, id + '_sig follows its base');
}
console.log('fashion/watch years 2 ok');
