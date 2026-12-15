import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
import { SPEC_TYPES, SPEC_TYPE_DEFAULTS, normaliseSpec, specQuote } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';

function screen(typeId, spec = {}, areaM2 = 500, year = 2026) {
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.player.age = Math.max(18, year - 1990); S.money.cash = 1e12;
  S.housing.lands = [{ id: 'l1', name: 'Test plot', areaM2, zoning: 'mixed_use', city: 'Cairo', district: 'Nasr City', catalogId: null }];
  S.housing.properties = [];
  const html = renderRealEstateTabHtml(S, { reSub: 'lands', landSpec: { lid: 'l1', spec: { typeId, fresh: true, catalogueYear: year, ...spec } } });
  const start = html.indexOf('data-panel="land-spec"');
  assert.ok(start >= 0, typeId + ' spec screen renders');
  return html.slice(start);
}
const has = (h, t, m) => assert.ok(h.includes(t), m || ('missing: ' + t));
const hasnt = (h, t, m) => assert.ok(!h.includes(t), m || ('should not show: ' + t));

/* 1. Per-type defaults, each inside its range, none opens refused. */
assert.deepEqual(SPEC_TYPE_DEFAULTS, {
  detached_villa: { floors: 2, coverage: 40 }, twin_house: { floors: 2, coverage: 40 },
  townhouse_row: { floors: 2, coverage: 50 }, chalet: { floors: 1, coverage: 25 },
  apartment_building: { floors: 4, coverage: 50 }, office_building: { floors: 4, coverage: 50 },
  residential_tower: { floors: 7, coverage: 40 }, mixed_use_building: { floors: 3, coverage: 60 } });
for (const t of SPEC_TYPES) {
  const d = SPEC_TYPE_DEFAULTS[t.id];
  assert.ok(t.floors.includes(d.floors) && t.coverages.includes(d.coverage), t.id + ' default in range');
  const html = screen(t.id, { ...d });
  has(html, 'Total ', t.id + ' default shows total');
  hasnt(html, 'nearest', t.id + ' default not refused');
}

/* 2. Refused spec shows nearest total with its numbers; refusal kept. */
{
  const html = screen('residential_tower', { floors: 2, coverage: 40 });
  has(html, 'You asked for 2 floors');
  assert.match(html, /Total [\d,]+ EGP<\/strong> for the nearest tower of flats this plot allows, at 7 floors covering 40% of the plot/);
  const impossible = screen('residential_tower', { floors: 18, coverage: 90, penthouse: true }, 100);
  assert.ok(/nearest|No tower of flats can be built/.test(impossible), 'refused tower still summarised');
}

/* 3. Service clause wording, dropped under 20. */
{
  const rates98 = { perM2: eraBuildCostPerM2('egy', 1998), convert: n => n, year: 1998, district: 'Cairo' };
  const villa98 = specQuote({ typeId: 'detached_villa', fresh: true, catalogueYear: 1998, floors: 2, coverage: 40 }, 500, rates98);
  hasnt(villa98.totalLine, 'service cost', 'tiny 1998 charge dropped');
  hasnt(villa98.totalLine, 'monthly building cost');
  const rates26 = { perM2: eraBuildCostPerM2('egy', 2026), convert: n => n, year: 2026, district: 'Cairo' };
  const villa26 = specQuote({ typeId: 'detached_villa', fresh: true, catalogueYear: 2026, floors: 2, coverage: 40 }, 500, rates26);
  assert.match(villa26.totalLine, /building service cost [\d,]+ EGP a month for the home/);
  hasnt(villa26.totalLine, 'monthly building cost');
}

/* 4. Unit sentence per type with number. */
has(screen('residential_tower', { floors: 7, coverage: 40, flatsPerFloor: 2 }), 'This is 2 flats on each floor.');
has(screen('apartment_building', { floors: 4, coverage: 50, flatsPerFloor: 3 }), 'This is 3 flats on each floor around one stair.');
has(screen('office_building', { floors: 4, coverage: 50 }), 'This is one office on each floor');
has(screen('mixed_use_building', { floors: 3, coverage: 60 }), 'This is shops on the ground floor with flats above.');
has(screen('detached_villa', { floors: 2, coverage: 40 }), 'This is one home.');
has(screen('twin_house', { floors: 2, coverage: 40 }), 'This is two halves');
has(screen('townhouse_row', { floors: 2, coverage: 50, units: 4 }), 'This is 4 attached homes');
has(screen('chalet', { floors: 1, coverage: 25 }), 'This is one holiday home.');

/* 5. One merged bedroom/bathroom sentence. */
{
  const html = screen('residential_tower', { floors: 7, coverage: 40, flatsPerFloor: 4, bedrooms: 4, bathrooms: 3 }, 200);
  const hits = [...html.matchAll(/can have 1-4 bedrooms/g)];
  assert.equal(hits.length, 1, 'range said once');
  hasnt(html, 'The most that fits in this home is');
  assert.match(html, /each home is about \d+ m², so only up to \d+ bedrooms? fit/);
  has(html, 'if you want more');
}

/* 6. Lift hint per type; rent line only where rented. */
{
  const villa = screen('detached_villa', { floors: 3, coverage: 40 });
  has(villa, "optional, for the household's own use");
  hasnt(villa, 'rents for less');
  has(screen('apartment_building', { floors: 4, coverage: 50 }), 'needs a lift from four floors');
  has(screen('office_building', { floors: 4, coverage: 50 }), 'needs a lift from four floors');
  has(screen('residential_tower', { floors: 7, coverage: 40 }), 'two lifts for people and one service lift');
}
console.log('spec-copy ok');
