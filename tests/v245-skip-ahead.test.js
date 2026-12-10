/* v2.45: Skip ahead runs real multi-month runs and stops at real decisions
   (the 'Skip ahead advances 1 month only' bug was the skip stopping at every
   news card). v223 (skip item 1): a world news card carries two choices
   ('Carry on' and 'Tighten the belt', which costs happiness), so it is a real
   decision and it stops the skip now; the player answers it, never the skip.
   Single-choice acknowledgement cards are still answered for him. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const S = createNewLifeState({ country: 'gbr', birthYear: 1965, seed: 5 });
ensureExtendedState(S);
S.age = 40; S.player.age = 40; S.people.player.age = 40;
S.year = 2010; S.currentYear = 2010; S.month = 3; S.money.cash = 100000;

/* Click 1 stops at the 2008-crisis news card: it has real choices, so the
   skip leaves it up, unanswered. */
fastForwardTurns(S, 12);
assert.ok(S.activeScene, 'a card stopped the skip');
assert.equal(S.activeScene.category, 'world', 'the stopper is the news card');
assert.equal((S.activeScene.choices || []).length, 1, 'the news card is one acknowledgement, no fake choice');
assert.ok(!S.journal.some(j => /ride it out|read the news/i.test(j.text || '')), 'the skip did not answer the news card');

/* The player answers it; only then does the month move on. */
resolveActiveSceneChoice(S, 0);
assert.ok(!S.activeScene || S.activeScene.category !== 'world', 'the player acknowledged the news card');

/* Across clicks the skip shows real multi-month runs (12-month capacity,
   not a 1-month cap). Any card that stops it - news or decision - is
   answered by the player, never by the skip. */
let total = 0, best = 0;
for (let i = 0; i < 10 && !S.gameOver; i++) {
  if (S.activeScene) resolveActiveSceneChoice(S, 0);
  const r = fastForwardTurns(S, 12);
  total += r.stepsRun; best = Math.max(best, r.stepsRun);
}
assert.ok(best >= 9, `at least one skip ran 9+ months (best ${best})`);
assert.ok(total >= 30, `10 clicks advanced 30+ months in total (got ${total})`);

console.log('v245-skip-ahead: all assertions passed');
