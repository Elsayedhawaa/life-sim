/* v810 - A UNIT IS MEASURED IN SQUARE METRES, WRITTEN THE WAY THE REST OF THE GAME WRITES IT. The size ladder printed "45 M2",
   "90 M2", "180 M2" while the job rows and the plan view both print m². Three rows on the one card a player reads before he
   signs a lease, in the one unit every other screen spells correctly. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js');

test('the size rows say square metres, and never the flat two', () => {
  const S = sc.createNewLifeState({ country: 'egy', seed: 23 }); sc.ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5e8;
  const biz = be.createBusiness(S, 'cafe', 'Fixture Size Shop', { runBy: 'self', mode: 'full_time' }).biz;
  const text = String(bs.renderBusinessWorkspace(S, biz, 'places')).replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');
  const at = text.indexOf('Pick a size');
  assert.ok(at >= 0, 'the size ladder is on the places tab');
  const ladder = text.slice(at, at + 600);
  assert.ok(ladder.includes('m²'), 'the sizes are in square metres: ' + ladder);
  assert.ok(!/\d\s*m2\b/.test(ladder), 'and never the flat two: ' + ladder);
});
