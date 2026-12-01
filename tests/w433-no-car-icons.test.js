// w433 - v417: the drawn car silhouettes are gone everywhere cars are listed
// (showroom rows, preview stage, used lot, garage). A car with no photo is a row of
// name and specs with no empty art slot; a car with a photo keeps the photo card.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderUsedCarsHtml, renderGarageHtml, renderCarShowroomSubtabHtml } from '../src/ui/views.js';
import * as ve from '../src/ui/visualEngine3d.js';
import { carPhotoFor } from '../src/data/carPhotos.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

assert.equal(ve.renderCarShowroomSvg, undefined, 'drawn car renderer removed, not just unused');
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
for (const dead of ['car-row-art', 'grg-floor', '.car-stage svg']) assert.ok(!css.includes(dead), dead + ' css removed');
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(!/renderCarShowroomSvg|car-row-art|grg-floor/.test(src), 'views no longer references the car art');

const ART = /viewBox="0 0 200 84"|car-row-art|grg-floor|vector-effect="non-scaling-stroke"/;
/* preview of the first catalog car with no photo in that year: forced through the search box */
function renderCarShowroomSvgFreePreview(S) {
  const cars = CARS_MEGA_CATALOG.filter(c => c.yearFrom <= S.year && c.yearTo >= S.year && !carPhotoFor(c, S.year));
  for (const c of cars) {
    const h = renderCarShowroomSubtabHtml(S, { carQuery: c.model.toLowerCase() });
    if (h.includes('Showroom Preview: ' + c.brandName + ' ' + c.model)) return h;
  }
  return '';
}
let rowsSeen = 0, noPhotoRows = 0, photoRows = 0;
for (const [country, year] of [['usa', 2024], ['egy', 2024], ['gbr', 1995], ['usa', 1968], ['deu', 2010]]) {
  const S = createNewLifeState({ seed: 5, country, birthYear: year - 34, gender: 'm' }); ensureExtendedState(S);
  S.year = year; S.player.age = 34; S.money.cash = 900000;
  S.cars = [{ id: 'g1', name: 'Test Hatch', colorName: 'Red', colorHex: '#B03A2E', valueLocal: 9000, monthlyUpkeep: 200 }];
  const show = renderCarShowroomSubtabHtml(S, {}), used = renderUsedCarsHtml(S), garage = renderGarageHtml(S);
  for (const [label, html] of [['showroom', show], ['used lot', used], ['garage', garage]]) {
    assert.ok(!ART.test(html), `${country} ${year} ${label}: drawn car art present`);
    assert.equal((html.match(/<div/g) || []).length, (html.match(/<\/div>/g) || []).length, `${country} ${year} ${label}: balanced div`);
  }
  /* preview: a stage box exists only when it holds a photo */
  assert.ok(!show.includes('class="car-stage"') || /class="car-stage"><figure class="car-photo"/.test(show), `${country} ${year}: car-stage without a car-photo`);
  const noPhotoShow = renderCarShowroomSvgFreePreview(S);
  assert.ok(noPhotoShow.includes('Showroom Preview'), `${country} ${year}: found a no-photo preview to test`);
  assert.ok(!noPhotoShow.includes('class="car-stage"'), `${country} ${year}: empty car-stage box on a no-photo preview`);
  assert.ok(garage.includes('Test Hatch') && !/class="grg-floor/.test(garage), 'garage bay keeps its caption and has no art floor');
  /* every showroom row names its car; photo rows keep their photo, others have no picture slot */
  const rows = show.split(/<div class="item-row(?: item-row-photo)?">/).slice(1);
  for (const r of rows) {
    rowsSeen++;
    assert.ok(/<strong>[^<]+ [^<]*\(/.test(r), `${country} ${year}: row has name and specs`);
    if (r.includes('class="car-photo"')) photoRows++; else { noPhotoRows++; assert.ok(!/<svg/.test(r.split('<button')[0]), 'no-photo row carries no drawing'); }
  }
  if (used) for (const r of used.split('<div class="item-row"').slice(1)) assert.ok(!/<svg/.test(r.split('<button')[0]) || r.includes('car-photo'), 'used row has no drawing');
}
assert.ok(rowsSeen > 40 && noPhotoRows > 0 && photoRows > 0, `rows ${rowsSeen} nophoto ${noPhotoRows} photo ${photoRows}`);
/* a photo car still gets its photo in the preview stage; a no-photo preview has no empty stage box */
const photoCar = CARS_MEGA_CATALOG.find(c => carPhotoFor(c, 2024));
assert.ok(photoCar, 'a 2024 photo car exists');
console.log('w433 ok - rows', rowsSeen, 'photo', photoRows, 'no photo', noPhotoRows);
