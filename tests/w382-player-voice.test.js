// v382: no dev voice in player text. Plays 10 headless lives (10 countries, to age 60)
// and scans every scene title/text/choice and every journal line.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
/* "(modelled)" is not dev voice: it is the game's deliberate honesty
   label telling the player a number is modelled, not observed
   (ruling 2026-12-28; modelled-fee-labels asserts the label). Every
   other dev-voice term below still fails this scan. */
const BAD = /GAME DESIGN|game anchor|\bthe game\b|\bgame (call|rule|policy|budget|pathway|route|care|split)\b|simplified|\bnot simulated\b|first noticed|unsourced|prototype/i;
/* Deterministic scene choice, seeded by the scene itself: a hash of
   the life seed, the scene identity and how many times THIS scene
   has been answered in this life. Neither the iteration counter nor
   the total scene count enters it, so adding unrelated scenes cannot
   shift the choice made on a later scene the way i % 3 did; a scene
   that repeats, or whose first answer is unavailable, still rotates
   through its choices via its own count, so a many-choice card
   cannot cycle on one answer forever. */
const sceneChoice = (seen, S) => {
  const sc = S.activeScene, n = sc.choices?.length || 1;
  const id = `${sc.baseId || sc.key || sc.title || 'scene'}|${sc.speakerId || ''}`;
  const k = seen.get(id) || 0; seen.set(id, k + 1);
  let h = 2166136261;
  for (const ch of `${S.seed}|${id}|${k}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0) % n;
};
const found = new Map();
const scan = (t, where) => { if (typeof t === 'string' && BAD.test(t)) found.set(t.slice(0, 160), where); };
['egy','usa','gbr','deu','ind','bra','jpn','fra','can','aus'].forEach((c, i) => {
  const S = createNewLifeState({ seed: 7000 + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'monthly';
  const seenScenes = new Map();
  /* Drive to age 60, not an iteration cap: scenes eat iterations
     without advancing the month (GBR stopped at 26 under g < 900).
     Choice is scene-seeded (sceneChoice), not the iteration counter. */
  for (let g = 0; S.player.age < 60 && !S.gameOver; g++) {
    if (g > 20000) throw new Error(`${c} harness stuck at age ${S.player.age}`);
    if (S.activeScene) {
      const sc = S.activeScene;
      scan(sc.title, 'title'); scan(sc.text || sc.body || sc.description, 'text');
      (sc.choices || []).forEach(ch => { scan(ch.label, 'choice'); scan(ch.text, 'choice'); scan(ch.description, 'choice'); });
      resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
    } else advanceSingleTurn(S);
  }
  if (!S.gameOver && S.player.age < 60) throw new Error(`${c} harness stopped at age ${S.player.age}, target 60`);
  (S.journal || []).forEach(j => scan(j.text || j.msg || j.line || (typeof j === 'string' ? j : ''), 'journal'));
});
assert.equal(found.size, 0, 'dev voice in player text:\n' + [...found].map(([t, w]) => `[${w}] ${t}`).join('\n'));
console.log('w382 ok');
