/* v657/v658 - 2020 AND 2021-ON BUSINESS PROFIT TAX STAYS OFF THE LAW 26/2020 WAGE PAYROLL. v655 moved 2020 wages onto computeEgyptPayroll and
   the routing line took the profit tax with it (same fault class as v651). Figures measured on 83bedcf5 (before v655), birth year 1970
   fixtures, monthly profit 400 / 1500 / 6000, month 6. 2021 has always read computeEgyptPayroll for profit tax and is pinned as it was. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
import { computeMonthlyNetPay } from '../src/data/economy.js';
/* v658 UPDATED THE 2021 PIN: it was [0, 0, 282], the wage payroll's answer, which was the fault (profit tax read computeEgyptPayroll). 2021 on now
   takes the generic bracket path like 2019 and 2020: 2021 [0,17,858], 2022 [0,13,848], 2026 [0,0,346]. Measured, not hand-derived: the generic path
   scales the 2026 Law 7/2024 bands by the year's wage factor. */
/* v658 final: company tax, 22.5% of profit from 2016: 400 a month = 4,800 x 22.5% / 12 = 90; 1,500 -> 337.5 -> 338; 6,000 -> 1,350. */
/* v674i - THE PATH WAS REPLACED BY THE RULING, NOT BY A FAULT. The player's shop is a sole trade, so its profit takes the personal
   bands with the 20,000 a year personal exemption applied before the brackets, and no social insurance (Egypt's bands: PwC Egypt
   individual summary, read 5 December 2026; the 20,000 exemption: Law 7 of 2024, Deloitte Middle East, 4 April 2024). The corporate
   figures these rows used to pin are gone because he owns no company. For years before 2026 the bands and the exemption are the 2026
   figures multiplied by wageFactor, a game device, not the statute. The figures below are hand-derived from the bands and the scaled
   exemption, not read off the code; at 6,000 a month in 2026, 72,000 less the 20,000 exemption leaves 52,000, of which 40,000 is at 0%
   and 12,000 at 10%, so 1,200 a year and 100 a month. The assertions were not weakened: same years, same three profits, same equality. */
const BEFORE = { 2019: [0, 0, 824], 2020: [0, 0, 767], 2021: [0, 0, 724], 2022: [0, 0, 710], 2026: [0, 0, 100] };
for (const y of [2019, 2020, 2021, 2022, 2026]) {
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
