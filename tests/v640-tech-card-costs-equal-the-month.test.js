import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, findVentureRow, evaluateBusinessLaunch } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';

/* The launch card for a tech founder quotes the month it settles: the same costs and the same rent, in both countries. */
for (const country of ['usa', 'egy']) {
  const S = createNewLifeState({ country, seed: 94 }); ensureExtendedState(S);
  S.year = 2026; S.player.age = 30; S.money.cash = 1e9;
  const card = evaluateBusinessLaunch(S, findVentureRow(S, 'tech_founder'));
  createBusiness(S, 'tech_founder', 'Tiny Labs', { mode: 'full_time' });
  const b = S.career.businesses[0];
  S.month++;
  const pl = computeBusinessMonthFull(S, b);
  assert.ok(pl.costs > 0, country + ': the month has costs');
  assert.equal(card.trueMonthlyCostLocal, Math.round(pl.costs), country + ': the card total is the month\'s costs');
  assert.equal(card.monthlyCostFullTimeHomeSelf, Math.round(pl.costs), country + ': and so is the full-time line');
  assert.equal(card.rentEstimateLocal, pl.rent, country + ': and the rent');
}
console.log('A tech founder\'s launch card quotes the costs and rent the first month settles, USA and Egypt.');
