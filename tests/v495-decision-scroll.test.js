// v495: a queued year review must not lock page scroll while a decision card is open, or the choices below the
// fold become unreachable and the dock button stays disabled. The lock belongs only to overlays that really cover
// the page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.ok(/const reviewOverlay = uiState\.yearReview\.length > 0 && !S\.activeScene;/.test(main), 'the review overlay is only an overlay when no scene is open');
assert.ok(/classList\.toggle\('nl-open', !!uiState\.showNewLifeModal \|\| !!uiState\.chapterOne \|\| reviewOverlay\)/.test(main), 'the scroll lock is set from the overlay condition, not from the queue length');
assert.ok(!/classList\.toggle\('nl-open',[^;]*uiState\.yearReview\.length > 0\)/.test(main), 'the old queue-length lock is gone');
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/html\.nl-open, html\.nl-open body \{ overflow: hidden; \}/.test(css), 'the lock rule itself is unchanged');
console.log('v495 decision scroll ok');
