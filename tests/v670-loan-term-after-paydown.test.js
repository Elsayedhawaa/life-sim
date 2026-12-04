// v670 - a lump-sum paydown shortens an amortised term by what the paydown actually bought, not by a division.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { remainingTermAfterPaydown } = await import('../src/systems/businessLoans.js');

/* the student loan in the game: 15,000 at 6% over 60 months, payment 290 */
assert.equal(remainingTermAfterPaydown(15000, 290, 0.06), 60, 'an untouched 60-month loan still has 60 months');
/* two payments' worth of lump sum: the term loses about two months, not eighteen */
const after = remainingTermAfterPaydown(15000 - 580, 290, 0.06);
assert.ok(after >= 57 && after <= 59, `two payments bought about two months, got ${after}`);
assert.notEqual(after, Math.ceil((15000 - 580) / 290), 'not the straight division (49)');
/* a zero-rate loan is exact by division */
assert.equal(remainingTermAfterPaydown(1200, 100, 0), 12);
assert.equal(remainingTermAfterPaydown(1250, 100, 0), 13);
/* a payment that cannot cover the interest never amortises */
assert.equal(remainingTermAfterPaydown(100000, 100, 0.24), 0);
/* a cleared balance has no term */
assert.equal(remainingTermAfterPaydown(0, 290, 0.06), 0);

console.log('v670 paydown term ok: 15,000/290 at 6% is 60 months, a 580 paydown leaves', after);
