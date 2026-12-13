/* Two flats on one floor are not twins: own place, size, value and rent. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, effectiveMonthlyRentNative, flatPhrase, flatPosition } from '../src/systems/propertyLandlord.js';
import { layoutRoomsForHome } from '../src/ui/planRoomLookup.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S); S.player.age = 34; S.age = 34; S.year = 1996; S.month = 1; S.pacing = 'monthly';
  return S;
}
/* 150 m² plot, 60% cover = 90 m² footprint, 3 floors, two flats a floor:
   the live shape that read Flat 1A and 1B both 45 m² street side. */
function block(value = 450000) {
  return { id: 'b1', name: 'Custom-Built Apartment building in Cairo', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 270, footprintM2: 90, floors: 3, bedrooms: 3, bathrooms: 2, finishing: 'standard',
    nativeValue: value, valueInPlayerMoney: value, improvementNative: 0, valueYear: 1996,
    purchaseYear: 1996, purchaseMonth: 1, conditionPct: 96, specRentMult: 1, canLive: true,
    rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0, salePending: null, elevators: [],
    spec: { typeId: 'apartment_building', floors: 3, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 0, liftCount: 0 }, shops: 0 };
}
const flatsOf = b => b.units.filter(u => u.kind !== 'shop');
{
  const S = life(); const b = block(); S.housing.properties = [b];
  const flats = flatsOf({ units: ensureBuildingUnits(S, b) });
  const [a, bb] = flats;
  console.log('1A', flatPhrase(a, b), a.nativeValue, effectiveMonthlyRentNative(S, a));
  console.log('1B', flatPhrase(bb, b), bb.nativeValue, effectiveMonthlyRentNative(S, bb));
  ok(a.unitLabel === 'Flat 1A' && bb.unitLabel === 'Flat 1B', 'labels 1A/1B');
  ok(a.positionLabel === 'street side' && bb.positionLabel === 'rear side', `own places (${a.positionLabel}/${bb.positionLabel})`);
  ok(a.areaM2 === 47 && bb.areaM2 === 43, `areas differ by a real amount (${a.areaM2}/${bb.areaM2})`);
  ok(a.nativeValue > bb.nativeValue * 1.05, `values differ (${a.nativeValue}/${bb.nativeValue})`);
  ok(effectiveMonthlyRentNative(S, a) > effectiveMonthlyRentNative(S, bb), 'rents differ, following value');
  ok(flats.reduce((x, u) => x + u.areaM2, 0) === 270, 'total area unchanged');
  ok(flats.reduce((x, u) => x + u.nativeValue, 0) === 450000, 'total value unchanged to the pound');
  ok(new Set(flats.map(u => `${u.floor}:${u.positionLabel}`)).size === 6, 'no two flats share floor and place');
  ok(a.bedrooms === 1 && bb.bedrooms === 1 && a.bathrooms === 1, 'bands unchanged: 47/43 m² are 1 bed 1 bath');
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('Ground floor, street side, 47 m²') && html.includes('Ground floor, rear side, 43 m²'), 'card label matches record');
  const planA = layoutRoomsForHome(a, 'egy', 1996).find(r => r.key === 'living');
  const planB = layoutRoomsForHome(bb, 'egy', 1996).find(r => r.key === 'living');
  ok(/faces the street/.test(planA.desc) && /faces the rear/.test(planB.desc), 'plan says the same place as the card');
  const ratio = Math.max(...flats.map(u => u.nativeValue)) / Math.min(...flats.map(u => u.nativeValue));
  ok(ratio <= 1.32, `ceiling holds (${ratio.toFixed(3)})`);
}
/* Three and four a floor: every place distinct, corners bigger. */
for (const per of [3, 4]) {
  const labels = Array.from({ length: per }, (_, i) => flatPosition(per, i + 1).positionLabel);
  ok(new Set(labels).size === per, `${per} a floor places distinct: ${labels.join(' / ')}`);
  const factors = Array.from({ length: per }, (_, i) => flatPosition(per, i + 1).areaFactor);
  ok(new Set(factors).size === per, `${per} a floor area factors distinct: ${factors.join('/')}`);
}
/* Existing let or lived-in flats untouched; vacant twins re-split once. */
{
  const S = life(); const b = block(); S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  /* Old live split: identical twins, variation already done once. */
  b.flatVariation = 1;
  for (const u of flatsOf(b)) { u.areaM2 = 45; u.indoorM2 = 45; u.nativeValue = 75000; u.valueInPlayerMoney = 75000;
    delete u.position; delete u.positionLabel; delete u.side; delete u.corner; }
  flatsOf(b)[0].rentedOut = true;
  ensureBuildingUnits(S, b);
  ok(flatsOf(b).every(u => u.areaM2 === 45 && u.nativeValue === 75000), 'let flat building keeps its split untouched');
  flatsOf(b)[0].rentedOut = false;
  ensureBuildingUnits(S, b);
  const [a, bb] = flatsOf(b);
  ok(a.areaM2 === 47 && bb.areaM2 === 43 && a.positionLabel === 'street side', 'vacant twins re-split once with places');
  const once = flatsOf(b).map(u => u.nativeValue);
  ensureBuildingUnits(S, b);
  ok(JSON.stringify(once) === JSON.stringify(flatsOf(b).map(u => u.nativeValue)), 're-split once only');
}
console.log('flat-twins: all assertions passed');
