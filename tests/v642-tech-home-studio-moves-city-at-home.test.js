import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { moveBusiness } from '../src/systems/businessOperations.js';
import { getCountry } from '../src/data/countries.js';

/* A tech founder at the Home studio who moves city stays at the Home studio, and pays no rent for it. */
for (const country of ['usa', 'egy']) {
  const S = createNewLifeState({ country, seed: 94 }); ensureExtendedState(S);
  S.year = 2026; S.player.age = 30; S.money.cash = 1e9;
  createBusiness(S, 'tech_founder', 'Tiny Labs', { mode: 'full_time' });
  const b = S.career.businesses[0];
  const to = getCountry(country).cities.find(c => c !== b.city);
  const r = moveBusiness(S, b, to, { confirmedMove: true });
  assert.ok(r.ok, country + ': ' + r.msg);
  assert.equal(b.city, to);
  assert.equal(b.premises.kind, 'home', country + ': still the Home studio');
  assert.equal(b.premises.monthlyRentLocal, 0, country + ': still no rent');
}
console.log('A tech founder at the Home studio moves city and stays at the Home studio, with no rent, USA and Egypt.');
