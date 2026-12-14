import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
import { SPEC_TYPES, normaliseSpec, specQuote, finishesForType, contractorsForType,
  doorsForType, liftsRequiredFor, fireSafetyRequired, specRowVisible } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';

const rates = { perM2: eraBuildCostPerM2('egy', 2026), convert: n => n, year: 2026, district: 'Cairo' };
function screen(typeId, spec = {}, areaM2 = 200) {
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 36; S.money.cash = 1e12;
  S.housing.lands = [{ id: 'l1', name: 'Test plot', areaM2, zoning: 'mixed_use', city: 'Cairo', district: 'Nasr City', catalogId: null }];
  S.housing.properties = [];
  const html = renderRealEstateTabHtml(S, { reSub: 'lands', landSpec: { lid: 'l1', spec: { typeId, fresh: true, ...spec } } });
  const start = html.indexOf('data-panel="land-spec"');
  assert.ok(start >= 0, typeId + ' spec screen renders');
  return html.slice(start);
}
const has = (html, text, msg) => assert.ok(html.includes(text), msg || ('missing: ' + text));
const hasnt = (html, text, msg) => assert.ok(!html.includes(text), msg || ('should not show: ' + text));

/* Every type: plot limit line, finish/contractor/doors rows, unique panels. */
for (const t of SPEC_TYPES) {
  const html = screen(t.id, { floors: t.floors[0], coverage: t.coverages[0] });
  assert.match(html, /This plot allows \d+ m² of building, you are using \d+ m²\./, t.id + ' plot limit line');
  has(html, 'data-panel="spec-finish"', t.id + ' finish row');
  has(html, 'data-panel="spec-contractor"', t.id + ' contractor row');
  has(html, 'data-panel="spec-doors"', t.id + ' doors row');
  const panels = [...html.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
  const specPanels = panels.filter(p => p.startsWith('spec-'));
  assert.equal(new Set(specPanels).size, specPanels.length, t.id + ' unique spec panels: ' + specPanels.join(','));
}

/* Bedrooms: type range shows, and a small plot says why it was cut. */
{
  const villa = screen('detached_villa', { floors: 1, coverage: 25 });
  has(villa, 'can have 3-6 bedrooms and 2-4 bathrooms');
  has(villa, 'each home is about 50 m²');
  assert.match(villa, /only up to \d+ bedrooms? fit/);
  const big = screen('detached_villa', { floors: 3, coverage: 45 }, 2000);
  has(big, 'can have 3-6 bedrooms');
  hasnt(big, 'only up to');
}

/* Finish gating. */
assert.deepEqual(finishesForType('detached_villa'), ['core_shell', 'semi_finished', 'standard', 'super_lux', 'ultra_super_lux']);
assert.deepEqual(finishesForType('office_building'), ['core_shell', 'semi_finished', 'standard']);
assert.deepEqual(finishesForType('apartment_building'), ['core_shell', 'semi_finished', 'standard']);
assert.ok(finishesForType('apartment_building', true).includes('ultra_super_lux'), 'penthouse fancy finish');
assert.ok(finishesForType('residential_tower').includes('super_lux'));
assert.equal(normaliseSpec({ typeId: 'office_building', fresh: true, floors: 4, finishId: 'ultra_super_lux' }).finishId, 'standard');
assert.equal(normaliseSpec({ typeId: 'detached_villa', finishId: 'ultra_super_lux' }).finishId, 'ultra_super_lux', 'existing save keeps finish');

/* Contractor gating by height. */
assert.deepEqual(contractorsForType('detached_villa', 2), ['budget', 'standard', 'premium']);
assert.deepEqual(contractorsForType('apartment_building', 3), ['budget', 'standard']);
assert.deepEqual(contractorsForType('apartment_building', 4), ['standard']);
assert.deepEqual(contractorsForType('residential_tower', 10), ['standard', 'premium']);
assert.deepEqual(contractorsForType('office_building', 8), ['standard']);
assert.deepEqual(contractorsForType('office_building', 9), ['standard', 'premium']);
assert.equal(normaliseSpec({ typeId: 'apartment_building', fresh: true, floors: 5, contractorId: 'budget' }).contractorId, 'standard');

/* Doors: list, gating, relative pricing. */
assert.deepEqual(doorsForType('detached_villa').map(d => d.id), ['wood', 'steel_security']);
assert.deepEqual(doorsForType('office_building').map(d => d.id), ['steel_security', 'fire_rated']);
const doorBase = { typeId: 'detached_villa', fresh: true, catalogueYear: 2026, floors: 2, coverage: 40 };
const wood = specQuote({ ...doorBase, door: 'wood' }, 400, rates);
const steel = specQuote({ ...doorBase, door: 'steel_security' }, 400, rates);
assert.ok(steel.total > wood.total && steel.doorExtraNative > 0, 'steel doors cost more than wood');
assert.ok(steel.burglaryMult < wood.burglaryMult, 'steel doors safer');
const officeFire = specQuote({ typeId: 'office_building', fresh: true, catalogueYear: 2026, floors: 4, coverage: 50, door: 'fire_rated' }, 400, rates);
assert.ok(officeFire.doorCount > 0 && officeFire.doorExtraNative > 0, 'fire doors priced per door');

/* Lifts by height, capacity tiers, relative share. */
assert.equal(liftsRequiredFor('detached_villa', 3), 0, 'villa lift optional');
assert.equal(liftsRequiredFor('apartment_building', 3), 0);
assert.equal(liftsRequiredFor('apartment_building', 4), 1);
assert.equal(liftsRequiredFor('office_building', 4), 1);
assert.equal(liftsRequiredFor('mixed_use_building', 5), 1);
assert.equal(liftsRequiredFor('residential_tower', 10), 3, 'tower two plus service');
const tower = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 2026, floors: 10, coverage: 30, liftCount: 3, liftCapacity: 13 }, 1000, rates);
assert.ok(tower.elevatorShareOfConstruction > 0, 'lift cost as share of construction');
const capSmall = specQuote({ typeId: 'apartment_building', fresh: true, catalogueYear: 2026, floors: 5, coverage: 40, liftCount: 1, liftCapacity: 4 }, 400, rates);
const capLarge = specQuote({ typeId: 'apartment_building', fresh: true, catalogueYear: 2026, floors: 5, coverage: 40, liftCount: 1, liftCapacity: 8 }, 400, rates);
assert.ok(capLarge.elevatorTotal > capSmall.elevatorTotal, 'capacity tier costs more');

/* Hidden rows per type. */
{
  const villa = screen('detached_villa', { floors: 2, coverage: 40 });
  hasnt(villa, 'data-panel="spec-lobby"', 'villa no lobby');
  hasnt(villa, 'Penthouse on the top floor', 'villa no penthouse');
  hasnt(villa, 'data-panel="spec-shops"', 'villa no shops');
  hasnt(villa, 'data-panel="spec-fire-safety"', 'villa no fire stairs row');
  const office = screen('office_building', { floors: 4, coverage: 50 });
  hasnt(office, 'data-panel="spec-bedrooms"', 'office no bedrooms');
  hasnt(office, 'data-panel="spec-kitchen"', 'office no kitchen');
  hasnt(office, 'data-panel="spec-balconies"', 'office no balcony');
  hasnt(office, 'data-panel="spec-roof-room"', 'office no roof room');
  hasnt(office, 'data-panel="spec-garden"', 'office no garden');
  has(office, 'data-panel="spec-toilets-per-floor"', 'office toilets per floor');
  has(office, 'Fire-rated doors');
  const row = screen('townhouse_row', { floors: 2, coverage: 45 });
  hasnt(row, 'data-panel="spec-pool"', 'row no pool');
  has(row, 'data-panel="spec-roof-room"', 'row roof room');
  const flats = screen('apartment_building', { floors: 5, coverage: 40 });
  hasnt(flats, 'data-panel="spec-roof-room"', 'flats no roof room');
  has(flats, 'data-panel="spec-lobby"');
  has(flats, 'Letterboxes');
  const twr = screen('residential_tower', { floors: 10, coverage: 30 }, 1000);
  hasnt(twr, 'data-panel="spec-roof-room"', 'tower no roof room');
  has(twr, 'needs 3 lifts');
  has(twr, 'Service lift, 13 people');
  const chalet = screen('chalet', { floors: 1, coverage: 25 });
  hasnt(chalet, 'data-panel="spec-lobby"', 'chalet no lobby');
  hasnt(chalet, 'data-panel="spec-lifts"', 'chalet no lifts row chips beyond none');
}

/* Fire safety required where the brief says. */
assert.equal(fireSafetyRequired('apartment_building', 5), true);
assert.equal(fireSafetyRequired('apartment_building', 4), false);
assert.equal(fireSafetyRequired('office_building', 4), true);
assert.equal(fireSafetyRequired('residential_tower', 7), true);
assert.equal(specRowVisible('roofRoom', 'residential_tower', 10), false);
assert.equal(specRowVisible('lobby', 'detached_villa', 3), false);

console.log('spec types ok');
