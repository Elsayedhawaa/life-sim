// v536: the rental card's sentence matches its figures and the charge. Signing takes fee + deposit; the rent reserve must be in
// cash but is not taken; "Cash needed" is the engine's own cashRequired, and the real signing takes exactly dueOnSigning.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { rentHousingUnit, rentalMoveInQuote } = await import('../src/systems/economyEngine.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { getHousingFor } = await import('../src/data/institutions.js').catch(() => ({}));
const mk = () => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1996 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 5000000; return S; };
const S = mk();
const html = renderRealEstateTabHtml(S, {});
const text = html.replace(/<[^>]+>/g, '|').replace(/&nbsp;/g, ' ').replace(/\|+/g, '|');
const notes = [...text.matchAll(/Due at signing: ([\d,]+) EGP[^|]*Cash needed: ([\d,]+) EGP/g)];
assert.ok(notes.length > 3, 'the rental cards render the new sentence');
assert.ok(!/Keep one month's rent in cash/.test(text), 'the old sentence is gone');
const num = t => Number(String(t).replace(/,/g, ''));
const homes = [...html.matchAll(/data-action="rent-home" data-id="([^"]+)"/g)].map(m => m[1]);
assert.equal(homes.length, notes.length);
for (let k = 0; k < Math.min(3, homes.length); k++) {
  const T = mk(); const cash0 = T.money.cash;
  const r = rentHousingUnit(T, homes[k]);
  assert.ok(r.ok, homes[k]);
  assert.equal(cash0 - T.money.cash, num(notes[k][1]), 'signing takes exactly the figure the card says: ' + homes[k]);
  const q = rentalMoveInQuote(S, getHousingFor(S.country, S.year).find(h => h.id === homes[k]));
  assert.equal(num(notes[k][2]), q.cashRequired);
  assert.equal(q.cashRequired, q.dueOnSigning + q.reserve);
  const short = mk(); short.money.cash = q.cashRequired - 1; assert.equal(rentHousingUnit(short, homes[k]).ok, false, 'one EGP short is refused');
}
console.log('v536 ok');
