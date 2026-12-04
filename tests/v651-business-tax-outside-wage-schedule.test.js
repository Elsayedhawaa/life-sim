/* v651 - BUSINESS PROFIT TAX IS NOT ON THE EGYPT WAGE SCHEDULE. computeBusinessTax (businessEngine.js) owns it.
   The "before v650" figures below were measured on b2616494 (before v650); birth year 1970 fixtures. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
/* v658 UPDATED PINS: these were the old generic wage-bracket path (the 'before' figures), which was never a company tax. Now hand oracle, corporate profits tax on annual profit = 12 x monthly: 40% of the profit plus 2% of the part above 18,000 a year; 6,000 a month = 72,000: 28,800 + 1,080 = 29,880 / 12 = 2,490; 400: 1,920/12 = 160; 1,500 = 18,000: 7,200 / 12 = 600 (the 18,000 line is not exceeded). */
const BEFORE = { 1996: [160, 600, 2490], 2000: [160, 600, 2490], 2004: [160, 600, 2490] };
for (const y of [1996, 2000, 2004]) {
  [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 }));
    S.year = y; S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}: tax before v650 = after v650 + v651`);
  });
}
console.log('v651 ok');
