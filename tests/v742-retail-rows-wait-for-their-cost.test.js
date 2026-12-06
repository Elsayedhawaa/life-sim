import assert from'node:assert/strict';
import{unitPriceFor}from'../src/data/unitPrices.js';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
/* v742 - A UNIT ROW IS A PRICE AND THE COST OF THE THING IT SELLS, AND RETAIL HAS NO SOURCED COST YET.
   Applying the sourced 4.22 item price against an item cost that had not moved took a British shop from -231 a month to -7,276.
   That is half a pair, not a correction. The rows ship as data marked wired:false and the month ignores them until the cost
   basis arrives in the same commit as the price. */
for (const c of ['gbr', 'usa']) {
  const row = unitPriceFor('retail', c);
  assert.ok(row, c + ': the retail row exists as data');
  assert.equal(row.wired, false, c + ': and it says it is not wired yet');
  const S = createNewLifeState({ country: c, seed: 5 }); ensureExtendedState(S); S.player.age = 40; S.year = 2026; S.month = 1; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', 1);
  assert.ok(b.enterprise.price > row.price * 3, c + ': the month does not take the unwired row, so the shop keeps its formula price (' + b.enterprise.price + ' against a row of ' + row.price + ')');
}
console.log('ok v742 retail rows wait for their cost');
