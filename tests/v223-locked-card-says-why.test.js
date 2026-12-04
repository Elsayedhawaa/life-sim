// v223: a locked exam or board card renders its reason in words the player can act on, next to the
// LOCKED chip. The reason used to sit in the lock string and never render.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const mk = (cash) => { const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 27; S.money.cash = cash; return S; };
const rich = renderEducationTabHtml(mk(50000), {});
assert.ok(rich.includes('LOCKED'), 'some cards are locked for a business graduate');
assert.ok(/Needs a medicine degree/.test(rich), 'a board the degree blocks says so');
const poor = renderEducationTabHtml(mk(1), {});
assert.ok(/Needs [\d,]+ EGP, you hold 1 EGP/.test(poor), 'a card the wallet blocks names the fee and what he holds');
const lockedChipCount = (poor.match(/LOCKED/g) || []).length;
const reasonCount = (poor.match(/Needs [^<]+/g) || []).length;
assert.ok(reasonCount >= lockedChipCount, 'every locked card carries a reason: ' + reasonCount + ' reasons, ' + lockedChipCount + ' chips');
/* a card whose facts line already names the reason does not print it twice */
for (const chunk of rich.split('<div class="item-row exam-card"').slice(1)) {
  const n = (chunk.match(/Needs a medicine degree/g) || []).length;
  assert.ok(n <= 1, 'the reason prints once per card');
}
console.log('v223 locked card says why - OK');
