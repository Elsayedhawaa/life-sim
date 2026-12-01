// w476: goods cost follows units sold. Default prices keep the old total cost exactly (pinned to main); a price move changes profit.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { setItemPriceMult } from '../src/systems/businessCatalog.js';
const MAIN_COSTS = [37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401, 37401];
const MAIN_PROFIT = [-11200, -1324, 642, -9816, -13620, -1821, -11978, -10197, -13205, -9433, -12493, -9193, -13177, -2070];
function run(mult) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'cafe', 'T'); const biz = S.career.businesses[0];
  if (mult) setItemPriceMult(biz, 'latte', mult);
  const out = [];
  for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; out.push(computeBusinessMonth(S, biz)); }
  return out;
}
const def = run(0);
assert.deepEqual(def.map(p => p.costs), MAIN_COSTS, 'default costs identical to main');
assert.deepEqual(def.map(p => p.profit), MAIN_PROFIT, 'default profit identical to main');
const up = run(2), down = run(0.5);
for (let i = 0; i < 14; i++) {
  assert.notEqual(up[i].profit, def[i].profit); assert.notEqual(down[i].profit, def[i].profit);
  assert.ok(up[i].costs < def[i].costs, 'dearer latte sells fewer, so goods cost falls');
  assert.ok(down[i].costs > def[i].costs, 'cheaper latte sells more, so goods cost rises');
  assert.ok(up[i].revenue !== def[i].revenue && down[i].revenue !== def[i].revenue);
}
console.log('w476 ok');
