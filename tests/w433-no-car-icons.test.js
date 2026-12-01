// w433 - rewritten in v463. History: v417 removed the drawn car silhouettes; w430 then added real
// photos. The user then dropped car art and photos ("We said no cars art!", then "Remove" for the live
// photos), so v463 removed the photos, their data, files and CSS. w430 (photo credits), w434 (photo row
// layout) and w417 (photo stage CSS) tested only that photo layer and were deleted with it.
// This test now guards the opposite: cars are name-and-specs rows, with no picture, no photo card and no drawing,
// in the showroom list, the showroom preview, the used lot and the garage.
// Not covered on purpose: the parked car block drawn in the 3D home stage (liveCanvas3d.js).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderUsedCarsHtml, renderGarageHtml, renderCarShowroomSubtabHtml } from '../src/ui/views.js';
import * as ve from '../src/ui/visualEngine3d.js';

assert.equal(ve.renderCarShowroomSvg, undefined, 'drawn car renderer removed, not just unused');
for (const gone of ['src/data/carPhotos.js', 'assets/cars']) assert.ok(!existsSync(new URL('../' + gone, import.meta.url)), gone + ' removed');
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
for (const dead of ['car-row-art', 'grg-floor', '.car-stage', '.car-photo', '.car-credit', 'item-row-photo']) assert.ok(!css.includes(dead), dead + ' css removed');
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(!/renderCarShowroomSvg|car-row-art|grg-floor|carPhoto|car-photo|car-stage|assets\/cars/.test(src), 'views no longer references car pictures');

const ART = /viewBox="0 0 200 84"|car-row-art|grg-floor|vector-effect="non-scaling-stroke"|car-photo|car-stage|car-credit|assets\/cars/;
let rowsSeen = 0, usedRows = 0;
for (const [country, year] of [['usa', 2024], ['egy', 2024], ['gbr', 1995], ['usa', 1968], ['deu', 2010]]) {
  const S = createNewLifeState({ seed: 5, country, birthYear: year - 34, gender: 'm' }); ensureExtendedState(S);
  S.year = year; S.player.age = 34; S.money.cash = 900000;
  S.cars = [{ id: 'g1', name: 'Test Hatch', colorName: 'Red', colorHex: '#B03A2E', valueLocal: 9000, monthlyUpkeep: 200 }];
  const show = renderCarShowroomSubtabHtml(S, {}), used = renderUsedCarsHtml(S), garage = renderGarageHtml(S);
  const prev = renderCarShowroomSubtabHtml(S, { carQuery: 'a' });
  for (const [label, html] of [['showroom', show], ['preview', prev], ['used lot', used], ['garage', garage]]) {
    assert.ok(!ART.test(html), `${country} ${year} ${label}: car picture or drawing present`);
    assert.equal((html.match(/<div/g) || []).length, (html.match(/<\/div>/g) || []).length, `${country} ${year} ${label}: balanced div`);
  }
  assert.ok(show.includes('Showroom Preview'), `${country} ${year}: preview still shown`);
  assert.ok(garage.includes('Test Hatch'), 'garage bay keeps its caption');
  for (const r of show.split('<div class="item-row">').slice(1)) {
    rowsSeen++;
    assert.ok(/<strong>[^<]+ [^<]*\(/.test(r), `${country} ${year}: row has name and specs`);
  }
  if (used) for (const r of used.split('<div class="item-row"').slice(1)) { usedRows++; assert.ok(/<strong[^>]*>/.test(r), 'used row keeps its name'); }
}
assert.ok(rowsSeen > 40 && usedRows > 5, `rows ${rowsSeen} used ${usedRows}`);
console.log('w433 ok - rows', rowsSeen, 'used', usedRows);
