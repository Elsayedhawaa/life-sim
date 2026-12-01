// w449: flattened business headings never end with a dangling comma. The stylesheet hides the muted detail in them,
// so a "Premises," style heading showed a comma with nothing after it.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { businessesOf } = await import('../src/systems/businessPremises.js');
const { renderOperationsMenuHtml } = await import('../src/systems/businessOperations.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
let headings = 0;
const seen = new Set();
for (const country of COUNTRY_IDS) {
  const S = createNewLifeState({ country, seed: 61, birthYear: 1990, familyTier: 'rich', gender: 'm' }); ensureExtendedState(S);
  S.player.age = 36; S.year = 2026; S.money.cash = 5e7;
  const r = createBusiness(S, 'cafe', 'Fixture Cafe'); if (!r.ok) continue;
  const biz = businessesOf(S)[0];
  for (const area of ['products', 'team', 'operations', 'growth', 'money']) {
    const html = renderOperationsMenuHtml(S, biz, { area, premisesHtml: '' });
    for (const m of html.matchAll(/<h4>([\s\S]*?)<\/h4>/g)) {
      /* what the player sees: the heading without the hidden muted span */
      const visible = m[1].replace(/<span class="muted">[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
      assert.ok(!/[,:;·]$/.test(visible), `${country} ${area}: heading "${visible}" ends with dangling punctuation`);
      seen.add(visible); headings++;
    }
  }
}
for (const h of ['Stock', 'Suppliers', 'Premises', 'Marketing', 'Cash', 'Staff']) assert.ok(seen.has(h), `heading ${h} never rendered`);
assert.ok(headings > 100, `only ${headings} headings checked`);
console.log(`w449 biz flat headings: ok (${headings} headings, ${[...seen].join('/')})`);
