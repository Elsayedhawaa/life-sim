/* v809 - THE STREET RATE BESIDE THE LEASE. The size ladder prices every size at today's market except the unit he holds, which
   reads the rent his lease charges. So the one size he is actually paying for was the one size whose going rate he could not
   see, and he could not tell whether his lease was above the street or under it. Where the two differ the row names both and
   says which is his. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js');

const shop = () => {
  const S = sc.createNewLifeState({ country: 'egy', seed: 23 }); sc.ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5e8;
  const biz = be.createBusiness(S, 'cafe', 'Fixture Lease Shop', { runBy: 'self', mode: 'full_time' }).biz;
  return { S, biz };
};
const flat = h => String(h).replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');

test('a lease above the street names both, and says which is his', () => {
  const { S, biz } = shop();
  const market = Math.round(Number(biz.premises.monthlyRentLocal) || 0);
  biz.premises.monthlyRentLocal = market + 500;
  const text = flat(bs.renderBusinessWorkspace(S, biz, 'places'));
  const at = text.indexOf('Pick a size');
  assert.ok(at >= 0, 'the size ladder is on the places tab');
  const ladder = text.slice(at, at + 600);
  assert.match(ladder, /the rent you pay/, 'the row says which figure is his: ' + ladder);
  assert.match(ladder, /street asks/, 'and names the going rate beside it: ' + ladder);
});

test('a lease that matches the street prints one figure, not two the same', () => {
  const { S, biz } = shop();
  const text = flat(bs.renderBusinessWorkspace(S, biz, 'places'));
  const at = text.indexOf('Pick a size');
  const ladder = text.slice(at, at + 600);
  assert.ok(!/street asks/.test(ladder), 'one figure when there is nothing to compare: ' + ladder);
});
