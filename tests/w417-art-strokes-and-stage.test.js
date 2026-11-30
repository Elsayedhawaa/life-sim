// w417 - v402 review fixes: every ink stroke in the car art carries
// vector-effect="non-scaling-stroke" (uniform weight at every render size and
// under the class scale), and the showroom stage CSS contains its 300px svg
// so the beige stage cannot push past its preview panel at 390px.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderCarShowroomSvg } from '../src/ui/visualEngine3d.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

for (const car of CARS_MEGA_CATALOG.filter((_, i) => i % 37 === 0)) {
  for (const w of [66, 150, 300]) {
    const svg = renderCarShowroomSvg(car, '#345', w);
    const strokes = (svg.match(/stroke="#18181B"/g) || []).length;
    const guarded = (svg.match(/stroke="#18181B" vector-effect="non-scaling-stroke"/g) || []).length;
    assert.equal(strokes, guarded, `${car.brandName} ${car.model} at ${w}px: ${guarded}/${strokes} strokes guarded`);
  }
}

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.car-stage\s*\{[^}]*min-width:\s*0/.test(css), 'stage may shrink below its flex basis');
assert.ok(/\.car-stage\s*\{[^}]*max-width:\s*100%/.test(css), 'stage capped at its panel');
assert.ok(/\.car-stage svg\s*\{[^}]*max-width:\s*100%/.test(css), 'preview svg shrinks with the stage');
assert.ok(/\.car-stage svg\s*\{[^}]*height:\s*auto/.test(css), 'svg keeps its ratio');
console.log('w417 ok');
