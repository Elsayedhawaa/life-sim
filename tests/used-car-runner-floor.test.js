// A running car has a floor. The catalogue's oldest rows carry 1960s nominal prices, and the
// 2010 lot offered a 1987 Fiat 128 for 399 Egyptian pounds, which is not a car.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { convertCurrency } from '../src/data/economy.js';
import { CARS_MEGA_CATALOG, carOnShowroomFloor } from '../src/data/megaCarsAndShop.js';
import { egyPriceForYear, egyPriceEgp } from '../src/data/egyCarListPrices.js';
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
    /* in Egypt the new price is the Egyptian list price where the year has one (usedCars.js prices from it), the converted catalogue figure otherwise */
    const newLocal = egyPriceEgp(egyPriceForYear(li.car.id, S.year)) ?? convertCurrency(li.car.priceUsd2026, 'usa', S.country, S.year);
    /* NOT a loosened check. The runner floor stays at a quarter of the cheapest new economy car. A car is never dearer used than new (usedCars.js caps it at its own new price), so a car whose own new price is already under that floor, such as the 1984 Beetle at 5,896 EGP in 2000, is held to its own new price instead; the code rounds its new price and the old test did not, which is why a draw that included the Beetle failed by one pound. */
    assert.ok(li.priceLocal >= Math.min(floor, Math.round(newLocal) - 1), `${year}: ${li.label} (${li.manufYear}) at ${li.priceLocal} is above the runner floor of ${Math.round(floor)}`);
    assert.ok(li.priceLocal <= Math.round(newLocal), `${year}: ${li.label} does not cost more used than it did new`);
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
