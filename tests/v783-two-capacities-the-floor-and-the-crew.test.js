/* v783 - THE FLOOR SETS THE CEILING AND THE CREW SETS WHAT IS SERVED, and the limit names which one bound the month.
   Parent ruling, 6 Dec 2026. The ceiling is the country's sales per m2 (USA measured, Egypt and Britain implied from rent and
   the band, labelled so) times the area; served is the crew's throughput. At the crew the unit NEEDS (headsForCeiling) served
   reaches the ceiling and the limit is 'floor'; one head short it is 'service'. The record is in the chain shop's names with
   unit 'money'. One reference area is used by the month and the crew (45 m2 for this trade). The ceiling is expected from
   the sourced row, never pinned to a catalogue number. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, shopCapacityV782, floorModelledAreaFor, findVentureRow } from '../src/systems/businessEngine.js';
import { REFERENCE_ROTA_AREA, SHOP_SALES_PER_M2_YEAR_V783, SHOP_RENT_PER_M2_V782, SHOP_OCCUPANCY_BAND_V782 } from '../src/data/ventureCatalog.js';

for (const country of ['usa', 'gbr', 'egy']) {
  const S = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7;
  const biz = createBusiness(S, 'retail_shop', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  assert.equal(floorModelledAreaFor(S, findVentureRow(S, 'retail_shop')), REFERENCE_ROTA_AREA, `${country}: one reference area, the month's 45 m2`);
  const m = SHOP_SALES_PER_M2_YEAR_V783[country];
  const perM2Month = m ? m.perM2Year / 12 : SHOP_RENT_PER_M2_V782[country].monthlyLocal / SHOP_OCCUPANCY_BAND_V782.mid;
  const cap = shopCapacityV782(S, biz);
  assert.equal(cap.ceiling, Math.round(perM2Month * biz.premises.areaM2), `${country}: ceiling is the sourced per m2 times the area`);
  assert.equal(cap.unit, 'money');
  /* v840 - THE LABEL COMES FROM THE ROW, NOT FROM THE ROW'S EXISTENCE. Every other figure in this test is derived from the row,
     and the label was the one thing that was not: a row meant 'measured', so a row that is itself a division (Egypt's ceiling is
     the sourced rent over the 8 per cent floor of the band) could only be labelled by pretending the division was a measurement.
     The row now declares its own kind, the card carries it, and this asserts the card says what the row says. Parent ruling,
     7 Dec 2026: the ceiling moves to rent over 0.08. */
  assert.equal(cap.ceilingBasis, m ? (m.kind || 'measured') : 'implied', `${country}: a measurement and an inference are told apart`);
  for (const k of ['wantedUnits', 'unitsMonth', 'serviceUnits', 'lostUnits', 'limit']) assert.ok(k in cap, `${country}: chain field ${k}`);
  /* WHICH CAPACITY BINDS IS A RELATIONSHIP, NOT A WORD. It used to be the crew in every country, because the served figure was
     the ceiling over a judged reference crew. v798 sourced that figure for the United States (Census SUSB 2022, 369,697 USD of
     sales a head a year), so the opening counter rota there already serves the ceiling and the floor binds; where the per-head is
     still v783's implied derivation (Egypt, Britain) the opening rota is below what the floor needs and the crew binds. The test
     asserts whichever the two figures say, and that the month serves what the lower one allows. */
  const bindsByCrew = cap.headsNow < cap.headsForCeiling;
  assert.equal(cap.limit, bindsByCrew ? 'service' : 'floor', `${country}: the limit names the lower capacity (heads now ${cap.headsNow}, needed ${cap.headsForCeiling})`);
  if (bindsByCrew) assert.ok(cap.takings < cap.ceiling, `${country}: a crew-bound month serves less than the ceiling`);
  else assert.equal(cap.takings, cap.ceiling, `${country}: a floor-bound month serves the ceiling`);
  /* at full staffing the floor binds, one head short the crew does */
  const fill = n => { biz.staff = Array.from({ length: n }, (_, i) => ({ id: 'x' + i, role: 'sales', wageLocal: 1 })); };
  fill(cap.headsForCeiling - 1);
  const full = shopCapacityV782(S, biz);
  assert.ok(full.serviceUnits >= full.ceiling, `${country}: at full staffing served reaches the ceiling (${full.serviceUnits} vs ${full.ceiling})`);
  assert.equal(full.limit, 'floor');
  assert.equal(full.takings, full.ceiling);
  assert.equal(full.lostUnits, 0);
  fill(cap.headsForCeiling - 2);
  const short = shopCapacityV782(S, biz);
  assert.equal(short.limit, 'service', `${country}: one head short, the crew binds`);
  assert.ok(short.lostUnits > 0 && short.takings < short.ceiling);
}
console.log('v783 ok');
