// v394: breakdown chance rises as condition falls, the scene offers three ways forward, repair is recorded in the ledger, and nothing uses the random stream.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { breakdownChance, repairCost, buildBreakdownScene, tickCarBreakdowns } from '../src/systems/carBreakdowns.js';
import { resolveActiveSceneChoice } from '../src/core/gameLoop.js';
const S = createNewLifeState({ seed: 9, country: 'gbr', birthYear: 1980, gender: 'm' }); ensureExtendedState(S);
S.player.age = 30; S.year = 2010; S.month = 3; S.money.cash = 100000;
const car = { id: 'car_t', name: 'Test Hatch', monthlyUpkeep: 100, condition: 100, valueLocal: 5000, ledger: { price: 6000, fuel: 0, upkeep: 0, months: 0 } }; S.cars = [car];
const p100 = breakdownChance(S, car); car.condition = 20; const p20 = breakdownChance(S, car);
assert.ok(p20 > p100 * 5, `worn cars break down more: ${p100} vs ${p20}`);
assert.equal(repairCost(S, car), 600); car.condition = 100; assert.equal(repairCost(S, car), 300);
car.patchedUntil = S.year * 12 + S.month + 3; assert.ok(Math.abs(breakdownChance(S, car) - p100 * 1.5) < 1e-9, 'patched cars break down sooner');
car.patchedUntil = 0;
car.condition = 60;
const rs = JSON.stringify(S.rng ?? S.rngState ?? S.seed); let n = 0;
for (let m = 1; m <= 12 * 40; m++) { S.month = (m % 12) + 1; S.year = 2010 + Math.floor(m / 12); S.sceneQueue = []; S.activeScene = null; tickCarBreakdowns(S); if (S.sceneQueue.length || S.activeScene) { n++; S.sceneCounts = {}; S.titleCounts = {}; } }
assert.equal(JSON.stringify(S.rng ?? S.rngState ?? S.seed), rs, 'no random draw taken');
assert.ok(n > 2 && n < 25, 'about 1.6% a month at condition 60 over 40 years: ' + n); car.condition = 100;
const sc = buildBreakdownScene(S, car.id); assert.equal(sc.choices.length, 3);
S.activeScene = sc; const cash0 = S.money.cash; resolveActiveSceneChoice(S, 0);
assert.equal(S.money.cash, cash0 - 300); assert.equal(car.ledger.repairs, 300); assert.equal(car.condition, 100);
assert.equal(buildBreakdownScene(S, 'gone'), null);
console.log('w403 ok');
