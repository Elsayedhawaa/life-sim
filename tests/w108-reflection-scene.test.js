import test from 'node:test';
import assert from 'node:assert/strict';
import { queueReflectionScene, computeLifeReflection } from '../src/systems/lifeReflection.js';

function mkS(over = {}) {
  return {
    year: 2050, month: 6, turn: 100, seq: 1,
    player: { age: 52, vitals: { happiness: 60, stress: 40 } },
    relations: { spouseIds: [], childIds: [], friendIds: ['f1', 'f2'] },
    people: {
      f1: { id: 'f1', alive: true, role: 'friend', relationLabel: 'Friend', gender: 'm', firstName: 'Karim', fullName: 'Karim Nasser',
        rel: { affection: 58, memories: [{ kind: 'visited' }, { kind: 'kept_promise' }], driftState: 'drifting', lastContactYear: 2049, lastContactMonth: 1, lastContactUnknown: false } },
      f2: { id: 'f2', alive: true, role: 'friend', relationLabel: 'Friend', gender: 'm', firstName: 'Omar', fullName: 'Omar Selim',
        rel: { affection: 52, memories: [], driftState: 'none', lastContactYear: 2047, lastContactMonth: 1, lastContactUnknown: false } }
    },
    journal: [], sceneQueue: [], activeScene: null, cooldowns: {},
    social: { energy: 10, max: 10, refilledKey: '2050-6' },
    ...over
  };
}
const chapter = { id: 'the_long_middle', name: 'The Long Middle' };

test('queues a reflection scene at a chapter transition with evidence', () => {
  const S = mkS();
  assert.equal(queueReflectionScene(S, chapter), true);
  const sc = S.activeScene || S.sceneQueue[0];
  assert.ok(sc);
  assert.match(sc.title, /Looking back/);
  assert.match(sc.text, /drifted out of touch/);
  assert.equal(sc.choices.length, 3); // reconnect + reflect + forward
  assert.match(sc.choices[0].label, /2\)/);
});

test('under 40 or no records → no scene', () => {
  const young = mkS({ player: { age: 30, vitals: { happiness: 60, stress: 40 } } });
  assert.equal(queueReflectionScene(young, chapter), false);
  const empty = mkS({ people: {}, relations: { spouseIds: [], childIds: [], friendIds: [] } });
  assert.equal(queueReflectionScene(empty, chapter), false);
});

test('one per chapter, distinct titles per chapter (D3-safe)', () => {
  const S = mkS({ activeScene: { key: 'other', title: 'Other' } }); // keep queued scenes in the queue
  assert.equal(queueReflectionScene(S, chapter), true);
  assert.equal(queueReflectionScene(S, chapter), false); // same chapter blocked
  const later = { id: 'the_slow_down', name: 'The Slow Down' };
  assert.equal(queueReflectionScene(S, later), true); // next chapter allowed
  assert.notEqual(S.sceneQueue[0].title, S.sceneQueue[1].title);
});

test('reconnect choice reaches out to drifted friends and records a resolution', () => {
  const S = mkS();
  queueReflectionScene(S, chapter);
  (S.activeScene || S.sceneQueue[0]).choices[0].effect(S);
  for (const id of ['f1', 'f2']) {
    assert.equal(S.people[id].rel.driftState, 'none');
    assert.equal(S.people[id].rel.lastContactYear, 2050);
  }
  assert.equal(S.reflections.length, 1);
  assert.equal(S.reflections[0].choice, 'reconnect');
  assert.deepEqual(S.reflections[0].threads, computeLifeReflection(mkS()).threads.map(t => t.id));
});

test('reflect choice journals, nudges vitals, records resolution', () => {
  const S = mkS();
  queueReflectionScene(S, chapter);
  (S.activeScene || S.sceneQueue[0]).choices[1].effect(S);
  assert.equal(S.player.vitals.happiness, 62);
  assert.equal(S.player.vitals.stress, 38);
  assert.equal(S.reflections[0].choice, 'reflect');
  assert.ok(S.journal.some(j => /wrote it down/.test(j.text)));
});

test('no lapsed friends → no reconnect choice', () => {
  const S = mkS({ relations: { spouseIds: [], childIds: [], friendIds: [] }, people: {
    m: { id: 'm', alive: true, role: 'mother', relationLabel: 'Mother', gender: 'f', firstName: 'Basma', fullName: 'Basma',
      rel: { affection: 80, memories: [{ kind: 'visited' }, { kind: 'visited' }] } }
  }});
  queueReflectionScene(S, chapter);
  assert.equal((S.activeScene || S.sceneQueue[0]).choices.length, 2);
});

test('trigger: noteChapterChange queues the scene (render path cannot eat the transition)', async () => {
  const { noteChapterChange } = await import('../src/systems/storyLibrary.js');
  const S = mkS();
  S._chapterId = 'building'; // the chapter behind
  const changed = noteChapterChange(S, chapter);
  assert.equal(changed, true);
  const sc = S.activeScene || S.sceneQueue[0];
  assert.ok(sc && /Looking back/.test(sc.title), 'reflection scene queued on the chapter change');
});

test('trigger: unchanged chapter queues nothing', async () => {
  const { noteChapterChange } = await import('../src/systems/storyLibrary.js');
  const S = mkS();
  S._chapterId = chapter.id;
  assert.equal(noteChapterChange(S, chapter), false);
  assert.equal(S.activeScene, null);
  assert.equal(S.sceneQueue.length, 0);
});
