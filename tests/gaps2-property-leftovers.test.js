import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { ensureBuildingUnits, migrateBuildingUnits, moveIntoUnit, listUnitForSale } =
  await import('../src/systems/propertyLandlord.js');
const { toggleHouseholdStaff, householdStaffForHome, tickMegaSystemsMonthly } =
  await import('../src/systems/completeLifeSystems.js');
const { specHouseholds, specQuote, normaliseSpec } = await import('../src/systems/landSpec.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 64; S.money.cash = 90000000;
  return S;
}
function building(S, spec) {
  const b = { id: 'b1', name: 'My building', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 960, footprintM2: 240, plotM2: 400, floors: spec.floors, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 12000000, valueInPlayerMoney: 12000000, valueYear: 2026,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec, shops: spec.shops || 0 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return b;
}

/* Staff are per named flat, not one set per building. */
{
  const S = life();
  const b = building(S, { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 2 });
  const flats = b.units.filter(u => u.kind !== 'shop');
  assert.equal(moveIntoUnit(S, flats[0].id).ok, true, 'the player moves into Flat 2A.');
  assert.equal(toggleHouseholdStaff(S, 'cleaner', flats[0].id).ok, true, 'a cleaner is hired at Flat 2A.');
  assert.equal(householdStaffForHome(S, flats[0].id).length, 1, 'Flat 2A has its own cleaner.');
  assert.equal(householdStaffForHome(S, flats[1].id).length, 0, 'Flat 2B has no cleaner yet.');
  assert.equal(toggleHouseholdStaff(S, 'cleaner', flats[1].id).ok, true, 'Flat 2B hires its own cleaner.');
  assert.equal(householdStaffForHome(S, flats[0].id).length, 1, 'Flat 2A keeps its cleaner.');
  assert.equal(householdStaffForHome(S, flats[1].id).length, 1, 'Flat 2B now has its own cleaner.');
  assert.notEqual(householdStaffForHome(S, flats[0].id)[0].personName,
    householdStaffForHome(S, flats[1].id)[0].personName, 'the two cleaners are two different people.');
  const html = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  assert.equal(html.includes('Staff at Flat 2A'), true, 'the screen offers staff on Flat 2A itself.');
  assert.equal(html.includes('Staff at Flat 2B'), true, 'the screen offers staff on Flat 2B itself.');
}

/* A sale with no accepted offer does not close on the month tick. */
{
  const S = life();
  const b = building(S, { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 2 });
  const flat = b.units.find(u => u.kind !== 'shop');
  assert.equal(listUnitForSale(S, flat.id).ok, true, 'Flat 2A is listed for sale.');
  flat.salePending.dueAt = S.year * 12 + S.month; /* an old save's closing month, no offer accepted */
  tickMegaSystemsMonthly(S);
  assert.equal(b.units.some(u => u.id === flat.id), true, 'Flat 2A is still yours because no offer was accepted.');
  assert.equal(flat.salePending.accepted, false, 'the listing still waits for an accepted offer.');
}

/* Already-split flats above the top floor are put back inside. */
{
  const S = life();
  const units = [];
  for (let f = 2; f <= 11; f++) for (let i = 1; i <= 2; i++)
    units.push({ id: `u${f}${i}`, buildingId: 'b1', isUnit: true, unitLabel: `Flat ${f}${'AB'[i - 1]}`,
      name: `Flat ${f}${'AB'[i - 1]}, Old block`, floor: f, unitNo: i, areaM2: 100, bedrooms: 2,
      bathrooms: 1, rooms: 5, nativeValue: 500000, valueInPlayerMoney: 500000, conditionPct: 90,
      country: 'egy', rentedOut: false, landlord: null, salePending: null });
  units.push({ id: 's1', buildingId: 'b1', isUnit: true, kind: 'shop', shape: 'shop', unitLabel: 'Shop 1',
    name: 'Shop 1, Old block', floor: 0, unitNo: 1, areaM2: 45, bedrooms: 0, bathrooms: 1, rooms: 1,
    nativeValue: 500000, valueInPlayerMoney: 500000, conditionPct: 90, country: 'egy',
    rentedOut: false, landlord: null, salePending: null });
  const b = { id: 'b1', name: 'Old block', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 2045, floors: 10, shops: 1, nativeValue: 10500000, valueInPlayerMoney: 10500000,
    conditionPct: 90, units, flatVariation: 2 };
  S.housing.properties = [b];
  migrateBuildingUnits(S);
  const flats = b.units.filter(u => u.kind !== 'shop');
  assert.equal(flats.length, 20, 'all twenty flats are still there.');
  assert.equal(flats.every(u => u.floor >= 2 && u.floor <= 10), true, 'no flat stands above floor 10 or beside the shop.');
  assert.equal(flats.every(u => u.bedrooms === 2 && u.bathrooms === 1), true, 'stored room counts are never overwritten.');
}

/* Spec flats stand above ground shops in every type that carries shops. */
for (const [typeId, floors, homes] of [['apartment_building', 4, 6], ['residential_tower', 7, 12], ['mixed_use_building', 4, 6]]) {
  const spec = { typeId, floors, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 };
  assert.equal(specHouseholds(spec), homes, `a ${typeId} with ground shops holds ${homes} flats above them.`);
  const S = life();
  const b = building(S, spec);
  const flats = b.units.filter(u => u.kind !== 'shop');
  assert.equal(flats.length, homes, `the built ${typeId} opens to ${homes} flats.`);
  assert.equal(Math.min(...flats.map(u => u.floor)), 2, `the lowest flat in the ${typeId} is on floor 2, above the shops.`);
  assert.equal(Math.max(...flats.map(u => u.floor)), floors, `the top flat in the ${typeId} is on its top floor.`);
}
{
  const q = specQuote(normaliseSpec({ typeId: 'apartment_building', floors: 4, flatsPerFloor: 2, shops: 2, coverage: 60 }, { year: 2026 }),
    { plotM2: 400, perM2: 10000, country: 'egy', year: 2026 });
  assert.equal(q.units, 6, 'the build quote counts six flats above the ground shops.');
}

/* An aged portfolio folds: landlord cards and big-building floors. */
{
  const S = life();
  const b = building(S, { typeId: 'residential_tower', floors: 18, flatsPerFloor: 4, bedrooms: 3, bathrooms: 2, shops: 0 });
  for (const u of b.units) u.rentedOut = true;
  const html = renderLandlordSectionHtml(S);
  assert.equal((html.match(/class="landlord-fold"/g) || []).length, b.units.length,
    'every tenancy in a big portfolio folds to one line.');
  assert.equal(html.includes('72 tenancies'), true, 'the landlord head counts the tenancies once.');
  const page = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  assert.equal(page.includes('unit-floor-group" open'), false, 'a big building opens with its floors folded.');
}
console.log('gaps2 property leftovers: staff per flat, no close without an accepted offer, flats inside the building, spec flats above shops, aged pages fold - OK');
