/* A newly created flat's bedrooms/bathrooms come from its own area in
   the settled flat bands, never copied from the building spec. Existing
   flats keep the counts they already carry. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits } from '../src/systems/propertyLandlord.js';
import { flatRoomCounts } from '../src/systems/landSpec.js';
import { bedsFor } from '../src/systems/propertyDev.js';
import { flatPlanRooms } from '../src/ui/homeRegionalStyle.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

ok(JSON.stringify(flatRoomCounts(34)) === JSON.stringify({ bedrooms: 0, bathrooms: 1, rooms: 3 }), '34 m² studio, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(35)) === JSON.stringify({ bedrooms: 1, bathrooms: 1, rooms: 4 }), '35 m² 1 bedroom, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(45)) === JSON.stringify({ bedrooms: 1, bathrooms: 1, rooms: 4 }), '45 m² 1 bedroom, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(69)) === JSON.stringify({ bedrooms: 1, bathrooms: 1, rooms: 4 }), '69 m² 1 bedroom, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(70)) === JSON.stringify({ bedrooms: 2, bathrooms: 1, rooms: 5 }), '70 m² 2 bedrooms, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(80)) === JSON.stringify({ bedrooms: 2, bathrooms: 1, rooms: 5 }), '80 m² 2 bedrooms, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(99)) === JSON.stringify({ bedrooms: 2, bathrooms: 1, rooms: 5 }), '99 m² 2 bedrooms, 1 bathroom');
ok(JSON.stringify(flatRoomCounts(100)) === JSON.stringify({ bedrooms: 3, bathrooms: 2, rooms: 7 }), '100 m² 3 bedrooms, 2 bathrooms');
ok(JSON.stringify(flatRoomCounts(120)) === JSON.stringify({ bedrooms: 3, bathrooms: 2, rooms: 7 }), '120 m² 3 bedrooms, 2 bathrooms');
ok(JSON.stringify(flatRoomCounts(129)) === JSON.stringify({ bedrooms: 3, bathrooms: 2, rooms: 7 }), '129 m² 3 bedrooms, 2 bathrooms');
ok(JSON.stringify(flatRoomCounts(130)) === JSON.stringify({ bedrooms: 4, bathrooms: 2, rooms: 8 }), '130 m² 4 bedrooms, 2 bathrooms');
ok(JSON.stringify(flatRoomCounts(300)) === JSON.stringify({ bedrooms: 4, bathrooms: 2, rooms: 8 }), '300 m² still 4 bedrooms, 2 bathrooms');
ok(bedsFor(45) === 0 && bedsFor(80) === 1 && bedsFor(120) === 2,
  'whole-home propertyDev studio band unchanged');

const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.player.age = 34; S.age = 34; S.year = 2026; S.month = 1; S.money.cash = 5000000;
/* 90 m² footprint, 2 flats a floor: ~45 m² flats, spec says 4 bed 3 bath. */
const b = {
  id: 'b1', name: 'Custom-Built Building of flats (Cairo)', shape: 'apartment',
  country: 'egy', city: 'Cairo', areaM2: 270, footprintM2: 90, floors: 3,
  bedrooms: 4, bathrooms: 3, finishing: 'standard', nativeValue: 3000000,
  valueInPlayerMoney: 3000000, improvementNative: 0, valueYear: 2026,
  purchaseYear: 2026, purchaseMonth: 1, conditionPct: 100, specRentMult: 1,
  canLive: true, rentedOut: false, tenantMode: null, landlord: null,
  nativeMonthlyRent: 0, salePending: null, elevators: [], shops: 0,
  spec: { typeId: 'apartment_building', floors: 3, flatsPerFloor: 2, coverage: 60, bedrooms: 4, bathrooms: 3, shops: 0 },
};
S.housing.properties = [b];
ensureBuildingUnits(S, b);
ok(b.units.length === 6, `six flats (${b.units.length})`);
for (const u of b.units) {
  const want = flatRoomCounts(u.areaM2);
  ok(u.bedrooms === want.bedrooms && u.bathrooms === want.bathrooms,
    `${u.unitLabel} ${u.areaM2} m² is ${u.bedrooms} bed ${u.bathrooms} bath, not the spec's 4/3`);
}
const small = b.units.find(u => u.areaM2 >= 35 && u.areaM2 < 70);
ok(small && small.bedrooms === 1 && small.bathrooms === 1, '45 m² flat is 1 bedroom, 1 bathroom');
ok(flatPlanRooms({ bedrooms: 0, bathrooms: 1, areaM2: 34 }).length === 3, 'studio plan draws 3 rooms');
const html = renderRealEstateTabHtml(S, {});
ok(html.includes('1 bed ·') && !html.includes('4 bed ·'), 'card reads 1 bed, never the spec 4 bed');

/* Existing flats keep stored counts exactly, even where the settled
   bands would derive something else for a newly created flat. */
const old = { ...b, id: 'b2', flatVariation: 1,
  units: b.units.map((u, i) => ({ ...u, id: u.id.replace('b1', 'b2'), buildingId: 'b2',
    bedrooms: i === 0 ? 2 : 4, bathrooms: i === 0 ? 1 : 3, rooms: i === 0 ? 5 : 9 })) };
const valueBefore = old.units.reduce((a, u) => a + u.valueInPlayerMoney, 0);
S.housing.properties = [old];
migrateBuildingUnits(S);
ok(old.units[0].bedrooms === 2 && old.units[0].bathrooms === 1 && old.units[0].rooms === 5,
  'stored 2-bedroom flat stays 2 bedrooms');
ok(old.units.slice(1).every(u => u.bedrooms === 4 && u.bathrooms === 3 && u.rooms === 9),
  'existing counts are never overwritten');
ok(old.units.reduce((a, u) => a + u.valueInPlayerMoney, 0) === valueBefore, 'migration moves no money');
console.log('flat-room-counts: all passed');
