import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';

/* v807 - A LIMIT WORD THAT MEANS ANOTHER THING. chainLimit calls a month with no hands 'staff', and that word's sentence offered
   a hire "for that post". A shop with no roster, no manager and no owner hours has no post and no team: it has nobody serving,
   and its way out is the counter card, not a role on the Team tab. His Edinburgh shop reads exactly this - 0 units, limit
   "staff", 750 a month of rent and overhead, and a sentence about a post that does not exist.

   The assertion is on the sentence the card prints, because the sentence is the thing the player reads. */
const shop = () => {
  const S = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.money.cash = 1e9; S.player.age = 30;
  const biz = createBusiness(S, 'roastery_chain', 'T', { runBy: 'self', mode: 'part_time' }).biz;
  /* the shop is abroad and he is at home, which is his Edinburgh: his hours do not cross a border, so with the team cleared
     the shop has no hands at all and the month's limit is 'staff' */
  S.country = 'egy';
  S.career.businesses = [biz];
  return [S, biz];
};

test('v807 a shop with nobody on the floor says so, not "hire for that post"', () => {
  const [S, biz] = shop();
  biz.staff = []; biz.manager = null; biz.employees = 0;
  const pl = computeBusinessMonth(S, biz);
  assert.equal(pl.doorLimit && pl.doorLimit.limit, 'staff', 'the month still records that no hands served it');
  assert.match(String(pl.doorLimit.sentence), /Nobody is on the floor/, 'the sentence names the real problem: ' + pl.doorLimit.sentence);
  assert.doesNotMatch(String(pl.doorLimit.sentence), /Hire for that post/, 'and does not send him to a post that does not exist');
});

test('v807 a shop that has a team but lost hours keeps the old words', () => {
  const [S, biz] = shop();
  assert.ok((biz.staff || []).length > 0, 'the launch put a roster on the floor');
  const pl = computeBusinessMonth(S, biz);
  const sentence = String(pl.doorLimit && pl.doorLimit.sentence);
  assert.doesNotMatch(sentence, /Nobody is on the floor/, 'a staffed shop never reads the nobody sentence: ' + sentence);
});
