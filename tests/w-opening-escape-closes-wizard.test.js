/* A full-screen wizard with no keyboard exit is a trap. Escape closes it, and
   Escape does nothing else: not the Chapter One card, not an open decision. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { escapeActionFor } from '../src/ui/keyboard.js';

assert.equal(escapeActionFor({ showNewLifeModal: true }), 'close-new-life', 'Escape closes the New Life wizard');
assert.equal(escapeActionFor({ showNewLifeModal: false }), null, 'Escape does nothing with the wizard closed');
assert.equal(escapeActionFor({ showNewLifeModal: false, chapterOne: true }), null, 'Escape must not dismiss the Chapter One card');
assert.equal(escapeActionFor({ showNewLifeModal: false, activeScene: { key: 'x' } }), null, 'Escape must not dismiss a decision');
assert.equal(escapeActionFor(null), null, 'no UI state, no action');

/* The wiring: one listener, gated on the helper, and it closes only the wizard. */
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const block = main.slice(main.indexOf("addEventListener('keydown'"));
const handler = block.slice(0, block.indexOf('});') + 3);
assert.match(handler, /e\.key !== 'Escape'/, 'the listener only acts on Escape');
assert.match(handler, /escapeActionFor\(uiState\) !== 'close-new-life'/, 'the listener asks the helper and takes only the wizard action');
assert.match(handler, /uiState\.showNewLifeModal = false;/, 'it closes the wizard');
assert.doesNotMatch(handler, /chapterOne|close-chapter-one|activeScene = null/, 'it closes nothing else');

console.log('w-opening escape ok');
