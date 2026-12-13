/* Batch 11 playtest: building units/shops, parents one answer, trust fund
   wealth classes, Skip ahead - played across countries, eras and wealth.
   Fixes pinned: one big home never splits into flats (and no area is
   created), no koshk outside Egypt, a tenanted unit sale keeps the tenant
   and hands the deposit to the new owner, a middle trust still pays after
   both parents die and its adult seed comes out of their savings, a rich
   trust still answers after both parents die, the ask preview never
   promises what the ask refuses, a child skip past a plain notice really
   moves the year. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, moveIntoUnit,
  listUnitForSale, acceptSaleOffer, completeUnitSale, tenantShopTrade, homeSaleQuote, acceptShopOffer } from '../src/systems/propertyLandlord.js';
import { askParentsHousehold, askPreview, familyTrustRecord,
  tickFamilyFortuneMonthly, tickMiddleTrust } from '../src/systems/familyFortune.js';
import { advanceSingleTurn, fastForwardTurns } from '../src/core/gameLoop.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(country, birthYear, year, cls = 'rich') {
  const S = createNewLifeState({ country, birthYear, seed: 9, familyTier: cls });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.pacing = 'monthly';
  S.player.age = year - birthYear; S.age = S.player.age; S.activeScene = null;
  return S;
}
function building(S, country, city, val) {
  const b = { id: 'b1', name: 'My building', shape: 'apartment', country, city,
    areaM2: 960, footprintM2: 240, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: val, valueInPlayerMoney: val, valueYear: S.year,
    conditionPct: 95, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b]; S.money.cash = val;
  return b;
}

/* lives played: rent a flat and a shop, sell a flat, move in, real ticks */
for (const [country, birth, year, city, val] of [
  ['egy', 1962, 1996, 'Cairo', 1200000], ['usa', 1960, 1995, 'Chicago', 400000],
  ['gbr', 1960, 2005, 'London', 900000], ['sau', 1970, 2015, 'Riyadh', 3000000],
  ['uae', 1985, 2024, 'Dubai', 5000000]]) {
  const S = life(country, birth, year), b = building(S, country, city, val);
  const u = ensureBuildingUnits(S, b);
  const flats = u.filter(x => x.kind !== 'shop'), shops = u.filter(x => x.kind === 'shop');
  ok(flats.length === 6 && shops.length === 2, `${country} ${year}: 6 flats + 2 shops`);
  ok(rentOutUnit(S, flats[0].id).ok, `${country}: rent one flat`);
  const rs = rentOutUnit(S, shops[0].id);
  ok(rs.ok && !/koshk/i.test(rs.msg), `${country}: shop tenant chooses, no koshk abroad: ${rs.msg}`);
  ok(listUnitForSale(S, flats[1].id).ok, `${country}: list one flat`);
  for (let i = 0; i < 24 && b.units.length > 7; i++) { S.activeScene = null; advanceSingleTurn(S); if (flats[1].salePending?.bestOffer && !flats[1].salePending.accepted) acceptSaleOffer(S, flats[1].id); }
  ok(b.units.length === 7, `${country}: flat sale closed in ticks, rest of building kept`);
  ok(moveIntoUnit(S, flats[2].id).ok, `${country}: move into one flat`);
  ok(!rentOutUnit(S, flats[2].id).ok && !listUnitForSale(S, flats[2].id).ok,
    `${country}: the flat you live in cannot be let or sold under you`);
}
/* a koshk is Egyptian; abroad the same tenant opens a grocery */
for (const country of ['usa', 'gbr', 'sau', 'deu', 'uae']) {
  for (const year of [1970, 1995, 2020]) {
    const S = life(country, 1960, year);
    const { trade } = tenantShopTrade(S, { id: 's1', kind: 'shop', country, city: 'X', shopFrontage: 3 });
    ok(!/koshk/i.test(trade.label), `${country} ${year}: shop trade is "${trade.label}", not koshk`);
  }
}

/* one big home is one home; a real legacy block splits without creating area */
for (const [name, area, rooms] of [['Penthouse in Zamalek', 420, 6], ['Flat in Maadi', 380, 5], ['Tower flat', 500, 4]]) {
  const S = life('egy', 1960, 2000, 'middle');
  const p = { id: 'p1', name, shape: 'apartment', country: 'egy', city: 'Cairo', areaM2: area,
    rooms, bedrooms: 4, bathrooms: 3, nativeValue: 2000000, valueInPlayerMoney: 2000000,
    valueYear: 2000, conditionPct: 90, canLive: true, rentedOut: false, landlord: null,
    salePending: null, shops: 0 };
  S.housing.properties = [p]; migrateBuildingUnits(S);
  ok(!p.units?.length, `"${name}" (${area} m2) stays one home, not flats`);
}
{
  const S = life('egy', 1962, 1996, 'middle');
  const b = building(S, 'egy', 'Cairo', 1200000);
  delete b.spec; b.shops = 0; b.rooms = 8; /* legacy block, no spec */
  migrateBuildingUnits(S);
  const totalArea = b.units.reduce((n, x) => n + x.areaM2, 0);
  ok(b.units.length === 8, `legacy 4-floor block opens to 8 flats (got ${b.units.length})`);
  ok(totalArea <= 960 + b.units.length, `flat areas add up to the building, no area created (${totalArea} m2)`);
  ok(b.units.every(x => x.floor <= 4), 'no flat is labelled above the top floor');
}

/* selling a rented shop: tenant stays, tenanted price, deposit to new owner */
{
  const S = life('egy', 1962, 1996), b = building(S, 'egy', 'Cairo', 1200000);
  const u = ensureBuildingUnits(S, b), shop = u.find(x => x.kind === 'shop');
  ok(rentOutUnit(S, shop.id).ok, 'rent the shop shell: a tenant offers, nothing signed yet');
  ok(acceptShopOffer(S, shop.id).ok, 'accept the tenant offer, lease signed');
  const emptyPrice = homeSaleQuote(S, shop).grossSale;
  const listed = listUnitForSale(S, shop.id);
  ok(listed.ok && /stays/.test(listed.msg) && /new owner takes over/.test(listed.msg),
    'listing says the tenant stays: ' + listed.msg);
  ok(listed.quote.grossSale < emptyPrice, 'tenanted price is less than an empty sale');
  const deposit = shop.landlord.deposit.amountLocal, cash0 = S.money.cash;
  const sold = completeUnitSale(S, shop.id);
  ok(sold.ok && Math.abs(S.money.cash - (cash0 + sold.netProceeds - deposit)) <= 1,
    'deposit handed to the new owner, not kept and not returned to a sitting tenant');
  ok(/stays there under the new owner/.test(S.journal[0].text), 'journal says the tenant stays');
}

/* parents: one answer in every country and wealth class; preview is honest */
for (const country of ['egy', 'usa', 'gbr', 'sau']) {
  for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
    const S = life(country, 1970, 1996, cls);
    S.month = 3; S.player.age = 26; S.age = 26; S.money.cash = 500;
    const f = S.people[S.relations.fatherId], m = S.people[S.relations.motherId];
    f.alive = m.alive = true;
    const preview = askPreview(S, m);
    const a = askParentsHousehold(S, m), b2 = askParentsHousehold(S, f);
    ok(a.ok === b2.ok && b2.alreadyDecided, `${country} ${cls}: mother then father, same answer`);
    if (!a.ok) ok(preview.high === 0, `${country} ${cls}: preview promised nothing the ask refused`);
    if (a.ok) ok(preview.high >= a.amount || cls === 'ultra_rich',
      `${country} ${cls}: preview covered the amount given`);
  }
}

/* middle trust pays after both parents die; adult seed leaves their savings */
{
  const S = life('egy', 1980, 1990, 'middle');
  const f = S.people[S.relations.fatherId], m = S.people[S.relations.motherId];
  for (const age of [10, 14, 17]) {
    S.player.age = age; S.age = age; S.year = 1980 + age; S.month = 6;
    f.alive = m.alive = true; tickFamilyFortuneMonthly(S);
  }
  ok(familyTrustRecord(S).fundedLocal > 0, 'middle trust set aside in childhood');
  f.alive = m.alive = false;
  for (const age of [18, 21, 25]) {
    S.player.age = age; S.age = age; S.year = 1980 + age; S.month = 6;
    tickFamilyFortuneMonthly(S);
  }
  ok(familyTrustRecord(S).payouts.length === 3,
    `middle trust still pays at 18/21/25 after both parents die (${JSON.stringify(familyTrustRecord(S).payouts)})`);
}
{
  const S = life('gbr', 1970, 2000, 'middle');
  S.month = 6; S.player.age = 30; S.age = 30;
  const f = S.people[S.relations.fatherId], m = S.people[S.relations.motherId];
  f.alive = m.alive = true;
  const sav0 = (f.career?.savingsLocal || 0) + (m.career?.savingsLocal || 0);
  tickMiddleTrust(S);
  const sav1 = (f.career?.savingsLocal || 0) + (m.career?.savingsLocal || 0);
  const paid = familyTrustRecord(S).payouts.reduce((n, x) => n + x.amountLocal, 0);
  ok(paid > 0 && Math.abs((sav0 - sav1) - paid) <= 2,
    `adult middle trust seed comes out of the parents' savings (${Math.round(sav0 - sav1)} out, ${paid} paid)`);
}

/* rich trust still answers after both parents die, until the estate is shared */
{
  const S = life('usa', 1970, 2000, 'rich');
  S.month = 3; S.player.age = 30; S.age = 30; S.money.cash = 100;
  const f = S.people[S.relations.fatherId], m = S.people[S.relations.motherId];
  f.alive = m.alive = true; tickFamilyFortuneMonthly(S);
  f.alive = m.alive = false;
  if (S.familyFortune) S.familyFortune.inherited = false;
  const a = askParentsHousehold(S, m);
  ok(a.ok && a.amount > 0 && /family trust paid/.test(a.msg),
    'rich trust pays a fair ask after both parents die: ' + a.msg);
  const S2 = life('usa', 1970, 2000, 'middle');
  S2.month = 3; S2.player.age = 30; S2.money.cash = 100;
  S2.people[S2.relations.fatherId].alive = false;
  S2.people[S2.relations.motherId].alive = false;
  ok(!askParentsHousehold(S2, S2.people[S2.relations.motherId]).ok,
    'middle family with no parent alive: plain no, nobody to ask');
}

/* Skip ahead: child past a plain notice really moves; adult stops at a choice */
{
  const S = life('egy', 1990, 2000, 'middle');
  S.month = 9; S.player.age = 10; S.age = 10;
  S.activeScene = { key: 'n', title: 'News', choices: [{ label: 'Carry on', dismiss: true }] };
  const r = fastForwardTurns(S, 12);
  ok(S.year === 2001 && r.stepsRun === 1, `child skip past a notice moves one year (now ${S.year})`);
  const A = life('usa', 1960, 2000, 'poor');
  A.month = 6; A.player.age = 40; A.age = 40;
  A.activeScene = { key: 'x', title: 'A real choice', choices: [{ label: 'Pay' }, { label: 'Refuse' }] };
  const blocked = fastForwardTurns(A, 12);
  ok(blocked.stepsRun === 0 && blocked.stopTitle === 'A real choice' && A.month === 6,
    'adult skip stops at a real choice, time does not move');
}
console.log('batch11 playtest: all assertions passed');
