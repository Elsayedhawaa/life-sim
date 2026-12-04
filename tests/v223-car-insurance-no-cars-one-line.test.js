// v223: while the player owns no cars, Cashflow's insurance block is one plain line (no cars, none needed): no tier
// buttons, no "illegal here" flag, no "No insurance" label. Once he owns a car, the tiers and the law sentence return.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1968, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 30; S.cars = [];
const html = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(/Car insurance: none needed, you own no cars\./.test(text), 'one plain line');
assert.ok(!/illegal here/.test(text), 'no illegal flag with no car');
assert.ok(!/no cars yet/.test(text), 'old wording gone');
assert.ok(!html.includes('data-action="set-auto-insurance"'), 'no tier buttons with no car');
console.log('v223 car insurance no cars one line - OK');
