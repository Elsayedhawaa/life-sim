import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderYearReviewHtml } from '../src/ui/views.js';
import { DEAD_LIFE_ALLOWED_ACTIONS } from '../src/core/deadLifeGuard.js';

/* W357 — the year-review card after a Skip-ahead run can queue one card per
   ended year. The card must offer one clear way out of the whole queue. */
const mk = () => {
  const s = createNewLifeState({ seed: 12, country: 'egy', birthYear: 1995, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.player.age = 35;
  return s;
};

// 1) several reviews waiting -> a "Skip the rest" control with the real count
{
  const s = mk();
  const html = renderYearReviewHtml(s, 2028, 1, 23);
  assert.ok(html.includes('data-action="skip-all-year-reviews"'), 'skip-all control present');
  assert.ok(html.includes('Skip the rest — 22 more years'), 'names how many remain');
  assert.ok(html.includes('data-action="close-year-review"'), 'one-year step stays');
}

// 2) one review left -> no skip control, just the single obvious button
{
  const s = mk();
  const html = renderYearReviewHtml(s, 2029, 3, 3);
  assert.ok(!html.includes('skip-all-year-reviews'), 'no skip control on the last card');
  assert.ok(html.includes('Continue into 2030'), 'primary stays');
}

// 3) exactly two waiting: singular wording on the first card
{
  const s = mk();
  const html = renderYearReviewHtml(s, 2029, 1, 2);
  assert.ok(html.includes('Skip the rest — 1 more year'), 'singular');
}

// 4) a finished life may still clear its review queue (reading/navigation action)
{
  assert.ok(DEAD_LIFE_ALLOWED_ACTIONS.has('skip-all-year-reviews'), 'allowed on a finished life');
  assert.ok(DEAD_LIFE_ALLOWED_ACTIONS.has('close-year-review'), 'the step action too');
}

console.log('w357 year-review skip: 4 cases pass');
