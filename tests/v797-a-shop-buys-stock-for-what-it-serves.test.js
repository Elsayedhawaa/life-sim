// v797 - WHAT THE FLOOR COULD NOT SERVE, THE SHOP DOES NOT BUY, AND A COST LINE CANNOT BE NEGATIVE.
// v687 priced the goods and the takings-driven overheads on the share of the door the floor served; v788 then moved the cap to
// the END of the month, after those lines had been priced on the door, so a shop that served a fifth of its door was still
// buying stock for the customers it turned away. Measured USA 2026, retail shop, 250 m2, full time self-run: door 40,980,
// served 26,285, goods 19,686 - the trade's 65.1 per cent stock share of the DOOR - against 17,118 for what was served.
// And the residual Other costs row was left to go negative when the payroll, the rent and the overheads came to more than the
// month's own cost figure; a negative cost line is not a month that saved money, it is the month saying its own figure is too
// low, so it floors at zero and the shortfall is named on the month instead.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { businessCostLines } = await import('../src/systems/businessCostLines.js');
const bs = await import('../src/systems/businessStaff.js');

const mk = (country) => { const S = createNewLifeState({ country, seed: 11 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7; return S; };

/* 1. THE GOODS ARE BOUGHT FOR WHAT WAS SERVED. A month whose floor cap bites: the stock is the trade's own share of the
   takings the shop actually served, and served plus turned away is the takings the month held before the cap. */
for (const country of ['usa', 'egy', 'gbr']) {
  const S = mk(country);
  const biz = createBusiness(S, 'retail_shop', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  biz.floorCapacityV687 = true;
  /* v887 - THE MONTH THIS FIXTURE ASKS ABOUT IS A SETTLED ONE, NOT THE LAUNCH MONTH. The premise is a month that turns custom
     away, and on the launch month after v879 the door is the opening month's own small trade, so nothing is turned away: USA
     250 m2 opens on 4,572 of takings with 0 turned away, and only in the month after does the door outrun what the floor can
     serve (door 43,739, served 24,557, turned away 19,182). The fixture therefore settles the launch month and reads the
     month after it, which is the month this test is about. No assertion is changed, and the trade, the country, the size and
     the mode are the ones it always had. */
  computeBusinessMonthFull(S, biz);
  S.month += 1;
  const pl = computeBusinessMonthFull(S, biz);
  assert.ok(pl && pl.floorCapacity !== null, `${country}: the fixture must reach the floor cap`);
  assert.ok(pl.turnedAway > 0, `${country}: the fixture must turn custom away (${pl.turnedAway})`);
  const door = pl.revenue + pl.turnedAway;
  const share = Number(pl.stockShare) || 0;
  assert.ok(share > 0, `${country}: a shop that resells a shelf has a stock share (${share})`);
  assert.equal(Math.round(pl.goods), Math.round(pl.revenue * share),
    `${country}: goods is the stock share of the SERVED takings, not of the door (served ${pl.revenue}, door ${door}, goods ${pl.goods})`);
  assert.ok(Math.round(pl.goods) < Math.round(door * share),
    `${country}: and that is strictly less than the door's stock, so the cap is doing something (${Math.round(door * share)})`);
}

/* 2. NO COST LINE IS NEGATIVE, AND THE SHORTFALL IS NAMED ON THE MONTH. A US law firm's row is a total smaller than the payroll
   and the rent it carries, which used to print a negative Other costs row. */
{
  const S = mk('usa');
  S.education.degrees.push('law'); /* the trade is licensed; the fixture is a lawyer */
  const made = createBusiness(S, 'law_firm', 'L', { runBy: 'self', mode: 'full_time' });
  assert.ok(made && made.ok !== false, 'the law firm opens for this fixture: ' + (made && made.msg));
  const biz = made.biz;
  /* v833 - THE CREW IS HIRED TO THE SIZE THIS CASE NEEDS, NOT LEFT TO THE LAUNCH'S. This fixture used to open with NINE heads
     without saying so, because a part-time-style launch reached the hire loop twice and hired its roster twice; with the double
     hire fixed the same law firm opens with six and its month carries its people (Other 8,507, residual +4,305), so the guard
     below had nothing to guard. Measured on this tree: six heads, wages 30,737, Other 8,507, residual +4,305; nine heads hired
     with the draws pinned, wages 51,227, Other 2,595, residual -4,184, shortfall named 13,773. The case is a month whose own
     figure cannot carry its people and premises, so the fixture hires to nine on purpose and says why. */
  const role = biz.staff[0]?.role || 'lawyer';
  while (biz.staff.length < 9) { S.rngState = 424242; const hired = bs.hireBusinessEmployee(S, biz, role, null); if (!hired || hired.ok === false) break; }
  const pl = computeBusinessMonthFull(S, biz);
  assert.ok(pl, 'the law firm prices a month');
  const rows = businessCostLines(pl);
  for (const r of rows) assert.ok(r.amount >= 0, `${r.label} must not print a negative cost (${r.amount})`);
  /* the residual this month would have printed, computed the way businessCostLines computes it */
  const ohTotal = (pl.overheads || []).reduce((n, o) => n + (Number(o.amount) || 0), 0);
  const named = (Number(pl.goods) || 0) + ohTotal + (Number(pl.cloud) || 0) + (Number(pl.fixed) || 0);
  const residual = (Number(pl.other) || 0) - named - (Number(pl.decisionCost) || 0) - (Number(pl.safetyCost) || 0);
  assert.ok(residual < 0, 'the fixture must be a month whose own cost figure cannot carry its people and premises (residual ' + residual + ')');
  const other = rows.find(r => r.id === 'other');
  assert.ok(!other || other.amount >= 0, 'the residual row is not printed as a negative cost: ' + (other && other.amount));
  assert.ok(Number(pl.costContradiction) > 0, 'the month names the shortfall instead: ' + pl.costContradiction);
  assert.ok(String(pl.costContradictionNote || '').length > 30, 'and it says it in words');
}
console.log('ok v797 the shop buys stock for what it serves, and no cost line is negative');
