/* v783 - THE FLOOR SETS THE CEILING AND THE CREW SETS WHAT IS SERVED, and the limit names which one bound the month.
   Parent ruling, 6 Dec 2026. The ceiling is the country's sales per m2 (USA measured, Egypt and Britain implied from rent and
   the band, labelled so) times the area; served is the crew's throughput. At the crew the unit NEEDS (headsForCeiling) served
   reaches the ceiling and the limit is 'floor'; one head short it is 'service'. The record is in the chain shop's names with
   unit 'money'. One reference area is used by the month and the crew (45 m2 for this trade). The ceiling is expected from
   the sourced row, never pinned to a catalogue number. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, shopCapacityV782, shopCeilingForAreaV783, floorModelledAreaFor, findVentureRow } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { REFERENCE_ROTA_AREA, SHOP_SALES_PER_M2_YEAR_V783, SHOP_RENT_PER_M2_V782, SHOP_OCCUPANCY_BAND_V782 } from '../src/data/ventureCatalog.js';

/* Margin rules re-cut: retail_shop settles from its own shelf-pack catalogue now, so the parallel money capacity
   record is dead by design (shopCapacityV782 excludes catalogue trades; the chain counts items). The floor ceiling
   survives as the door anchor: per-m2 row times area equals the stored monthlyRev, basis labelled from the row.
   The settled month's chain names the binding side in items. */
for (const country of ['usa', 'gbr', 'egy']) {
  const S = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7;
  const biz = createBusiness(S, 'retail_shop', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  biz.floorCapacityV687 = true;
  assert.equal(floorModelledAreaFor(S, findVentureRow(S, 'retail_shop')), REFERENCE_ROTA_AREA, `${country}: one reference area, the month's 45 m2`);
  const m = SHOP_SALES_PER_M2_YEAR_V783[country];
  const perM2Month = m ? m.perM2Year / 12 : SHOP_RENT_PER_M2_V782[country].monthlyLocal / SHOP_OCCUPANCY_BAND_V782.mid;
  const ceiling = shopCeilingForAreaV783(country, biz.premises.areaM2, 'retail_shop');
  assert.equal(ceiling, Math.round(perM2Month * biz.premises.areaM2), `${country}: ceiling is the sourced per m2 times the area`);
  assert.equal(biz.monthlyRev, ceiling, `${country}: the door anchor is that ceiling (${biz.monthlyRev} vs ${ceiling})`);
  assert.equal(shopCapacityV782(S, biz), null, `${country}: no parallel money record for a catalogue trade`);
  const pl = computeBusinessMonthFull(S, biz);
  assert.equal(pl.unitCapacity, null, `${country}: the month carries no money capacity record`);
  for (const k of ['wantedUnits', 'unitsMonth', 'serviceUnits', 'lostUnits', 'limit']) assert.ok(k in pl.chain, `${country}: chain field ${k}`);
  assert.ok(['people', 'service', 'stock'].includes(pl.chain.limit), `${country}: limit names the binding side (${pl.chain.limit})`);
  assert.ok(pl.revenue > 0, `${country}: the catalogue month settles (${pl.revenue})`);
}
console.log('v783 ok');
