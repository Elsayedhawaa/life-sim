import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, moveIntoUnit, rentOutUnit, marketMonthlyRentNative, holidayGuestsQuote } from '../src/systems/propertyLandlord.js';
import { flatRoomCounts } from '../src/systems/landSpec.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
ok(flatRoomCounts(36).bedrooms === 1 && flatRoomCounts(36).bathrooms === 1, '36 m² flat 1 bed 1 bath, not studio');
const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S); S.player.age = 34; S.age = 34; S.year = 2026; S.month = 1; S.money.cash = 9000000;
const base = { shape: 'apartment', country: 'egy', city: 'Cairo', finishing: 'standard', improvementNative: 0, valueYear: 2026, purchaseYear: 2026, purchaseMonth: 1, conditionPct: 100, specRentMult: 1, rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0, salePending: null, elevators: [], shops: 0 };
/* Office building: one office a floor, named Office <floor>A, no bedrooms. */
const ob = { ...base, id: 'ob1', name: 'Custom-Built Office building (Cairo)', areaM2: 600, footprintM2: 150, floors: 4, bedrooms: 0, bathrooms: 0, nativeValue: 6000000, valueInPlayerMoney: 6000000, canLive: false,
  spec: { typeId: 'office_building', floors: 4, coverage: 60, shops: 0 } };
S.housing.properties = [ob]; ensureBuildingUnits(S, ob);
ok(ob.units.length === 4, `four offices (${ob.units.length})`);
ok(ob.units.map(u => u.unitLabel).join(',') === 'Office 1A,Office 2A,Office 3A,Office 4A', ob.units.map(u => u.unitLabel).join(','));
ok(ob.units.every(u => u.kind === 'office' && u.shape === 'office' && u.bedrooms === 0 && u.canLive === false), 'offices are offices, not flats/houses');
ok(ob.units.reduce((a, u) => a + u.valueInPlayerMoney, 0) === 6000000, 'office value total unchanged');
ok(!moveIntoUnit(S, ob.units[0].id).ok, 'cannot live in an office');
ok(!rentOutUnit(S, ob.units[0].id, 'short_term').ok, 'no holiday let for an office');
const officeRent = marketMonthlyRentNative(S, ob.units[0]);
const asFlat = { ...ob.units[0], kind: undefined, shape: 'apartment' };
ok(officeRent > marketMonthlyRentNative(S, asFlat), `office rent above home rent (${officeRent})`);
let html = renderRealEstateTabHtml(S, {});
ok(html.includes('4 offices') && html.includes('Office 1A') && !html.includes('bed ·'), 'card reads offices, no beds');
ok(html.includes('data-unit-search') && html.includes('data-unit-filter') && html.includes('unit-floor-group') && html.includes('Tap for actions') && html.includes('position:sticky'), 'compact grouped menu with search/filter/sticky summary');
/* Old save: every flat on ground floor -> distributed by floors/per-floor, counts kept. */
const old = { ...base, id: 'b9', name: 'Custom-Built Building of flats (Cairo)', areaM2: 480, footprintM2: 160, floors: 3, bedrooms: 2, bathrooms: 1, nativeValue: 3000000, valueInPlayerMoney: 3000000, canLive: true, flatVariation: 1,
  spec: { typeId: 'apartment_building', floors: 3, flatsPerFloor: 2, coverage: 60, shops: 0 },
  units: Array.from({ length: 6 }, (_, i) => ({ id: `b9_u${i + 1}`, buildingId: 'b9', isUnit: true, name: `Flat ${i + 1}, old`, unitLabel: `Flat ${i + 1}`, floor: 1, unitNo: i + 1, shape: 'apartment', country: 'egy', city: 'Cairo', areaM2: 80, bedrooms: 2, bathrooms: 1, rooms: 5, nativeValue: 500000, valueInPlayerMoney: 500000, conditionPct: 100, canLive: true, rentedOut: i === 0, tenantMode: 'long_term', ownerOccupied: false, landlord: null, nativeMonthlyRent: 0, salePending: null, furnishedRooms: {}, upgrades: [] })) };
S.housing.properties = [old]; migrateBuildingUnits(S);
ok(old.units.map(u => u.unitLabel).join(',') === 'Flat 1A,Flat 1B,Flat 2A,Flat 2B,Flat 3A,Flat 3B', old.units.map(u => u.unitLabel).join(','));
ok(old.units.every(u => u.bedrooms === 2 && u.bathrooms === 1), 'stored flat counts kept');
ok(old.units.reduce((a, u) => a + u.valueInPlayerMoney, 0) === 3000000, 'redistribution moves no money');
html = renderRealEstateTabHtml(S, {});
ok(html.includes('Floor 2') && html.includes('Flat 3B'), 'rendered floors grouped');
ok(html.includes('owned-card') && html.includes('data-owned-search') && html.includes('Tap a property'), 'owned list compact cards with search');
ok(!html.includes('Holiday Let'), 'no Holiday Let wording');
const demo = { ...base, id: 'd1', name: 'Old house in Cairo', shape: 'house', areaM2: 200, footprintM2: 120, plotM2: 200, floors: 2, bedrooms: 3, bathrooms: 1, nativeValue: 2000000, valueInPlayerMoney: 2000000, canLive: true };
S.housing.properties = [demo];
html = renderRealEstateTabHtml(S, {});
ok(html.includes('demolish-menu') && html.includes('>Normal<') && html.includes('>Careful<') && html.includes('>Rushed<') && html.includes('neighbours may complain'), 'one Demolish menu, three plan lines');
ok((html.match(/data-action="demolish-prop"/g) || []).length === 3, 'three plan actions inside the menu only');
ok(html.includes('Rent to holiday guests') && html.includes('Short stays, like Airbnb'), 'holiday guests rename with one-line explanation');
import('node:fs').then(fs => fs.writeFileSync('/tmp/commercial-units-rendered.html', html));
const qTourist = holidayGuestsQuote({ ...S, month: 7 }, { city: 'Sharm El Sheikh', country: 'egy', furnishedRooms: { a: 1, b: 1, c: 1 } }, 10000);
const qQuiet = holidayGuestsQuote({ ...S, month: 11 }, { city: 'Tanta', country: 'egy', furnishedRooms: {} }, 10000);
ok(qTourist.bookedNights > qQuiet.bookedNights && qTourist.netNative > qQuiet.netNative, `tourist furnished summer beats quiet unfurnished (${qTourist.bookedNights}/${qQuiet.bookedNights} nights)`);
ok(qQuiet.netNative < 10000, `quiet city nets less than long rent, no flat premium (${qQuiet.netNative})`);
ok(qTourist.line.includes('empty') && qTourist.line.includes('against'), 'quote plain before choose');
console.log('commercial-units: all passed');
