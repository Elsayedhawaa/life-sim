// v385/387: force a dismissal and read what the player sees (journal + scene text).
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { dismissForCause } from '../src/systems/careerActions.js';
const BAD = /GAME DESIGN|\bgame (relief|effects|rent|model|rule|route)\b|\bmodell?ed\b|this game|Game /;
let tested = 0;
for (const [i, c] of ['egy', 'usa', 'gbr', 'deu'].entries()) {
  const S = createNewLifeState({ seed: 8100 + i, country: c, birthYear: 1990, gender: 'm' }); ensureExtendedState(S); S.pacing = 'monthly';
  for (let g = 0; g < 900 && !(S.career.job && S.player.age >= 24) && !S.gameOver; g++) { if (S.activeScene) resolveActiveSceneChoice(S, 0); else advanceSingleTurn(S); }
  if (!S.career.job) continue;
  const seen = new Set(S.journal); dismissForCause(S); tested++;
  const lines = S.journal.filter(e => !seen.has(e)).map(e => String(e.text || e.msg || e.line || ''));
  assert.ok(lines.some(l => /Dismissed from/.test(l)), `${c}: dismissal line written`);
  for (const l of lines) assert.ok(!BAD.test(l), `${c}: ${l}`);
}
assert.ok(tested >= 2, 'at least two staged dismissals ran');
console.log('w387 ok', tested);
