// w450: the Stock explainer speaks to the player ("of potential takings a month") and never uses the build-side term "takings capacity".
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { businessesOf } = await import('../src/systems/businessPremises.js');
const { renderStockSectionHtml } = await import('../src/systems/businessOperations.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
let n = 0;
for (const country of COUNTRY_IDS) {
  const S = createNewLifeState({ country, seed: 61, birthYear: 1990, familyTier: 'rich', gender: 'm' }); ensureExtendedState(S);
  S.player.age = 36; S.year = 2026; S.money.cash = 5e7;
  if (!createBusiness(S, 'cafe', 'Fixture Cafe').ok) continue;
  const html = renderStockSectionHtml(S, businessesOf(S)[0]);
  assert.ok(!/takings capacity/i.test(html), `${country}: build-side term "takings capacity" shown to the player`);
  assert.match(html, /selling price = [^<]*? of potential takings a month\./, `${country}: stock explainer wording changed`);
  n++;
}
assert.ok(n > 5, `only ${n} countries checked`);
console.log(`w450 stock copy: ok (${n} countries)`);
