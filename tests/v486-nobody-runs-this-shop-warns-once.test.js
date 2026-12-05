/* v486 - THE WARNING COMES BACK AND NOTHING ELSE DOES. The decay that used to punish an unmanaged business was cut, and the
   warning went with it: a shop with no manager, none of his hours and no staff on the floor ran month after month taking
   nothing and saying nothing. The line is restored, once per shop, and it charges nothing: no cash moves, no counter moves and
   applyUnmanagedDecay stays a no-op with unmanagedMonths where it was. The flag clears when somebody is in the shop, so a shop
   that empties out twice is told twice. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { applyWorkloadMonth } from '../src/systems/businessEngine.js';
import { applyUnmanagedDecay } from '../src/systems/businessCapacity.js';

function state() {
  const S = createNewLifeState({ country: 'egy', seed: 21 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3;
  const biz = { id: 'biz_empty', typeId: 'cafe', name: 'A quiet shop',
    dead: false, staff: [], manager: null, ownerManaged: true, ownerHoursPerWeek: 0, mode: 'full_time', unmanagedMonths: 2,
    /* the shop is in a country he is not in, so none of his hours reach it: the case his Edinburgh shop is in */
    country: 'gbr', figuresCurrency: 'gbr',
    premises: { kind: 'rented', monthlyRentLocal: 1000 }, lastPL: null, history: [] };
  S.career.businesses = [biz];
  return { S, biz };
}
const lines = (S) => (S.journal || []).filter(j => /Nobody is running/.test(j.text || ''));

test('v486: a shop with nobody in it is named once, in plain words', () => {
  const { S } = state();
  applyWorkloadMonth(S);
  const got = lines(S);
  assert.equal(got.length, 1, 'one line the first month');
  assert.match(got[0].text, /A quiet shop/);
  assert.match(got[0].text, /no manager/);
  applyWorkloadMonth(S);
  applyWorkloadMonth(S);
  assert.equal(lines(S).length, 1, 'and no second line while nothing changes');
});

test('v486: the line charges nothing and the decay stays a no-op', () => {
  const { S, biz } = state();
  const cash = S.money.cash;
  applyWorkloadMonth(S);
  assert.equal(S.money.cash, cash, 'no money moves');
  assert.equal(biz.unmanagedMonths, 0, 'the no-op still clears the counter, exactly as it does on head');
  assert.equal(biz.atRisk, false);
  assert.equal(biz.unmanagedSince, null);
  const r = applyUnmanagedDecay(S, biz);
  assert.deepEqual(r, { revenueMult: 1, moraleDelta: 0, flagged: false }, 'applyUnmanagedDecay is still a no-op');
});

test('v486: a shop with someone in it is not warned about', () => {
  const { S, biz } = state();
  biz.staff = [{ id: 'e1', name: 'A barista', role: 'barista', wageLocal: 900 }];
  applyWorkloadMonth(S);
  assert.equal(lines(S).length, 0);
  biz.staff = []; biz.manager = { name: 'A manager', skill: 60, loyalty: 60 };
  applyWorkloadMonth(S);
  assert.equal(lines(S).length, 0, 'a manager is somebody');
});

test('v486: the shop empties out again and is told again', () => {
  const { S, biz } = state();
  applyWorkloadMonth(S);
  assert.equal(lines(S).length, 1);
  biz.manager = { name: 'A manager', skill: 60, loyalty: 60 };
  applyWorkloadMonth(S);
  assert.equal(biz.nobodyWarnedV486, false, 'the flag clears the month somebody is in the shop');
  biz.manager = null;
  applyWorkloadMonth(S);
  assert.equal(lines(S).length, 2, 'and warns again when it empties out');
});

test('v486: a dead shop is not warned about', () => {
  const { S, biz } = state();
  biz.dead = true;
  applyWorkloadMonth(S);
  assert.equal(lines(S).length, 0);
});
