// v670 - the wage floor and the pension floor are two different numbers, from two different tables.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const e = await import('../src/data/economy.js');

/* the wage floor: 35 EGP from July 1984, 400 from October 2010, 7,000 today, 8,500 only from January 2027 */
assert.equal(e.statutoryMinMonthlyGross('egy', 1984, { month: 6 }), 0, 'Law 53 of 1984 starts in July');
assert.equal(e.statutoryMinMonthlyGross('egy', 1984, { month: 7 }), 35);
assert.equal(e.statutoryMinMonthlyGross('egy', 1997, { month: 6 }), 35);
assert.equal(e.statutoryMinMonthlyGross('egy', 2010, { month: 9 }), 35);
assert.equal(e.statutoryMinMonthlyGross('egy', 2010, { month: 10 }), 400);
assert.equal(e.statutoryMinMonthlyGross('egy', 2026, { month: 12 }), 7000, 'December 2026 still reads 7,000');
assert.equal(e.statutoryMinMonthlyGross('egy', 2027, { month: 1 }), 8500, '8,500 is a 2027 figure');

/* the pension floor: 138 EGP in 2010 and before, and nothing after, never a wage number */
const p1997 = e.statutoryMinPensionMonthly('egy', 1997);
assert.equal(p1997.monthly, 138);
assert.ok(p1997.source.includes('138'));
assert.equal(e.statutoryMinPensionMonthly('egy', 2010).monthly, 138);
const p2026 = e.statutoryMinPensionMonthly('egy', 2026);
assert.equal(p2026.monthly, null);
/* v670 recut - no sourced floor after 2010 means no figure and no sentence about the data: the card leaves the line off */
assert.ok(!p2026.gap, 'no sentence about the missing data is returned');
for (const y of [1997, 2005, 2010, 2015, 2026]) {
  const w = e.statutoryMinMonthlyGross('egy', y, { month: 12 });
  const p = e.statutoryMinPensionMonthly('egy', y);
  assert.notEqual(p.monthly, w, `${y}: the pension floor must never be the wage floor`);
}

console.log('v670 wage vs pension ok: 35/400/7,000/8,500 on the wage ladder, 138 on the pension to 2010 and no line after it');
