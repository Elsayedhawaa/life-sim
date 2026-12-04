/* v651 - BUSINESS PROFIT TAX IS NOT ON THE EGYPT WAGE SCHEDULE. computeBusinessTax (businessEngine.js) owns it.
   The "before v650" figures below were measured on b2616494 (before v650); birth year 1970 fixtures. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
const BEFORE = { 1996: [43, 284, 1451], 2000: [34, 269, 1400], 2004: [24, 255, 1363] };
for (const y of [1996, 2000, 2004]) {
  [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 }));
    S.year = y; S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}: tax before v650 = after v650 + v651`);
  });
}
console.log('v651 ok');
