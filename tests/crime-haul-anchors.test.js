// A crime pays what it takes off the victim, not a share of a salary. Two faults this pins down:
// the five percent floor made the three petty crimes pay the identical number, and a wage-indexed
// haul made a shoplift worth more than a month of rent.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getCountry } from '../src/data/countries.js';
import { eraLocalCost } from '../src/data/economy.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { crimeHaulLocal } = await import('../src/systems/completeLifeSystems.js');

const life = year => {
  const S = createNewLifeState({ country: 'egy', seed: 11 });
  ensureExtendedState(S);
  S.year = year;
  return S;
};
const rentUnit = S => eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);

// 1. A shoplift is worth less than one month of standard rent, in every year checked.
for (const year of [1997, 2010, 2032, 2050]) {
  const S = life(year);
  const haul = crimeHaulLocal(S, 'shoplift');
  assert.ok(haul > 0, `a shoplift still pays something in ${year}`);
  assert.ok(haul < rentUnit(S), `a shoplift pays less than a month of rent in ${year}: ${haul} against ${Math.round(rentUnit(S))}`);
}

// 2. Shoplifting, pickpocketing and bike theft no longer pay the same number.
for (const year of [1997, 2032]) {
  const S = life(year);
  const h = ['shoplift', 'pickpocket', 'bike'].map(id => crimeHaulLocal(S, id));
  assert.equal(new Set(h).size, 3, `the three petty crimes pay three different numbers in ${year}: ${h.join(', ')}`);
  assert.ok(h[1] < h[0] && h[0] < h[2], `pickpocket pays least, then shoplift, then a bike, in ${year}: ${h.join(', ')}`);
}

// 3. A crime that takes nothing still pays nothing, and the top of the money ladder still rises
//    above the household crimes. (A stolen car pays more than a shop robbery now, because a used car
//    is worth more than a till; that is the fine ladder's argument, not the haul's, and it is reported
//    rather than papered over here.)
{
  const S = life(2032);
  assert.equal(crimeHaulLocal(S, 'assault'), 0, 'assault takes nothing and pays nothing');
  const robbery = crimeHaulLocal(S, 'robbery');
  assert.ok(robbery > crimeHaulLocal(S, 'burgle'), 'armed robbery pays more than a burglary');
  assert.ok(robbery > crimeHaulLocal(S, 'shoplift'), 'armed robbery pays more than a shoplift');
  assert.ok(crimeHaulLocal(S, 'car') > crimeHaulLocal(S, 'bike'), 'a car is worth more than a motorbike');
}
