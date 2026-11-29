/* v2.45: Skip ahead must not stop at news/ack-only cards (user: 'Skip ahead
   advances 1 month only'); it still stops at real decisions. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const S = createNewLifeState({ country: 'gbr', birthYear: 1965, seed: 5 });
ensureExtendedState(S);
S.age = 40; S.player.age = 40; S.people.player.age = 40;
S.year = 2010; S.currentYear = 2010; S.month = 3; S.money.cash = 100000;

/* Click 1: the 2008-crisis news card used to stop this at 1 month. */
const y0 = S.year, m0 = S.month;
const r1 = fastForwardTurns(S, 12);
assert.ok(r1.stepsRun >= 2, `first skip runs past the news card (got ${r1.stepsRun})`);
assert.ok(S.activeScene, 'a real decision still stops the skip');
assert.notEqual(S.activeScene.category, 'world', 'the stopper is not a news card');
assert.ok((S.activeScene.choices || []).length >= 2, 'the stopper offers real options');

/* News cards answered by the skip pick the neutral option and journal it. */
assert.ok(S.journal.some(j => /ride it out|read the news/i.test(j.text || '')), 'news card auto-acknowledged in the journal');

/* Across clicks the skip shows real multi-month runs (12-month capacity,
   not a 1-month cap), stopping only at real decisions. */
let total = 0, best = 0, stopsAtRealDecision = 0;
for (let i = 0; i < 8 && !S.gameOver; i++) {
  if (S.activeScene) resolveActiveSceneChoice(S, 0);
  const r = fastForwardTurns(S, 12);
  total += r.stepsRun; best = Math.max(best, r.stepsRun);
  if (r.pausedForScene && S.activeScene) {
    assert.notEqual(S.activeScene.category, 'world', 'never stops at a news card');
    stopsAtRealDecision++;
  }
}
assert.ok(best >= 9, `at least one skip ran 9+ months (best ${best})`);
assert.ok(total >= 30, `8 clicks advanced 30+ months in total (got ${total})`);

console.log('v245-skip-ahead: all assertions passed');
