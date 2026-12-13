/* Bed/bath are connected to the spec the player chose and to each unit's
   own size: a villa keeps its spec counts, a flat never gets more
   bedrooms than its settled size band (a smaller fitting per-flat choice
   is honoured), twin/townhouse homes keep the spec where it fits, and a
   shop or office has no bedrooms. Nothing is random and the building's
   mix is never copied onto a small flat. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normaliseSpec, bedroomOptions, bathroomOptions, specUnitRoomCounts, flatRoomCounts } from '../src/systems/landSpec.js';
import { ensureBuildingUnits, migrateBuildingUnits } from '../src/systems/propertyLandlord.js';
import { purchaseLandPlot, startCustomConstructionOnLand, tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { planUnits } from '../src/systems/propertyDev.js';
import { getMarket } from '../src/data/propertyMarket.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); console.log('ok -', m); };
const fresh = (spec, plotM2) => normaliseSpec({ fresh: true, catalogueYear: 2026, ...spec }, { year: 2026, plotM2 });

/* --- choices offered fit one home --- */
{
  /* 200 m² plot, 60% cover, 2 flats a floor: 60 m² flats, band 1 bed 1 bath */
  const s = fresh({ typeId: 'apartment_building', floors: 3, coverage: 60, flatsPerFloor: 2, bedrooms: 4, bathrooms: 3 }, 200);
  eq(bedroomOptions(s, 200), [1], '60 m² flat offered 1 bedroom only, not the old 2');
  eq(bathroomOptions(s, 200), [1], '60 m² flat offered 1 bathroom only');
  ok(s.bedrooms === 1 && s.bathrooms === 1, 'villa default 4/3 carried into small flats settles on the band 1/1');
}
{
  /* 400 m², 60%, 2 a floor: 120 m² flats, band 3 bed 2 bath */
  const s = fresh({ typeId: 'apartment_building', floors: 3, coverage: 60, flatsPerFloor: 2, bedrooms: 4, bathrooms: 3 }, 400);
  eq(bedroomOptions(s, 400), [1, 2, 3], '120 m² flat offered up to its band 3 bedrooms, not 4');
  eq(bathroomOptions(s, 400), [1, 2], '120 m² flat offered up to 2 bathrooms, not 3');
  ok(s.bedrooms === 3 && s.bathrooms === 2, 'out-of-range counts settle on the band 3/2');
  const smaller = fresh({ typeId: 'apartment_building', floors: 3, coverage: 60, flatsPerFloor: 2, bedrooms: 2, bathrooms: 1 }, 400);
  ok(smaller.bedrooms === 2 && smaller.bathrooms === 1, 'a smaller per-flat choice that fits is kept');
}
{
  /* 100 m², 60%, 2 a floor: 30 m² flats are studios */
  const s = fresh({ typeId: 'apartment_building', floors: 3, coverage: 60, flatsPerFloor: 2, bedrooms: 1, bathrooms: 1 }, 100);
  eq(bedroomOptions(s, 100), [0], '30 m² flat offered Studio only');
  ok(s.bedrooms === 0 && s.bathrooms === 1, 'studio spec is 0 bedrooms, 1 bathroom');
  const underway = normaliseSpec({ ...s, fresh: false }, { year: 2026, plotM2: 100 });
  ok(underway.bedrooms === 0, 'an in-progress studio spec keeps 0 bedrooms, not snapped to 1');
}
{
  const villa = fresh({ typeId: 'detached_villa', floors: 2, coverage: 40, bedrooms: 5, bathrooms: 4 }, 400);
  eq(bathroomOptions(villa, 400), [2, 3, 4], 'villa offered its fourth bathroom');
  ok(villa.bedrooms === 5 && villa.bathrooms === 4, 'villa spec 5 bed 4 bath kept, fourth bathroom does not snap back');
  const office = fresh({ typeId: 'office_building', floors: 4, coverage: 60, bedrooms: 4, bathrooms: 3 }, 400);
  eq(bedroomOptions(office, 400), [], 'office offered no bedrooms');
  eq(bathroomOptions(office, 400), [], 'office offered no bathrooms, toilets per floor instead');
  ok(office.bedrooms === 0 && office.bathrooms === 0, 'office spec carries no bed/bath');
}

/* --- one unit's counts from spec + its own size --- */
eq(specUnitRoomCounts({ typeId: 'apartment_building', bedrooms: 4, bathrooms: 3 }, 45),
  { bedrooms: 1, bathrooms: 1, rooms: 4 }, 'spec 4/3 on a 45 m² flat hands over 1/1, never copied');
eq(specUnitRoomCounts({ typeId: 'apartment_building', bedrooms: 2, bathrooms: 1 }, 120),
  { bedrooms: 2, bathrooms: 1, rooms: 5 }, 'chosen 2/1 honoured in a 120 m² flat, under its 3/2 band');
eq(specUnitRoomCounts({ typeId: 'apartment_building', bedrooms: 3, bathrooms: 3 }, 180),
  { bedrooms: 3, bathrooms: 3, rooms: 8 }, 'third bathroom honoured where the flat is big enough');
eq(specUnitRoomCounts({ typeId: 'apartment_building', bedrooms: 1, bathrooms: 1 }, 30),
  { bedrooms: 0, bathrooms: 1, rooms: 3 }, '30 m² flat is a studio whatever the spec says');
eq(specUnitRoomCounts({ typeId: 'twin_house', bedrooms: 5, bathrooms: 3 }, 160),
  { bedrooms: 5, bathrooms: 3, rooms: 10 }, 'twin half keeps spec 5/3 where it fits');
eq(specUnitRoomCounts({ typeId: 'twin_house', bedrooms: 5, bathrooms: 3 }, 60),
  { bedrooms: 3, bathrooms: 1, rooms: 6 }, 'twin half too small for the spec is capped by its size');
eq(specUnitRoomCounts({ typeId: 'townhouse_row', bedrooms: 4, bathrooms: 3 }, 150),
  { bedrooms: 4, bathrooms: 3, rooms: 9 }, 'townhouse keeps spec 4/3 where it fits');
eq(specUnitRoomCounts({ typeId: 'office_building', bedrooms: 4, bathrooms: 3 }, 150).bedrooms, 0,
  'office unit has no bedrooms');
eq(specUnitRoomCounts(null, 80), flatRoomCounts(80), 'no spec: counts derive from size alone');
eq(specUnitRoomCounts({ typeId: 'apartment_building' }, 80), flatRoomCounts(80),
  'spec with no counts: band counts');

/* --- property creation: units carry the connected counts --- */
const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.player.age = 34; S.age = 34; S.year = 2026; S.month = 1; S.money.cash = 9000000;
const base = { shape: 'apartment', country: 'egy', city: 'Cairo', finishing: 'standard', improvementNative: 0,
  valueYear: 2026, purchaseYear: 2026, purchaseMonth: 1, conditionPct: 100, specRentMult: 1,
  rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0, salePending: null, elevators: [], shops: 0 };
const building = (id, spec, extra = {}) => ({ ...base, id, name: `Custom-Built ${id} (Cairo)`,
  nativeValue: 6000000, valueInPlayerMoney: 6000000, canLive: true, spec, ...extra });
{
  /* chosen 2 bed 1 bath, ~120 m² flats: every flat is 2/1, not band 3/2 */
  const b = building('apt-choice', { typeId: 'apartment_building', floors: 3, flatsPerFloor: 2, coverage: 60, bedrooms: 2, bathrooms: 1, shops: 0 },
    { areaM2: 720, footprintM2: 240, floors: 3, bedrooms: 2, bathrooms: 1 });
  S.housing.properties = [b]; ensureBuildingUnits(S, b);
  ok(b.units.length === 6 && b.units.every(u => u.bedrooms === 2 && u.bathrooms === 1),
    `flats hand over at the chosen 2/1 (${b.units.map(u => `${u.areaM2}m²:${u.bedrooms}/${u.bathrooms}`).join(' ')})`);
}
{
  /* spec 4/3, ~45 m² flats: band wins, no copied mix */
  const b = building('apt-small', { typeId: 'apartment_building', floors: 3, flatsPerFloor: 2, coverage: 60, bedrooms: 4, bathrooms: 3, shops: 0 },
    { areaM2: 270, footprintM2: 90, floors: 3, bedrooms: 4, bathrooms: 3 });
  S.housing.properties = [b]; ensureBuildingUnits(S, b);
  ok(b.units.every(u => u.bedrooms === 1 && u.bathrooms === 1), 'small flats are 1/1 under a 4/3 spec');
}
{
  const twin = building('twin', { typeId: 'twin_house', floors: 2, units: 2, coverage: 40, bedrooms: 5, bathrooms: 3, shops: 0 },
    { shape: 'villa', areaM2: 640, footprintM2: 160, floors: 2, bedrooms: 5, bathrooms: 3 });
  S.housing.properties = [twin]; ensureBuildingUnits(S, twin);
  ok(twin.units.length === 2 && twin.units.every(u => u.bedrooms === 5 && u.bathrooms === 3),
    `twin halves keep spec 5/3 (${twin.units.map(u => u.unitLabel).join(', ')})`);
  const row = building('row', { typeId: 'townhouse_row', floors: 2, units: 4, coverage: 50, bedrooms: 4, bathrooms: 3, shops: 0 },
    { shape: 'villa', areaM2: 600, footprintM2: 300, floors: 2, bedrooms: 4, bathrooms: 3 });
  S.housing.properties = [row]; ensureBuildingUnits(S, row);
  ok(row.units.length === 4 && row.units.every(u => u.bedrooms === 4 && u.bathrooms === 3),
    'townhouses keep spec 4/3');
}
{
  /* shops under flats: shops have no bedrooms, flats keep the choice */
  const b = building('mixed', { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, coverage: 60, bedrooms: 2, bathrooms: 1, shops: 2, shopFrontage: 5, shopDepth: 9 },
    { areaM2: 960, footprintM2: 240, floors: 4, bedrooms: 2, bathrooms: 1, shops: 2 });
  S.housing.properties = [b]; ensureBuildingUnits(S, b);
  const shops = b.units.filter(u => u.kind === 'shop'), flats = b.units.filter(u => u.kind !== 'shop');
  ok(shops.length === 2 && shops.every(u => u.bedrooms === 0 && u.canLive === false), 'shop units have no bedrooms');
  ok(flats.length === 6 && flats.every(u => u.bedrooms === 2 && u.bathrooms === 1), 'flats above shops keep chosen 2/1');
}
{
  /* old records: a shop carrying bedrooms loses them; a flat keeps its counts */
  const old = building('old', { typeId: 'mixed_use_building', floors: 3, flatsPerFloor: 2, coverage: 60, bedrooms: 3, bathrooms: 2, shops: 1, shopFrontage: 5, shopDepth: 9 },
    { areaM2: 720, footprintM2: 240, floors: 3, shops: 1, flatVariation: 1,
      units: [
        { id: 'old_s1', buildingId: 'old', isUnit: true, kind: 'shop', name: 'Shop 1, old', unitLabel: 'Shop 1', floor: 0, unitNo: 1, shape: 'shop', country: 'egy', city: 'Cairo', areaM2: 45, bedrooms: 6, bathrooms: 3, rooms: 1, nativeValue: 1000000, valueInPlayerMoney: 1000000, conditionPct: 100, canLive: false, rentedOut: false, ownerOccupied: false, landlord: null, nativeMonthlyRent: 0, salePending: null, furnishedRooms: {}, upgrades: [] },
        { id: 'old_u1', buildingId: 'old', isUnit: true, name: 'Flat 2A, old', unitLabel: 'Flat 2A', floor: 2, unitNo: 1, shape: 'apartment', country: 'egy', city: 'Cairo', areaM2: 120, bedrooms: 2, bathrooms: 1, rooms: 5, nativeValue: 2500000, valueInPlayerMoney: 2500000, conditionPct: 100, canLive: true, rentedOut: false, ownerOccupied: false, landlord: null, nativeMonthlyRent: 0, salePending: null, furnishedRooms: {}, upgrades: [] },
      ] });
  S.housing.properties = [old]; migrateBuildingUnits(S);
  ok(old.units.find(u => u.kind === 'shop').bedrooms === 0, 'old shop record loses its bedrooms');
  const flat = old.units.find(u => u.id === 'old_u1');
  ok(flat.bedrooms === 2 && flat.bathrooms === 1 && flat.rooms === 5, 'existing flat counts are never rewritten');
}

/* --- a villa built end to end keeps its spec counts --- */
{
  const V = createNewLifeState({ seed: 531, country: 'egy', birthYear: 1971, gender: 'm' });
  ensureExtendedState(V);
  V.country = 'egy'; V.homeCountry = 'egy'; V.city = 'Cairo';
  V.year = 1996; V.month = 4; V.pacing = 'monthly';
  V.player.birthYear = 1971; V.player.age = 25;
  V.money.cash = 900_000_000; V.money.savings = 0;
  V.housing.lands = []; V.housing.properties = [];
  assert.equal(purchaseLandPlot(V, 'land_hs_egy_katameya-eastern-cairo').ok, true, 'plot buyable');
  const land = V.housing.lands[0];
  const r = startCustomConstructionOnLand(V, land.id,
    { typeId: 'detached_villa', fresh: true, catalogueYear: 1996, floors: 2, coverage: 40, bedrooms: 5, bathrooms: 4, finishId: 'standard', contractorId: 'standard' });
  assert.equal(r.ok, true, r.msg);
  for (let i = 0; i < 40 && V.housing.lands.length; i++) {
    V.month += 1; if (V.month > 12) { V.month = 1; V.year += 1; } tickMegaSystemsMonthly(V);
  }
  const p = V.housing.properties.slice(-1)[0];
  ok(p && p.bedrooms === 5 && p.bathrooms === 4, `finished villa keeps spec 5 bed 4 bath (${p?.bedrooms}/${p?.bathrooms})`);
  ok(p.rooms === 11, `villa rooms count bedrooms and bathrooms (${p.rooms})`);
}

/* --- developer plan: flats by band, commercial with no beds/baths --- */
{
  const units = planUnits({ unitsPlanned: 8, floors: 4, unitSizeSqm: 90, buildKind: 'mixed',
    district: null, city: 'Cairo', country: 'egy', era: 2026, mixSeed: 3 }, getMarket('egy', 2026, 'cairo'));
  const flats = units.filter(u => u.kind === 'flat'), commercial = units.filter(u => u.kind !== 'flat');
  ok(flats.length > 0 && flats.every(u => u.beds === flatRoomCounts(u.sizeSqm).bedrooms
    && u.baths === flatRoomCounts(u.sizeSqm).bathrooms), 'developer flats carry band beds and baths');
  ok(commercial.length > 0 && commercial.every(u => u.beds === null && u.baths === null),
    'developer shops/offices carry no beds or baths');
}
{
  const s=fresh({typeId:'detached_villa',floors:2,coverage:40,bedrooms:5,bathrooms:3},100);
  ok(s.bedrooms===3&&s.bathrooms===2,'100 m2 home asked 5/3 settles 3/2');
  ok(s.bedroomsAsked===5&&s.bathroomsAsked===3,'asked counts kept so screen can say the cut');
  ok(!bathroomOptions(s,100).includes(3),'100 m2 home not offered 3 bathrooms');
}
console.log('batch16-bedbath-spec: all passed');
