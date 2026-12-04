// A decision card nobody can answer must not hold the month hostage: the dock is disabled by S.activeScene alone.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');
const { renderBottomDockHtml } = await import('../src/ui/views.js');

const mk = () => { const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S); S.player.age = 30; S.pacing = 'monthly'; return S; };
const card = (baseId, choices) => ({ baseId, title: 'Your partner wants a word', category: 'life', text: 'x', choices });

// 1. Every option has gone unavailable: the click closes the card instead of toasting at a dead end.
const S = mk();
S.activeScene = card('fixture_business_partner', [
  { label: 'Apologise and make a plan together', available: () => false, effect() { throw new Error('must not run'); } },
  { label: "Row back, it's your business, not theirs", available: () => false, effect() { throw new Error('must not run'); } }
]);
const r = resolveActiveSceneChoice(S, 0);
assert.equal(r.ok, true, 'the click resolves instead of toasting at a dead end');
assert.equal(S.activeScene, null, 'the dead card is closed');
assert.equal(S.journal.filter(j => /could be chosen any more/.test(j.text)).length, 1, 'one journal line');
assert.ok(!/Answer the decision first/.test(renderBottomDockHtml(S)), 'Next Month is not disabled by a dead card');

// 2. The same card restored by a later save does not print the line again.
S.activeScene = card('fixture_business_partner', [{ label: 'Apologise', available: () => false, effect() {} }]);
resolveActiveSceneChoice(S, 0);
assert.equal(S.journal.filter(j => /could be chosen any more/.test(j.text)).length, 1, 'the line is capped at one per scene');

// 3. An effect that throws costs that choice, not the month.
const T = mk();
T.activeScene = card('fixture_throwing_effect', [{ label: 'Go on', effect() { throw new Error('boom'); } }]);
const r2 = resolveActiveSceneChoice(T, 0);
assert.equal(r2.ok, true, 'the month still moves');
assert.equal(T.activeScene, null);
assert.equal(T.journal.filter(j => /could not be applied/.test(j.text)).length, 1);

// 4. A card that still has one answerable option keeps the ordinary refusal, so the player is not robbed of it.
const U = mk();
U.activeScene = card('fixture_partly_open', [
  { label: 'Locked', available: () => false, effect() {} },
  { label: 'Open', effect() {} }
]);
const r3 = resolveActiveSceneChoice(U, 0);
assert.equal(r3.ok, false);
assert.equal(r3.reason, 'unavailable');
assert.ok(U.activeScene, 'a card with a live option stays up');

console.log('freeze fix: a dead card closes, a live one stays, a throwing effect costs only its own choice');
