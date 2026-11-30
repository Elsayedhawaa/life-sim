import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderYearReviewHtml } from '../src/ui/views.js';

/* v342 reviewer fix 1: the year-review card lagged the life (card for 2024
   over a page at 2026). Ended years now queue oldest-first and the card
   labels its place in the run. */
const s = createNewLifeState({ seed: 9, country: 'egy' });
ensureExtendedState(s);
s.player.age = 35; s.year = 2026; s.month = 1;
s.journal = [
  { id: 'a', year: 2024, month: 5, category: 'milestone', text: 'You climbed Mount Sinai at dawn.' },
  { id: 'b', year: 2025, month: 2, category: 'milestone', text: 'You bought a small sailboat.' }
];
s.financeHistory = [];

const one = renderYearReviewHtml(s, 2024);
assert.ok(!one.includes('in order'), 'single pending review carries no position label');
assert.ok(one.includes('You climbed Mount Sinai at dawn.'), 'shows the ended year entries');
assert.ok(!one.includes('sailboat'), 'never leaks a later year into an earlier review');

const queued = renderYearReviewHtml(s, 2024, 1, 3);
assert.ok(queued.includes('Reviewing each ended year in order — 1 of 3'), 'queue position label');
const last = renderYearReviewHtml(s, 2025, 3, 3);
assert.ok(last.includes('— 3 of 3'), 'position advances through the run');
assert.ok(last.includes('sailboat'), 'later review shows its own year');

/* main.js queues every crossed year and steps the queue on close. */
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.ok(/uiState\.yearReview\.push\(y\)/.test(main), 'crossed years are enqueued');
assert.ok(/!uiState\.yearReview\.includes\(y\)/.test(main), 'no duplicate years');
assert.ok(/uiState\.yearReview\.shift\(\)/.test(main), 'close steps the queue');
assert.ok(/renderYearReviewHtml\(S, uiState\.yearReview\[0\]/.test(main), 'renders the oldest pending year');

/* v342 reviewer fix 2: the review art is a single-column full-width banner,
   not the three-image chapter-one grid. */
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.year-review-art \{ grid-template-columns: 1fr; \}/.test(css), 'single-column banner');

console.log('ok w118b year review queue');
