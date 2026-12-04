// v536 (re-derived in v223): the lease card prints the rent once, one DUE AT SIGNING figure that matches what
// signing actually takes, and the cash-needed total once. The old card printed the same month's rent as RENT / MO,
// MOVE-IN FEE and DEPOSIT (the engine sets all three equal), then repeated the rent and the totals in the note;
// this test used to read that note sentence and now reads the figures the card keeps.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { rentHousingUnit, rentalMoveInQuote } = await import('../src/systems/economyEngine.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { formatMoney } = await import('../src/data/countries.js');
const { getHousingFor } = await import('../src/data/institutions.js').catch(() => ({}));
const mk = () => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1996 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 5000000; return S; };
const S = mk();
const html = renderRealEstateTabHtml(S, {});
const homes = [...html.matchAll(/data-action="rent-home" data-id="([^"]+)"/g)].map(m => m[1]);
assert.ok(homes.length > 3, 'the rental cards render');
const cards = html.split('<div class="item-row exam-card"').slice(1).filter(c => c.includes('data-action="rent-home"'));
assert.equal(cards.length, homes.length, 'one card per rental listing');
for (let k = 0; k < homes.length; k++) {
  const q = rentalMoveInQuote(S, getHousingFor(S.country, S.year).find(h => h.id === homes[k]));
  const card = cards[k];
  assert.ok(card.includes('DUE AT SIGNING'), 'the card carries the due-at-signing figure: ' + homes[k]);
  assert.ok(card.includes('>' + formatMoney(q.dueOnSigning, S.country) + '</span>'), 'due at signing is the engine figure: ' + homes[k]);
  const dueFig = formatMoney(q.dueOnSigning, S.country);
  assert.ok(card.includes('Cash needed: ' + formatMoney(q.cashRequired, S.country) + ', the ' + dueFig + ' due at signing'), 'the note reconciles cash needed with the due-at-signing figure: ' + homes[k]);
  const rentFig = '>' + formatMoney(q.monthlyRent, S.country) + '</span>';
  assert.equal(card.split(rentFig).length - 1, 1, 'the rent figure prints exactly once: ' + homes[k]);
  assert.ok(!/MOVE-IN FEE|>DEPOSIT</.test(card), 'the repeated fee and deposit figures are gone: ' + homes[k]);
  assert.equal(q.cashRequired, q.dueOnSigning + q.reserve);
}
for (let k = 0; k < Math.min(3, homes.length); k++) {
  const T = mk(); const cash0 = T.money.cash;
  const r = rentHousingUnit(T, homes[k]);
  assert.ok(r.ok, homes[k]);
  const q = rentalMoveInQuote(S, getHousingFor(S.country, S.year).find(h => h.id === homes[k]));
  assert.equal(cash0 - T.money.cash, q.dueOnSigning, 'signing takes exactly the figure the card says: ' + homes[k]);
  const short = mk(); short.money.cash = q.cashRequired - 1; assert.equal(rentHousingUnit(short, homes[k]).ok, false, 'one EGP short is refused');
}
console.log('v536 ok');
