// v399: young-driver and recent-claim loadings on the car premium.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { autoInsuranceDriverFactor, monthlyAutoInsurancePremium } from '../src/systems/economyEngine.js';

const S = createNewLifeState({ seed: 11, country: 'gbr', birthYear: 2000, gender: 'm' }); ensureExtendedState(S);
S.year = 2024; S.month = 1;
S.insurance = S.insurance || {}; S.insurance.autoTier = 'compreh';
S.cars = [{ id: 'c1', name: 'Test', class: 'mid', valueLocal: 20000, monthlyUpkeep: 100, condition: 90 }];

S.player.age = 40;
const base = autoInsuranceDriverFactor(S);
assert.equal(base, 1, 'a 40-year-old with a clean record pays the table rate');
const prem40 = monthlyAutoInsurancePremium(S);

S.player.age = 19;
assert.equal(autoInsuranceDriverFactor(S), 1.9, 'under 21 loading');
S.player.age = 23;
assert.equal(autoInsuranceDriverFactor(S), 1.5, '21-24 loading');
S.player.age = 27;
assert.ok(Math.abs(autoInsuranceDriverFactor(S) - 1.2) < 1e-9, '25-29 loading');
assert.ok(monthlyAutoInsurancePremium(S) > prem40, 'loading lifts the monthly premium');

S.player.age = 40;
S.carCrashes = [{ carId: 'c1', carName: 'Test', year: 2023, month: 6, severity: 'minor', repair: 1000, paid: 150, owed: 0, insured: true, injury: false }];
assert.ok(Math.abs(autoInsuranceDriverFactor(S) - 1.25) < 1e-9, 'one recent insured claim loads 25%');
S.carCrashes[0].insured = false;
assert.equal(autoInsuranceDriverFactor(S), 1, 'a crash while uninsured is not a claim');
S.carCrashes = [{ carId: 'c1', carName: 'Test', year: 2019, month: 6, severity: 'minor', repair: 1000, paid: 150, owed: 0, insured: true, injury: false }];
assert.equal(autoInsuranceDriverFactor(S), 1, 'a claim older than 36 months no longer loads');

S.player.age = 20; S.carCrashes = [{ carId: 'c1', carName: 'T', year: 2024, month: 1, severity: 'minor', repair: 1, paid: 1, owed: 0, insured: true, injury: false }];
assert.ok(Math.abs(autoInsuranceDriverFactor(S) - 1.9 * 1.25) < 1e-9, 'young driver with a claim stacks both');

S.insurance.autoTier = 'none';
assert.equal(monthlyAutoInsurancePremium(S), 0, 'no policy, no premium');
console.log('w409 ok');
