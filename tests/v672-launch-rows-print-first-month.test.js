// v672: on the launch card each way of running the shop prints its figure once, with "first month" beside it, and the part-time
// row carries launchRowWords' words, not the old wage-bill ratio. The words are read from the helper, none typed here.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js'); const bm = await import('../src/systems/businessMonthly.js');
for (const type of ['cafe', 'gym']) {
  const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
  const row = be.findVentureRow(S, type); if (!row) continue;
  const card = bs.renderLaunchScreen(S, row, {});
  const ways = [...card.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0]);
  assert.ok(ways.length >= 2, type + ': rows');
  for (const w of ways) if (/<strong/.test(w)) {
    const mode = /part-time/.test(w) ? 'part_time' : 'full_time';
    assert.equal((w.match(/class="bd-first"/g) || []).length, 1, type + ': "first month" once in a priced row');
    assert.ok(w.includes(`>${bm.launchRowWords(mode).figure}</small>`), type + ': the helper\'s words');
  }
  const pt = ways.find(w => /part-time/.test(w));
  assert.ok(pt.includes(bm.launchRowWords('part_time').partTime), type + ': part-time words from the helper');
  assert.ok(!/wages \d+% of the full-time bill/.test(card), type + ': the false wage-bill ratio is gone');
}
console.log('v672 launch rows print first month - OK');
