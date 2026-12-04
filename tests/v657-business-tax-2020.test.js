/* v657 - 2020 BUSINESS PROFIT TAX STAYS OFF THE LAW 26/2020 WAGE PAYROLL. v655 moved 2020 wages onto computeEgyptPayroll and
   the routing line took the profit tax with it (same fault class as v651). Figures measured on 83bedcf5 (before v655), birth year 1970
   fixtures, monthly profit 400 / 1500 / 6000, month 6. 2021 has always read computeEgyptPayroll for profit tax and is pinned as it was. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
import { computeMonthlyNetPay } from '../src/data/economy.js';
const BEFORE = { 2019: [0, 45, 944], 2020: [0, 28, 888], 2021: [0, 0, 282] };
for (const y of [2019, 2020, 2021]) {
  [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 }));
    S.year = y; S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}`);
  });
}
/* the wage side of 2020 is the v655 payroll and does not move. Hand oracle, gross 8,000: insurance 11% of the 7,000 cap = 770 a month;
   annual base 96,000 - 9,240 - 9,000 exemption = 77,760; bands 15,000 at 0, 15,000 at 2.5% = 375, 15,000 at 10% = 1,500,
   15,000 at 15% = 2,250, 17,760 at 20% = 3,552; total 7,677 / 12 = 639.75 a month. */
assert.equal(computeMonthlyNetPay(8000, 'egy', 2020, true, null).incomeTax, 639.75, '2020 wage tax at 8,000');
console.log('v657 ok');
