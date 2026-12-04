// P4 item 9 follow-up: the Finance world panel was the third place one word did two jobs. It printed "Property market: Stable" over a
// house price figure, while the property card says house prices and the landlord panel says rents. The panel's subject is house prices.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
import { renderMarketStateLineHtml } from '../src/ui/worldEvents.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;

const text = renderFinanceTabHtml(S, {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(!/Property market/.test(text), 'the world panel no longer calls the house price figure the property market: ' + text.slice(0, 300));
assert.match(text, /House prices: (Stable|Rising|Falling)/, 'it names house prices, in the same words the property card uses');
assert.match(text, /(nothing in the world is pushing them either way|world events are pushing them (up|down))/, 'and the sentence reads without repeating the subject');

const line = renderMarketStateLineHtml(S, 'egy').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(!/Property market/.test(line), 'the one-line state names prices too: ' + line);
assert.match(line, /House prices: (Stable|Rising|Falling) \(.*vs their era price\)/, 'and says what the percentage is against: ' + line);
