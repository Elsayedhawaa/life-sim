/* Batch 13 penthouse conversion: an existing building of flats, tower or
   shops-with-flats can join its whole top floor into one penthouse with a
   terrace - permit, months of work, tenants settled and gone first, value
   and rent up, then rent / stop / move in / sell per unit like a built
   penthouse. Villa, office, low building, brick, poor condition,
   co-owners, a listed sale, living on the top floor and short cash each
   refuse in plain words with numbers. Old saves need no new fields. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, stopUnitLease, tickLandlordMonth,
  moveIntoUnit, listUnitForSale, completeUnitSale, effectiveMonthlyRentLocal,
  penthouseConversionQuote, convertTopFloorToPenthouse,
  tickPenthouseConversions } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty, redevelopmentQuote } from '../src/systems/completeLifeSystems.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(spec = { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
    bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly'; S.player.age = 34; S.age = 34;
  S.money.cash = 9000000; S.activeScene = null;
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, plotM2: 400, floors: spec.floors, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, valueYear: 1996,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec, shops: spec.shops || 0 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return { S, b };
}
const topFlats = b => {
  const flats = b.units.filter(u => u.kind !== 'shop');
  const top = Math.max(...flats.map(u => u.floor));
  return flats.filter(u => u.floor === top);
};

/* quote, screen, convert, guards while it runs, finish, per-unit life after */
{
  const { S, b } = life();
  const q = penthouseConversionQuote(S, b.id);
  ok(q.ok && q.topFloor === 4 && q.topUnits.length === 2 && q.areaM2 === 240 && q.terraceM2 === 60,
    `quote: floor 4, 2 flats, 240 m², 60 m² terrace`);
  ok(q.workPlayer > 0 && q.permitFeePlayer > 0 && q.permitMonths === 2 && q.workMonths === 4
    && q.totalPlayer === q.workPlayer + q.permitFeePlayer,
    `quote: work ${q.workPlayer}, permit fee ${q.permitFeePlayer}, 2 months permit then 4 months work`);
  ok(q.valueAfter > q.valueBefore && q.rentAfterLocal > q.rentBeforeLocal,
    `quote: value ${q.valueBefore} to about ${q.valueAfter}, rent ${q.rentBeforeLocal} to about ${q.rentAfterLocal} a month`);
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('data-action="penthouse-convert"') && html.includes('Make the top floor a penthouse')
    && html.includes('60 m² terrace'), 'screen offers the conversion with its figures');
  const topNative = q.topUnits.reduce((n, u) => n + u.nativeValue, 0);
  const cash0 = S.money.cash;
  const started = convertTopFloorToPenthouse(S, b.id);
  ok(started.ok && b.penthouseConversion?.state === 'permit' && S.money.cash === cash0 - q.totalPlayer,
    'started: permit first, work and fee paid: ' + started.msg);
  const top = topFlats(b)[0];
  ok(!rentOutUnit(S, top.id).ok && /being made into a penthouse/.test(rentOutUnit(S, top.id).msg),
    'top flat cannot be rented during the work');
  ok(!moveIntoUnit(S, top.id).ok && !listUnitForSale(S, top.id).ok,
    'top flat cannot be lived in or sold during the work');
  ok(/being made into a penthouse/.test(sellOwnedProperty(S, b.id).msg)
    && redevelopmentQuote(S, b.id).blockers.some(x => /penthouse/.test(x)),
    'whole building cannot be sold or pulled down during the work');
  ok(!convertTopFloorToPenthouse(S, b.id).ok, 'cannot start the same conversion twice');
  const html2 = renderRealEstateTabHtml(S, {});
  ok(html2.includes('Penthouse work under way') && !html2.includes('data-action="penthouse-convert"'),
    'screen shows the work, no second button');
  for (let i = 0; i < 10 && b.penthouseConversion; i++) { S.activeScene = null; advanceSingleTurn(S); }
  const pent = b.units.find(u => u.isPenthouse);
  ok(!b.penthouseConversion && !!pent && pent.unitLabel === 'Penthouse' && pent.floor === 4
    && pent.areaM2 === 240 && pent.terraceM2 === 60 && pent.bedrooms === 4 && pent.bathrooms === 2,
    `finished: whole floor 4, 240 m², 60 m² terrace, 4 bed, 2 bath`);
  ok(b.units.length === 7 && b.units.filter(u => u.kind === 'shop').length === 2,
    'two top flats became one penthouse; 4 flats and 2 shops stay');
  ok(pent.nativeValue === Math.round(topNative * 1.25) && b.spec.penthouse === true,
    'penthouse worth a quarter more than the two top flats were');
  ok(effectiveMonthlyRentLocal(S, pent) > q.rentBeforeLocal,
    `penthouse rent ${effectiveMonthlyRentLocal(S, pent)} beats the top flats' ${q.rentBeforeLocal} a month`);
  ok(/penthouse at .* is finished/.test(S.journal.map(j => j.text).join(' ')),
    'journal says the penthouse is finished, with its figures');
  ok(rentOutUnit(S, pent.id).ok && pent.landlord.tenant, 'rent the converted penthouse');
  const stopPent = stopUnitLease(S, pent.id);
  ok(stopPent.ok && stopPent.notice && pent.rentedOut, 'stop the penthouse rent gives notice first (weak14-c)');
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickLandlordMonth(S, pent);
  ok(!pent.rentedOut && !pent.landlord?.tenant, 'notice runs out: penthouse tenant leaves');
  ok(moveIntoUnit(S, pent.id).ok && S.housing.currentHomeUnitId === pent.id, 'move into the penthouse');
  const down = b.units.find(u => u.kind !== 'shop' && !u.isPenthouse);
  ok(moveIntoUnit(S, down.id).ok, 'move back down to a flat');
  ok(listUnitForSale(S, pent.id).ok && completeUnitSale(S, pent.id).ok
    && !b.units.some(u => u.isPenthouse), 'sell the converted penthouse on its own');
}

/* a tenant on the top floor must leave and be settled, price named first */
{
  const { S, b } = life();
  const top = topFlats(b)[0];
  top.landlord = { tenant: { name: 'Top Tenant', reliability: 80, monthsHere: 6, lateMonths: 0, arrearsLocal: 0 },
    lease: { termMonths: 12, monthsLeft: 8, count: 1, rentNative: 3000 },
    deposit: { held: true, amountLocal: 6000 }, damage: [], voidMonths: 0 };
  top.rentedOut = true; top.nativeMonthlyRent = 3000;
  const q = penthouseConversionQuote(S, b.id);
  ok(q.ok && q.tenants.length === 1 && q.tenantCost === 3000 * 6 + 6000,
    `quote names the settlement: six months of rent plus the deposit, ${q.tenantCost}`);
  const refused = convertTopFloorToPenthouse(S, b.id);
  ok(!refused.ok && /Top Tenant/.test(refused.msg) && /8 months left/.test(refused.msg)
    && top.landlord.tenant && !b.penthouseConversion,
    'tenanted top floor refused until settled, tenant named: ' + refused.msg);
  const cash0 = S.money.cash;
  const started = convertTopFloorToPenthouse(S, b.id, { settleTenants: true });
  ok(started.ok && !top.landlord.tenant && !top.rentedOut,
    'settled: the tenant has left the top floor');
  ok(S.money.cash === cash0 - q.totalPlayer,
    'cash: work, permit fee, 18,000 settlement and the 6,000 deposit handed back, the quoted total');
  ok(/Top Tenant left/.test(S.journal.map(j => j.text).join(' ')), 'journal names the tenant leaving');
}

/* a top tenant who leaves damage: settled out of the deposit at once,
   no deposit decision left hanging on a flat being joined away */
{
  const { S, b } = life();
  const top = topFlats(b)[0];
  top.landlord = { tenant: { name: 'Rough Tenant', reliability: 50, monthsHere: 6, lateMonths: 0, arrearsLocal: 0 },
    lease: { termMonths: 12, monthsLeft: 2, count: 1, rentNative: 3000 },
    deposit: { held: true, amountLocal: 6000 },
    damage: [{ id: 'd1', key: 'hole', label: 'Hole in the wall', costLocal: 2000, tenantCaused: true, status: 'open' }],
    voidMonths: 0 };
  top.rentedOut = true; top.nativeMonthlyRent = 3000;
  const cash0 = S.money.cash, q = penthouseConversionQuote(S, b.id);
  ok(convertTopFloorToPenthouse(S, b.id, { settleTenants: true }).ok
    && top.landlord.depositSettlement?.status === 'kept'
    && S.money.cash === cash0 - (q.totalPlayer - 2000),
    'damage kept from the deposit, rest returned, no decision left waiting');
}

/* holiday guests on the top floor simply stop, no settlement */
{
  const { S, b } = life();
  const top = topFlats(b)[0];
  ok(rentOutUnit(S, top.id, 'short_term').ok, 'holiday-let a top flat');
  const q = penthouseConversionQuote(S, b.id);
  ok(q.ok && q.tenantCost === 0 && convertTopFloorToPenthouse(S, b.id).ok && !top.rentedOut,
    'holiday rent stops for the work, no tenant to settle');
}

/* one top flat left (the other sold years ago) still converts */
{
  const { S, b } = life({ typeId: 'apartment_building', floors: 4, flatsPerFloor: 2,
    bedrooms: 2, bathrooms: 1, shops: 0 });
  const tops = topFlats(b);
  b.units = b.units.filter(u => u.id !== tops[1].id);
  const q = penthouseConversionQuote(S, b.id);
  ok(q.ok && q.topUnits.length === 1, 'one top flat: still the whole top floor you own');
  ok(convertTopFloorToPenthouse(S, b.id).ok, 'single top flat conversion starts');
  for (let i = 0; i < 12 && b.penthouseConversion; i++) tickPenthouseConversions(S);
  const pent = b.units.find(u => u.isPenthouse);
  ok(!!pent && pent.areaM2 === 125 && pent.terraceM2 === 31 && pent.bedrooms === 3 && pent.bathrooms === 2,
    'single street-side flat became a 125 m² penthouse with 31 m² terrace');
}

/* refusals, plain words with numbers */
{
  const { S, b } = life();
  b.spec = { typeId: 'detached_villa', floors: 2 };
  ok(/standalone villa of 4 floors/.test(penthouseConversionQuote(S, b.id).blockers[0]),
    'villa refused: ' + penthouseConversionQuote(S, b.id).blockers[0]);
  b.spec = { typeId: 'office_building', floors: 5 };
  ok(/office building of 5 floors/.test(penthouseConversionQuote(S, b.id).blockers[0]),
    'office refused: ' + penthouseConversionQuote(S, b.id).blockers[0]);
}
{
  const { S, b } = life({ typeId: 'apartment_building', floors: 2, flatsPerFloor: 2,
    bedrooms: 2, bathrooms: 1, shops: 0 });
  ok(/only 2 floors/.test(penthouseConversionQuote(S, b.id).blockers[0])
    && /at least 3 floors/.test(penthouseConversionQuote(S, b.id).blockers[0]),
    'low building refused with numbers: ' + penthouseConversionQuote(S, b.id).blockers[0]);
}
{
  const { S, b } = life();
  b.ownershipSharePct = 50; b.coOwners = [{ name: 'My brother' }];
  ok(/You own 50%/.test(penthouseConversionQuote(S, b.id).blockers.join(' '))
    && !convertTopFloorToPenthouse(S, b.id, { settleTenants: true }).ok,
    'co-owned building refused with the share');
  delete b.ownershipSharePct; delete b.coOwners;
  b.spec = { ...b.spec, structure: 'brick', floors: 5 }; b.floors = 5;
  ok(/brick.*at most 3 floors.*5 floors/.test(penthouseConversionQuote(S, b.id).blockers.join(' ')),
    'brick walls over their limit refused with numbers');
  b.spec = { ...b.spec, structure: 'frame', floors: 4 }; b.floors = 4;
  for (const u of topFlats(b)) u.conditionPct = 40;
  ok(/40% condition.*at least 50%/.test(penthouseConversionQuote(S, b.id).blockers.join(' ')),
    'poor condition refused with numbers');
  for (const u of topFlats(b)) u.conditionPct = 96;
  const top = topFlats(b)[0];
  ok(moveIntoUnit(S, top.id).ok
    && /You live in/.test(penthouseConversionQuote(S, b.id).blockers.join(' ')),
    'living on the top floor refused until you move down');
  const down = b.units.find(u => u.kind !== 'shop' && u.floor < 4);
  moveIntoUnit(S, down.id);
  ok(listUnitForSale(S, top.id).ok
    && /listed for sale on its own/.test(penthouseConversionQuote(S, b.id).blockers.join(' ')),
    'listed top flat refused');
  top.salePending = null;
  S.money.cash = 100;
  const broke = convertTopFloorToPenthouse(S, b.id);
  ok(!broke.ok && /in all/.test(broke.msg) && /You have/.test(broke.msg) && !b.penthouseConversion,
    'short cash refused with both figures: ' + broke.msg);
}
{
  const { S, b } = life({ typeId: 'residential_tower', floors: 10, flatsPerFloor: 2,
    bedrooms: 3, bathrooms: 2, shops: 0, penthouse: true });
  ok(/already has a penthouse.*floor 10/.test(penthouseConversionQuote(S, b.id).blockers[0]),
    'built penthouse: no second one');
}
{
  const { S } = life();
  const flat = { id: 'oneflat', name: 'Flat 9, Some Tower', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 140, floors: 12, bedrooms: 3, bathrooms: 2, nativeValue: 300000,
    valueInPlayerMoney: 300000, valueYear: 1996, conditionPct: 90, canLive: true,
    rentedOut: false, landlord: null, salePending: null };
  S.housing.properties.push(flat);
  ok(/own one flat here, not the building/.test(penthouseConversionQuote(S, flat.id).blockers[0]),
    'one owned flat in someone else\'s tower refused');
}

/* old saves: no spec, no units, no conversion fields - and a save made
   mid-work resumes and finishes */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1950, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1990; S.month = 1; S.pacing = 'monthly'; S.player.age = 40; S.age = 40;
  S.money.cash = 5000000; S.activeScene = null;
  const old = { id: 'oldblock', name: 'My building in Shubra', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, floors: 4, bedrooms: 3, bathrooms: 2, finishing: 'standard',
    nativeValue: 600000, valueInPlayerMoney: 600000, valueYear: 1990, conditionPct: 85,
    canLive: true, rentedOut: false, landlord: null, salePending: null };
  S.housing.properties = [old];
  migrateBuildingUnits(S);
  const q = penthouseConversionQuote(S, old.id);
  ok(q.ok && q.topFloor === 4 && q.topUnits.length === 2,
    'old-save block with no spec opens to flats and can convert its top floor');
  ok(convertTopFloorToPenthouse(S, old.id).ok, 'old-save conversion starts');
  const revived = JSON.parse(JSON.stringify(old));
  S.housing.properties = [revived];
  for (let i = 0; i < 12 && revived.penthouseConversion; i++) tickPenthouseConversions(S);
  ok(revived.units.some(u => u.isPenthouse) && revived.hasPenthouse === true,
    'save made mid-work resumes and finishes as a penthouse');
}

console.log('batch13 penthouse conversion: all assertions passed');
