/* Batch17 playtest: exact screenshot flows on the batch16 tree.
   Commercial units named House 1/2/3 at 36 m² / 6 bed / ground floor,
   unit/property/demolish/insurance menus, holiday guests, sale
   estimate/offers, insurance accidents/claims, staff per named home. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { migrateBuildingUnits, ensureBuildingUnits, rentOutUnit,
  setPropertyInsurance, propertyChargesForMonth, recordHomeAccident,
  saleEstimate, roundSaleMoney } from '../src/systems/propertyLandlord.js';
import { toggleHouseholdStaff, householdStaffQuote, sellOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
import { renderChargesCardHtml } from '../src/ui/propertyLandlord.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1986, seed: 7, familyTier: 'rich' });
  ensureExtendedState(S);
  S.player.age = 40; S.age = 40; S.year = 2026; S.month = 6; S.money.cash = 20000000;
  return S;
}
const base = { shape: 'apartment', country: 'egy', city: 'Cairo', finishing: 'standard',
  valueYear: 2026, purchaseYear: 2026, conditionPct: 90, rentedOut: false,
  tenantMode: null, landlord: null, salePending: null, elevators: [], shops: 0 };
const oldUnit = (i, over = {}) => ({ id: `b1_u${i + 1}`, buildingId: 'b1', isUnit: true,
  name: `House ${i + 1}, Custom-Built Building (Cairo)`, unitLabel: `House ${i + 1}`,
  floor: 0, unitNo: i + 1, country: 'egy', city: 'Cairo', areaM2: 36, bedrooms: 6,
  bathrooms: 3, rooms: 11, nativeValue: 1051440, valueInPlayerMoney: 1051440,
  conditionPct: 90, canLive: true, rentedOut: false, ownerOccupied: false,
  landlord: null, salePending: null, furnishedRooms: {}, upgrades: [], shopFrontage: 4, ...over });

/* 1. Screenshot: three commercial units, House 1/2/3, 36 m², 6 bed, ground.
   Kind on the record, and shape-only old records, both repair to shops.
   No duplicate shops are added back on top of shape-only shops. */
for (const over of [{ kind: 'shop', shape: 'shop' }, { shape: 'shop' }]) {
  const S = life();
  const prop = { ...base, id: 'b1', name: 'Custom-Built Building (Cairo)', areaM2: 108,
    footprintM2: 108, floors: 3, bedrooms: 6, bathrooms: 3, nativeValue: 3154321,
    valueInPlayerMoney: 3154321, canLive: true, shops: 3,
    spec: { typeId: 'mixed_use_building', floors: 3, flatsPerFloor: 2, shops: 3,
      shopFrontage: 4, shopDepth: 9, bedrooms: 3, bathrooms: 2 },
    units: [0, 1, 2].map(i => oldUnit(i, over)) };
  S.housing.properties = [prop]; migrateBuildingUnits(S);
  ok(prop.units.length === 3, `no duplicate shops added (${prop.units.length} units)`);
  ok(prop.units.map(u => u.unitLabel).join(',') === 'Shop 1,Shop 2,Shop 3',
    `commercial units named shops: ${prop.units.map(u => u.unitLabel).join(',')}`);
  ok(prop.units.every(u => u.kind === 'shop' && u.bedrooms === 0 && u.bathrooms === 1
    && u.canLive === false && u.floor === 0), 'shops: ground floor, no bedrooms, cannot live there');
  const html = renderRealEstateTabHtml(S, {});
  ok(!html.includes('House 1') && !html.includes('6 bed'), 'card shows no House 1, no 6 bed');
  ok(!html.includes('unit(s)') && !html.includes('room(s)') && !html.includes('toilet(s)'),
    'counts are plain words, never unit(s)');
  ok(!html.includes('3,154,321') && html.includes('about'), 'building value is about a rounded figure, never exact');
  ok(!html.includes('Staff at Custom-Built Building'), 'no household staff menu on a shop building');
}

/* 2. A row of attached homes stays houses side by side, not flats
   stacked by floor; a 36 m² house cannot carry 6 bedrooms. */
{
  const S = life();
  const prop = { ...base, id: 'b1', name: 'Row of homes (Cairo)', areaM2: 108, footprintM2: 54,
    floors: 2, bedrooms: 4, bathrooms: 3, nativeValue: 3000000, valueInPlayerMoney: 3000000,
    canLive: true, spec: { typeId: 'townhouse_row', floors: 2, units: 3, bedrooms: 4, bathrooms: 3, shops: 0 },
    units: [0, 1, 2].map(i => oldUnit(i, { shape: 'villa' })) };
  S.housing.properties = [prop]; migrateBuildingUnits(S);
  ok(prop.units.map(u => u.unitLabel).join(',') === 'House 1,House 2,House 3',
    `townhouses stay houses: ${prop.units.map(u => u.unitLabel).join(',')}`);
  ok(prop.units.every(u => u.floor === 1), 'each house has its own door on the ground, not Flat 2A upstairs');
  ok(prop.units.every(u => u.bedrooms <= 1 && u.bathrooms === 1),
    `36 m² house bed/bath fit its size (${prop.units[0].bedrooms}/${prop.units[0].bathrooms})`);
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('3 houses') && !html.includes('3 flats'), 'header counts houses, not flats');
}

/* 3. Holiday guests: the quote is on the unit card before choosing,
   and the result says the same nights/net, plainly. */
{
  const S = life(); S.month = 11;
  const prop = { ...base, id: 'b2', name: 'Building in Tanta', city: 'Tanta', areaM2: 240,
    footprintM2: 120, floors: 2, bedrooms: 2, bathrooms: 1, nativeValue: 2000000,
    valueInPlayerMoney: 2000000, canLive: true,
    spec: { typeId: 'apartment_building', floors: 2, flatsPerFloor: 2, shops: 0, bedrooms: 2, bathrooms: 1 } };
  S.housing.properties = [prop]; ensureBuildingUnits(S, prop);
  const html = renderRealEstateTabHtml(S, {});
  ok(/nights booked/.test(html) && /against about/.test(html),
    'unit card shows booked nights and net against long rent before choosing');
  const r = rentOutUnit(S, prop.units[0].id, 'short_term');
  ok(r.ok && /nights booked/.test(r.msg) && /empty/.test(r.msg),
    'holiday result repeats the quote: ' + r.msg);
}

/* 4. Sale: value, asking and offers are about rounded figures;
   the exact value never prints on the card. */
{
  const S = life();
  const prop = { ...base, id: 'h1', name: 'Flat in Nasr City', district: 'Nasr City',
    areaM2: 100, bedrooms: 2, bathrooms: 1, nativeValue: 315432,
    valueInPlayerMoney: 315432, canLive: true, plotM2: 100, footprintM2: 100, floors: 1 };
  S.housing.properties = [prop]; S.housing.currentHomeId = 'h1';
  const html = renderRealEstateTabHtml(S, {});
  ok(!html.includes('315,432'), 'exact value 315,432 never prints');
  ok(html.includes(`about ${roundSaleMoney(315432).toLocaleString('en-US')}`),
    'value reads about the rounded figure');
  ok(html.includes('demolish-menu') && html.includes('sell-menu'), 'demolish and sale are menus');
  const est = saleEstimate(S, prop);
  ok(est.low % 5000 === 0 && est.high % 5000 === 0, 'estimate range rounded');
  const r = sellOwnedProperty(S, 'h1', {});
  ok(r.ok && /asking about/.test(r.msg) && !r.msg.includes('315,432'), 'listing plain: ' + r.msg);
}

/* 5. Insurance: home cover is not sold on a shop/office it can never
   pay for; the card charges tax only there and does not count it a home. */
{
  const S = life();
  const prop = { ...base, id: 'm1', name: 'Shops and flats', areaM2: 720, footprintM2: 240,
    floors: 3, bedrooms: 2, bathrooms: 1, nativeValue: 6000000, valueInPlayerMoney: 6000000,
    canLive: true, shops: 1,
    spec: { typeId: 'mixed_use_building', floors: 3, flatsPerFloor: 2, shops: 1,
      shopFrontage: 5, shopDepth: 9, bedrooms: 2, bathrooms: 1 } };
  S.housing.properties = [prop]; ensureBuildingUnits(S, prop);
  const shop = prop.units.find(u => u.kind === 'shop');
  const r = setPropertyInsurance(S, shop.id, 'full');
  ok(!r.ok && /shop/i.test(r.msg), 'home cover refused on a shop: ' + r.msg);
  shop.insurance = { cover: 'full', sinceYear: 2026, sinceMonth: 1, claims: [], lapsed: false };
  ok(propertyChargesForMonth(S, shop).premiumLocal === 0,
    'old shop cover charges no premium it can never pay out on');
  ok(recordHomeAccident(S, shop, 'fire') === null, 'shop still has no home accident');
  const html = renderChargesCardHtml(S);
  const shopCard = html.slice(html.indexOf(`data-insurance-home="${shop.id}"`));
  ok(!shopCard.slice(0, shopCard.indexOf('</details>')).includes('data-action="prop-insurance"'),
    'shop card offers no cover buttons');
  ok(/4 homes/.test(html), 'summary counts the 4 flats as homes, not the shop');
}

/* 6. Staff per named home: only roles that make sense there.
   No cook at an office, no driver at a rented-out flat, no gardener
   with no garden; cleaner at an empty home and cook where you live work.
   Staff of a sold home stop being paid. */
{
  const S = life();
  const office = { ...base, id: 'o1', name: 'Office building Cairo', areaM2: 600, floors: 4,
    bedrooms: 0, bathrooms: 0, nativeValue: 6000000, valueInPlayerMoney: 6000000,
    canLive: false, spec: { typeId: 'office_building', floors: 4, shops: 0 } };
  const rented = { ...base, id: 'f1', name: 'Nasr City flat', areaM2: 80, bedrooms: 2,
    bathrooms: 1, nativeValue: 1000000, valueInPlayerMoney: 1000000, canLive: true, rentedOut: true };
  const villa = { ...base, id: 'v1', name: 'Zamalek villa', shape: 'villa', areaM2: 400,
    gardenM2: 200, bedrooms: 5, bathrooms: 3, nativeValue: 9000000,
    valueInPlayerMoney: 9000000, canLive: true };
  S.housing.properties = [office, rented, villa]; S.housing.currentHomeId = 'v1';
  ok(!toggleHouseholdStaff(S, 'cook', 'o1').ok, 'no cook at an office building');
  ok(!toggleHouseholdStaff(S, 'driver', 'f1').ok, 'no driver at a rented-out flat');
  ok(!toggleHouseholdStaff(S, 'cook', 'f1').ok, 'no cook where a tenant lives');
  ok(!householdStaffQuote(S, 'gardener', 'f1').ok, 'no gardener with no garden');
  ok(toggleHouseholdStaff(S, 'cook', 'v1').ok, 'cook where you live');
  ok(toggleHouseholdStaff(S, 'gardener', 'v1').ok, 'gardener where there is a garden');
  const html = renderRealEstateTabHtml(S, {});
  ok(!html.includes('Staff at Office building Cairo'), 'no staff menu on the office card');
  ok(!html.includes('Staff at Nasr City flat'), 'no staff menu on the rented-out card');
  ok(html.includes('Staff at Zamalek villa'), 'staff menu on the named home you live in');
  /* sold home: wages stop */
  S.housing.properties = S.housing.properties.filter(p => p.id !== 'v1');
  S.housing.currentHomeId = null;
  const cash0 = S.money.cash;
  settleHouseholdMonth(S);
  ok(S.housing.staff.length === 0, 'staff of a sold home are ended, not paid forever');
  ok(S.money.cash >= cash0 - 1000, 'no staff wage left the account after the sale');
}
console.log('batch17-playtest: all passed');
