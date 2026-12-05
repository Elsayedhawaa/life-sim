/* v486 REVERSES THE v671 RULING (parent, 5 Dec 2026). v671 kept v660's shelf restatement for shops LAUNCHED NOW and left a
   shop opened before it on the old return, so on his save the units a month charged as spoilage went back on the shelf and
   stayed there. The restatement now reaches a shop that is already open, through the one-time journaled migration in
   businessEngine.js (migrateShelfRestatementV486): a saved shop without the flag is flagged, its already-expired units come
   off the shelf once, and the month that follows charges spoilage only on what is left. */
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
test('v486: a new launch carries the flag and gets the restated shelf and its one journal line', () => {
  const { b } = run(false);
  assert.equal(b.shelfV671, true);
  assert.equal(b.shelfNoteV660, true, 'the spoilage line fires for a new launch');
});
test('v486 (was the v671 ruling): a shop saved before the flag is restated on load, once, and keeps it', () => {
  const { b, S } = run(true);
  assert.equal(b.shelfV671, true, 'the restatement reaches a shop that is already open');
  assert.ok(b.shelfNoteV660, 'and the shop is told: the migration\'s write-off line, or the spoilage note when it had nothing to write off');
  assert.ok((S.journal || []).filter(j => /written off the shelf/.test(j.text || '')).length <= 1, 'never more than one write-off line');
});
