// Item 1 from the play-through: the wedding waits on an independent home, and
// the screen used to say so with no price and no way through. It must name the
// cheapest home on the market, what it costs to sign, and give one tap to the
// Real Estate tab. The rental strip must also carry the cheapest unit in the
// country, not only the nearest ones, so a junior salary can find a lease it
// can actually take.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getHousingFor } from '../src/data/institutions.js';
import { rentalMoveInQuote } from '../src/systems/economyEngine.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');

const life = (country = 'egy') => {
  const s = createNewLifeState({ country, seed: 77, birthYear: 1996 });
  ensureExtendedState(s);
  s.player.age = 27; s.year = 2026; s.money.cash = 12000;
  return s;
};
const engaged = (s) => {
  const proto = Object.values(s.people).find(p => p && p.role === 'mother');
  const id = 'npc_partner_test';
  s.people[id] = { ...JSON.parse(JSON.stringify(proto)), id, role: 'stranger', firstName: 'Malak', fullName: 'Malak Test', alive: true, age: 26, maritalStatus: 'engaged' };
  s.relations.partnerId = id;
  s.marriage.engagement = { partnerId: id, year: s.year, tier: 'standard' };
  return s;
};
const cheapest = (s) => getHousingFor(s.country, s.year)
  .map(h => ({ h, q: rentalMoveInQuote(s, h) }))
  .sort((a, b) => a.q.monthlyRent - b.q.monthlyRent)[0];

/* The marriage screen prices the way out. */
for (const country of ['egy', 'sau', 'uae']) {
  const s = engaged(life(country));
  s.housing.mode = 'parents';
  const h = v.renderPeopleTabHtml(s, { peopleSub: 'marriage' });
  const c = cheapest(s);
  assert.ok(h.includes('The cheapest on the market is'), `${country}: the requirement names a home`);
  assert.ok(h.includes(c.h.name), `${country}: it names the cheapest home (${c.h.name})`);
  assert.ok(h.includes(`data-action="switch-tab" data-tab="realestate"`), `${country}: one tap to Real Estate`);
  assert.ok(/wed-venue[^>]*disabled/.test(h), `${country}: venues stay off until there is a home`);
  assert.ok(!h.includes('Rent or buy an independent home on the Real Estate tab before the wedding.'), `${country}: the bare sentence is gone`);
}

/* The strip carries the cheap end of the market, not only the nearest units. */
for (const country of ['egy', 'usa', 'gbr']) {
  const s = life(country);
  s.city = country === 'egy' ? 'Cairo' : country === 'usa' ? 'New York' : 'London';
  const h = v.renderRealEstateTabHtml(s, {});
  const shown = [...h.matchAll(/Lease: ([^(]+)\(/g)].map(m => m[1].trim());
  const c = cheapest(s);
  assert.ok(shown.length >= 1 && shown.length <= 4, `${country}: the strip is still a short list (${shown.length})`);
  assert.ok(shown.includes(c.h.name), `${country}: the cheapest unit in the country is offered (${c.h.name} at ${c.q.monthlyRent}/mo, shown ${shown.join(', ')})`);
}

console.log('marriage path and rental strip ok');
