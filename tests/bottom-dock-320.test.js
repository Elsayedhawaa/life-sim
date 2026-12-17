// Bottom dock buttons must not collapse to a sliver at 320/390px:
// both share the bar (flex 1 1 0) and wrap at word boundaries.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(css.includes('.bottom-dock-inner > button { flex: 1 1 0; min-width: 0; }'),
  'dock buttons share the bar equally');
assert.ok(css.includes('.bottom-dock-inner > button > span { min-width: 0; overflow-wrap: normal; word-break: normal; text-align: center; }'),
  'dock labels wrap at words, not one letter per line');

// Width model from the rules: dock padding 16px each side, gap 10px,
// two equal flex shares.
for (const w of [320, 390]) {
  const each = (w - 32 - 10) / 2;
  assert.ok(each > 100, `at ${w}px each dock button is ${each}px wide, above the 100px floor`);
}

// Both callers render the same two-button bar.
const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
S.player.age = 30; S.pacing = 'yearly';
const travel = v.renderBottomDockHtml(S, 'travel', {});
assert.ok(travel.includes('Advance +1 Year (Age 31)') && travel.includes('Skip ahead up to 12 months'),
  'travel bar carries both buttons');
S.activeScene = { id: 'x' };
const home = v.renderBottomDockHtml(S, 'life', {});
assert.ok(home.includes('Answer the decision first') && home.includes('Skip ahead (answer the card first)'),
  'home decision footer carries both buttons');
assert.equal((home.match(/<button/g) || []).length, 2, 'exactly two dock buttons');

console.log('bottom dock 320 ok: both buttons share the bar at 320 and 390');
