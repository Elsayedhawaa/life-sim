// v223: each circle button says its monthly share and the pot it pays, read from the engine's gamiyaQuote at render.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const { gamiyaQuote } = await import('../src/systems/completeLifeSystems.js');
const { formatMoney } = await import('../src/data/countries.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1968, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 2005; S.month = 5; S.player.age = 37; S.gamiya = null;
const html = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const buttons = [...html.matchAll(/<button[^>]*data-action="join-gamiya"[^>]*data-tier="(\w+)" data-slot="(\w+)"[^>]*>([\s\S]*?)<\/button>/g)].map(m => ({ tier: m[1], slot: m[2], text: m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }));
assert.equal(buttons.length, 4, 'four circle buttons');
for (const b of buttons) {
  const q = gamiyaQuote(S, b.tier, b.slot);
  assert.ok(b.text.includes(formatMoney(q.monthly, 'egy') + '/mo'), `${b.tier}/${b.slot} states the monthly share: ${b.text}`);
  assert.ok(b.text.includes('pot ' + formatMoney(q.pot, 'egy') + ' in month ' + q.slotMonth), `${b.tier}/${b.slot} states the pot and month: ${b.text}`);
}
console.log('v223 gamiya buttons state share and pot - OK');
