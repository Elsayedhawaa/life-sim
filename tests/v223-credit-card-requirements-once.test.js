// v223: a credit card prints its required score once (the REQ SCORE figure, with the chip stating the outcome);
// the Requirements rows that repeated it are gone. The age row appears only when age is what stops the player.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const mk = age => { const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1998 - age, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = age; return S; };
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const adult = text(renderFinanceTabHtml(mk(27), { finSub: 'cards' }));
assert.ok(adult.includes('REQ SCORE'), 'the figure still prints');
assert.ok(!/Credit score \d+ \(yours/.test(adult), 'no row repeating the required score');
assert.ok(!/Age 21\+ to apply/.test(adult), 'no age row when age is not the obstacle');
const teen = text(renderFinanceTabHtml(mk(19), { finSub: 'cards' }));
assert.ok(/UNDER 21/.test(teen) && /Age 21\+ to apply \(you are 19\)/.test(teen), 'the age row stays when it is the reason');
console.log('v223 credit card requirements once - OK');
