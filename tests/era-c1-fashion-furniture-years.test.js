/* era-c1 0014: fashion, coin, jewellery and furniture rows moved off the 1960 floor to a dated first year. Before: all sat at 1960 (the Air Jordan 1, from 1985, and the Krugerrand, from 1967, were on sale in 1960). */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C } = await import('../src/data/megaCarsAndShop.js');
const want = {"sh_720": ["Nike", 1982], "sh_724": ["Nike", 1985], "sh_729": ["New Balance", 1988], "sh_766": ["Hermes", 1984], "sh_762": ["Louis Vuitton", 2007], "sh_772": ["Chanel", 2011], "sh_773": ["Dior", 1995], "sh_794": ["Creed", 2010], "sh_806": ["South African", 1967], "sh_807": ["Canadian", 1979], "sh_808": ["American", 1986], "sh_809": ["Austrian Mint", 1989], "sh_816": ["Cartier", 1969], "sh_821": ["Cartier", 1971], "sh_820": ["Van Cleef & Arpels", 1968], "sh_413": ["Roche Bobois", 1971], "sh_415": ["B&B Italia", 1970], "sh_438": ["Herman Miller", 2008], "sh_439": ["Steelcase", 2013], "sh_451": ["Flos", 1962], "sh_452": ["Artemide", 1987]};
for (const [id, [brand, y]] of Object.entries(want)) {
  const base = C.find(i => i.id === id), sig = C.find(i => i.id === id + '_sig');
  assert.equal(base.brand, brand, id);
  assert.equal(base.yearFrom, y, id + ' ' + base.name);
  if (sig) assert.equal(sig.yearFrom, y, id + '_sig follows its base');
}
console.log('fashion/furniture years ok');
