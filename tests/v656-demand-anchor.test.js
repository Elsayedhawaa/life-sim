import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import * as M from '../src/systems/businessManager.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { demandChain, HOME_SHARE, FRONTAGE_MAX } from '../src/systems/companyDemandChain.js';
import { cityMedianDistrictPop } from '../src/systems/companyDemandChain.js';
import { DISTRICT_CENSUS, populationFactor } from '../src/data/supermarketDemand.js';
import { TURNOVER_PER_FTE_HEAD_2026, turnoverPerHeadYear, anchoredMonthlyDemand, anchoredShopMonthlyDemand, anchorCeilingRatio, referenceRotaFor } from '../src/data/ventureCatalog.js';

/* v656 - THE DOOR'S LEVEL IS THE TRADE'S OWN TURNOVER PER FULL-TIME HEAD.
   Source: Companies House filed accounts, SIC 56102, 689 companies, turnover per employee LQ 25,924 / median 37,333 / UQ 44,823 GBP,
   https://compdex.ai/sector/56102 (read 4 December 2026), converted to a full-time head with the ONS BRES part-time share (58%).
   Before this commit a two-person Manchester roastery booked 28,016 GBP a month, about 168,000 a year per employee: 4.5 times the
   filed median, which is why it could not pay a wage bill. */

/* the figures the level reads */
/* country gaps A generated the other 13 by the same converted-and-scaled
   rule; the original five rows stay exact */
assert.deepEqual(
  Object.fromEntries(['gbr', 'usa', 'egy', 'tur', 'jpn'].map(id => [id, TURNOVER_PER_FTE_HEAD_2026[id]])),
  { gbr: 51211, usa: 91325, egy: 267421, tur: 802265, jpn: 6462646 });
assert.equal(Object.keys(TURNOVER_PER_FTE_HEAD_2026).length, 18, 'every country has its own turnover row');
assert.equal(anchoredMonthlyDemand('gbr', 2026, 2), Math.round(2 * turnoverPerHeadYear('gbr', 2026) / 12));
/* cross-check only, never the anchor: the wage over the ONS 33.7% share reads above the filed upper quartile (44,823 x 1.372) */
assert.ok(24564 / 0.337 > 44823 * (51211 / 37333), 'wage over staff share is not a turnover measurement');
/* the ceiling: UK is the sourced upper quartile over the median; every other country is the labelled 1.2 assumption */
assert.ok(Math.abs(anchorCeilingRatio('gbr') - 44823 / 37333) < 1e-12);
for (const c of ['usa', 'egy', 'tur', 'jpn']) assert.equal(anchorCeilingRatio(c), 1.2, c);

/* the chain: the anchor's passers-by ARE the footfall of a 45 m2 unit in a median district, to the unit */
const S0 = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S0); S0.year = 2026;
const mk = (premises, extra = {}) => ({ typeId: 'cafe', country: 'egy', city: null, premises, ...extra });
const run = (b, anchor = 1000) => demandChain(S0, b, { anchorFootfallDay: anchor });
const unit = { kind: 'rented', areaM2: 45 };
const median = cityMedianDistrictPop(null, 'egy');
assert.ok(median > 0, 'Egypt has a census median');
assert.equal(run(mk(unit)).footfallDay, 1000, 'a shop with no district reads exactly the anchor at 45 m2');
/* a district exactly at the median (grown the same way) reads 1.0; a tiny one is clamped at 0.6, a huge one at 1.6 */
const medianName = Object.keys(DISTRICT_CENSUS).find(d => DISTRICT_CENSUS[d].pop === median && DISTRICT_CENSUS[d].city !== undefined) || Object.keys(DISTRICT_CENSUS).find(d => DISTRICT_CENSUS[d].pop === median);
if (medianName) assert.ok(Math.abs(run(mk({ ...unit, district: medianName })).footfallDay - 1000) < 1e-6, 'the median district is 1.0');
const pops = Object.entries(DISTRICT_CENSUS).map(([n, r]) => [n, Number(r.pop) || 0]).sort((a, b) => a[1] - b[1]);
const lo = run(mk({ ...unit, district: pops[0][0] })).footfallDay, hi = run(mk({ ...unit, district: pops[pops.length - 1][0] })).footfallDay;
assert.ok(lo >= 600 - 1e-6 && hi <= 1600 + 1e-6, `modulation stays in 0.6 to 1.6: ${lo} ${hi}`);
/* a home business reads 0.3 of the street unit (ASSUMPTION, HOME_SHARE), a bigger unit rides the capped frontage factor */
assert.equal(HOME_SHARE.value, 0.3);
assert.ok(Math.abs(run(mk({ kind: 'home' })).footfallDay - 300) < 1e-9, 'home reads three in ten of the street');
assert.ok(Math.abs(run(mk({ kind: 'rented', areaM2: 200 })).footfallDay - 1000 * FRONTAGE_MAX.value) < 1e-6, 'frontage stops at 1.41');
/* the ceiling in items: a shop cannot sell above the cap whatever the door brings */
assert.ok(run(mk(unit), 1e7).unitsMonth > 0);
const capped = demandChain(S0, mk(unit), { anchorFootfallDay: 1e7, anchorUnitsCap: 5000 });
assert.equal(Math.round(capped.unitsMonth), 5000, 'the ceiling holds');

/* through the real settle, a shop launched now: per head a year, as a multiple of the anchor, lies between 0.7 and the ceiling, at every
   size, and the role lift no longer stacks on top of it */
function shop(country, area, kind = 'rented') {
  const S = createNewLifeState({ country, seed: 5, familyTier: 'wealthy', birthYear: 1995 }); ensureExtendedState(S);
  S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 1e12;
  const bp = B.listAllBusinessVentures(S).find(b => b.id === 'cafe'); const ev = B.evaluateBusinessLaunch(S, bp);
  const sl = M.managerShortlist(S, { country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staffRoles: [] });
  B.createBusiness(S, 'cafe', 'T', { runBy: 'manager', manager: sl[2] || sl[0], mode: 'full_time' });
  const biz = S.career.businesses.at(-1);
  biz.premises = { kind, label: 'Unit', conditionPct: 90, valueLocal: 100000, monthlyRentLocal: 500, leaseMonthsLeft: 24, areaM2: area };
  /* v663 - THE ROTA FOLLOWS THE FLOOR. This fixture gives the shop a floor after it launched, so the rota has to be sized to
     that floor here as well: a 90 m2 unit staffed by the 45 m2 rota is capped at what five people can hand over, which is the
     model working, not the anchor failing. The ceiling is asserted on every size either way. */
  const wantHeads = referenceRotaFor('cafe', area);
  if (biz.staff.length > wantHeads) biz.staff = biz.staff.slice(0, wantHeads);
  while (biz.staff.length < wantHeads) biz.staff.push({ ...biz.staff[0], id: biz.staff[0].id + '-' + biz.staff.length });
  for (const k of Object.keys(biz.shelf || {})) biz.shelf[k] = 5e9;
  /* Weak2 repin: anchor is a settled month; age fixture past opening ramp. */
  biz.foundedYear -= 2; biz.premises.rentedYear = (biz.premises.rentedYear ?? S.year) - 2;
  return { S, biz };
}
assert.equal(shop('gbr', 45).biz.demandAnchorV656, true, 'a shop launched now carries the flag');
for (const c of ['gbr', 'usa', 'egy', 'tur', 'jpn']) {
  const anchor = TURNOVER_PER_FTE_HEAD_2026[c];
  for (const area of [20, 45, 90, 200]) {
    const { S, biz } = shop(c, area);
    /* the ceiling bounds what the shop earns; the season and the weather are shocks after it (Egypt has a season table), so they are switched off here */
    const pl = computeBusinessMonthFull(S, biz, { varianceOff: ['season', 'weather'] });
    /* v663 - THE CEILING IS ON THE SHOP'S OWN MONTH, NOT ON A HEADCOUNT. The level is the trade's turnover per head at the
       reference rota for this floor (anchoredShopMonthlyDemand), so the ceiling is that month times the sourced upper-quartile
       ratio. Reading it per head compared a shop of one size against a figure that now scales with the floor, which is why
       this assertion failed on a 45 m2 unit after the per-shop change. */
    const shopAnchor = anchoredShopMonthlyDemand(c, 2026, 'cafe', area);
    const ceiling = shopAnchor * anchorCeilingRatio(c);
    assert.ok(pl.revenue <= ceiling * 1.005, `${c} ${area} m2 reads ${pl.revenue} above the ceiling ${Math.round(ceiling)}`);
    if (area >= 45) assert.ok(pl.revenue >= 0.7 * shopAnchor, `${c} ${area} m2 reads ${pl.revenue}, far under the anchor ${shopAnchor}`);
  }
}
{ /* the role and decision lift does not stack: a demand boost passed to the month changes nothing on an anchored shop */
  const a = shop('gbr', 45), b = shop('gbr', 45);
  const plain = B.computeBusinessMonth(a.S, a.biz, {}).revenue;
  const boosted = B.computeBusinessMonth(b.S, b.biz, { demandBoost: { mult: 2, add: 50000 } }).revenue;
  assert.equal(boosted, plain, 'the boost does not ride above the anchor');
}
{ /* a shop already on the books keeps the old door: no flag, no anchor */
  const a = shop('gbr', 45), b = shop('gbr', 45);
  delete b.biz.demandAnchorV656;
  const on = computeBusinessMonthFull(a.S, a.biz).chain.footfallDay, off = computeBusinessMonthFull(b.S, b.biz).chain.footfallDay;
  assert.notEqual(Math.round(on), Math.round(off), 'a shop opened before v656 is not re-sized');
}
/* the ONE NAMED EXCEPTION (parent ruling, 4 Dec 2026): a signed big client is paid-for demand, so it takes a flagged shop above the demand
   ceiling, but never above what the shop can serve; marketing and roles stay excluded */
{
  const a = shop('gbr', 45), b = shop('gbr', 45);
  a.S.month++; b.S.month++; a.biz.rngLock = 1; b.biz.rngLock = 1;
  const base = computeBusinessMonthFull(a.S, a.biz);
  b.biz.standingClient = { mult: 1.5, fromIdx: 0, untilIdx: 1e9 };
  const signed = computeBusinessMonthFull(b.S, b.biz);
  assert.ok(signed.revenue > base.revenue, 'a signed contract pays on a flagged shop: ' + Math.round(base.revenue) + ' -> ' + Math.round(signed.revenue));
  b.biz.standingClient = { mult: 1000, fromIdx: 0, untilIdx: 1e9 }; b.S.month = a.S.month; b.biz.rngLock = 1;
  const huge = computeBusinessMonthFull(b.S, b.biz);
  assert.ok(huge.chain.unitsMonth <= (huge.chain.serviceUnits || Infinity) + 1, 'a contract never takes the month above what the shop can serve');
}
console.log('v656 demand anchor ok');
