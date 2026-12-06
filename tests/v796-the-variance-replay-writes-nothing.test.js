/* v796 - A MEASUREMENT THAT WRITES IS NOT A MEASUREMENT. A month's variance lines are priced by replaying the same month with
   one cause switched off. That replay used to run on the life's own state and put the journal and the sequence back afterwards,
   so every other field it wrote stayed. It now runs on a copy of the whole life, and this test proves the property rather than
   the mechanism: a month measured with its causes priced and the same month measured with the pricing switched off leave the
   life's own records identical. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');

function fresh() {
  const S = createNewLifeState({ country: 'egy', seed: 53 }); ensureExtendedState(S);
  S.year = 1998; S.month = 9; S.player.age = 26; S.money.cash = 2e7;
  const biz = createBusiness(S, 'cafe', 'Measured Shop', { runBy: 'self', mode: 'full_time' }).biz;
  biz.staff = [
    { id: 'e1', name: 'A Chef', role: 'chef', wageLocal: 900, skill: 40, morale: 20, unhappyMonths: 2, monthlyHours: 160 },
    { id: 'e2', name: 'A Waiter', role: 'waiter', wageLocal: 600, skill: 45, morale: 22, unhappyMonths: 2, monthlyHours: 160 }
  ];
  return { S, biz };
}
const records = (S) => JSON.stringify({
  journal: (S.journal || []).map(e => String(e.text || e.msg || '')),
  sceneCounts: S.sceneCounts || {}, titleCounts: S.titleCounts || {},
  queue: (S.sceneQueue || []).map(s => s && (s.key || s.title)), seq: S.seq
});

test('pricing the causes leaves the life records exactly as they were', () => {
  const a = fresh();
  const pl = computeBusinessMonthFull(a.S, a.biz);
  const causes = (pl && pl.variance && pl.variance.causes) || [];
  assert.ok(causes.length > 0, 'the fixture month has a cause worth pricing: ' + JSON.stringify(pl && pl.variance));
  const b = fresh();
  computeBusinessMonthFull(b.S, b.biz, { varianceOff: causes.map(c => c.id) });
  assert.equal(records(a.S), records(b.S), 'the measurement wrote nothing the unmeasured month did not');
});

test('a measured month records each thing once', () => {
  const { S, biz } = fresh();
  computeBusinessMonthFull(S, biz);
  const texts = (S.journal || []).map(e => String(e.text || e.msg || ''));
  const dupes = texts.filter((t, i) => t && texts.indexOf(t) !== i);
  assert.deepEqual(dupes, [], 'no line appears twice: ' + JSON.stringify(dupes.slice(0, 3)));
});
