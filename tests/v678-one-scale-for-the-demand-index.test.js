import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { catalogMonth } from '../src/systems/businessCatalog.js';
import { catalogPriceLocal } from '../src/systems/catalogPrice.js';
import { getVentureCatalog, unitCostOf } from '../src/data/ventureCatalog.js';

const S = createNewLifeState({ country: 'gbr', seed: 678 });
ensureExtendedState(S);
S.year = 1998; S.month = 5;

function bizOf(typeId, extra = {}) {
  return {
    id: 'biz_scale', typeId, country: 'gbr', figuresCurrency: 'gbr', city: 'Manchester',
    monthlyRev: 28206, staff: [], shelf: {}, mode: 'full_time', repeatRate: 0.83, ...extra
  };
}

// 1. ONE SCALE: A MONTH TRADING AT ITS OWN BASELINE READS 1.0, AND THE INDEX IS LINEAR IN THE MONTH.
{
  const biz = bizOf('software_studio');
  const lp = usd => catalogPriceLocal(S, biz, usd);
  const atBaseline = catalogMonth(biz, biz.monthlyRev, lp);
  assert.ok(atBaseline, 'a studio with a catalogue settles');
  assert.equal(atBaseline.demandIndex, 1, 'a month trading at the venture\'s own baseline is an index of 1');
  const double = catalogMonth(biz, biz.monthlyRev * 2, lp);
  assert.equal(double.demandIndex, 2, 'twice the baseline month is twice the index');
  const half = catalogMonth(biz, biz.monthlyRev / 2, lp);
  assert.equal(half.demandIndex, 0.5, 'and half is half');
}

// 2. A BUSINESS WITH NO STORED REVENUE STILL DIVIDES BY THE CATALOGUE'S OWN BASE, NOT BY ZERO.
{
  const biz = bizOf('software_studio', { monthlyRev: 0 });
  const lp = usd => catalogPriceLocal(S, biz, usd);
  const cat = getVentureCatalog('software_studio');
  const baseRev = cat.items.reduce((s, i) => s + i.baselineUnitsPerMonth * lp(i.priceUsd2026), 0);
  const pl = catalogMonth(biz, baseRev, lp);
  assert.ok(pl, 'the catalogue still settles');
  assert.ok(Math.abs(pl.demandIndex - 1) < 1e-9, 'and a month equal to the catalogue base reads 1.0');
}

// 3. A SHOP WITH NO SHELF IS CHARGED GOODS FOR THE UNITS ITS CATALOGUE SELLS, NOT A MULTIPLE OF THEM.
{
  const biz = bizOf('cafe', {
    shelf: {},
    staff: [
      { role: 'chef', wageLocal: 1520, skill: 55 },
      { role: 'waiter', wageLocal: 760, skill: 55 }
    ]
  });
  const lp = usd => catalogPriceLocal(S, biz, usd);
  const pl = catalogMonth(biz, biz.monthlyRev, lp);
  assert.ok(pl && pl.cogs != null, 'the month reports a goods line');
  const cat = getVentureCatalog('cafe');
  const baselineGoods = cat.items.reduce((s, i) => s + i.baselineUnitsPerMonth * unitCostOf(i, biz), 0);
  const ratio = pl.cogs / Math.max(1, baselineGoods);
  assert.ok(ratio > 0.5 && ratio < 2,
    `at index 1 the goods line must be the catalogue's own baseline, not a multiple of it (goods ${pl.cogs}, baseline ${Math.round(baselineGoods)})`);
}

console.log('v678: one scale for the demand index - all assertions passed');
