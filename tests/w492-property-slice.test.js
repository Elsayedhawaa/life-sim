// w492: the Phase A slice. Buy a plot in Alexandria, build one apartment block on a month timeline with staged
// payments, and get units with a size, rent and sale price that can be rented out or sold. Sourced figures only.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getMarket } from '../src/data/propertyMarket.js';
import { landPricePerSqm, plotPrice, buildMonths, buyPlot, startProject, advancePropertyDevelopment, rentUnit, sellUnit, propertyDevSummary } from '../src/systems/propertyDev.js';
const egy = getMarket('egy', 2026, 'alexandria');
assert.equal(landPricePerSqm(egy), 5000, 'Alexandria land is the residual until its figure is measured');
assert.equal(landPricePerSqm(getMarket('egy', 2026, 'cairo')), 25000, 'Cairo uses the sourced land figure');
assert.equal(plotPrice(egy, 600, 5), 5000 * 600 * 5, 'plot price is land per sqm x size x floors');
assert.equal(buildMonths(5), 11, 'six months plus one per floor');
function fresh(country = 'egy') {
  const S = createNewLifeState({ country, seed: 5 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e10; return S;
}
const S = fresh();
const bought = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
assert.ok(bought.ok, bought.msg);
assert.equal(S.propertyDev.plots.length, 1);
const started = startProject(S, bought.plot.id, { unitTypeId: 'apartment' });
assert.ok(started.ok, started.msg);
const p = S.propertyDev.projects[0];
assert.equal(p.buildCostTotal, 15000 * 600 * 5, 'build cost is the sourced E£15,000 per sqm x buildable area');
assert.equal(p.sellableArea, 2460, 'net-to-gross 0.82 of the 3,000 sqm build');
assert.equal(p.unitsPlanned, 16, '2,460 sellable sqm at the 150 sqm Alexandria unit');
assert.equal(p.totalMonths, 11);
let months = 0;
while (!p.done && months < 30) { advancePropertyDevelopment(S); months++; }
assert.ok(p.done, 'the build finishes');
assert.equal(months, 11, 'it takes the stated months');
assert.equal(S.propertyDev.units.length, 16, 'every unit lands in the portfolio');
const u = S.propertyDev.units[0];
assert.equal(u.sizeSqm, 150);
assert.equal(u.monthlyRent, 22750, 'a 150 sqm unit rents at the Alexandria reference figure');
assert.equal(u.salePrice, Math.round(egy.newBuildPricePerSqm * 150), 'sale price is the sourced price per sqm x size');
assert.ok(Math.abs(p.paidSoFar - p.buildCostTotal) < 1e-6, 'the whole build cost is paid by completion');
assert.ok(rentUnit(S, u.id).ok);
const beforeRent = S.money.cash;
advancePropertyDevelopment(S);
assert.equal(S.money.cash, beforeRent + 22750, 'a rented unit pays its rent each month');
const saleBefore = S.money.cash;
assert.ok(sellUnit(S, u.id).ok);
assert.equal(S.money.cash, saleBefore + u.salePrice, 'selling a unit pays its sale price');
assert.equal(propertyDevSummary(S).units, 15, 'a sold unit leaves the portfolio');
/* a plot in a country with no sourced figures cannot be bought */
const S2 = fresh();
const noMarket = buyPlot(S2, { country: 'uk', era: 2010, city: 'london', sizeSqm: 400, floors: 4 });
assert.equal(noMarket.ok, false, 'uk 2010 has no sourced market, so the buy is refused rather than priced');
/* a market with no land price refuses readably instead of failing on a missing number */
for (const [country, era, city] of [['ind', 2026, null], ['gbr', 2010, 'london']]) {
  const Sx = fresh(country);
  const r = buyPlot(Sx, { country, era, city, sizeSqm: 400, floors: 3 });
  assert.equal(r.ok, false, country + ' ' + era + ' refuses without a land price');
  assert.ok(/land/i.test(r.msg), country + ' ' + era + ' explains the land price gap: ' + r.msg);
  if (country === 'ind') assert.ok(/valuation floor/i.test(r.msg), 'India says why it refuses, not just that it refuses');
}
/* the reviewer's case: 1,000 sqm plot, five floors, Alexandria, 27 units at 0.82 */
{
  const S4 = fresh();
  const b4 = buyPlot(S4, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 1000, floors: 5 });
  assert.ok(b4.ok, b4.msg);
  assert.ok(startProject(S4, b4.plot.id, { unitTypeId: 'apartment' }).ok);
  const p4 = S4.propertyDev.projects[0];
  assert.equal(p4.buildArea, 5000);
  assert.equal(p4.sellableArea, 4100);
  assert.equal(p4.unitsPlanned, 27, '5,000 sqm gross at 0.82 gives 27 units of 150 sqm, not 33');
}
/* the reviewer's stall case: 40,000,000 cash against a 45,000,000 build */
{
  const S5 = fresh();
  const b5 = buyPlot(S5, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
  assert.ok(b5.ok, b5.msg);
  assert.ok(startProject(S5, b5.plot.id, { unitTypeId: 'apartment' }).ok);
  S5.money.cash = 40000000;
  let stalledSeen = null;
  for (let m = 0; m < 20 && !S5.propertyDev.projects[0].done; m++) {
    advancePropertyDevelopment(S5);
    const st = S5.propertyDev.projects[0].stalled;
    if (st && !stalledSeen) stalledSeen = st;
  }
  assert.ok(stalledSeen, 'a 40M cash build shows a stall rather than freezing');
  assert.ok(stalledSeen.amountDue > 0 && stalledSeen.shortfall > 0, 'the stall carries the amount due and the shortfall');
  assert.ok(!S5.propertyDev.projects[0].done, 'and the build has not silently finished');
}
/* a shortfall stalls the build visibly instead of skipping the month in silence */
const S3 = fresh();
const b3 = buyPlot(S3, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
assert.ok(b3.ok, b3.msg);
assert.ok(startProject(S3, b3.plot.id, { unitTypeId: 'apartment' }).ok);
S3.money.cash = 0;
advancePropertyDevelopment(S3);
const stalled = S3.propertyDev.projects[0];
assert.ok(stalled.stalled, 'a build with no cash reports a stall');
assert.ok(stalled.stalled.shortfall > 0, 'the stall says how much is short');
assert.equal(stalled.monthsLeft, stalled.totalMonths, 'a stalled month does not advance');
S3.money.cash = 1e9;
advancePropertyDevelopment(S3);
assert.equal(stalled.stalled, null, 'paying clears the stall');
assert.equal(stalled.monthsLeft, stalled.totalMonths - 1, 'and the build moves again');
/* Japan and the USA build on their sourced land, and the margins land where the reviewer expects */
for (const [country, city, era, expectMargin] of [['jpn', 'tokyo', 2026, 34], ['usa', null, 2026, 13]]) {
  const Sy = fresh(country);
  const by = buyPlot(Sy, { country, era, city, sizeSqm: 500, floors: 4 });
  assert.ok(by.ok, country + ' plot: ' + by.msg);
  const mk = getMarket(country, era, city);
  const margin = (mk.newBuildPricePerSqm - (mk.landPricePerSqm + mk.constructionCostPerSqm)) / mk.newBuildPricePerSqm * 100;
  assert.ok(Math.abs(margin - expectMargin) < 2, country + ' margin ' + margin.toFixed(1) + '% near the expected ' + expectMargin + '%');
  assert.ok(startProject(Sy, by.plot.id, { unitTypeId: 'apartment' }).ok, country + ' build starts');
}
console.log('w492 ok - plot', bought.plot.landCost, 'build', p.buildCostTotal, 'units', 16, 'rent', u.monthlyRent, 'sale', u.salePrice);
