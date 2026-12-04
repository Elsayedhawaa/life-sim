// A flat 12% a year took a 17-year-old compact to 14% of new; the US market says about 28%
// (2009 Elantra, 4,797 USD median asking on 53 listings, August 2026, vinassessment.com).
// The curve is front-loaded: 15% year one, 10% a year to year ten, 4% after, scaled by the
// model's own rate over 12.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { usedBookFraction } = await import('../src/systems/usedCars.js');

const f = (a, d = 12) => usedBookFraction(a, d);
assert.equal(f(0), 1, 'a new car is worth all of itself');
assert.ok(Math.abs(f(1) - 0.85) < 1e-9, 'year one loses 15%');
assert.ok(Math.abs(f(10) - 0.85 * Math.pow(0.9, 9)) < 1e-9, 'nine years at 10% after the first');
assert.ok(f(17) > 0.22 && f(17) < 0.30, `a 17-year-old compact is about 28% of new, not 14%: ${f(17).toFixed(3)}`);
assert.ok(f(25) > 0.15 && f(25) < 0.22, `a 25-year-old keeps something: ${f(25).toFixed(3)}`);
for (let a = 1; a <= 30; a++) assert.ok(f(a) < f(a - 1), `age ${a} is worth less than age ${a - 1}, so a 20 and a 23-year-old never tie`);
assert.ok(f(20) !== f(23), 'a 20-year-old and a 23-year-old differ');
// the early years flatten: the loss in year 15 is smaller than in year 5
assert.ok(f(14) - f(15) < f(4) - f(5), 'front-loaded, then flat');
// a model that loses more per year loses more, and the scale is bounded
assert.ok(f(8, 20) < f(8, 12) && f(8, 12) < f(8, 7), 'per-model rate still matters');
assert.ok(usedBookFraction(5, 100) > 0, 'a runaway rate cannot go to zero');
