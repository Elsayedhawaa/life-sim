// Launching a business and selling it in the same month must not make money, and the "profitable sale" achievement must still match a sale line with a suffix.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { launchSmallBusiness } from '../src/systems/careerEducationEngine.js';
import { sellBusiness } from '../src/systems/businessEngine.js';
import { businessValuation } from '../src/data/businessValuation.js';
import { evaluateProgress, getProgress } from '../src/systems/progressEngine.js';
for (const [country, year] of [['egy', 2025], ['usa', 2025], ['egy', 2009]]) {
  const S = createNewLifeState({ seed: 777, country, birthYear: 1990, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' }); ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = 35; S.money.cash = 5e6;
  const before = S.money.cash; {const _r=launchSmallBusiness(S, 'cafe', 'Flip', { mode: 'part_time' });assert.ok(_r.ok,"launchSmallBusiness(S, 'cafe', 'Flip', { mode: 'part_time' }) refused: "+_r.msg);}
  const biz = S.career.businesses[0]; evaluateProgress(S);
  {const _r=sellBusiness(S, biz.id);assert.ok(_r.ok,"sellBusiness(S, biz.id) refused: "+_r.msg);}
  assert.ok(S.money.cash < before, `${country} ${year}: instant launch-and-sell loses money (before ${before}, after ${S.money.cash})`);
}
// A business that has traded counts its earnings.
const T = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990 }); ensureExtendedState(T);
const fresh = { capitalInvested: 1000000, staff: [], monthlyRev: 400000, monthlyCost: 100000 };
const traded = { ...fresh, lastPL: { net: 250000 } };
/* v624 - ONE MONTH OF PROFIT STILL RAISES THE VALUE, AND THE RULE NOW SAYS BY HOW MUCH. The earnings term is the average
   of the months that settled, ramped in linearly (33.6 x min(1, settled / 12)), so a single settled month of 250,000 adds
   250,000 x 33.6 / 12 = 700,000 on top of the 0.7 x capital asset line. The old assertion demanded strictly more than
   double, which the ramp lands on exactly; the figure is pinned instead. */
assert.equal(businessValuation(traded) - businessValuation(fresh), Math.round(250000 * 33.6 / 12), 'one settled month of profit adds its share of the multiple');
assert.ok(businessValuation(traded) > businessValuation(fresh), 'a month of real profit raises the value');
// Achievement: the sale line carries ", after unpaid bills" and still counts when the price beat the capital.
const P = createNewLifeState({ seed: 777, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' }); ensureExtendedState(P);
P.year = 2025; P.month = 1; P.player.age = 35; P.money.cash = 5e6; launchSmallBusiness(P, 'cafe', 'Good Cafe', { mode: 'part_time' });
const pb = P.career.businesses[0]; evaluateProgress(P); pb.lastPL = { net: 400000, revenue: 900000, costs: 500000 }; pb.monthlyRev = 900000;
{const _r=sellBusiness(P, pb.id);assert.ok(_r.ok,"sellBusiness(P, pb.id) refused: "+_r.msg);} evaluateProgress(P);
assert.ok((getProgress(P).earned || []).some((e) => e.id === 'business_sold_profit'), 'profitable sale earns the achievement');
// Negative cases: an instant loss sale, and a sale whose unpaid bills eat the price, must not earn the achievement.
const earned = (X) => (getProgress(X).earned || []).some((e) => e.id === 'business_sold_profit');
for (const debt of [0, 5e6]) {
  const N = createNewLifeState({ seed: 778, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' }); ensureExtendedState(N);
  N.year = 2025; N.month = 1; N.player.age = 35; N.money.cash = 5e6; launchSmallBusiness(N, 'cafe', 'Loss Cafe', { mode: 'part_time' });
  const nb = N.career.businesses[0]; evaluateProgress(N); nb.debtLocal = debt;
  {const _r=sellBusiness(N, nb.id);assert.ok(_r.ok,"sellBusiness(N, nb.id) refused: "+_r.msg);} evaluateProgress(N);
  assert.ok(!earned(N), `loss sale (debt ${debt}) must not earn sold-for-profit`);
}
console.log('business flip + sold-profit OK');
