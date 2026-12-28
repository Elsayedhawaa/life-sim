// v382: no dev voice in player text. Plays 10 headless lives (10 countries, to age 60)
// and scans every scene title/text/choice and every journal line.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
const BAD = /GAME DESIGN|game anchor|\bmodell?ed\b|\bthe game\b|\bgame (call|rule|policy|budget|pathway|route|care|split)\b|simplified|\bnot simulated\b|first noticed|unsourced|prototype/i;
const found = new Map();
const scan = (t, where) => { if (typeof t === 'string' && BAD.test(t)) found.set(t.slice(0, 160), where); };
['egy','usa','gbr','deu','ind','bra','jpn','fra','can','aus'].forEach((c, i) => {
  const S = createNewLifeState({ seed: 7000 + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'monthly';
  /* Drive to age 60, not an iteration cap: scenes eat iterations
     without advancing the month (GBR stopped at 26 under g < 900).
     Rotate every choice so a many-choice card cannot cycle. */
  for (let g = 0; S.player.age < 60 && !S.gameOver; g++) {
    if (g > 20000) throw new Error(`${c} harness stuck at age ${S.player.age}`);
    if (S.activeScene) {
      const sc = S.activeScene;
      scan(sc.title, 'title'); scan(sc.text || sc.body || sc.description, 'text');
      (sc.choices || []).forEach(ch => { scan(ch.label, 'choice'); scan(ch.text, 'choice'); scan(ch.description, 'choice'); });
      resolveActiveSceneChoice(S, g % (sc.choices?.length || 1));
    } else advanceSingleTurn(S);
  }
  if (!S.gameOver && S.player.age < 60) throw new Error(`${c} harness stopped at age ${S.player.age}, target 60`);
  (S.journal || []).forEach(j => scan(j.text || j.msg || j.line || (typeof j === 'string' ? j : ''), 'journal'));
});
assert.equal(found.size, 0, 'dev voice in player text:\n' + [...found].map(([t, w]) => `[${w}] ${t}`).join('\n'));
console.log('w382 ok');
