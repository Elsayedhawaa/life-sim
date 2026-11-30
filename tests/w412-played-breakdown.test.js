// w412 - v400 review fix: the breakdown feature is exercised through the REAL monthly
// tick (tickMegaSystemsMonthly -> tickCarBreakdowns), not only by calling the
// functions directly (w403 covers that). A worn car is run month by month
// until the tick itself queues the car_breakdown scene, then each of the
// three choices is resolved through the normal scene-choice path.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { resolveActiveSceneChoice } from '../src/core/gameLoop.js';

function freshLife() {
  const S = createNewLifeState({ seed: 42, country: 'gbr', birthYear: 1980, gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 34; S.year = 2014; S.month = 1; S.money.cash = 200000;
  S.cars = [{ id: 'car_w411', name: 'Old Wagon', body: 'wagon', monthlyUpkeep: 120, condition: 22, valueLocal: 1800, ledger: { price: 3000, fuel: 0, upkeep: 0, months: 0 } }];
  return S;
}
function stepMonth(S) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } }

// 1. The real monthly loop queues the breakdown scene on its own.
{
  const S = freshLife();
  let firedAt = null;
  for (let i = 0; i < 12 * 30 && !firedAt; i++) {
    S.sceneQueue = []; S.activeScene = null;
    tickMegaSystemsMonthly(S);
    const queued = (S.sceneQueue || []).some(x => x && x.key === 'car_breakdown') || S.activeScene?.key === 'car_breakdown';
    if (queued) firedAt = `${S.year}-${S.month}`;
    stepMonth(S);
  }
  assert.ok(firedAt, 'a worn car must break down inside 30 played years of real monthly ticks');
}

// 2. When the tick queues the scene, the normal choice resolution works for each path.
{
  // Repair properly: pays, condition rises, ledger records it.
  const S = freshLife();
  for (let i = 0; i < 12 * 30; i++) {
    S.sceneQueue = []; S.activeScene = null;
    tickMegaSystemsMonthly(S);
    const sc = (S.sceneQueue || []).find(x => x && x.key === 'car_breakdown')
      || (S.activeScene?.key === 'car_breakdown' ? S.activeScene : null);
    if (sc) { S.sceneQueue = []; S.activeScene = sc; break; }
    stepMonth(S);
  }
  assert.equal(S.activeScene?.key, 'car_breakdown', 'tick must hand a breakdown scene to the player');
  const car = S.cars[0];
  const cash0 = S.money.cash, cond0 = car.condition;
  resolveActiveSceneChoice(S, 0);
  assert.ok(S.money.cash < cash0, 'repair costs money through the played path');
  assert.ok(car.condition > cond0, 'proper repair raises condition');
  assert.ok(car.ledger.repairs > 0, 'repair lands in the ownership ledger');
  assert.equal(S.activeScene, null, 'scene is consumed');
}
{
  // Leave it in the drive: free, stress +2, car commute cleared.
  const S = freshLife();
  S.player.vitals.stress = 10;
  S.career.job = { title: 'Tester', commute: { mode: 'car' } };
  for (let i = 0; i < 12 * 30; i++) {
    S.sceneQueue = []; S.activeScene = null;
    tickMegaSystemsMonthly(S);
    const sc = (S.sceneQueue || []).find(x => x && x.key === 'car_breakdown')
      || (S.activeScene?.key === 'car_breakdown' ? S.activeScene : null);
    if (sc) { S.sceneQueue = []; S.activeScene = sc; break; }
    stepMonth(S);
  }
  assert.equal(S.activeScene?.key, 'car_breakdown');
  const cash0 = S.money.cash;
  resolveActiveSceneChoice(S, 2);
  assert.equal(S.money.cash, cash0, 'leaving the car costs nothing');
  assert.equal(S.player.vitals.stress, 12, 'stress +2');
  assert.equal(S.career.job.commute, null, 'car commute is cleared so the way to work is asked again');
}
console.log('w412 ok');
