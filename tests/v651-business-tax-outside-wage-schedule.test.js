/* v651 - BUSINESS PROFIT TAX IS NOT ON THE EGYPT WAGE SCHEDULE. computeBusinessTax (businessEngine.js) owns it.
   The "before v650" figures below were measured on b2616494 (before v650); birth year 1970 fixtures. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
/* v658 UPDATED PINS: these were the old generic wage-bracket path (the 'before' figures), which was never a company tax. Now hand oracle, corporate profits tax on annual profit = 12 x monthly: 40% of the profit plus 2% of the part above 18,000 a year; 6,000 a month = 72,000: 28,800 + 1,080 = 29,880 / 12 = 2,490; 400: 1,920/12 = 160; 1,500 = 18,000: 7,200 / 12 = 600 (the 18,000 line is not exceeded). */
/* v674i - THE PATH WAS REPLACED BY THE RULING, NOT BY A FAULT. The player's shop is a sole trade, so its profit takes the personal
   bands with the 20,000 a year personal exemption applied before the brackets, and no social insurance (Egypt's bands: PwC Egypt
   individual summary, read 5 December 2026; the 20,000 exemption: Law 7 of 2024, Deloitte Middle East, 4 April 2024). The corporate
   figures these rows used to pin are gone because he owns no company. For years before 2026 the bands and the exemption are the 2026
   figures multiplied by wageFactor, a game device, not the statute. The figures below are hand-derived from the bands and the scaled
   exemption, not read off the code; at 6,000 a month in 2026, 72,000 less the 20,000 exemption leaves 52,000, of which 40,000 is at 0%
   and 12,000 at 10%, so 1,200 a year and 100 a month. The assertions were not weakened: same years, same three profits, same equality. */
const BEFORE = { 1996: [29, 266, 1432], 2000: [16, 248, 1375], 2004: [7, 230, 1336] };
for (const y of [1996, 2000, 2004]) {
  [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 }));
    S.year = y; S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}: tax before v650 = after v650 + v651`);
  });
}
console.log('v651 ok');
