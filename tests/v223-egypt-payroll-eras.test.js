import assert from 'node:assert/strict';
import { computeMonthlyNetPay } from '../src/data/economy.js';
const c = (g, y) => computeMonthlyNetPay(g, 'egy', y, true);
// Hand calc, Feb 2022, gross 8,019: ins 11% = 882.09 (under the 9,400 cap); annual taxable 96,228-10,585.08-9,000 = 76,642.92;
// 375 + 1,500 + 2,250 + 16,642.92*20% = 7,453.58 a year = 621.13 a month.
const a = c(8019, 2022); assert.equal(a.socialSecurity, 882.09); assert.ok(Math.abs(a.incomeTax - 621.13) < 0.05, 'tax ' + a.incomeTax);
// 2026 (Law 7/2024): 20,000 exemption, 40,000 zero band. 65,642.92 net: 1,500 + 10,642.92*15% -> 258.04/month.
assert.ok(Math.abs(c(8019, 2026).incomeTax - 258.04) < 0.05);
// insurable cap: 60,000 gross in 2021 pays 11% of 8,100, not of 60,000
assert.equal(c(60000, 2021).socialSecurity, 891); assert.equal(c(60000, 2026).socialSecurity, 1837);
// floor: tiny salary pays on the 1,200 minimum base in 2021
assert.equal(c(900, 2021).socialSecurity, 132);
// 2023 zero band 21,000 + 15,000 exemption: 3,000/month pays no tax
assert.equal(c(3000, 2023).incomeTax, 0);
// v654: UPDATED TO AN INTENDED BEHAVIOUR CHANGE. This line used to assert that 2019 stays on the legacy scaled table
// (incomeTax > 900; the legacy path gave 1,398.19 for gross 8,019). That legacy line is superseded: 2005 to 2019 now run on Law 91/2005
// art. 8 as amended (docs/egypt-tax-schedule-sources.md). Hand calc, 2019 (Law 97/2018, band-by-band discounts), gross 8,019:
// ins 11% = 882.09 (flat, no cap before 2020, named gap); annual 96,228 - 10,585.08 = 85,642.92; less the 7,000 exemption = 78,642.92,
// rounded down to 78,640. 8,000 free; 22,000 at 1.5% = 330; 15,000 at 8.25% = 1,237.50; 33,640 at 18.5% = 6,223.40; total 7,790.90 a year
// = 649.24 a month.
const old = c(8019, 2019); assert.ok(Math.abs(old.incomeTax - 649.24) < 0.005, 'Law 97/2018 figure for 2019: ' + old.incomeTax);
assert.equal(old.socialSecurity, 882.09);
// 2020 moved in v655 (Law 26/2020 for the whole year); see tests/v655-egypt-wage-tax-2020.test.js.
// expat pays no Egyptian social insurance
assert.equal(computeMonthlyNetPay(8019, 'egy', 2022, false).socialSecurity, 0);
console.log('egypt-payroll-eras OK');
