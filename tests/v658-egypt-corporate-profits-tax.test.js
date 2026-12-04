/* v658 - EGYPT CORPORATE PROFITS TAX, per year, hand oracles. The shop is a company, so its profit is taxed on its own, not on the wage payroll. */
import assert from 'node:assert/strict';
import { egyptCorporateProfitTaxAnnual as T, egyptCorporateProfitTaxLabel as L, computeMonthlyNetPay } from '../src/data/economy.js';
const eq = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} != ${b}`);
/* up to 2004: 40% + 2% above 18,000 a year. 100,000 -> 40,000 + 2% x 82,000 = 41,640. At exactly 18,000 no duty: 7,200. */
eq(T(100000, 1996), 41640, '1996 at 100,000'); eq(T(18000, 2000), 7200, '2000 at 18,000'); eq(T(18010, 2000), 7204 + 0.2, '2000 at 18,010');
/* 2005-2012: 20%. 100,000 -> 20,000. */
eq(T(100000, 2005), 20000, '2005'); eq(T(100000, 2012), 20000, '2012');
/* 2013: 20% to 10m, 25% above: 12,000,000 -> 2,000,000 + 500,000. */
eq(T(12e6, 2013), 2500000, '2013 at 12m');
/* 2014: 25% to 1m, 30% above: 1,500,000 -> 250,000 + 150,000. */
eq(T(1.5e6, 2014), 400000, '2014 at 1.5m');
/* 2015 takes the 1 July rate, 25%; 2016 on 22.5%. */
eq(T(100000, 2015), 25000, '2015'); eq(T(100000, 2016), 22500, '2016'); eq(T(100000, 2026), 22500, '2026');
/* base rounds down to 10 (art. 49): 100,009 -> 100,000 */
eq(T(100009, 2020), 22500, 'rounding');
/* the wage side did not move: 2020 gross 8,000 pays tax 639.75 */
assert.equal(computeMonthlyNetPay(8000, 'egy', 2020, true, null).incomeTax, 639.75);
/* the printed line names the rate for the year */
assert.match(L(1998), /40 percent plus 2 percent development duty/); assert.match(L(2008), /20 percent/); assert.match(L(2013), /25 percent above 10 million/);
assert.match(L(2014), /30 percent above 1 million/); assert.match(L(2015), /25 percent of profit/); assert.match(L(2021), /22\.5 percent/);
console.log('v658 ok');
