import assert from 'node:assert/strict';
import { SPEC_TYPES, SERVICE_OPTIONS, optionsForYear, gardenGeometry, normaliseSpec, specQuote, maxShopsFit } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';
const R = (year=1998, extra={}) => ({ perM2: eraBuildCostPerM2('egy', year), convert: n => n, year, district: 'Cairo', ...extra });
const Q = (spec, plot=400, year=1998, extra={}) => specQuote({ fresh: true, catalogueYear: year, ...spec }, plot, R(year, extra));

// --- envelope coherence: every coverage chip fits its own setbacks on 400 m2 ---
for (const t of SPEC_TYPES) {
  for (const dims of [undefined, { width: 20, depth: 20 }]) {
    const g = gardenGeometry(normaliseSpec({ typeId: t.id, fresh: true, floors: t.floors[0], coverage: t.coverages[0] }), 400, dims);
    for (const c of t.coverages)
      assert.ok(400 * c / 100 <= g.buildableM2, `${t.id} ${c}% of 400 exceeds buildable ${g.buildableM2}`);
    // strips always sum to the garden, whatever the footprint
    assert.equal(g.frontM2 + g.sideM2 + g.rearM2, g.gardenM2, t.id + ' garden strips sum');
  }
}
// named buildable rectangles on 20x20 (apartment was 168 when only its 40% chip fit)
const buildable20 = id => gardenGeometry(normaliseSpec({ typeId: id, fresh: true }), 400, { width: 20, depth: 20 }).buildableM2;
assert.equal(buildable20('apartment_building'), 224);
assert.equal(buildable20('mixed_use_building'), 224);
assert.equal(buildable20('residential_tower'), 182);
assert.equal(buildable20('townhouse_row'), 234);
assert.equal(buildable20('detached_villa'), 208);
// the two builds that used to be dead or silently refused on 400 now price
assert.equal(Q({ typeId: 'mixed_use_building', floors: 3, coverage: 50 }).refusal, null);
assert.equal(Q({ typeId: 'residential_tower', floors: 10, coverage: 40 }).refusal, null);

// --- FAR: exact cap builds, over cap refuses with numbers and an offered alternative ---
assert.equal(Q({ typeId: 'twin_house', floors: 3, coverage: 50 }).refusal, null, 'FAR 1.5 = cap');
assert.equal(Q({ typeId: 'mixed_use_building', floors: 8, coverage: 50 }).refusal, null, 'FAR 4.0 = cap');
assert.equal(Q({ typeId: 'chalet', floors: 2, coverage: 30 }).refusal, null, 'FAR 0.6 = cap');
for (const [spec, cap] of [
  [{ typeId: 'apartment_building', floors: 6, coverage: 55 }, '2.4'],
  [{ typeId: 'residential_tower', floors: 18, coverage: 40 }, '5'],
  [{ typeId: 'office_building', floors: 12, coverage: 55 }, '5'],
  [{ typeId: 'detached_villa', floors: 3, coverage: 45 }, null], // 1.35 under 1.4: builds
]) {
  const q = Q(spec);
  if (!cap) { assert.equal(q.refusal, null); continue; }
  assert.ok(q.refusal.includes(cap), q.refusal);
  assert.equal(q.total, null, 'refused spec is unpriced');
  assert.ok(Number.isFinite(q.far) && q.parkingSpaces > 0 && q.rooms.length, 'refused quote still describes the building');
}
// setback refusal on a narrow plot names buildable, asked, and a chip that exists
{
  const q = Q({ typeId: 'apartment_building', floors: 3, coverage: 55 }, 250, 1998, { dimensions: { width: 12.5, depth: 20 } });
  assert.ok(q.refusal.includes('119 m²') && q.refusal.includes('138 m²') && q.refusal.endsWith('45% coverage.'), q.refusal);
}

// --- garden: surplus land deepens the rear garden; a 3 m strip is not usable ---
{
  const villa = gardenGeometry(normaliseSpec({ typeId: 'detached_villa', fresh: true, floors: 2, coverage: 40 }), 400, { width: 20, depth: 20 });
  assert.ok(villa.rearDepthM >= 4 && villa.usableGardenM2 > 0, 'villa rear garden usable: ' + villa.rearDepthM + 'm');
  const twinFull = gardenGeometry(normaliseSpec({ typeId: 'twin_house', fresh: true, floors: 2, coverage: 50 }), 400);
  assert.equal(twinFull.usableGardenM2, 0, 'twin at full coverage: rear strip under 4 m, not usable');
  const apt = Q({ typeId: 'apartment_building', floors: 4, coverage: 40 }, 400, 1998, { dimensions: { width: 20, depth: 20 } });
  assert.equal(apt.gardenM2, 240); assert.ok(apt.usableGardenM2 > 0 && apt.usableGardenM2 <= apt.gardenM2);
}

// --- rooms by type, parking, basements ---
for (const t of SPEC_TYPES) assert.ok(t.rooms.length >= 3, t.id + ' rooms');
assert.ok(Q({ typeId: 'office_building', floors: 4, coverage: 50 }).rooms.join(' ').includes('toilets'));
assert.equal(Q({ typeId: 'detached_villa', floors: 2, coverage: 40 }).parkingSpaces, 2);
assert.ok(Q({ typeId: 'residential_tower', floors: 10, coverage: 30, flatsPerFloor: 2 }).parkingSpaces >= 20, 'tower parking per flat');
{
  const noBase = Q({ typeId: 'apartment_building', floors: 4, coverage: 40, parking: 'none' });
  const base = Q({ typeId: 'apartment_building', floors: 4, coverage: 40, parking: 'basement' });
  assert.ok(base.total > noBase.total && base.months > noBase.months, 'basement costs money and months');
  const alex = Q({ typeId: 'apartment_building', floors: 4, coverage: 40, parking: 'basement' }, 400, 1998, { district: 'Alexandria' });
  assert.ok(alex.total > base.total && alex.waterTable, 'Alexandria water table surcharge');
  // two basement levels only where the building can carry them
  assert.equal(normaliseSpec({ typeId: 'detached_villa', fresh: true, parking: 'basement2' }).parking, 'basement');
  assert.equal(normaliseSpec({ typeId: 'residential_tower', fresh: true, parking: 'basement2' }).parking, 'basement2');
}
// shops fit the frontage the setbacks leave: 20 m wide, 2 m sides -> three 5 m shops
assert.equal(maxShopsFit(normaliseSpec({ typeId: 'apartment_building', fresh: true, shopFrontage: 5 }), 400, { width: 20, depth: 20 }), 3);
{
  const q = Q({ typeId: 'apartment_building', floors: 4, coverage: 40, shops: 4, shopFrontage: 5 }, 400, 1998, { dimensions: { width: 20, depth: 20 } });
  assert.ok(q.refusal.includes('20 m of frontage') && q.refusal.includes('fits 3'), q.refusal);
}
// lifts follow height: tower at least two, apartment from five floors, villa two floors none
assert.ok(normaliseSpec({ typeId: 'residential_tower', fresh: true, floors: 7 }).liftCount >= 2);
assert.ok(normaliseSpec({ typeId: 'apartment_building', fresh: true, floors: 5 }).liftCount >= 1);
assert.equal(normaliseSpec({ typeId: 'detached_villa', fresh: true, floors: 2 }).liftCount, 0);

// --- services year availability: every option appears in its from-year, not before ---
for (const o of SERVICE_OPTIONS) {
  if (o.from > 1960) assert.ok(!optionsForYear(SERVICE_OPTIONS, o.from - 1).some(x => x.id === o.id), o.id + ' before ' + o.from);
  assert.ok(optionsForYear(SERVICE_OPTIONS, o.from).some(x => x.id === o.id), o.id + ' from ' + o.from);
  if (o.to) assert.ok(!optionsForYear(SERVICE_OPTIONS, o.to + 1).some(x => x.id === o.id), o.id + ' after ' + o.to);
}
// split AC from 2000: 1999 falls back to window AC and prices as window; 2000 is split and dearer
assert.equal(normaliseSpec({ fresh: true, catalogueYear: 1999, services: { ac: 'split' } }).services.ac, 'window');
assert.equal(normaliseSpec({ fresh: true, catalogueYear: 2000, services: { ac: 'split' } }).services.ac, 'split');
assert.equal(normaliseSpec({ fresh: true, catalogueYear: 1969, services: { ac: 'window' } }).services.ac, 'none');
{
  const win99 = Q({ typeId: 'detached_villa', floors: 2, coverage: 40, services: { ac: 'window' } }, 400, 1999);
  const askedSplit99 = Q({ typeId: 'detached_villa', floors: 2, coverage: 40, services: { ac: 'split' } }, 400, 1999);
  assert.equal(askedSplit99.total, win99.total, '1999 split request charges window AC');
  const split00 = Q({ typeId: 'detached_villa', floors: 2, coverage: 40, services: { ac: 'split' } }, 400, 2000);
  const win00 = Q({ typeId: 'detached_villa', floors: 2, coverage: 40, services: { ac: 'window' } }, 400, 2000);
  assert.ok(split00.total > win00.total, '2000 split AC costs more than window');
}
assert.equal(normaliseSpec({ fresh: true, catalogueYear: 1999, services: { intercom: 'video' } }).services.intercom, 'audio');
assert.equal(normaliseSpec({ fresh: true, catalogueYear: 2004, services: { glazing: 'double' } }).services.glazing, 'clear');
assert.equal(normaliseSpec({ fresh: true, catalogueYear: 2005, services: { glazing: 'double' } }).services.glazing, 'double');

// --- a build already under way keeps its legacy spec: 60% coverage, no refusal, unclamped ---
{
  const legacy = specQuote({ typeId: 'apartment_building', floors: 4, coverage: 60, catalogueYear: 1998, services: { ac: 'split' } }, 400, R(1998));
  assert.equal(legacy.refusal, null);
  assert.equal(legacy.footprintM2, 240, 'legacy footprint not clamped to the new envelope');
  assert.equal(legacy.spec.services.ac, 'split', 'legacy services not era-stripped');
}
console.log('plot spec tuning ok');
