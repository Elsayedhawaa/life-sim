// v394: the car record keeps what was paid and what running it cost the player; selling writes one line from it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyVehicle, sellVehicle } from '../src/systems/economyEngine.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { getCarsForYear } from '../src/data/institutions.js';
const S = createNewLifeState({ seed: 31, country: 'gbr', birthYear: 1980, gender: 'm' }); ensureExtendedState(S); S.pacing = 'monthly';
S.player.age = 30; S.year = 2010; S.money.cash = 500000; S.drivingLicence = { valid: true, issuedYear: 2008, expiresYear: 2040, testsTaken: 1 };
import { setAutoInsuranceTier } from '../src/systems/economyEngine.js'; setAutoInsuranceTier(S, 'tp');
const cheap = getCarsForYear(2010).sort((a, b) => a.priceUsd2026 - b.priceUsd2026)[0];
const r = buyVehicle(S, cheap.id); assert.ok(r.ok, JSON.stringify(r));
const car = S.cars[0]; assert.ok(car.ledger && car.ledger.price > 0 && car.ledger.months === 0);
for (let g = 0, m = 0; g < 200 && m < 6; g++) { if (S.activeScene) { try { resolveActiveSceneChoice(S, 0); } catch (e) { S.activeScene = null; } } else { advanceSingleTurn(S); m++; } }
assert.ok(car.ledger.months >= 6, 'months counted: ' + car.ledger.months);
assert.ok(car.ledger.fuel > 0 && car.ledger.upkeep > 0, 'fuel and upkeep counted');
sellVehicle(S, car.id);
assert.ok(S.journal.some(j => /^Sold your .* You paid .*fuel, upkeep and repairs cost .* months\./.test(j.text)), 'sale line from the ledger');
console.log('w402 ok');
