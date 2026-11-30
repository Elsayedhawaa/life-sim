// v399: a car's safety rating decides crash injury odds. Over many lives the
// injury share after crashes in a safety-10 car must sit well below the share
// in a safety-2 car, with everything else equal.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickCarCrashes } from '../src/systems/majorLifeEvents.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const safe = CARS_MEGA_CATALOG.find(c => c.safety >= 10) || CARS_MEGA_CATALOG.reduce((a, b) => (a.safety > b.safety ? a : b));
const unsafe = CARS_MEGA_CATALOG.find(c => c.safety <= 2) || CARS_MEGA_CATALOG.reduce((a, b) => (a.safety < b.safety ? a : b));
assert.ok(safe && unsafe && safe.safety > unsafe.safety, `spread exists: ${safe.model} ${safe.safety} vs ${unsafe.model} ${unsafe.safety}`);

function injuryShare(row) {
  let crashes = 0, injuries = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const S = createNewLifeState({ seed, country: 'usa', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
    S.player.age = 40; S.money.cash = 1e6;
    S.insurance = S.insurance || {}; S.insurance.autoTier = 'compreh';
    S.cars = [{ id: 'c1', catalogId: row.id, name: row.model, class: row.class, valueLocal: 30000, monthlyUpkeep: 100, condition: 90 }];
    S.drivingLicence = { valid: true, issuedYear: 2010, expiresYear: 2099 };
    for (let m = 0; m < 240 && !(S.carCrashes || []).length; m++) {
      S.year = 2020 + Math.floor(m / 12); S.month = (m % 12) + 1;
      tickCarCrashes(S);
    }
    const cr = (S.carCrashes || [])[0];
    if (cr) { crashes++; if (cr.injury) injuries++; }
  }
  return { crashes, injuries, share: crashes ? injuries / crashes : 0 };
}

const hi = injuryShare(safe), lo = injuryShare(unsafe);
assert.ok(hi.crashes > 20 && lo.crashes > 20, `enough crashes to compare (${hi.crashes}/${lo.crashes})`);
assert.ok(hi.share < lo.share, `safer car injures less: ${hi.share.toFixed(2)} vs ${lo.share.toFixed(2)}`);
assert.ok(lo.share - hi.share > 0.1, 'the gap is material, not noise');
console.log('w410 ok');
