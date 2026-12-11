/* v674 (b) - THE OWNER IS IN ONE PLACE, AND THE COUNTER KNOWS IT. v557 ruled that a business in another country gets none of
   his hours; normalizeBusiness enforced it on biz.ownerHoursPerWeek, but ownerHoursForBusiness - the function the settlement
   reads - never asked, so Manchester and Edinburgh each counted 18 owner hours a week from Cairo. Edinburgh's August settled
   359 units and 519 GBP with an empty roster: the counter was priced from 4,676 minutes of owner time that could not be there.
   A shop with nobody behind the counter now serves nobody, and a home-country shop is unchanged. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { ownerHoursForBusiness } from '../src/systems/businessCapacity.js';
import { payrollHoursNote } from '../src/systems/businessCostLines.js';
import { renderStaffListHtml } from '../src/systems/businessRoles.js';

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 6741 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.player.age = 27; S.money.cash = 1e8;
  return S;
}
function shopIn(S, country, city, name) {
  const r = createBusiness(S, 'cafe', name, { mode: 'part_time' });
  assert.ok(r.ok, r.msg);
  const b = r.biz;
  b.country = country; b.figuresCurrency = country; b.city = city;
  /* a shop opened before v656: no anchor, no rota pricing, so the 18/40 part-time cut is what its month carries */
  b.demandAnchorV656 = false; b.rotaByModeV673 = false;
  b.staff = []; b.employees = 0; b.ownerManaged = true; b.manager = null;
  return b;
}

/* (a) the owner's hours do not cross a border */
{
  const S = life();
  const abroad = shopIn(S, 'gbr', 'Edinburgh', 'Hawaa Specialty, Second shop Edinburgh');
  const home = shopIn(life(), 'egy', 'Alexandria', 'Hawaa Specialty, Second shop Alexandria');
  assert.equal(ownerHoursForBusiness(S, abroad), 0, 'no owner hours in a country he is not in');
  assert.equal(ownerHoursForBusiness(S, home), 18, 'his part-time hours stay in the country he is in');
  /* the settlement: a shop with no staff and no owner on the floor sells nothing, and says the staff are what limits it */
  const plAbroad = computeBusinessMonth(S, abroad, { varianceOff: true });
  assert.equal(Math.round(plAbroad.revenue), 0, 'a foreign shop with no staff takes nothing');
  assert.equal(plAbroad.chain && plAbroad.chain.limit, 'staff', 'and the month says the staff are what stopped it');
  /* a shop in his own country with no staff still trades on his own hours, as it always has */
  const plHome = computeBusinessMonth(S, home, { varianceOff: true });
  assert.ok(Math.round(plHome.revenue) > 0, 'the shop he is actually in is served by him: ' + Math.round(plHome.revenue));
}

/* (b) the part-time payroll: the charge is 45% of the roster bill, and one sentence says why */
{
  const S = life();
  const b = shopIn(S, 'gbr', 'Manchester', 'Hawaa Specialty, Second shop Manchester');
  /* OLD FIXTURE, EDITED (11 Dec 2026): the roster was a waiter and a chef, hands on the counter, and the assertion below was
     `assert.equal(Math.round(pl.staffWages), 1026, 'the month charges 45% of the 2,280 roster bill')` with
     `assert.equal(pl.staffWages / 2280, 0.45, 'and 45% is 18/40, the part-time hours cut')`. Since the parent's ruling of
     11 Dec 2026 a roster that covers the counter is paid as hired, so the cut this note explains exists only where nobody is
     serving. The fixture's two hands are roles that do not serve the counter, and the covered case is asserted after this block. */
  b.staff = [
    { id: 'e1', name: 'A', role: 'cleaner', wageLocal: 1140, morale: 60, skill: 55, fit: 'average', personId: 'p_e1' },
    { id: 'e2', name: 'B', role: 'cleaner', wageLocal: 1140, morale: 60, skill: 55, fit: 'average', personId: 'p_e2' }
  ];
  b.employees = 2;
  const pl = computeBusinessMonth(S, b, { varianceOff: true });
  assert.equal(Math.round(pl.staffWages), 1026, 'the month charges 45% of the 2,280 roster bill');
  assert.equal(Math.round(pl.staffWages) / 2280, 0.45, 'and 45% is 18/40, the part-time hours cut');
  const note = payrollHoursNote(S, b);
  assert.match(note, /Part-time: the shop opens 18 of the 40 hours a week/, 'the note names the mechanic: ' + note);
  assert.match(note, /charges 45% of the roster's full-time bill/, 'and the share it charges');
  assert.match(note, /The roster line above is the full-time bill, the charged line is what the month took\./, 'and which line is which');
  /* a roster that covers the counter is paid as hired: the ruling of 11 Dec 2026, asserted where it bites */
  b.staff[0].role = 'waiter'; b.staff[1].role = 'chef';
  const plCovered = computeBusinessMonth(S, b, { varianceOff: true });
  assert.equal(Math.round(plCovered.staffWages), 2280, 'hands on the counter work full hours, so the month pays the full bill');
  assert.equal(payrollHoursNote(S, b), '', 'and there is no hours cut to explain');
  b.staff[0].role = 'cleaner'; b.staff[1].role = 'cleaner';
  /* a rota-priced shop pays its roster as hired, and the note says nothing */
  b.rotaByModeV673 = true;
  assert.equal(payrollHoursNote(S, b), '', 'a rota-priced shop has no hours cut to explain');
  assert.equal(Math.round(computeBusinessMonth(S, b, { varianceOff: true }).staffWages), 2280, 'and charges the whole roster');
}

/* (c) a question the game asks can be answered, whatever it is about */
{
  const S = life();
  const b = shopIn(S, 'egy', 'Alexandria', 'Hawaa Specialty, Second shop Alexandria');
  b.staff = [
    { id: 'e1', name: 'Clara Ward', role: 'waiter', wageLocal: 760, morale: 55, skill: 55, fit: 'average', personId: 'p_clara', request: { kind: 'rest', created: 1, expires: 4 } },
    { id: 'e2', name: 'Rory Ward', role: 'cashier', wageLocal: 760, morale: 55, skill: 55, fit: 'average', personId: 'p_rory', request: { kind: 'raise', created: 1, expires: 4 } },
    { id: 'e3', name: 'Sophie Taylor', role: 'chef', wageLocal: 760, morale: 55, skill: 55, fit: 'average', personId: 'p_sophie', request: { kind: 'training', created: 1, expires: 4 } }
  ];
  b.employees = 3;
  /* the row prints one selected person, so each question is read on its own person's row */
  const clara = renderStaffListHtml(S, b, 'e1');
  assert.match(clara, /data-action="biz-ops-dayoff"[^>]*>Give the day off/, 'the time-off question carries an accept control');
  const sophie = renderStaffListHtml(S, b, 'e3');
  assert.match(sophie, /Answer with Train below/, 'the training question says which control answers it');
  const rory = renderStaffListHtml(S, b, 'e2');
  assert.match(rory, /data-action="biz-staff-request"[^>]*data-accept="yes">Raise 10%/, 'the pay review keeps its accept control');
  assert.match(rory, /data-accept="no">Decline request/, 'and every question can be declined');
}

console.log('v674b: owner hours stop at the border, the part-time payroll says why, and every question can be answered - OK');
