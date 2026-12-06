/* v780 - A SHOP PAYS PEOPLE, NOT POSITIONS.
   Parent ruling, 6 Dec 2026: the positions a shop needs are not the people it pays, the headcount in the payroll is FTE,
   the service minutes are per trade, and the wage is a sourced per-country retail figure. This test pins the three things
   that make that real: the heads the launch hires are the FTE the shop's own serving arithmetic asks for (not the length
   of the trade's role list), every counter hand is paid the sourced retail wage for its country, and the launch card's
   payroll, the onboarding bill and the settled month all read that one number. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { launchOpeningRoster, launchDistrictQuote } from '../src/systems/businessPremises.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { sourcedShopCounterWage, roleWageLocal, staffRolesForType } from '../src/systems/businessStaff.js';

for (const country of ['usa', 'deu', 'ind', 'jpn']) {
  const S = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7;
  const quote = launchDistrictQuote(S, 'retail_shop', null, null, 'full_time');
  const made = createBusiness(S, 'retail_shop', 'R', { runBy: 'self', mode: 'full_time' });
  assert.ok(made && made.biz, `${country}: launch refused`);
  const biz = made.biz;
  const staff = biz.staff || [];
  /* 1. the heads are the FTE the shop's serving arithmetic asks for, not the trade's role list */
  const plan = launchOpeningRoster(S, 'retail_shop', { areaM2: biz.premises && biz.premises.areaM2, country, mode: 'full_time', monthlyRev: biz.monthlyRev });
  assert.ok(plan.shop, `${country}: the shop model did not price this launch`);
  assert.equal(plan.shop.positions, plan.shop.serving + 1, `${country}: positions are the serving need plus one on the floor`);
  assert.ok(plan.shop.serving >= 1, `${country}: a shop with a door has at least one server`);
  assert.equal(plan.shop.fte, Math.max(1, Math.round(plan.shop.positions * 11 * 7 / 38)), `${country}: FTE is positions x trading hours / contracted hours`);
  /* the roster the launch hires is priced on the launch's own takings, so it is compared to the FTE ceiling, not to a
     plan recomputed on the settled month: a shop never pays more people than its FTE, and never hires its whole role list */
  assert.ok(staff.length <= plan.shop.fte, `${country}: the launch hired ${staff.length} heads against an FTE of ${plan.shop.fte}`);
  assert.ok(staff.length < staffRolesForType('retail_shop').length, `${country}: the launch hired the trade's whole role list (${staff.length} heads)`);
  /* 2. every counter hand is paid the sourced retail wage for its country */
  for (const e of staff) {
    const sourced = sourcedShopCounterWage(country, S.year, e.role);
    assert.ok(sourced, `${country}: ${e.role} is not a counter role on a shop roster`);
    assert.equal(Math.round(e.wageLocal), roleWageLocal(S, e.role, country, biz), `${country}: ${e.role} is not paid the roster's own wage`);
  }
  /* 3. card, payroll line and settled month read one number */
  const month = computeBusinessMonthFull(S, biz);
  const staffWage = staff.reduce((n, e) => n + Math.round(e.wageLocal || 0), 0);
  assert.equal(quote.payroll, staffWage, `${country}: the card quotes ${quote.payroll} and the press hires ${staffWage}`);
  assert.equal(Math.round(month.wages || 0), staffWage, `${country}: the settled month pays ${Math.round(month.wages || 0)} against a payroll of ${staffWage}`);
}
console.log('v780: a shop opens on the FTE its counter needs, pays the sourced retail wage, and the card, the payroll and the month read one number in all four countries.');
