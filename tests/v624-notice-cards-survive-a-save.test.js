// v624 - A NOTICE CARD SURVIVES A SAVE, AND NOTHING ON THE STATE IS A FUNCTION.
// Acknowledge-only cards used to carry `effect: () => {}`. JSON.stringify drops functions silently, so the save kept the
// card and lost the way to answer it, and the loader's v599 net then closed it with "A saved decision no longer matched
// your current life and was set aside" - blaming the player's life for our dropped function. The cards now mark
// themselves `dismiss: true`: nothing unserialisable reaches the state, the card comes back playable, and answering it
// writes the acknowledgement the fallback journaller already writes.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { resolveActiveSceneChoice } from '../src/core/gameLoop.js';

const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
S.year = 2026; S.month = 3; S.player.age = 30;
S.activeScene = {
  key: 'biz_store_moved_test', category: 'business', title: 'Waterfall moved',
  text: 'The shop trades from its new unit.', choices: [{ label: 'Right', dismiss: true }]
};
/* THE SAVE. A real save is JSON, and a function does not survive it. */
const saved = JSON.parse(JSON.stringify(S));
const restored = saved.activeScene;
assert.ok(restored, 'the card is still in the save');
assert.equal(restored.choices.length, 1, 'with its choice');
assert.equal(typeof restored.choices[0].effect, 'undefined', 'and no function was ever on it to lose');
assert.equal(restored.choices[0].dismiss, true, 'the choice marks itself as a notice');
/* the loader keeps a card whose choices can be answered: effect, exit or dismiss */
assert.ok(restored.choices.some(c => typeof c.effect === 'function' || c.exit || c.dismiss), 'the card passes the loader playable check');
/* AND IT ANSWERS. */
const out = resolveActiveSceneChoice(saved, 0);
assert.equal(out.ok, true, 'the restored card answers');
assert.equal(saved.activeScene, null, 'and closes');
assert.ok(!(saved.journal || []).some(j => /older save|no longer matched your current life/i.test(String(j.text || ''))), 'without telling the player their life moved on');
assert.ok((saved.journal || []).some(j => /Waterfall moved[^]*acknowledged/.test(String(j.text || ''))), 'and the choice the player made is journalled against the card, not a fault message');
/* THE NET STAYS: a choice whose effect really was lost still closes, and says so as an older save. */
{
  const T = createNewLifeState({ country: 'usa', seed: 8 }); ensureExtendedState(T);
  T.activeScene = { key: 'lost_effect_test', title: 'A card from an old save', choices: [{ label: 'Right' }] };
  const r = resolveActiveSceneChoice(T, 0);
  assert.equal(r.ok, true);
  assert.equal(r.noticeOnly, true, 'the lost-effect net still closes it as a notice');
  assert.equal(T.activeScene, null);
}
/* THE SOURCE GUARD: no scene builder puts a no-op closure on a choice again. */
{
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.js')) files.push(p);
    }
  };
  walk('src');
  const offenders = files.filter(f => /choices:\s*\[[^\]]*effect:\s*\(\)\s*=>\s*\{\}/.test(readFileSync(f, 'utf8'))
    || /choices\.push\(\{[^}]*effect:\s*\(\)\s*=>\s*\{\}/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(offenders, [], 'no source file queues a choice whose effect is a no-op closure');
}
console.log('notice cards survive a save, answer, and no no-op closure is left in the source');
