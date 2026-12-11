/* v793 - THE ROSTER LINE AND THE CHARGED LINE NAME THEIR OWN MONTH. A part-time shop charges a share of the roster it had when
   the month settled. Once a person quits, a wage moves or a hire lands, the roster line above the charge is a different
   roster, and the old sentence read the charge as a share of a roster it never came from. The note now says which roster it
   means, and it says nothing at all over an empty roster with nothing charged. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { payrollHoursNote } = await import('../src/systems/businessCostLines.js');

function partTimeShop(staff) {
  const S = createNewLifeState({ country: 'gbr', seed: 19 }); ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.player.age = 24; S.money.cash = 5e7;
  const biz = createBusiness(S, 'cafe', 'Fixture Part Time', { runBy: 'self', mode: 'part_time' }).biz;
  biz.mode = 'part_time'; delete biz.manager;
  /* the press stamps the rota-by-mode flags that price a roster at its own hours; a shop opened before them charges the
     owner's 18 of 40 share, which is the pair this note is about */
  delete biz.rotaByModeV673; delete biz.demandAnchorV656;
  biz.staff = staff.map(([name, role, wageLocal], i) => ({ id: 's' + i, name, role, wageLocal, skill: 50, morale: 70, monthlyHours: 160 }));
  biz.lastPL = computeBusinessMonthFull(S, biz); biz.lastPL.year = 1998; biz.lastPL.month = 8;
  return { S, biz };
}
/* OLD FIXTURE, EDITED (11 Dec 2026): the roster was a chef and a waiter, hands on the counter. Since the parent's ruling of
   11 Dec 2026 a roster that covers the counter is paid as hired, so the 18/40 charge this file is about only exists where nobody
   is serving. The fixture's two hands are roles that do not serve the counter, which is the shop the note describes; the covered
   case is asserted separately below. */
const TWO = [['Archie Clarke', 'cleaner', 1520], ['Alice Bennett', 'cleaner', 760]];

test('a roster that has not changed reads as one bill and one charge', () => {
  const { S, biz } = partTimeShop(TWO);
  assert.equal(Math.round(biz.lastPL.staffWages), Math.round(0.45 * 2280), 'the fixture charges 45% of the roster it settled with');
  const note = payrollHoursNote(S, biz);
  assert.match(note, /charges 45% of the roster's full-time bill/, note);
  assert.match(note, /The roster line above is the full-time bill, the charged line is what the month took\./, note);
  assert.ok(!/roster changed/.test(note), 'nothing has changed, so nothing says it did: ' + note);
});

test('a roster that lost a person after the month settled says which figure is which', () => {
  const { S, biz } = partTimeShop(TWO);
  biz.staff = biz.staff.filter(st => st.name !== 'Alice Bennett');
  const note = payrollHoursNote(S, biz);
  assert.match(note, /The roster above is the team you have today/, note);
  assert.match(note, /the charged line is what the month took when it settled, which was 45% of the roster then/, note);
  assert.match(note, /The two differ because the roster changed after that month\./, note);
  assert.ok(!/The roster line above is the full-time bill/.test(note), 'it no longer claims the charge came from this roster: ' + note);
});

test('an empty roster with nothing charged says nothing at all', () => {
  const { S, biz } = partTimeShop([]);
  biz.staff = []; biz.lastPL = null;
  assert.equal(payrollHoursNote(S, biz), '', 'a share of nothing is not a sentence');
});

test('a roster emptied after the month settled says so and keeps the charge', () => {
  const { S, biz } = partTimeShop(TWO);
  biz.staff = [];
  const note = payrollHoursNote(S, biz);
  assert.match(note, /The roster is empty today, and the charged line is what the month took with the team it had then\./, note);
});

test('a roster that covers the counter is paid as hired, and the note says so', () => {
  const { S, biz } = partTimeShop([['Archie Clarke', 'chef', 1520], ['Alice Bennett', 'waiter', 760]]);
  assert.equal(Math.round(biz.lastPL.staffWages), 2280, 'hands on the counter work full hours, so the month pays the full bill');
  const note = payrollHoursNote(S, biz);
  assert.ok(!/charges 45% of the roster's full-time bill/.test(note), 'nothing was cut, so nothing claims a cut: ' + note);
});
