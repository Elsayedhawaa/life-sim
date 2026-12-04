import assert from 'node:assert/strict';
/* v526 - THE PART-TIME ROW SAYS WHAT THE PART-TIME CUT IS. A row that goes from +55,591 to -9,066 has to explain itself on the card:
   the label now carries the sales share, read from BUSINESS_PART_TIME_REV_MULT, not typed. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js');
const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
const card = bs.renderLaunchScreen(S, be.findVentureRow(S, 'cafe'), { bizLaunchDistrict_cafe: 'Heliopolis' });
const rows = [...card.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
assert.match(rows[1], new RegExp(`part-time · ${be.BUSINESS_PART_TIME_HOURS} h/week · ${Math.round(be.BUSINESS_PART_TIME_REV_MULT * 100)}% of the sales`));
assert.ok(!/of the sales/.test(rows[0]) && !/of the sales/.test(rows[2]), 'only the part-time row carries the cut');
console.log('v526 ok');
