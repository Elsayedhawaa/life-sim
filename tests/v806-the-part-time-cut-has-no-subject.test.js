import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';

/* v806 - A SHOP IS NOT CHARGED FOR AN ABSENCE SOMEBODY IS COVERING. v222 cut a part-time shop's door to 60 per cent because the
   owner's 18 hours are the shop's hours. The rule asked whether the OWNER runs it part-time and never asked whether anybody is
   behind the counter, so a part-time shop that hired a person paid that person's wage and kept the cut for hours nobody was
   working. Parent's ruling, 6 Dec 2026: "a 40 per cent cut on the door is what a part-time owner costs the shop because nobody
   is working it. Once somebody is working it, the cut has no subject."

   THE TEST IS THE COUNTER'S OWN RULE, counterRolesFor, not staff.length: a cleaner on the payroll is not a person serving, and a
   second copy of "is anybody on the floor" is how this week's alias class of fault happens.

   Read off the door the month actually used, not off a constant: the part-time shop's demandMult is 1 with a barista behind the
   counter and 0.6 with nobody, the same shop and the same seed. */
const mk = (clearFloor) => {
  const S = createNewLifeState({ country: 'usa', seed: 4 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.money.cash = 1e9; S.player.age = 35;
  const biz = createBusiness(S, 'cafe', 'Test cafe', { mode: 'full_time' }).biz;
  biz.mode = 'part_time'; biz.ownerManaged = false; delete biz.manager;
  if (clearFloor) { biz.staff = []; biz.employees = 0; }
  S.career.businesses = [biz];
  return [S, biz];
};

test('v806 a part-time shop with somebody on the floor is not charged the owner\'s cut', () => {
  const [S, biz] = mk(false);
  const r = computeBusinessMonth(S, biz);
  assert.ok((biz.staff || []).length > 0, 'the launch put a roster on the floor');
  assert.equal(r.chain && r.chain.demandMult, 1,
    'the door carries no part-time cut while the roster is on the floor: ' + (r.chain && r.chain.demandMult));
});

test('v806 and a part-time shop with nobody on the floor still pays it', () => {
  const [S, biz] = mk(true);
  const r = computeBusinessMonth(S, biz);
  assert.equal(r.chain && r.chain.demandMult, 0.6,
    'with nobody serving, the owner\'s 18 hours are the shop\'s hours and the cut stands: ' + (r.chain && r.chain.demandMult));
});
