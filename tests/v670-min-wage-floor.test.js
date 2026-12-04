// v670 - A 1997 PAYSLIP HAD A LEGAL FLOOR AND THE GAME HAD NONE.
// Law 53 of 1984 set the Egyptian minimum at 35 EGP a month and left it there for twenty-six years. The table only
// started in 2025, so every pre-2025 month returned 0: no floor, and nothing to check a payslip against.
import assert from 'node:assert/strict';
const { statutoryMinMonthlyGross } = await import('../src/data/economy.js');
const at = (y, m, o = {}) => statutoryMinMonthlyGross('egy', y, { month: m, ...o });

/* the sourced ladder */
assert.equal(at(1984, 6), 0, 'nothing is sourced before Law 53 of 1984');
assert.equal(at(1984, 7), 35, 'Law 53 of 1984: 35 EGP a month');
assert.equal(at(1997, 6), 35, '1997 is still the 1984 floor');
assert.equal(at(2009, 12), 35, 'the floor was frozen for twenty-six years');
assert.equal(at(2010, 1), 35, 'the 2010 rise lands in October, not January');
assert.equal(at(2010, 10), 400, 'National Wages Council, October 2010: 400 EGP');
assert.equal(at(2015, 3), 400, 'no private-sector floor is sourced between 2010 and 2022: the old one is carried');
assert.equal(at(2022, 1), 2400, 'the private-sector floor starts at 2,400 in January 2022');
assert.equal(at(2023, 1), 2700, 'January 2023');
assert.equal(at(2023, 7), 3000, 'July 2023');
assert.equal(at(2024, 1), 3500, 'January 2024');
assert.equal(at(2024, 5), 6000, 'May 2024');
assert.equal(at(2025, 3), 7000, '1 March 2025');

/* datedOnly is what the payslip check reads: it must never invent a floor it cannot date */
assert.equal(at(1997, 6, { datedOnly: true }), 35, 'the dated floor in 1997 is the 1984 figure');
assert.equal(at(1983, 6, { datedOnly: true }), 0, 'no dated floor before 1984');

/* the ladder only rises */
const rows = [[1984, 7], [2010, 10], [2022, 1], [2023, 1], [2023, 7], [2024, 1], [2024, 5], [2025, 3], [2027, 1]].map(([y, m]) => at(y, m));
assert.ok(rows.every((v, i) => i === 0 || v >= rows[i - 1]), 'the floor never falls: ' + rows.join(','));
console.log('v670 min wage floor: 1984=35, 2010=400, 2022=2400, 2023=2700/3000, 2024=3500/6000, 2025=7000');
