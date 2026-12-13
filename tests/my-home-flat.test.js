/* My Home while living in a flat inside a building you own: the flat is
   the home, furnishing and remodelling write to that flat alone, the
   building keeps its shared things and its totals, and a stale unit id
   falls back without crashing. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, moveIntoUnit, rentOutUnit, removePropertyOrUnit, buildingMonthlyIncomeLocal } from '../src/systems/propertyLandlord.js';
import { resolveCurrentHome } from '../src/systems/economyEngine.js';
import { furnishPropertyRoom, remodelPropertyRoomPurpose, upgradePropertyFinishing } from '../src/systems/completeLifeSystems.js';
import { furnishablePlanRooms, resolveFurnishTarget, migrateFurnishedRoomsToNumbers } from '../src/ui/planRoomLookup.js';
import { renderRealEstateTabHtml, renderDeedBoxHtml } from '../src/ui/views.js';
import { propertyFloorPlans } from '../src/ui/visualEngine3d.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 34; S.age = 34; S.year = 1996; S.month = 1; S.pacing = 'monthly';
  S.money.cash = 5000000;
  return S;
}
function building() {
  return {
    id: 'b1', name: 'My building in Nasr City', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 480, footprintM2: 160, floors: 3, bedrooms: 2, bathrooms: 1,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, improvementNative: 0,
    valueYear: 1996, purchaseYear: 1996, purchaseMonth: 1, conditionPct: 96, specRentMult: 1,
    canLive: true, rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0, salePending: null,
    elevators: [{ id: 'e1', model: 'standard', capacity: 6, finish: 'plain', floors: 3,
      installedYear: 1996, installedMonth: 1, ageMonths: 0, priceNative: 50000, repairs: [], state: 'working', downMonths: 0 }],
    spec: { typeId: 'apartment_building', floors: 3, flatsPerFloor: 2, bedrooms: 2, bathrooms: 1, shops: 0, liftCount: 1 },
    shops: 0
  };
}
function setup() {
  const S = life(); const b = building(); S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  const flats = b.units.filter(u => u.kind !== 'shop');
  return { S, b, flats, a: flats.find(u => u.unitLabel === 'Flat 1A'), bb: flats.find(u => u.unitLabel === 'Flat 1B') };
}

/* Moving into 1A: My Home is 1A, totals unchanged, no rent. */
{
  const { S, b, a } = setup();
  const totalsBefore = [b.nativeValue, b.valueInPlayerMoney, b.areaM2, buildingMonthlyIncomeLocal(S, b)];
  const moved = moveIntoUnit(S, a.id);
  ok(moved.ok, `moved into 1A (${moved.msg})`);
  const home = resolveCurrentHome(S);
  ok(home === a, 'current home resolves to the flat, not the building');
  ok(home.areaM2 === a.areaM2 && home.areaM2 < b.areaM2, `home area is the flat's (${a.areaM2} m², building ${b.areaM2} m²)`);
  ok(S.housing.monthlyRent === 0, 'living in your own flat costs no rent');
  const totalsAfter = [b.nativeValue, b.valueInPlayerMoney, b.areaM2, buildingMonthlyIncomeLocal(S, b)];
  ok(JSON.stringify(totalsBefore) === JSON.stringify(totalsAfter),
    `building totals identical before/after moving in (${totalsBefore} -> ${totalsAfter})`);
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes(`${a.name}, your home`), 'My Home header names the flat');
  ok(html.includes(`Your flat: ${a.areaM2} m² · ${a.bedrooms} bedrooms · ${a.bathrooms} bathroom · condition`),
    'My Home prints each flat fact once, singular bathroom');
  ok(!html.includes('1 bathrooms') && !html.includes('1 bedrooms'), 'no plural after one anywhere on the screen');
  ok(!html.includes('480 m²</span>'), 'My Home does not print the building floor area as the home');
  ok(html.includes('6 flats') && html.includes('Flat 1B') && html.includes('Flat 3B'),
    'building card still lists every unit');
  /* The card above My Home is the flat, marked Home; the building
     follows as the building, without the word Home on it. */
  const deeds = renderDeedBoxHtml(S);
  const flatAt = deeds.indexOf(a.name), buildingAt = deeds.indexOf(b.name, flatAt + a.name.length);
  ok(flatAt >= 0 && buildingAt > flatAt, 'flat paper comes before the building paper');
  const flatCard = deeds.slice(flatAt, buildingAt);
  ok(flatCard.includes(`${a.areaM2} m²`) && flatCard.includes(`${a.bedrooms} bedrooms`) && flatCard.includes(`${a.bathrooms} bathroom`) && flatCard.includes('Home'),
    `top card is the flat: ${a.name}, ${a.areaM2} m², ${a.bedrooms} bedrooms, ${a.bathrooms} bathroom, Home`);
  ok(!deeds.slice(buildingAt).includes('Home'), 'building paper carries no Home label');
  ok(deeds.indexOf('Your property papers') < html.indexOf(`${a.name}, your home`),
    'property papers sit above My Home');
  /* The plan is the flat itself: living room, kitchen, two bedrooms,
     bathroom, summing to the flat area, nothing it cannot hold. */
  const plan = propertyFloorPlans(a.shape, a.country, a.areaM2, a.rooms, a.furnishedRooms, a);
  const planRoomsDrawn = plan.flatMap(f => f.rooms);
  ok(JSON.stringify(planRoomsDrawn.map(r => r.name).sort()) ===
     JSON.stringify(['Bathroom', 'Bedroom 2', 'Kitchen', 'Living room', 'Main bedroom']),
    `plan rooms are the flat's own (${planRoomsDrawn.map(r => r.name).join(', ')})`);
  ok(Math.round(planRoomsDrawn.reduce((n, r) => n + r.m2, 0) * 10) === a.areaM2 * 10,
    `plan areas sum to the flat area (${a.areaM2} m²)`);
  ok(!/study|guest|hallway|reception/i.test(html.slice(html.indexOf('Floor Plan'), html.indexOf('Furnish your rooms')).replace(/<!--[\s\S]*?-->/g, '')),
    'no study, guest toilet, hallway or second reception in the flat plan');
  ok(html.includes('Furnished rooms: <strong>0 of 5</strong>'), 'counter denominator is the five rooms the flat has');
  const rooms = furnishablePlanRooms(a.shape, a.country, a.rooms, a.furnishedRooms, a);
  ok(rooms.length === 5 && rooms.every(r => planRoomsDrawn.some(x => x.no === r.no)),
    'furnish controls and plan list the same five rooms');
  ok(!rooms.some(r => r.key === 'office'), `two-bedroom flat offers no study (${rooms.map(r => r.key).join('/')})`);
  ok(rooms.length < furnishablePlanRooms('villa', 'egy', 6, {}).length,
    'flat offers fewer rooms than a villa');
  const noRoom = resolveFurnishTarget(S.housing.properties, a.id, 'apartment', '109');
  ok(!noRoom.ok && /fewer rooms than a house/.test(noRoom.msg), `study refused honestly: ${noRoom.msg}`);
}

/* Furnishing and remodelling write to 1A alone. */
{
  const { S, b, a, bb } = setup();
  moveIntoUnit(S, a.id);
  const target = resolveFurnishTarget(S.housing.properties, a.id, 'apartment', '104');
  ok(target.ok && target.prop === a && target.building === b, 'furnish click resolves to 1A in its building');
  const res = furnishPropertyRoom(S, a.id, target.room.key, 'budget');
  ok(res.ok, `furnished living room in 1A (${res.msg})`);
  a.furnishedRooms = migrateFurnishedRoomsToNumbers(a.furnishedRooms, a.shape);
  ok(!!a.furnishedRooms['104'], '1A living room furnished');
  ok(!Object.keys(bb.furnishedRooms || {}).length, '1B same room still empty');
  ok(!Object.keys(b.furnishedRooms || {}).length, 'building furnished rooms untouched');
  a.conditionPct = 80; bb.conditionPct = 80;
  const rem = remodelPropertyRoomPurpose(S, a.id, 'creator_studio');
  ok(rem.ok, `remodelled in 1A (${rem.msg})`);
  ok(a.conditionPct === 85 && bb.conditionPct === 80,
    `remodelling changed 1A condition only (${a.conditionPct} vs ${bb.conditionPct})`);
  ok((a.remodeledRooms || []).includes('creator_studio') && !(bb.remodeledRooms || []).length,
    'remodelled room recorded on 1A only');
  const fin = upgradePropertyFinishing(S, a.id, 'super_lux');
  ok(fin.ok && a.finishing === 'super_lux' && bb.finishing !== 'super_lux' && b.finishing === 'standard',
    `finishing upgraded on 1A only (${fin.msg})`);
  ok(b.nativeValue === b.units.reduce((n, u) => n + u.nativeValue, 0),
    'building value is still the sum of its flats after flat work');

  /* Moving into 1B: 1A keeps its furniture and is lettable again. */
  const moved = moveIntoUnit(S, bb.id);
  ok(moved.ok, `moved into 1B (${moved.msg})`);
  ok(resolveCurrentHome(S) === bb, 'home is now 1B');
  ok(!!a.furnishedRooms['104'] && !a.ownerOccupied, '1A furniture stays, 1A no longer owner-occupied');
  const letRes = rentOutUnit(S, a.id);
  ok(letRes.ok && a.rentedOut, `1A lettable again (${letRes.msg})`);
  /* Back into 1A once the lease is off: same flat, furniture still there. */
  a.rentedOut = false; if (a.landlord) { a.landlord.tenant = null; a.landlord.lease = null; }
  const back = moveIntoUnit(S, a.id);
  ok(back.ok && !!a.furnishedRooms['104'], 'moving back into 1A keeps its furniture');
}

/* Sold unit, demolished building, stale id: no crash, honest fallback. */
{
  const { S, b, a } = setup();
  moveIntoUnit(S, a.id);
  removePropertyOrUnit(S, a);
  ok(S.housing.currentHomeUnitId === null, 'sold flat clears the unit id');
  ok(resolveCurrentHome(S) === b, 'after the flat is sold the home falls back to the building');
  ok(renderRealEstateTabHtml(S, {}).length > 0, 'screen renders after flat sale');
}
{
  const { S, b, a } = setup();
  moveIntoUnit(S, a.id);
  S.housing.properties = [];
  let home = null; assert.doesNotThrow(() => { home = resolveCurrentHome(S); });
  ok(home === null || home.id === b.id, 'demolished building resolves without throwing');
  assert.doesNotThrow(() => renderRealEstateTabHtml(S, {}));
  ok(true, 'screen renders with the building gone');
}
{
  const { S, b } = setup();
  S.housing.mode = 'owned'; S.housing.currentHomeId = b.id; S.housing.currentHomeUnitId = 'no-such-flat';
  ok(resolveCurrentHome(S) === b, 'stale unit id treated as not living in a flat');
  assert.doesNotThrow(() => renderRealEstateTabHtml(S, {}));
  ok(true, 'screen renders with a stale unit id');
}

/* Never lived in a flat: exactly the old behaviour. */
{
  const S = life();
  const house = { id: 'h1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo', areaM2: 400,
    rooms: 6, bedrooms: 4, bathrooms: 3, finishing: 'standard', furnishedRooms: {}, upgrades: [],
    nativeValue: 3000000, valueInPlayerMoney: 3000000, valueYear: 1996, conditionPct: 95 };
  S.housing.properties = [house];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'h1'; S.housing.currentHomeUnitId = null;
  ok(resolveCurrentHome(S) === house, 'house resolves as before');
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('My villa, your home') && html.includes('400 m²'), 'house My Home unchanged');
  ok(!html.includes('Your flat:'), 'no flat line for a house');
}

/* Build stage line: the type label already says Building, no doubling. */
{
  const S = life();
  S.housing.lands = [{ id: 'l1', name: 'Plot in Nasr City', country: 'egy', city: 'Cairo', areaM2: 400,
    nativeValue: 1000000, valueInPlayerMoney: 1000000,
    buildProject: { typeId: 'apartment_building', label: 'Building of flats', shape: 'apartment',
      stages: [{ label: 'Foundations', monthsLeft: 3 }], stageIndex: 0, monthsLeft: 3, progressPct: 20 } }];
  const html = renderRealEstateTabHtml(S, { reSub: 'lands' });
  ok(html.includes('Building of flats: Foundations stage'), 'stage line names the type once');
  ok(!html.includes('Building Building'), 'no Building Building doubling');
}
console.log('my-home-flat: all assertions passed');
