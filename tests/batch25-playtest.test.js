/* Batch25 slice B playtest/audit: exact flows across lives, countries,
   eras and wealth (poor/middle/rich/ultra-rich, Egypt and others).
   Building flats/shops/offices menu rent/sell/move, parents one answer
   and trust in Finance, skip ahead, furnish rooms and things with
   condition, sale offers approximate, insurance accident claim, staff
   per home. Roots found and fixed:
   - A 30 m² studio (0 bedrooms) opened with a main bedroom AND a
     second bedroom: 0 is falsy, so the layout fell back to the
     two-bedroom flat. A studio is living room, sleeping corner
     (room 106, so furniture already bought stays), small kitchen,
     bathroom.
   - An agreed sale could be answered again: accept pushed the
     closing month back every tap, ask-for-more could reopen the
     deal, wait turned the agreed buyer down while the sale stayed
     accepted. Once agreed, all three refuse in plain words and
     nothing changes.
   - A shop or office listed for sale said "Flats like it sell for";
     each sale now names its own kind (shops, offices, flats, homes,
     buildings), in the listing, the reprice and the no-offer line.
   - An office could be furnished with a bedroom and a shop answered
     with its internal id ("No home with id ..."). Both refuse
     plainly: the tenant fits out their own business.
   - A gardener could be hired at a family flat with no garden, and
     the staff refusal said "is a office". Gardener needs a garden
     wherever you live; the refusal reads "an office". */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { ensureBuildingUnits, rentOutUnit, moveIntoUnit, listUnitForSale,
  acceptShopOffer, tickSaleOffers, acceptSaleOffer, counterSaleOffer,
  waitSaleOffer, roundSaleMoney, setPropertyInsurance, recordHomeAccident,
  insuranceClaimBreakdown, fixDamage } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty, toggleHouseholdStaff, householdStaffForHome,
  householdStaffEligible, furnishPropertyRoom, buyRoomItem, repairRoomItem,
  roomItemsOf, roomItemCondition, roomItemOptions } from '../src/systems/completeLifeSystems.js';
import { askParentsHousehold, familyTrustRecord } from '../src/systems/familyFortune.js';
import { layoutRoomsForHome } from '../src/ui/planRoomLookup.js';
import { renderRealEstateTabHtml, renderFinanceTabHtml, renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'egy', year = 2026, tier = 'middle', age = 40, seed = 7, cash = 9000000) {
  const S = createNewLifeState({ country, birthYear: year - age, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.pacing = 'monthly';
  S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
const base = { shape: 'apartment', country: 'egy', city: 'Cairo', finishing: 'standard',
  valueYear: 2026, purchaseYear: 2026, purchaseMonth: 1, conditionPct: 100,
  rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0,
  salePending: null, elevators: [], furnishedRooms: {}, upgrades: [] };
function building(S, spec, name = 'Custom-Built building (Cairo)') {
  const b = { ...base, id: 'b1', name, areaM2: 900, footprintM2: 150,
    floors: spec.floors, bedrooms: 6, bathrooms: 4, nativeValue: 9000000,
    valueInPlayerMoney: 9000000, canLive: true, spec };
  S.housing.properties = [b]; ensureBuildingUnits(S, b); return b;
}

/* Building menu: shop tenant chooses the trade, office/flat rent,
   move and sell each guard the others. */
{
  const S = life();
  const b = building(S, { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, shops: 2 });
  const shop = b.units.find(u => u.kind === 'shop');
  const offer = rentOutUnit(S, shop.id, 'long_term');
  ok(offer.ok && /their business, their choice/.test(offer.msg) && !shop.rentedOut,
    'shop rent is an offer first, tenant chooses the trade: ' + offer.msg.split('.')[0]);
  const signed = acceptShopOffer(S, shop.id);
  ok(signed.ok && shop.rentedOut && /they choose the business/.test(signed.msg),
    'shop signed at the offered rent, trade is the tenant\'s');
  ok(!moveIntoUnit(S, shop.id).ok && !rentOutUnit(S, shop.id, 'short_term').ok,
    'cannot live in a shop, no holiday guests in a shop');
  const flat = b.units[0];
  ok(rentOutUnit(S, flat.id, 'long_term').ok && !rentOutUnit(S, flat.id, 'long_term').ok
    && !moveIntoUnit(S, flat.id).ok, 'flat let once; no second let, no moving in on the tenant');
  const flat2 = b.units[1];
  ok(listUnitForSale(S, flat2.id, {}).ok && !rentOutUnit(S, flat2.id, 'long_term').ok
    && !moveIntoUnit(S, flat2.id).ok, 'flat listed for sale cannot also be let or moved into');
  ok(!sellOwnedProperty(S, 'b1', {}).ok, 'whole building cannot be listed while a flat is listed alone');
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('Ground floor') && html.includes('Tap for actions')
    && !/House [123]</.test(html), 'building menu grouped by floor, tap a unit for actions');
}
{
  const S = life('gbr', 2010, 'rich');
  const b = building(S, { typeId: 'commercial_building', floors: 3, shops: 1 });
  const office = b.units.find(u => u.kind === 'office');
  ok(rentOutUnit(S, office.id, 'long_term').ok && office.rentedOut, 'office rented to a business');
  const move = moveIntoUnit(S, office.id);
  ok(!move.ok && move.msg === 'You cannot live in an office. Rent it to a business, or sell it.',
    'cannot live in an office, said plainly');
  const shop = b.units.find(u => u.kind === 'shop');
  const sale = listUnitForSale(S, shop.id, {});
  ok(sale.ok && /Shops like it sell for about/.test(sale.msg) && !/Flats like it/.test(sale.msg),
    'shop sale compares with shops: ' + sale.msg.split(';')[0]);
  const office2 = b.units.filter(u => u.kind === 'office')[1];
  const osale = listUnitForSale(S, office2.id, {});
  ok(osale.ok && /Offices like it sell for about/.test(osale.msg),
    'office sale compares with offices');
}

/* Sale offers approximate, and an agreed deal stays agreed. */
{
  const S = life('egy', 2026, 'middle', 40, 7, 5000000);
  const p = { ...base, id: 'h1', name: 'Flat in Nasr City', areaM2: 100, bedrooms: 2,
    bathrooms: 1, nativeValue: 3154321, valueInPlayerMoney: 3154321 };
  S.housing.properties = [p];
  const listed = sellOwnedProperty(S, 'h1', {});
  ok(listed.ok && /asking about/.test(listed.msg) && /Homes like it sell for about/.test(listed.msg),
    'home listed at an asking price, range about, never exact pound');
  for (let i = 0; i < 12 && !p.salePending.bestOffer; i++) { S.month++; tickSaleOffers(S); }
  const offer = p.salePending.bestOffer;
  ok(!!offer && offer.amount === roundSaleMoney(offer.amount),
    `buyer offer arrives rounded: about ${offer.amount}`);
  ok(acceptSaleOffer(S, 'h1').ok && p.salePending.accepted, 'offer accepted');
  const due = p.salePending.dueAt, gross = p.salePending.grossSale;
  S.month++;
  const again = acceptSaleOffer(S, 'h1');
  ok(!again.ok && /already sold/.test(again.msg) && p.salePending.dueAt === due,
    'accepting again does not push the closing month back');
  ok(!counterSaleOffer(S, 'h1').ok && !waitSaleOffer(S, 'h1').ok
    && p.salePending.grossSale === gross && p.salePending.bestOffer.amount === gross,
    'ask-for-more and wait cannot reopen or turn down an agreed deal');
}

/* Parents: one answer for grant and refusal; trust in Finance. */
for (const [tier, rel, expectOk] of [['middle', 90, true], ['middle', 20, false], ['poor', 90, null]]) {
  const S = life('egy', 2026, tier, 25, 11, 500);
  const f = S.people[S.relations.fatherId], m = S.people[S.relations.motherId];
  for (const p of [f, m]) {
    p.alive = true; p.residenceCountry = 'egy';
    p.career = p.career || {}; p.career.savingsLocal = tier === 'poor' ? 2000 : 500000;
    Object.assign(p.rel, { affection: rel, trust: rel, respect: rel, resentment: rel > 50 ? 0 : 80, memories: [] });
  }
  const a = askParentsHousehold(S, f, { amountLocal: 4500 });
  const b = askParentsHousehold(S, m, { amountLocal: 4500 });
  ok(b.alreadyDecided && /already decided this month/.test(b.msg)
    && (expectOk == null || a.ok === expectOk),
    `${tier} parents, standing ${rel}: one answer (${a.ok ? 'gave' : 'refused'}), mother cannot overturn it`);
}
for (const tier of ['poor', 'middle', 'rich', 'ultra_rich']) {
  const S = life('egy', 2026, tier, 17, 3, 1000);
  const fin = strip(renderFinanceTabHtml(S, { finSub: 'cashflow' }));
  const people = strip(renderPeopleTabHtml(S, {}));
  ok(/trust fund/i.test(fin) && !/Your trust fund/.test(people),
    `${tier}: trust fund in Finance, not People`);
  const rec = familyTrustRecord(S);
  ok(tier === 'poor' ? rec.kind === 'none' : /25% (?:releases )?at 18, 25% at 21, the rest at 25/.test(rec.conditions),
    `${tier}: ${rec.conditions}`);
}

/* Skip ahead: time moves, a real choice is left for the player. */
for (const [c, birth, age, pacing] of [['egy', 1986, 40, 'monthly'], ['usa', 1960, 40, 'yearly'], ['gbr', 2016, 10, 'yearly']]) {
  const S = createNewLifeState({ country: c, birthYear: birth, seed: 5 });
  ensureExtendedState(S);
  S.year = birth + age; S.month = 6; S.pacing = pacing;
  S.player.age = age; S.age = age; S.money.cash = 100000;
  S.activeScene = null; S.sceneQueue = [];
  let total = 0;
  for (let i = 0; i < 6 && !S.gameOver; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, 0);
    total += fastForwardTurns(S, 12).stepsRun;
  }
  ok(total > 0 && S.year >= birth + age, `skip ahead ${c} ${pacing} age ${age}: moved ${total} steps to ${S.year}`);
}

/* Furnish: a studio is a studio; things wear, repair, replace. */
{
  const studio = { ...base, id: 's1', name: 'Studio', areaM2: 30, bedrooms: 0, bathrooms: 1, rooms: 1 };
  const rooms = layoutRoomsForHome(studio, 'egy', 2026);
  ok(rooms.map(r => r.name).join('|') === 'Living room|Small kitchen|Sleeping corner|Bathroom'
    && rooms.every(r => /studio/.test(r.desc)),
    '30 m² studio rooms: ' + rooms.map(r => r.name).join(', '));
  const flat = { ...base, id: 'f1', name: 'Flat', areaM2: 75, bedrooms: 2, bathrooms: 1 };
  ok(layoutRoomsForHome(flat, 'egy', 2026).some(r => r.name === 'Second bedroom'),
    'a real two-bedroom flat keeps its second bedroom');
  const S = life('egy', 1996, 'middle', 40, 7, 5000000);
  const home = { ...base, id: 'h1', name: 'My flat', areaM2: 75, bedrooms: 2, bathrooms: 1,
    nativeValue: 1000000, valueInPlayerMoney: 1000000, valueYear: 1996 };
  S.housing.properties = [home]; S.housing.mode = 'owned'; S.housing.currentHomeId = 'h1';
  ok(furnishPropertyRoom(S, 'h1', 'kitchen', 'modern', { roomNo: 105 }).ok, 'kitchen furnished');
  const dw = roomItemsOf(home, 105).fridge;
  ok(!!dw && roomItemCondition(S, dw) === 100, 'fridge a real thing at 100%');
  S.year = 2008;
  ok(roomItemCondition(S, dw) <= 50, `fridge worn to ${roomItemCondition(S, dw)}% by 2008`);
  const rep = repairRoomItem(S, 'h1', 105, 'fridge');
  ok(rep.ok && roomItemCondition(S, dw) === 70, 'repaired back to about 70%, not new');
  const opts = roomItemOptions(S, 'kitchen', 'fridge');
  const replaced = buyRoomItem(S, 'h1', 105, 'kitchen', 'fridge', opts[opts.length - 1].item.id);
  ok(replaced.ok && roomItemCondition(S, roomItemsOf(home, 105).fridge) === 100,
    'replaced: new thing at 100%');
  const poor = life('egy', 2026, 'poor', 40, 7, 100);
  poor.housing.properties = [{ ...home, id: 'h2', furnishedRooms: {}, roomItems: {} }];
  ok(!furnishPropertyRoom(poor, 'h2', 'kitchen', 'modern', {}).ok, 'no cash, no furnishing, nothing charged');
}
{
  const S = life();
  const b = building(S, { typeId: 'commercial_building', floors: 2, shops: 1 });
  const cash0 = S.money.cash;
  for (const u of b.units) {
    const r = furnishPropertyRoom(S, u.id, 'bedroom', 'modern', {});
    ok(!r.ok && /not a home/.test(r.msg) && !/b1_/.test(r.msg),
      `${u.unitLabel} cannot be furnished as a home: ${r.msg.split('.')[0]}`);
  }
  ok(S.money.cash === cash0, 'refused furnishing charged nothing');
}

/* Insurance: accident claim pays; tenant damage and shops do not. */
{
  const S = life('usa', 2026, 'middle', 40, 7, 500000);
  const p = { ...base, id: 'c1', name: 'Home c1', country: 'usa', city: 'Austin',
    areaM2: 120, rooms: 3, nativeValue: 400000, valueInPlayerMoney: 400000 };
  S.housing.properties = [p]; S.housing.mode = 'owned'; S.housing.currentHomeId = 'c1';
  ok(setPropertyInsurance(S, 'c1', 'basic').ok, 'basic cover chosen');
  const dmg = recordHomeAccident(S, p, 'fire');
  const b = insuranceClaimBreakdown(S, p, dmg);
  const cash0 = S.money.cash;
  const fix = fixDamage(S, 'c1', dmg.id, 'full');
  ok(fix.ok && b.claimLocal > 0 && S.money.cash === cash0 - dmg.costLocal + b.claimLocal,
    `accident claim pays: bill ${dmg.costLocal} out, claim ${b.claimLocal} back`);
  ok(!fixDamage(S, 'c1', dmg.id, 'full').ok, 'same damage cannot be fixed and claimed twice');
  const S2 = life();
  const bld = building(S2, { typeId: 'mixed_use_building', floors: 2, flatsPerFloor: 1, shops: 1 });
  const shop = bld.units.find(u => u.kind === 'shop');
  const noCover = setPropertyInsurance(S2, shop.id, 'basic');
  ok(!noCover.ok && /Home insurance does not cover a shop/.test(noCover.msg),
    'home insurance is not sold on a shop');
}

/* Staff per home: garden, office, rented-out and cash gates. */
{
  const S = life('egy', 2026, 'rich', 40, 7, 5000000);
  const flat = { ...base, id: 'h1', name: 'Nasr City flat', areaM2: 80, nativeValue: 1000000, valueInPlayerMoney: 1000000 };
  const villa = { ...base, id: 'h2', name: 'Zamalek villa', shape: 'villa', areaM2: 400,
    gardenM2: 200, nativeValue: 9000000, valueInPlayerMoney: 9000000 };
  S.housing.properties = [flat, villa]; S.housing.currentHomeId = 'h2'; S.housing.mode = 'owned';
  ok(toggleHouseholdStaff(S, 'gardener', 'h2').ok
    && !toggleHouseholdStaff(S, 'gardener', 'h1').ok
    && householdStaffForHome(S, 'h2').length === 1 && householdStaffForHome(S, 'h1').length === 0,
    'gardener at the villa with a garden, none at the flat');
  const family = life('egy', 2026, 'rich', 30, 7, 500000);
  family.housing.properties = []; family.housing.currentHomeId = null;
  family.housing.currentShape = 'apartment';
  ok(!householdStaffEligible(family, 'gardener', null).ok
    && householdStaffEligible(family, 'cleaner', null).ok,
    'no gardener at a family flat with no garden; cleaner still fine');
  const html = strip(renderRealEstateTabHtml(family, { reSub: 'myhome' }));
  const html = strip(renderRealEstateTabHtml(family, { reSub: 'myhome' }));
  ok(!/Hire Gardener/.test(html) && /Hire Cleaner/.test(html),
    'family flat card offers no gardener button');
  const S3 = life();
  const b = building(S3, { typeId: 'commercial_building', floors: 2, shops: 0 });
  const office = b.units[0];
  const refused = toggleHouseholdStaff(S3, 'cleaner', office.id);
  ok(!refused.ok && /is an office/.test(refused.msg) && !/a office/.test(refused.msg),
    'staff refusal reads "an office"');
  const poor = life('egy', 2026, 'poor', 40, 7, 100);
  poor.housing.properties = [{ ...flat }]; poor.housing.currentHomeId = 'h1'; poor.housing.mode = 'owned';
  ok(!toggleHouseholdStaff(poor, 'cleaner', 'h1').ok, 'poor cash cannot hire staff');
}

/* Sweep: every country, era and wealth renders these flows clean. */
{
  const COUNTRIES = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
  const tiers = ['poor', 'middle', 'rich', 'ultra_rich'];
  for (let i = 0; i < COUNTRIES.length; i++) {
    const c = COUNTRIES[i], year = [1970, 1990, 2010, 2026][i % 4];
    const S = life(c, year, tiers[i % 4], 40, 100 + i, 5000000);
    const b = { ...base, id: 'b1', name: `Building (${c})`, country: c, city: 'City',
      areaM2: 900, footprintM2: 150, floors: 4, nativeValue: 9000000,
      valueInPlayerMoney: 9000000, canLive: true, valueYear: year,
      spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, shops: 2 } };
    S.housing.properties = [b]; ensureBuildingUnits(S, b);
    const re = strip(renderRealEstateTabHtml(S, {}));
    const fin = strip(renderFinanceTabHtml(S, { finSub: 'cashflow' }));
    assert.ok(!/undefined|NaN|Infinity|\[object|a office|Flats like it/.test(re), `${c} ${year} building clean`);
    assert.ok(/trust fund/i.test(fin) && !/undefined|NaN/.test(fin), `${c} ${year} finance trust clean`);
    assert.ok(b.units.some(u => u.kind === 'shop') && b.units.some(u => u.canLive), `${c} shops and flats`);
  }
  ok(true, 'all 18 countries across eras and wealth: building and trust flows clean');
}
console.log('batch25 playtest: all ok');
