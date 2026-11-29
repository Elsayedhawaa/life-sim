import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLifeReflection } from '../src/systems/lifeReflection.js';

function mkS(over = {}) {
  return {
    year: 2050, month: 6, turn: 100,
    player: { age: 52 },
    relations: { spouseIds: [], childIds: [] },
    people: {},
    ...over
  };
}
function person(id, over = {}) {
  return { id, alive: true, role: 'friend', rel: { affection: 50, memories: [], driftState: 'none', lastContactYear: 2050, lastContactMonth: 6 }, ...over };
}

test('no records → no threads, card hidden', () => {
  const r = computeLifeReflection(mkS());
  assert.equal(r.hasRecords, false);
  assert.equal(r.threads.length, 0);
});

test('deed memories count as showed-up and let-down evidence', () => {
  const mems = k => [{ kind: k }, { kind: k }];
  const S = mkS({ people: {
    a: person('a', { rel: { affection: 80, memories: [...mems('helped_money'), ...mems('visited')] } }),
    b: person('b', { rel: { affection: 40, memories: [...mems('refused_help'), ...mems('neglected')] } })
  }});
  const ids = computeLifeReflection(S).threads.map(t => t.id);
  assert.ok(ids.includes('showed_up'));
  assert.ok(ids.includes('let_down'));
  assert.ok(ids.includes('bonds')); // a is a close bond
});

test('lapsed relationships: friends only, drift or 24+ months no contact', () => {
  const S = mkS({ relations: { spouseIds: [], childIds: [], friendIds: ['a', 'b'] }, people: {
    a: person('a', { rel: { affection: 55, memories: [], driftState: 'drifting', lastContactYear: 2049, lastContactMonth: 1 } }),
    b: person('b', { rel: { affection: 55, memories: [], driftState: 'none', lastContactYear: 2047, lastContactMonth: 1 } }),
    // family member with ancient contact record: NOT counted (family has its own ties)
    c: person('c', { role: 'father', rel: { affection: 80, memories: [], driftState: 'none', lastContactYear: 2000, lastContactMonth: 1 } })
  }});
  const t = computeLifeReflection(S).threads.find(t => t.id === 'lapsed');
  assert.ok(t, 'lapsed thread present');
  assert.match(t.title, /2 relationships/);
});

test('single at 40+: chosen solitude when close bonds exist, never failure wording', () => {
  const S = mkS({ people: {
    a: person('a', { rel: { affection: 85, memories: [] } }),
    b: person('b', { rel: { affection: 75, memories: [] } })
  }});
  const r = computeLifeReflection(S);
  const s = r.threads.find(t => t.id === 'solitude');
  assert.ok(s, 'solitude thread');
  assert.match(s.title, /not unloved/);
  assert.ok(!r.threads.some(t => /fail/i.test(t.title + t.detail)));
});

test('single at 40+ with narrowing circle → isolation thread, not judgement', () => {
  const S = mkS({ relations: { spouseIds: [], childIds: [], friendIds: ['a', 'b'] }, people: {
    a: person('a', { rel: { affection: 30, memories: [{ kind: 'neglected' }, { kind: 'neglected' }], driftState: 'drifting', lastContactYear: 2048, lastContactMonth: 1 } }),
    b: person('b', { rel: { affection: 30, memories: [], driftState: 'none', lastContactYear: 2047, lastContactMonth: 1 } })
  }});
  const ids = computeLifeReflection(S).threads.map(t => t.id);
  assert.ok(ids.includes('isolation'));
  assert.ok(!ids.includes('solitude'));
});

test('bereavement recorded from dead close people', () => {
  const S = mkS({ people: {
    a: person('a', { alive: false, role: 'father', rel: { affection: 80, memories: [] } })
  }});
  const t = computeLifeReflection(S).threads.find(t => t.id === 'lost');
  assert.ok(t, 'lost thread');
  assert.match(t.title, /lost someone close/);
});

test('under 40 single player gets no solitude/isolation thread', () => {
  const S = mkS({ player: { age: 30 }, people: {
    a: person('a', { rel: { affection: 85, memories: [] } }),
    b: person('b', { rel: { affection: 75, memories: [] } })
  }});
  const ids = computeLifeReflection(S).threads.map(t => t.id);
  assert.ok(!ids.includes('solitude') && !ids.includes('isolation'));
});
