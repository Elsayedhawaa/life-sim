/* Live bug: a custom-built Cairo apartment building from an older save
   (spec has type/floors but no flatsPerFloor) showed whole-building
   Move In / Lease Out / Holiday Let and no flats, because
   specHouseholds returned NaN and migration created no units. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buildingHouseholds, migrateBuildingUnits } from '../src/systems/propertyLandlord.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.player.age = 34; S.age = 34; S.year = 2026; S.month = 1; S.money.cash = 5000000;
const b = {
  id: 'b1', name: 'Custom-Built Building of flats (Cairo)', shape: 'apartment',
  country: 'egy', city: 'Cairo', areaM2: 960, footprintM2: 240, floors: 4,
  bedrooms: 2, bathrooms: 1, finishing: 'standard', nativeValue: 10000000,
  valueInPlayerMoney: 10000000, improvementNative: 0, valueYear: 2026,
  purchaseYear: 2026, purchaseMonth: 1, conditionPct: 100, specRentMult: 1,
  canLive: true, rentedOut: false, tenantMode: null, landlord: null,
  nativeMonthlyRent: 0, salePending: null, elevators: [], shops: 0,
  serviceHouseholds: 1,
  spec: { typeId: 'apartment_building', floors: 4, coverage: 60, bedrooms: 2, bathrooms: 1 },
};
S.housing.properties = [b];
ok(buildingHouseholds(b) === 8, `households derived without flatsPerFloor (${buildingHouseholds(b)})`);
migrateBuildingUnits(S);
ok(b.units?.length === 8, `migration creates the flats (${b.units?.length})`);
const html = renderRealEstateTabHtml(S, {});
ok(html.includes('8 flats') && html.includes('Flat 1A') && html.includes('Flat 4B'), 'card lists every flat');
ok(html.includes('data-action="unit-rent"') && html.includes('data-action="unit-sell"') && html.includes('data-action="unit-move-in"'),
  'each flat can be rented, sold and moved into');
ok(!html.includes('data-action="move-into-prop"') && !html.includes('Lease Out') && !html.includes('Holiday Let'),
  'no whole-building Move In / Lease Out / Holiday Let');
/* Exact old-save shape from play: 150 m2 plot, 307,312 EGP, no spec. */
{
  const old = { ...b, id: 'b2', areaM2: 150, plotM2: 150, floors: 3,
    nativeValue: 307312, valueInPlayerMoney: 307312, spec: undefined, serviceHouseholds: undefined, units: undefined };
  S.housing.properties = [old];
  ok(buildingHouseholds(old) === 6, `small custom block households (${buildingHouseholds(old)})`);
  migrateBuildingUnits(S);
  ok(old.units?.length === 6, `old save splits into flats (${old.units?.length})`);
  const h2 = renderRealEstateTabHtml(S, {});
  ok(h2.includes('6 flats') && h2.includes('data-action="unit-rent"') && !h2.includes('Lease Out'),
    'old-save card lists flats, no whole-building lease');
}
console.log('building-flats-live: all passed');
