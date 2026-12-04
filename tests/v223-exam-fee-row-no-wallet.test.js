// v223: the exam and board cards state "Fee in cash" without printing the wallet balance. The same cash
// figure used to print on every card on the Education tab. The lock line still names the missing fee
// when the player is short.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 27; S.money.cash = 50000;
const html = renderEducationTabHtml(S, {});
assert.ok(!html.includes('Fee in cash: you hold'), 'the wallet balance is off the fee rows');
assert.ok(html.includes('Fee in cash'), 'the fee requirement row still prints');
const poor = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(poor);
poor.year = 1998; poor.month = 5; poor.player.age = 27; poor.money.cash = 1;
const hp = renderEducationTabHtml(poor, {});
assert.ok(hp.includes('LOCKED'), 'a card the player cannot afford locks');
console.log('v223 exam fee row no wallet - OK');
