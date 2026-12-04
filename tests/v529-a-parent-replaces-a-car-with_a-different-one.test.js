// v529: a parent's car is replaced by a different model, and not within 5 years of the last purchase.
// Before: in lira prices the same Porsche 911 "replaced her car" nine to eleven times in one life (w392).
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
const S = createNewLifeState({ seed: 9010, country: 'tur', birthYear: 1990, gender: 'm' }); ensureExtendedState(S); S.pacing = 'monthly';
const buys = []; let last = null;
for (let g = 0; g < 900 && S.player.age < 70 && !S.gameOver; g++) {
  if (S.activeScene) { try { resolveActiveSceneChoice(S, 0); } catch (e) { S.activeScene = null; } } else advanceSingleTurn(S);
  for (const e of S.journal) { if (e.id === last) break; const m = /^Your (mother|father) replaced (?:her|his) car with an? (.+?) \(/.exec(e.text || ''); if (m) buys.push({ who: m[1], model: m[2], year: S.year }); }
  if (S.journal[0]) last = S.journal[0].id;
}
assert.ok(buys.length >= 2, 'the parent does replace the car over a life: ' + buys.length);
for (const who of ['mother', 'father']) {
  const mine = buys.filter(b => b.who === who);
  for (let k = 1; k < mine.length; k++) {
    assert.notEqual(mine[k].model, mine[k - 1].model, `${who} replaced a ${mine[k].model} with itself in ${mine[k].year}`);
    assert.ok(mine[k].year - mine[k - 1].year >= 5, `${who} changed car twice within 5 years (${mine[k - 1].year}, ${mine[k].year})`);
  }
}
console.log('v529 ok', buys.length);
