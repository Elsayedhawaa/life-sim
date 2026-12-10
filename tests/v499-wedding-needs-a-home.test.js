// The wedding panel and the wedding buttons agree with the engine: no independent home, no live "Celebrate here".
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { celebrateWedding } = await import('../src/systems/marriageFamilyEngine.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const mk = (mode) => {
  const S = createNewLifeState({ seed: 4, country: 'egy', birthYear: 1970, gender: 'm' });
  ensureExtendedState(S); S.player.age = 27; S.year = 1997; S.month = 5; S.money.cash = 5e6;
  const p = createPerson(S, { role: 'partner', age: 26, gender: 'f' }); S.people[p.id] = p; S.relations.partnerId = p.id;
  S.marriage.engagement = { partnerId: p.id, mahrPrompt: 0 }; S.housing.mode = mode; return S;
};
const venueButtons = (html) => [...html.matchAll(/<button[^>]*data-action="celebrate-wedding"[^>]*>/g)].map(m => m[0]);
const parents = mk('parents');
const html = renderPeopleTabHtml(parents, { peopleSub: 'marriage' });
/* Item 3 of the play-through queue: the requirement now carries the price of
   the way out, so the pin moves from the bare sentence to the priced line. */
assert.ok(html.includes('An independent home comes first.'), 'the panel names the requirement');
assert.ok(html.includes('The cheapest on the market is'), 'the requirement names the cheapest home');
assert.ok(html.includes('data-action="switch-tab" data-tab="realestate"'), 'the requirement links to Real Estate');
const bs = venueButtons(html);
assert.ok(bs.length > 0 && bs.every(b => / disabled/.test(b)), 'every venue button is off while he lives with his parents');
const refusal = celebrateWedding(parents, 'registry');
assert.equal(refusal.ok, false, 'the engine refuses too');
const own = mk('rent');
const bo = venueButtons(renderPeopleTabHtml(own, { peopleSub: 'marriage' }));
assert.ok(bo.length > 0 && bo.every(b => !/ disabled/.test(b)), 'with a home of his own the buttons are live');

assert.ok(refusal.msg.includes('Real Estate tab') && !/Wealth & Home/.test(refusal.msg), 'the refusal names the tab that exists: ' + refusal.msg);
console.log('ok');
{
  const S = mk('parents'); const h = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  assert.ok(!h.includes('Celebrate here'), 'no "Celebrate here" label on a card that is off');
  const live = renderPeopleTabHtml(mk('rent'), { peopleSub: 'marriage' });
  assert.ok(live.includes('Celebrate here'), 'live cards keep the label');
  for (const card of live.split('wed-venue-total').slice(1)) { const total = card.match(/>([^<]+)</)[1]; assert.ok(!new RegExp('venue ' + total.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(card.split('wed-venue-go')[0]), 'the price is not printed twice'); }
  console.log('ok2');
}
