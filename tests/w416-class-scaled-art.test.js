// w416 - v402: silhouette length scales with the catalog class field (the
// only dimension-honest signal the catalog carries). Same body, different
// class must draw differently; same inputs must be deterministic; unknown or
// missing class falls back to the unscaled shape.
import assert from 'node:assert/strict';
import { renderCarShowroomSvg } from '../src/ui/visualEngine3d.js';

const base = { id: 'w416', body: 'sedan', brandName: 'Test', model: 'Sedan' };
const econ = renderCarShowroomSvg({ ...base, class: 'econ' }, '#345', 200);
const compact = renderCarShowroomSvg({ ...base, class: 'compact' }, '#345', 200);
const mid = renderCarShowroomSvg({ ...base, class: 'mid' }, '#345', 200);
const exec = renderCarShowroomSvg({ ...base, class: 'exec' }, '#345', 200);
const lux = renderCarShowroomSvg({ ...base, class: 'lux' }, '#345', 200);

assert.notEqual(econ, compact, 'econ shorter than compact');
assert.notEqual(compact, mid, 'compact shorter than mid');
assert.notEqual(mid, exec, 'mid shorter than exec');
assert.notEqual(exec, lux, 'exec shorter than lux');
assert.ok(econ.includes('matrix(0.92'), 'econ scaled 0.92');
assert.ok(!mid.includes('matrix('), 'mid is the unscaled reference');
assert.ok(lux.includes('matrix(1.08'), 'lux scaled 1.08');
assert.equal(renderCarShowroomSvg({ ...base, class: 'mid' }, '#345', 200), mid, 'deterministic');
assert.equal(renderCarShowroomSvg({ ...base }, '#345', 200), mid, 'missing class falls back to unscaled');
assert.equal(renderCarShowroomSvg({ ...base, class: 'mystery' }, '#345', 200), mid, 'unknown class falls back to unscaled');
/* every catalog class key renders valid svg */
const { CARS_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
const classes = [...new Set(CARS_MEGA_CATALOG.map(c => c.class))];
for (const cls of classes) {
  const svg = renderCarShowroomSvg({ ...base, class: cls }, '#345', 200);
  assert.ok(svg.startsWith('\n    <svg') || svg.includes('<svg'), 'valid svg for class ' + cls);
}
/* ink strokes stay uniform under scaling */
assert.ok(econ.includes('vector-effect="non-scaling-stroke"'), 'strokes protected from the scale');
console.log('w416 ok -', classes.length, 'catalog classes render');
