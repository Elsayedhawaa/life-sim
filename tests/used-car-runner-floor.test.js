// A running car has a floor. The catalogue's oldest rows carry 1960s nominal prices, and the
// 2010 lot offered a 1987 Fiat 128 for 399 Egyptian pounds, which is not a car.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { convertCurrency } from '../src/data/economy.js';
import { CARS_MEGA_CATALOG, carOnShowroomFloor } from '../src/data/megaCarsAndShop.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { usedListings } = await import('../src/systems/usedCars.js');

const life = year => {
  const S = createNewLifeState({ country: 'egy', seed: 11 });
  ensureExtendedState(S);
  S.year = year;
  S.month = 4;
  return S;
};
const cheapestNewEcon = S => {
  const econ = CARS_MEGA_CATALOG.filter(c => c.class === 'econ' && Number(c.yearFrom) <= S.year && Number(c.yearTo) >= S.year && carOnShowroomFloor(c, S.year));
  const usd = Math.min(...econ.map(c => Number(c.priceUsd2026) || Infinity));
  return convertCurrency(usd, 'usa', S.country, S.year);
};

for (const year of [1990, 2000, 2010, 2020, 2032, 2050]) {
  const S = life(year);
  const lot = usedListings(S);
  assert.ok(lot.length > 0, `the ${year} lot has cars on it`);
  const floor = Math.floor(cheapestNewEcon(S) * 0.25) - 1;
  for (const li of lot) {
    assert.ok(li.priceLocal >= floor, `${year}: ${li.label} (${li.manufYear}) at ${li.priceLocal} is above the runner floor of ${Math.round(floor)}`);
    const newLocal = convertCurrency(li.car.priceUsd2026, 'usa', S.country, S.year);
    assert.ok(li.priceLocal <= newLocal, `${year}: ${li.label} does not cost more used than it did new`);
  }
}

// The exact fault the table exposed: the 2010 lot's cheapest car was 399 EGP.
{
  const S = life(2010);
  const cheapest = usedListings(S).map(li => li.priceLocal).sort((a, b) => a - b)[0];
  assert.ok(cheapest > 2000, `the cheapest 2010 car is a real car, not 399 EGP: ${cheapest}`);
}

// The floor is set by a car somebody could buy new that year, not by a 1968-priced Beetle.
{
  const S = life(1997);
  const lot = usedListings(S);
  const beetleFloor = Math.floor(convertCurrency(1699, 'usa', 'egy', 1997) * 0.25);
  assert.ok(lot.every(li => li.priceLocal > beetleFloor * 2), 'the 1997 lot is not floored at a quarter of a 1968 Beetle');
}
