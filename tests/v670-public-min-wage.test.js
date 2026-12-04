// v670 - THE STATE'S OWN FLOOR IS NOT THE PRIVATE EMPLOYER'S FLOOR.
// After 2010 the two ladders diverged: the state moved to 700 in July 2011 while a private employer was still bound by
// 400, and the private floor was not replaced until 2022. One table would have let a later reader take the 700 in 2011
// for a private duty. They start from the same law: 35 EGP from July 1984.
import assert from 'node:assert/strict';
const { statutoryMinMonthlyGross: priv, statutoryPublicMinMonthlyGross: pub } = await import('../src/data/economy.js');
const P = (y, m) => pub('egy', y, { month: m });
const R = (y, m) => priv('egy', y, { month: m });

/* the same law bound both before 2010 */
assert.equal(P(1997, 6), 35, 'public floor in 1997 is Law 53 of 1984');
assert.equal(R(1997, 6), 35, 'private floor in 1997 is the same law');
assert.equal(P(2010, 10), 400, 'the 2010 rise bound both');
assert.equal(R(2010, 10), 400, 'the 2010 rise bound both');

/* and they diverge from July 2011 */
assert.equal(P(2011, 6), 400, 'June 2011: still 400 for the state');
assert.equal(P(2011, 7), 700, 'July 2011: 700 for the state');
assert.equal(R(2011, 7), 400, 'July 2011: a private employer is still bound by 400');
assert.equal(P(2014, 7), 1200, 'July 2014');
assert.equal(P(2017, 7), 1700, 'July 2017');
assert.equal(P(2019, 7), 2000, 'July 2019');
assert.equal(P(2021, 7), 2400, 'July 2021');
assert.equal(P(2022, 4), 2700, 'April 2022');
assert.equal(P(2022, 10), 3000, 'October 2022');
assert.equal(P(2023, 4), 3500, 'April 2023');
assert.equal(P(2023, 9), 4000, 'September 2023');
assert.equal(P(2024, 3), 6000, 'March 2024');
assert.equal(P(2025, 7), 7000, 'July 2025');
assert.equal(R(2024, 3), 3500, 'the private floor in March 2024 is still 3,500, which is the whole point of two tables');

/* the public ladder only rises, and neither ladder is defined outside Egypt */
const rows = [[1984, 7], [2010, 10], [2011, 7], [2014, 7], [2017, 7], [2019, 7], [2021, 7], [2022, 4], [2022, 10], [2023, 4], [2023, 9], [2024, 3], [2025, 7]].map(([y, m]) => P(y, m));
assert.ok(rows.every((v, i) => i === 0 || v >= rows[i - 1]), 'the public floor never falls: ' + rows.join(','));
assert.equal(pub('gbr', 2026, { month: 5 }), 0, 'no public ladder is modeled outside Egypt');
console.log('v670 public minimum wage: 700 from July 2011 while the private floor stayed 400 until 2022');
