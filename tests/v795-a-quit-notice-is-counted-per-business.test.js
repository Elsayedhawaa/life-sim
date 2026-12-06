/* v795 - A QUIT NOTICE IS COUNTED PER BUSINESS. The scene cap was shared across the whole life and stopped at two, so the third
   person to walk out of a player's shops walked out with no notice at all: the journal line is where he looks after the fact,
   and the notice is how he finds out while he can still do something about the shop. Each business now carries its own count
   and its own limit, so a shop losing its whole roster still tells him every time. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { monthlyStaffTick } = await import('../src/systems/businessStaff.js');

function shopWithRoster(n) {
  const S = createNewLifeState({ country: 'egy', seed: 41 }); ensureExtendedState(S);
  S.year = 1998; S.month = 1; S.player.age = 24; S.money.cash = 1e7;
  const biz = createBusiness(S, 'cafe', 'Fixture Quit Shop', { runBy: 'self', mode: 'full_time' }).biz;
  biz.staff = Array.from({ length: n }, (_, i) => ({ id: 'e' + i, name: 'Person ' + i, role: i === 0 ? 'chef' : 'waiter', wageLocal: 500, skill: 50, morale: 5, unhappyMonths: 3, monthlyHours: 160 }));
  return { S, biz };
}
/* a queued scene may be promoted straight to the active slot, so both places count as told */
const quitNotices = (S, biz) => [...(S.sceneQueue || []), ...(S.activeScene ? [S.activeScene] : [])].filter(s => String(s && s.baseId || '') === 'business_quit_notice_' + biz.id).length;

test('the third and fourth person to quit a shop still produce a notice', () => {
  const { S, biz } = shopWithRoster(4);
  for (let m = 0; m < 4; m++) {
    S.month = 1 + m;
    for (const emp of biz.staff) { emp.morale = 5; emp.unhappyMonths = 3; }
    monthlyStaffTick(S, biz);
  }
  assert.equal(biz.staff.length, 0, 'the whole roster walked out');
  assert.equal(quitNotices(S, biz), 4, 'every one of them produced a notice, not just the first two');
  assert.equal(S.sceneCounts['business_quit_notice_' + biz.id], 4, 'the count is the business own');
});

test('one shop spending its notices does not silence another', () => {
  const { S, biz } = shopWithRoster(3);
  /* a second shop built from the first one's own record: this test is about two counters, not about the launch rules */
  const other = JSON.parse(JSON.stringify(biz));
  other.id = 'biz_second'; other.name = 'Second Shop';
  (S.career.businesses = S.career.businesses || []).push(other);
  other.staff = [{ id: 'x1', name: 'Other Person', role: 'cashier', wageLocal: 500, skill: 50, morale: 5, unhappyMonths: 3, monthlyHours: 160 }];
  for (let m = 0; m < 3; m++) {
    S.month = 1 + m;
    for (const emp of biz.staff) { emp.morale = 5; emp.unhappyMonths = 3; }
    monthlyStaffTick(S, biz);
  }
  assert.equal(quitNotices(S, biz), 3, 'the first shop told him three times');
  S.month = 6;
  other.staff[0].morale = 5; other.staff[0].unhappyMonths = 3;
  monthlyStaffTick(S, other);
  assert.equal(other.staff.length, 0, 'and the second shop lost its person');
  assert.equal(quitNotices(S, other), 1, 'and still got its own notice');
});
