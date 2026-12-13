/* Flats in one building differ by position and floor; villa/zoning/lift wording. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, effectiveMonthlyRentNative, flatPhrase } from '../src/systems/propertyLandlord.js';
import { SPEC_TYPES, zoningRefusal } from '../src/systems/landSpec.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 34; S.age = 34; S.year = 1996; S.month = 1; S.pacing = 'monthly';
  S.money.cash = 900000;
  return S;
}
function building({ floors = 3, flatsPerFloor = 2, lift = true, footprint = 160 } = {}) {
  return {
    id: 'b1', name: 'My building in Nasr City', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: footprint * floors, footprintM2: footprint, floors, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, improvementNative: 0,
    valueYear: 1996, purchaseYear: 1996, purchaseMonth: 1, conditionPct: 96, specRentMult: 1,
    canLive: true, rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0, salePending: null,
    elevators: lift ? [{ id: 'e1', model: 'standard', capacity: 6, finish: 'plain', floors,
      installedYear: 1996, installedMonth: 1, ageMonths: 0, priceNative: 50000, repairs: [], state: 'working', downMonths: 0 }] : [],
    spec: { typeId: 'apartment_building', floors, flatsPerFloor, bedrooms: 3, bathrooms: 2, shops: 0, liftCount: lift ? 1 : 0 },
    shops: 0
  };
}
const flatsOf = b => b.units.filter(u => u.kind !== 'shop');
const byFloor = (flats, f) => flats.filter(u => u.floor === f);

/* Six flats, three floors, two a floor, with a lift. */
{
  const S = life(); const b = building(); S.housing.properties = [b];
  const flats = flatsOf({ units: ensureBuildingUnits(S, b) });
  ok(flats.length === 6, 'six flats');
  ok(flats.reduce((a, u) => a + u.areaM2, 0) === 480, `total area identical to identical split (480, got ${flats.reduce((a, u) => a + u.areaM2, 0)})`);
  ok(flats.reduce((a, u) => a + u.nativeValue, 0) === 1200000, 'total native value identical to the pound');
  ok(flats.reduce((a, u) => a + u.valueInPlayerMoney, 0) === 1200000, 'total player-money value identical to the pound');
  ok(b.nativeValue === 1200000 && b.valueInPlayerMoney === 1200000, 'building totals do not move');
  const ground = byFloor(flats, 1)[0], middle = byFloor(flats, 2)[0], top = byFloor(flats, 3)[0];
  ok(top.nativeValue > ground.nativeValue, `top worth more than ground with lift (${top.nativeValue} > ${ground.nativeValue})`);
  ok(ground.nativeValue < middle.nativeValue, `ground worth less than middle (${ground.nativeValue} < ${middle.nativeValue})`);
  ok(effectiveMonthlyRentNative(S, top) > effectiveMonthlyRentNative(S, ground),
    `more valuable flat has higher rent (${effectiveMonthlyRentNative(S, top)} > ${effectiveMonthlyRentNative(S, ground)})`);
  const ratio = Math.max(...flats.map(u => u.nativeValue)) / Math.min(...flats.map(u => u.nativeValue));
  ok(ratio <= 1.32 && ratio > 1.1, `two-a-floor ceiling about 1.15 (got ${ratio.toFixed(3)})`);
  ok(flatPhrase(top, b).startsWith('Top floor, street side,'), `top phrase: ${flatPhrase(top, b)}`);
  ok(flatPhrase(middle, b).startsWith('Middle floor, street side,'), `middle phrase: ${flatPhrase(middle, b)}`);
  ok(flatPhrase(ground, b).startsWith('Ground floor, street side,'), `ground phrase: ${flatPhrase(ground, b)}`);

  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('Top floor, street side,') && html.includes('Ground floor, street side,') && html.includes('Ground floor, rear side,') && html.includes('Middle floor,'),
    'card rows print the phrase per flat');
  ok(html.includes('Lift: Standard lift'), 'building card says Lift: Standard lift');
  ok(!/Elevator/.test(html), 'no player-facing screen prints Elevator');

  /* Reloading / migrating changes nothing. */
  const before = flats.map(u => [u.areaM2, u.nativeValue, u.valueInPlayerMoney, u.nativeMonthlyRent]);
  const S2 = JSON.parse(JSON.stringify(S)); ensureExtendedState(S2);
  migrateBuildingUnits(S2); ensureBuildingUnits(S2, S2.housing.properties[0]);
  const after = flatsOf(S2.housing.properties[0]).map(u => [u.areaM2, u.nativeValue, u.valueInPlayerMoney, u.nativeMonthlyRent]);
  ok(JSON.stringify(before) === JSON.stringify(after), 'reloading changes no flat area, value or rent');
}

/* Four a floor: ends bigger than middles, ceiling 1.32. */
{
  const S = life(); const b = building({ flatsPerFloor: 4, footprint: 320 }); S.housing.properties = [b];
  const flats = flatsOf({ units: ensureBuildingUnits(S, b) });
  const f1 = byFloor(flats, 2);
  ok(f1[0].areaM2 > f1[1].areaM2 && f1[3].areaM2 > f1[2].areaM2,
    `end flats bigger than middle flats (${f1.map(u => u.areaM2).join('/')})`);
  ok(flats.reduce((a, u) => a + u.areaM2, 0) === 960, 'four-a-floor total area identical');
  ok(flats.reduce((a, u) => a + u.nativeValue, 0) === 1200000, 'four-a-floor total value identical');
  const ratio = Math.max(...flats.map(u => u.nativeValue)) / Math.min(...flats.map(u => u.nativeValue));
  ok(ratio <= 1.32, `most valuable at most 1.32x least (got ${ratio.toFixed(3)})`);
  ok(flatPhrase(f1[1], b).includes('street side'), `middle-flat phrase: ${flatPhrase(f1[1], b)}`);
}

/* No lift: top floor is the cheapest. */
{
  const S = life(); const b = building({ lift: false }); S.housing.properties = [b];
  const flats = flatsOf({ units: ensureBuildingUnits(S, b) });
  const ground = byFloor(flats, 1)[0], middle = byFloor(flats, 2)[0], top = byFloor(flats, 3)[0];
  ok(top.nativeValue < ground.nativeValue && top.nativeValue < middle.nativeValue,
    `walk-up top cheapest (${top.nativeValue} < ${ground.nativeValue}, ${middle.nativeValue})`);
  const ratio = Math.max(...flats.map(u => u.nativeValue)) / Math.min(...flats.map(u => u.nativeValue));
  ok(ratio <= 1.32, `walk-up ceiling holds (${ratio.toFixed(3)})`);
}

/* Existing buildings: re-split once only if all owned and vacant. */
function existing({ sold = false, letOne = false } = {}) {
  const S = life(); const b = building(); S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  /* Put it back to the old identical split, as an old save carries it. */
  delete b.flatVariation;
  for (const u of flatsOf(b)) {
    u.areaM2 = 80; u.indoorM2 = 80; u.nativeValue = 200000; u.valueInPlayerMoney = 200000;
    delete u.areaFactor; delete u.floorFactor; delete u.flatsPerFloor; delete u.firstFloor; delete u.topFloor;
  }
  if (sold) b.units = b.units.filter(u => u.id !== flatsOf(b)[0].id);
  if (letOne) { const u = flatsOf(b)[0]; u.rentedOut = true; }
  return { S, b };
}
{
  const { S, b } = existing();
  ensureBuildingUnits(S, b);
  const flats = flatsOf(b);
  ok(new Set(flats.map(u => u.nativeValue)).size > 1, 'vacant existing building re-split once');
  ok(flats.reduce((a, u) => a + u.areaM2, 0) === 480 && flats.reduce((a, u) => a + u.nativeValue, 0) === 1200000,
    're-split totals identical');
  const once = flats.map(u => u.nativeValue);
  ensureBuildingUnits(S, b);
  ok(JSON.stringify(once) === JSON.stringify(flats.map(u => u.nativeValue)), 're-split happens once only');
}
{
  const { S, b } = existing({ sold: true });
  ensureBuildingUnits(S, b);
  ok(flatsOf(b).every(u => u.nativeValue === 200000 && u.areaM2 === 80), 'building with a sold flat keeps its split');
}
{
  const { S, b } = existing({ letOne: true });
  ensureBuildingUnits(S, b);
  ok(flatsOf(b).every(u => u.nativeValue === 200000 && u.areaM2 === 80), 'building with a let flat keeps its split');
}

/* Wording. */
ok(SPEC_TYPES.find(t => t.id === 'detached_villa').label === 'Standalone villa', 'villa type reads Standalone villa');
ok(zoningRefusal('mixed_use_building', 'residential')
  === 'This plot is zoned for homes. A shops and flats building needs mixed use, shops, or apartment blocks.',
  `zoning refusal plot first: ${zoningRefusal('mixed_use_building', 'residential')}`);

console.log('flat-variation-wording: all assertions passed');
