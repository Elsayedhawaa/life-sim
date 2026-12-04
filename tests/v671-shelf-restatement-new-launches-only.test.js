/* v671 RULING (parent, 4 Dec 2026): v660's shelf restatement (spoiled stock does not return to the shelf) is for shops LAUNCHED NOW.
   A shop opened before it keeps the old return so its shelf, orders and takings read as they did on live. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as be from '../src/systems/businessEngine.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { listCommercialPremises } from '../src/systems/businessPremises.js';

function run(stripFlag) {
  const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1990 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 3; S.money.cash = 5e7;
  const u = listCommercialPremises(S, S.city, 'egy', 'egy', { typeId: 'cafe', city: S.city, country: 'egy' }, 'Nasr City').filter(x => x.family === 'shop').find(x => x.sizeKey === 'small');
  const b = be.createBusiness(S, 'cafe', 'Corner', { mode: 'full_time', unitId: u.unitId, district: 'Nasr City' }).biz;
  if (stripFlag) delete b.shelfV671;
  for (let i = 0; i < 4; i++) { S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); }
  return { b, S };
}
test('v671: a new launch carries the flag and gets the restated shelf and its one journal line', () => {
  const { b } = run(false);
  assert.equal(b.shelfV671, true);
  assert.equal(b.shelfNoteV660, true, 'the spoilage line fires for a new launch');
});
test('v671: a shop opened before the flag keeps the old return and no v660 line', () => {
  const { b } = run(true);
  assert.equal(b.shelfV671, undefined);
  assert.ok(!b.shelfNoteV660, 'no v660 line and no restatement for an existing shop');
});
test('v671: the restated shelf differs from the old return for the same shop', () => {
  const a = run(false).b, o = run(true).b;
  assert.notEqual(Math.round(a.shelfValueLocal), Math.round(o.shelfValueLocal));
});
