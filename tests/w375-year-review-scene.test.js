// v375: a scene in the year-crossing month no longer swallows that year's review.
// The queue lives in main.js's advance handler, which is DOM-bound, so these are
// source pins on the two conditions that matter, plus the render rule that keeps
// the card off a waiting scene. The live behaviour was checked at 390px: DEC 2042
// to JAN 2043 crossed with a scene waiting, the card appeared once the scene was
// answered, and a second crossing produced "1 of 2" with "Skip the rest".
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

// 1. The queue must not be gated on the scene pause.
assert.ok(
  !/S\.year > yearBefore && !res\.pausedForScene/.test(main),
  'the year is queued even when the crossing advance opened a scene'
);
/* Opening pass: a childhood step IS the year, and its Gazette already reports
   it, so the review card is queued for adult (monthly) crossings only. The
   condition is still the calendar and a living player, plus "not a yearly
   step" — nothing about scenes. */
assert.ok(
  /if \(S\.year > yearBefore && !S\.gameOver && !yearlyStep\) \{/.test(main),
  'the crossing condition is the calendar, a living player and an adult step'
);
assert.ok(/const yearlyStep = S\.pacing === 'yearly';/.test(main), 'the yearly step is read before the turn runs');

// 2. The card still never covers a waiting scene: it renders only with no scene.
assert.ok(
  /\(uiState\.yearReview\.length && !S\.activeScene\) \? renderYearReviewHtml/.test(main),
  'the review card waits for the scene to be answered'
);

// 3. Nothing re-queues a lost year later, so the queue above has to be the one
//    place that decides — guard against a second, divergent push.
const pushes = main.match(/yearReview\.push\(/g) || [];
assert.equal(pushes.length, 1, 'exactly one place queues an ended year');

console.log('w375 ok');
