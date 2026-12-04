// A card opened by an action pressed on another tab has to be on screen, or it looks like it never mounted.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { focusOpenedScene } = await import('../src/core/gameLoop.js');

const card = { baseId: 'legal_charge', title: 'The Charge', category: 'legal', text: 'x', choices: [{ label: 'Plead guilty and have it over with' }] };

// 1. The crime is pressed on the Courts screen: the charge card is opened, so the app moves to the Timeline with it.
const ui = { activeTab: 'lifestyle' };
assert.equal(focusOpenedScene(ui, { activeScene: card }), true, 'a card opened elsewhere moves the app to it');
assert.equal(ui.activeTab, 'life', 'the Timeline is where the card lives');

// 2. An action that opens nothing leaves the player where they were.
const quiet = { activeTab: 'lifestyle' };
assert.equal(focusOpenedScene(quiet, { activeScene: null }), false, 'no card, no move');
assert.equal(quiet.activeTab, 'lifestyle', 'the player stays on the screen they pressed');

// 3. Already on the Timeline: nothing to do.
const here = { activeTab: 'life' };
assert.equal(focusOpenedScene(here, { activeScene: card }), false, 'no move when the card is already on screen');

// 4. The action handler actually consults it, so a later refactor cannot quietly drop the move.
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const handler = main.slice(main.indexOf('function handleActionResult'), main.indexOf('function handleActionResult') + 900);
assert.ok(/focusOpenedScene\(uiState, S\)/.test(handler), 'handleActionResult moves to the card it opened');
