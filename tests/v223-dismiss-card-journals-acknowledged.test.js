/* A card whose only choice is a dismiss button must journal "acknowledged", never 'you went with "<button text>"'. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, queueScene } = await import('../src/core/schema.js');
const { resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');
for (const label of ['Understood', 'Right', 'Done', 'Thanks: I will think about it', 'Understood: I need a new manager']) {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 2030; S.month = 3; S.player.age = 60;
  assert.ok(queueScene(S, { key: 'k_' + label, category: 'money', title: 'Walker Cafe Has Closed', text: 'It closed.', choices: [{ label, dismiss: true }] }, true));
  if (!S.activeScene) S.activeScene = S.sceneQueue.shift();
  resolveActiveSceneChoice(S, 0);
  const line = (S.journal || []).map(j => j.text).find(t => /Walker Cafe Has Closed/.test(t));
  assert.ok(line, 'a line was journalled for ' + label);
  assert.ok(/acknowledged/.test(line), `"${label}" journals as acknowledged: ${line}`);
  assert.ok(!/went with|you chose/.test(line), line);
}
console.log('v223 S3: dismiss cards journal as acknowledged - OK');
