/* My Home while living in a flat in your own building is the FLAT: its own
   area, bedrooms, bathrooms, condition, finishing and furnished rooms.
   Furnishing/remodelling write to that flat only; the building keeps the
   shared things and the other flats; stale unit ids fall back, never crash. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, moveIntoUnit, rentOutUnit, syncBuildingTotals } from '../src/systems/propertyLandlord.js';
import { resolveCurrentHome } from '../src/systems/economyEngine.js';
import { furnishPropertyRoom, remodelPropertyRoomPurpose, upgradePropertyFinishing } from '../src/systems/completeLifeSystems.js';
import { furnishablePlanRooms, resolveFurnishTarget } from '../src/ui/planRoomLookup.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly';
  S.player.age = 34; S.age = 34;
  S.money.cash = 9000000; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function building(S) {
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, plotM2: 400, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, valueYear: 1996,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  const flats = b.units.filter(u => u.kind !== 'shop');
  /* 2A and 2B are small flats: 78 m², 2 bed, 1 bath, own condition. */
  for (const [u, cond] of [[flats[0], 80], [flats[1], 70]]) {
    u.areaM2 = 78; u.indoorM2 = 78; u.bedrooms = 2; u.bathrooms = 1; u.rooms = 4; u.conditionPct = cond;
  }
  syncBuildingTotals(S, b);
  return { b, flats, shops: b.units.filter(u => u.kind === 'shop') };
}

const S = life(); const { b, flats } = building(S);
const [a, bb] = flats;
ok(a.unitLabel === 'Flat 2A' && bb.unitLabel === 'Flat 2B', 'flats are 2A and 2B over the ground-floor shops');
const totalsBefore = { value: b.valueInPlayerMoney, native: b.nativeValue, area: b.areaM2,
  rent: b.nativeMonthlyRent, cond: b.conditionPct };

/* move into 2A: My Home is 2A, not the building */
ok(moveIntoUnit(S, a.id).ok, 'move into Flat 2A');
ok(S.housing.monthlyRent === 0, 'living in your own flat costs no rent');
const home = resolveCurrentHome(S);
ok(home === a && home.areaM2 === 78 && home.bedrooms === 2 && home.bathrooms === 1,
  'resolveCurrentHome returns Flat 2A (78 m², 2 bed, 1 bath), not the building');
ok(b.valueInPlayerMoney === totalsBefore.value && b.nativeValue === totalsBefore.native
  && b.areaM2 === totalsBefore.area && b.nativeMonthlyRent === totalsBefore.rent,
  'building totals identical before and after moving in');
let html = renderRealEstateTabHtml(S, {});
ok(html.includes('Flat 2A, My building in Nasr City, your home'), 'My Home heading names Flat 2A');
ok(html.includes('78 m², 2 bed, 1 bath, condition 80%'), 'My Home shows the flat area/bed/bath/condition');
ok(html.includes('fewer rooms than a house'), 'screen says honestly a small flat has fewer rooms');
ok(html.includes('other flats stay yours to rent out or sell'), 'building keeps the other flats to let or sell');
ok(!html.includes('Build an extra wing') && !html.includes('Outside walls and stone'),
  'no wing or outside walls offered inside a flat');

/* plan rooms from the flat: fewer than a villa, no study in 78 m² */
const flatRooms = furnishablePlanRooms('apartment', 'egy', a.rooms, a.furnishedRooms, a);
const villaRooms = furnishablePlanRooms('villa', 'egy', 8, {});
ok(flatRooms.length < villaRooms.length, `78 m² flat offers ${flatRooms.length} rooms, villa ${villaRooms.length}`);
ok(!flatRooms.some(r => r.key === 'office'), 'no study room in a 78 m² 2-bed flat');
ok(flatRooms.some(r => r.key === 'kids'), 'second bedroom is there to furnish');
const badRoom = resolveFurnishTarget(S.housing.properties, a.id, 'apartment', '109');
ok(!badRoom.ok && /fewer rooms than a house/.test(badRoom.msg), 'furnishing a room the flat does not have is refused plainly: ' + badRoom.msg);

/* furnish 2A living room: 2B stays empty, building furniture untouched */
const target = resolveFurnishTarget(S.housing.properties, a.id, 'apartment', '104');
ok(target.ok && target.prop === a, 'furnish click on 2A resolves to Flat 2A');
const fr = furnishPropertyRoom(S, a.id, target.room.key, 'budget');
ok(fr.ok, 'furnish living room in 2A: ' + fr.msg);
a.furnishedRooms = { ...a.furnishedRooms, [target.room.no]: a.furnishedRooms[target.room.key] };
ok(Object.keys(a.furnishedRooms).length > 0 && !Object.keys(bb.furnishedRooms || {}).length,
  '2A furnished, 2B same room still empty');
ok(!Object.keys(b.furnishedRooms || {}).length, 'building record got no furniture');

/* remodel + finishing write to 2A only */
const condB = bb.conditionPct;
const rm = remodelPropertyRoomPurpose(S, a.id, 'hammam_spa');
ok(rm.ok && a.conditionPct > 80 && bb.conditionPct === condB,
  `remodel raises 2A condition to ${a.conditionPct}, 2B stays ${bb.conditionPct}`);
ok((a.remodeledRooms || []).includes('hammam_spa') && !(bb.remodeledRooms || []).includes('hammam_spa'),
  'remodelled room is on 2A only');
const fin = upgradePropertyFinishing(S, a.id, 'super_lux');
ok(fin.ok && a.finishing === 'super_lux' && bb.finishing !== 'super_lux' && b.finishing !== 'super_lux',
  'finishing upgrade is 2A only, not 2B or the building: ' + fin.msg);
ok(S.housing.currentHomeId === b.id && S.housing.currentHomeUnitId === a.id,
  'housing record still points at building + Flat 2A');

/* move into 2B: 2A furniture stays, 2A lettable again */
ok(moveIntoUnit(S, bb.id).ok, 'move into Flat 2B');
ok(resolveCurrentHome(S) === bb, 'My Home is now Flat 2B');
ok(Object.keys(a.furnishedRooms).length > 0 && !a.ownerOccupied, '2A keeps its furniture and is vacant');
ok(rentOutUnit(S, a.id).ok && a.rentedOut, '2A can be rented out again');

/* move back: same flat, furniture still there (stop the lease first) */
a.rentedOut = false; if (a.landlord) a.landlord.tenant = null;
ok(moveIntoUnit(S, a.id).ok && resolveCurrentHome(S) === a
  && Object.keys(a.furnishedRooms).length > 0, 'moving back into 2A, furniture still there');

/* stale unit id / sold unit / demolished building: no crash, plain fallback */
S.housing.currentHomeUnitId = 'no-such-flat';
ok(resolveCurrentHome(S) === b, 'stale unit id falls back to the building');
html = renderRealEstateTabHtml(S, {});
ok(html.includes('My building in Nasr City'), 'screen still renders with a stale unit id');
S.housing.currentHomeUnitId = a.id;
b.units = b.units.filter(u => u.id !== a.id);
ok(resolveCurrentHome(S) === b, 'sold unit falls back to the building');
S.housing.properties = [];
ok(resolveCurrentHome(S) === null, 'demolished building resolves to no home, no crash');
html = renderRealEstateTabHtml(S, {});
ok(typeof html === 'string' && html.length > 0, 'screen renders after the building is gone');

/* a player who never lived in a flat sees the house as before */
const S2 = life();
const villa = { id: 'villa1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo',
  areaM2: 400, bedrooms: 5, bathrooms: 3, rooms: 8, finishing: 'standard',
  nativeValue: 2000000, valueInPlayerMoney: 2000000, valueYear: 1996, conditionPct: 95,
  furnishedRooms: {}, upgrades: [], rentedOut: false, landlord: null };
S2.housing.properties = [villa];
S2.housing.mode = 'owned'; S2.housing.currentHomeId = villa.id; S2.housing.currentHomeUnitId = null;
ok(resolveCurrentHome(S2) === villa, 'villa owner resolves to the villa');
const html2 = renderRealEstateTabHtml(S2, {});
ok(html2.includes('My villa, your home') && html2.includes('400 m²')
  && html2.includes('Build an extra wing') && !html2.includes('fewer rooms than a house'),
  'villa My Home unchanged: 400 m², wing offered, no flat words');

console.log('my-home-flat: all assertions passed');
