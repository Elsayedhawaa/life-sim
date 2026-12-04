// v223: the certificate button states what the figure is: the amount locked, and for how long. A bare "Lock 1,270 EGP" did not.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1968, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 2005; S.month = 5; S.player.age = 37; S.money.cash = 2000000;
const html = renderFinanceTabHtml(S, { finSub: 'banks' });
const m = html.match(/data-action="buy-cd"[^>]*>([\s\S]*?)<\/button>/);
assert.ok(m, 'certificate button renders');
const text = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
assert.match(text, /^Lock [\d,.]+ [A-Z]{3} for 1 year$/, 'the button says the amount locked and the term: ' + text);
console.log('v223 cd lock says what it is - OK');
