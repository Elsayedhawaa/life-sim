// w413 - reviewer recheck: EVERY used listing, across several seeds, years,
// months and countries, must carry a build year inside the model's real
// production run [yearFrom, yearTo]. Full scan, no sampling.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { usedListings } from '../src/systems/usedCars.js';

let scanned = 0;
const offenders = [];
for (const seed of [1, 7, 42, 99, 12345]) {
  for (const country of ['usa', 'gbr', 'egy']) {
    for (const year of [1985, 2000, 2010, 2020, 2026]) {
      for (const month of [1, 6, 12]) {
        const S = createNewLifeState({ seed, country, birthYear: year - 30, gender: 'm' });
        ensureExtendedState(S);
        S.player.age = 30; S.year = year; S.month = month; S.money.cash = 100000;
        const lot = usedListings(S);
        for (const li of lot) {
          scanned++;
          if (li.manufYear < li.car.yearFrom || li.manufYear > li.car.yearTo) {
            offenders.push(`${country} ${year}-${month} seed ${seed}: ${li.car.brandName} ${li.car.model} built ${li.manufYear}, run ${li.car.yearFrom}..${li.car.yearTo}`);
          }
          if (li.manufYear >= S.year) offenders.push(`future build: ${li.car.model} ${li.manufYear} in ${S.year}`);
          if (li.age < 1) offenders.push(`age under 1: ${li.car.model} age ${li.age}`);
        }
      }
    }
  }
}
assert.ok(scanned > 1000, `scan must cover the lot space, scanned ${scanned}`);
assert.deepEqual(offenders, [], `${offenders.length} listings outside the production run:\n` + offenders.slice(0, 10).join('\n'));
console.log('w413 ok -', scanned, 'listings scanned, all inside production runs');
