// v494: resale walks the published Egyptian used curve, model by model and model year by model year. The five-advert
// gate, the real inversions, and the refusals are all load-bearing: a percentage rule or a smoothed value would be a bug.
import assert from 'node:assert/strict';
import { usedResaleFor, curveForModel, EGY_USED_CURVES, EGY_USED_CURVE_MIN_LISTINGS } from '../src/data/egyptUsedCurves.js';

// 1) the curve set is the sourced models with their cells, each carrying its advert count
assert.equal(Object.keys(EGY_USED_CURVES).length, 111, 'one hundred and eleven models');
assert.equal(EGY_USED_CURVE_MIN_LISTINGS, 5, 'gate is five adverts');
let cells = 0;
for (const rows of Object.values(EGY_USED_CURVES)) for (const r of rows) { cells++; assert.equal(r.length, 3); assert.ok(r[2] >= 0); }
assert.equal(cells, 1598, 'fifteen hundred and ninety-eight model-year cells');

// 2) the old single-advert Corolla 2020 cell is gone: the median is 1,050,000 on 70 adverts
const cor = usedResaleFor('Toyota Corolla', 2020);
assert.equal(cor.ok, true);
assert.equal(cor.value, 1050000);
assert.equal(cor.listings, 70);

// 3) the inversions are real and are kept: 2025 above 2026
const y25 = usedResaleFor('Toyota Corolla', 2025), y26 = usedResaleFor('Toyota Corolla', 2026);
assert.ok(y25.value > y26.value, 'a 2025 Corolla asks more than a 2026: the inversion survives');

// 4) the figure names its sample and says it is an asking price, not a sale
assert.ok(/70 adverts/.test(cor.note), 'the count is carried');
assert.ok(/Asking prices, not completed sales/.test(cor.note), 'asking prices said plainly');

// 5) a thin cell refuses rather than smoothing
let thin = null;
for (const [name, rows] of Object.entries(EGY_USED_CURVES)) for (const r of rows) if (r[2] < 5) thin = { name, year: r[0], n: r[2] };
assert.ok(thin, 'the sheet contains at least one thin cell');
const refused = usedResaleFor(thin.name, thin.year);
assert.equal(refused.ok, false);
assert.equal(refused.reason, 'thin_sample');
assert.ok(new RegExp(`${thin.n} advert`).test(refused.msg), 'the refusal says how thin');

// 6) a model year the curve does not cover refuses, and the message names the range
const beyond = usedResaleFor('Toyota Corolla', 2031);
assert.equal(beyond.ok, false);
assert.equal(beyond.reason, 'no_year');
assert.ok(/covers \d{4} to \d{4}/.test(beyond.msg), 'the refusal names the years the curve covers');

// 7) a model with no curve refuses, never a percentage of what was paid
const none = usedResaleFor('Ferrari 488', 2020);
assert.equal(none.ok, false);
assert.equal(none.reason, 'no_curve');

// 8) models that stop being sold new here end at their last real year and are not extended
const ended = Object.entries(EGY_USED_CURVES).filter(([, rows]) => Math.max(...rows.map(r => r[0])) < 2026);
assert.ok(ended.length > 0, 'some models end before 2026');
for (const [name, rows] of ended) {
  const last = Math.max(...rows.map(r => r[0]));
  assert.equal(usedResaleFor(name, last + 1).ok, false, name + ': no guessed year past the last real one');
}

// 9) model names match the way the catalogue writes them
assert.equal(curveForModel('Toyota Corolla').model, 'Toyota Corolla');
assert.ok(curveForModel('Corolla'), 'a short name still finds its curve');

console.log('v494 used curves: all cases pass');
