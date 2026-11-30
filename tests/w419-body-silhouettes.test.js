// w419 - v406: each catalog body type draws its own silhouette, and every
// model in CARS_MEGA_CATALOG maps to one of the ten body shapes (no fallbacks
// hiding a body the art does not know).
import assert from 'node:assert/strict';
import { renderCarShowroomSvg, carBodyKey, CAR_BODY_KEYS } from '../src/ui/visualEngine3d.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

/* 1. all ten bodies render differently at icon and preview size. Same id and
   class for every render, so the body is the ONLY thing that can differ. */
const shapes = new Map();
for (const body of CAR_BODY_KEYS) {
  for (const w of [66, 300]) {
    const svg = renderCarShowroomSvg({ id: 'w419', body, class: 'mid', brandName: 'T', model: 'M' }, '#345', w);
    const key = body + '@' + w;
    for (const [otherBody, otherSvg] of shapes) {
      if (otherBody.endsWith('@' + w)) assert.notEqual(svg, otherSvg, `${body} and ${otherBody} share an outline at ${w}px`);
    }
    shapes.set(key, svg);
  }
}

/* 2. every catalog model maps to a known body shape; unmapped would fall back
   to the sedan outline, which is how "everything looks like a sedan" happens. */
const unmapped = [];
for (const car of CARS_MEGA_CATALOG) {
  const k = carBodyKey(car.body);
  if (!CAR_BODY_KEYS.includes(k)) unmapped.push(`${car.brandName} ${car.model}: body "${car.body}"`);
  if (String(car.body).toLowerCase() !== k && !['hatchback', 'crossover', 'truck', 'convertible', 'roadster', 'estate'].includes(String(car.body).toLowerCase())) {
    unmapped.push(`${car.brandName} ${car.model}: body "${car.body}" silently becomes "${k}"`);
  }
  const svg = renderCarShowroomSvg(car, '#345', 66);
  assert.ok(svg.includes('<svg'), `renders: ${car.brandName} ${car.model}`);
}
assert.deepEqual(unmapped, [], 'unmapped catalog bodies:\n' + unmapped.join('\n'));

/* 3. per-body signature geometry: roof heights and wheel sizes differ. */
const grab = b => renderCarShowroomSvg({ id: 'w419', body: b, class: 'mid', brandName: 'T', model: 'M' }, '#345', 200);
assert.ok(grab('suv').includes('r="14"'), 'suv rides on bigger wheels');
assert.ok(!grab('sedan').includes('r="14"'), 'sedan keeps standard wheels');
assert.ok(grab('cabrio') !== grab('coupe'), 'cabrio is not a coupe');
console.log('w419 ok - 10 distinct bodies,', CARS_MEGA_CATALOG.length, 'models mapped, 0 unmapped');
