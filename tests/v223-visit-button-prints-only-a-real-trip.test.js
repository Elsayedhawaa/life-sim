/* "Visit · no trip" on one card beside "Visit · 85 GBP trip" on another. A free visit is just "Visit"; a paid one names its trip. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const { visitTripCostLocal } = await import('../src/systems/soulEngine.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2000; S.month = 5; S.player.age = 30; S.money.cash = 10 ** 8;
const people = Object.values(S.people).filter(p => p.id !== 'player' && p.alive);
people[0].residenceCountry = S.country;
if (people[1]) people[1].residenceCountry = 'gbr';
const html = renderPeopleTabHtml(S, { peopleSub: 'circle' });
const btns = [...html.matchAll(/data-action="npc-visit" data-id="([^"]+)">([^<]*)</g)].map(m => ({ id: m[1], text: m[2].replace(/&amp;/g, '&').trim() }));
assert.ok(btns.length >= 1, 'visit buttons render');
let free = 0, paid = 0;
for (const b of btns) {
  assert.ok(!/no trip/i.test(b.text), 'no "no trip" label: ' + b.text);
  const cost = visitTripCostLocal(S, S.people[b.id]).cost;
  if (cost > 0) { paid++; assert.ok(/ trip$/.test(b.text), 'a paid visit names its trip: ' + b.text); } else { free++; assert.ok(/^Visit(\b|$)/.test(b.text) && !/·\s*$/.test(b.text) && !/trip/.test(b.text), 'a free visit prints no trip: ' + b.text); }
}
assert.ok(free >= 1, 'fixture has a free visit');
console.log(`v223 S4: ${free} free and ${paid} paid visit buttons read straight - OK`);
