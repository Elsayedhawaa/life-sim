import assert from 'node:assert/strict';
import { LAND_PLOTS, landPlotsOnMarket } from '../src/data/megaRealEstate.js';
import { typesForZoning, zoningRefusal } from '../src/systems/landSpec.js';
import { migrateEgyptBaseCorrection, migrateEgyptMarketSeries } from '../src/core/gameLoop.js';

/* Elsayed ruled 2026-12-20: commercial plots repriced to the era-c1
   ceiling (floor of 0.2575x the city's built rate), replacing the
   former 2.933x-neighbour premium pin. */
const four = [
  ['land_egy_com_cairo', 'Cairo', 10763],
  ['land_egy_com_newcairo', 'New Cairo', 35907],
  ['land_egy_com_alex', 'Alexandria', 10591],
  ['land_egy_com_oct', '6th of October', 12270],
];
for (const [id, city, ceilingPpm] of four) {
  const plot = LAND_PLOTS.find(l => l.id === id);
  assert.ok(plot, id + ' exists');
  assert.equal(plot.country, 'egy'); assert.equal(plot.city, city);
  assert.equal(plot.zoning, 'commercial');
  assert.equal(plot.minArea, 500); assert.equal(plot.maxArea, 1000);
  assert.ok(!('district' in plot), id + ' has no district key');
  assert.equal(plot.ppm2026, ceilingPpm,
    id + ' price ' + plot.ppm2026 + ' is at the ceiling ' + ceilingPpm);
}
assert.deepEqual(typesForZoning('commercial').map(t => t.id), ['office_building', 'mixed_use_building']);
assert.match(zoningRefusal('detached_villa', 'commercial'), /shops and offices/);

/* existing save: stored Egypt deed through the load path, values unchanged */
const deed = { id: 'land_1', catalogId: 'land_zamalek', country: 'egy', city: 'Cairo', areaM2: 500, nativeValue: 2152500, valueLocal: 2152500, valueYear: 2026 };
const save = { country: 'egy', year: 2026, month: 5, housing: { properties: [], lands: [JSON.parse(JSON.stringify(deed))] }, journal: [], migrations: { v245PpmRebase: true, egyBaseCorrection: true } };
migrateEgyptBaseCorrection(save); migrateEgyptMarketSeries(save);
assert.equal(save.housing.lands[0].nativeValue, deed.nativeValue);
assert.equal(save.housing.lands[0].valueLocal, deed.valueLocal);

const idsAt = (year) => landPlotsOnMarket('egy', year).map(l => l.id).filter(id => id.startsWith('land_egy_com_'));
assert.deepEqual(idsAt(1974), []);
assert.deepEqual(idsAt(1975).sort(), ['land_egy_com_alex', 'land_egy_com_oct']);
assert.equal(idsAt(1994).length, 4);
console.log('office-zoning-egy ok');
