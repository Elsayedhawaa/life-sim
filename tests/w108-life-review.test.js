import test from 'node:test';
import assert from 'node:assert/strict';
import { queueReflectionScene, computeLifeReflection } from '../src/systems/lifeReflection.js';

function mkS(over = {}) {
  return {
    year: 2060, month: 6, turn: 100, seq: 1,
    player: { age: 66, vitals: { happiness: 60, stress: 40 } },
    relations: { spouseIds: [], childIds: [], friendIds: ['f1'] },
    people: {
      f1: { id: 'f1', alive: true, role: 'friend', relationLabel: 'Friend', gender: 'm', firstName: 'Karim', fullName: 'Karim Nasser',
        rel: { affection: 58, memories: [{ kind: 'visited' }, { kind: 'kept_promise' }], driftState: 'drifting', lastContactYear: 2058, lastContactMonth: 1, lastContactUnknown: false } }
    },
    eventHistory: [], reflections: [],
    journal: [], sceneQueue: [], activeScene: null, cooldowns: {},
    social: { energy: 10, max: 10, refilledKey: '2060-6' },
    ...over
  };
}
const twilight = { id: 'twilight', name: 'The Twilight Years' };

test('twilight chapter gets the once-per-life life review, quoting recorded resolutions', () => {
  const S = mkS({ reflections: [
    { year: 2050, month: 3, chapterId: 'long_middle', chapterName: 'The Long Middle', choice: 'reflect', threads: ['showed_up'] },
    { year: 2055, month: 1, chapterId: 'long_middle', chapterName: 'The Long Middle', choice: 'reconnect', threads: ['lapsed'] }
  ]});
  assert.equal(queueReflectionScene(S, twilight), true);
  const sc = S.activeScene || S.sceneQueue[0];
  assert.equal(sc.baseId, 'life_review');
  assert.match(sc.title, /A Life, Looked Back On/);
  assert.match(sc.text, /at 2050, you wrote down what those years taught you/);
  assert.match(sc.text, /at 2055, you called the friends who drifted/);
  assert.match(sc.text, /Karim/);
  // once per life
  S.activeScene = null;
  assert.equal(queueReflectionScene(S, twilight), false);
});

test('non-twilight chapters keep the ordinary reflection scene', () => {
  const S = mkS({ player: { age: 52, vitals: { happiness: 60, stress: 40 } } });
  queueReflectionScene(S, { id: 'long_middle', name: 'The Long Middle' });
  const sc = S.activeScene || S.sceneQueue[0];
  assert.match(sc.title, /Looking back/);
  assert.notEqual(sc.baseId, 'life_review');
});

test('legacy choice journals and records a legacy resolution', () => {
  const S = mkS();
  queueReflectionScene(S, twilight);
  const sc = S.activeScene || S.sceneQueue[0];
  sc.choices[1].effect(S);
  assert.equal(S.reflections[0].choice, 'legacy');
  assert.equal(S.reflections[0].chapterName, 'The Twilight Years');
  assert.ok(S.journal.some(j => /what the record of your life taught you/.test(j.text)));
});

test('missed-opportunities thread counts recorded declines, never invents counterfactuals', () => {
  const S = mkS({ eventHistory: [
    { eventId: 'e1', choiceLabel: 'Say no — you have your own bills' },
    { eventId: 'e2', choiceLabel: 'Decline the offer' },
    { eventId: 'e3', choiceLabel: 'Take the job' },
    { eventId: 'e4', choiceLabel: 'Walk away' }
  ]});
  const t = computeLifeReflection(S).threads.find(t => t.id === 'missed');
  assert.ok(t);
  assert.match(t.title, /3 recorded times/);
  assert.match(t.detail, /not what they would have become/);
});

test('under 3 declines → no missed thread', () => {
  const S = mkS({ eventHistory: [{ eventId: 'e1', choiceLabel: 'Say no' }] });
  assert.ok(!computeLifeReflection(S).threads.some(t => t.id === 'missed'));
});
