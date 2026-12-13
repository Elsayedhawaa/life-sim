/* Batch 9: building units (Cairo 1996), parents as one household, four
   wealth classes with trust funds, shops as empty shells, Skip ahead,
   simple English in the building spec. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, wealthClassOf, WEALTH_CLASSES } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, acceptShopOffer, stopUnitLease,
  moveIntoUnit, listUnitForSale, completeUnitSale, buildingMonthlyIncomeLocal } from '../src/systems/propertyLandlord.js';
import { askParentsHousehold, familyTrustRecord, tickMiddleTrust } from '../src/systems/familyFortune.js';
import { fastForwardTurns } from '../src/core/gameLoop.js';
import { renderRealEstateTabHtml, renderNewLifeModalHtml, renderBottomDockHtml, skipReceiptText } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

/* ---- Cairo 1996: custom apartment building with shops underneath ---- */
function cairoLife() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 34; S.age = 34; S.year = 1996; S.month = 1; S.pacing = 'monthly';
  S.money.cash = 900000;
  const building = {
    id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 960, footprintM2: 240, floors: 4, bedrooms: 3, bathrooms: 2, finishing: 'standard',
    nativeValue: 1200000, valueInPlayerMoney: 1200000, improvementNative: 0, valueYear: 1996,
    purchaseYear: 1996, purchaseMonth: 1, conditionPct: 96, specRentMult: 1, canLive: true,
    rentedOut: false, tenantMode: null, landlord: null, nativeMonthlyRent: 0, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2,
      shops: 2, shopFrontage: 5, shopDepth: 9 },
    shops: 2
  };
  S.housing.properties = [building];
  return { S, building };
}
{
  const { S, building } = cairoLife();
  const units = ensureBuildingUnits(S, building);
  const flats = units.filter(u => u.kind !== 'shop');
  const shops = units.filter(u => u.kind === 'shop');
  ok(flats.length === 6, `6 flats listed (got ${flats.length})`);
  ok(shops.length === 2, '2 shop rooms listed');
  /* Concrete pin, not a copy of the band formula: street flats are
     125 m2 and rear flats 115 m2, so each one is 3 bedrooms. If the
     bands or position factors change, these numbers must be changed
     deliberately, not follow along. */
  ok(flats.every(u => u.floor >= 2 && u.areaM2 === (u.positionLabel === 'street side' ? 125 : 115) && u.bedrooms === 3 && u.nativeValue > 0 && u.conditionPct === 96),
    'each flat has floor, area, rooms, value, condition');
  /* The building spec count describes the building mix, not each flat:
     the same building specced at 4 bedrooms still makes 125/115 m2 flats
     with 3 bedrooms, so the flats do not all carry the building count. */
  {
    const other = cairoLife();
    other.building.id = 'cairo1996b';
    other.building.bedrooms = 4;
    other.building.spec.bedrooms = 4;
    const otherFlats = ensureBuildingUnits(other.S, other.building).filter(u => u.kind !== 'shop');
    ok(otherFlats.length === 6 && otherFlats.every(u => u.bedrooms === 3),
      'flats take bedrooms from their own area, not the building count');
    ok(!otherFlats.every(u => u.bedrooms === other.building.bedrooms),
      'flats no longer all carry the building own bedroom count');
  }
  ok(Math.abs(units.reduce((a, u) => a + u.nativeValue, 0) - 1200000) <= 2, 'unit values add up to the building value');
  ok(Math.abs(building.nativeValue - 1200000) <= 2, 'building value is the units added together');

  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('Flat 2A') && html.includes('Shop 1'), 'building screen lists flats and shops');
  ok(html.includes('Rent to a business'), 'shop button rents the empty room to a business');
  ok(!html.includes('Shop trade'), 'owner is never asked to choose the shop business');
  ok(html.includes('the tenant chooses the business'), 'screen says the tenant chooses the business');

  const r1 = rentOutUnit(S, flats[0].id, 'long_term');
  ok(r1.ok, 'rent one flat: ' + r1.msg);
  const r2 = rentOutUnit(S, flats[1].id, 'short_term');
  ok(r2.ok, 'holiday-let another flat: ' + r2.msg);
  /* batch14 gate B: the old pin expected one click to sign the shop
     lease. That contradicts the shop ruling as built in batch11: the
     owner rents the empty shop, the tenant chooses the business and
     offers, and the owner accepts, asks for more, or says no. */
  const rs = rentOutUnit(S, shops[0].id, 'long_term');
  ok(rs.ok && /wants to open a/.test(rs.msg) && /their business, their choice/.test(rs.msg)
    && /Nothing is signed yet/.test(rs.msg), 'rent a shop, tenant chooses business and offers: ' + rs.msg);
  const signed = acceptShopOffer(S, shops[0].id);
  ok(signed.ok && /They will open a/.test(signed.msg), 'owner accepts the shop offer: ' + signed.msg);
  const shop = building.units.find(u => u.id === shops[0].id);
  ok(!!shop.landlord?.tenant?.trade, `tenant record carries the chosen trade (${shop.landlord.tenant.tradeLabel})`);
  ok(shop.landlord.deposit.held && shop.landlord.deposit.amountLocal > 0, 'shop deposit held');
  ok(buildingMonthlyIncomeLocal(S, building) > 0, 'building income sums the rented units');

  const mv = moveIntoUnit(S, flats[2].id);
  ok(mv.ok && S.housing.currentHomeUnitId === flats[2].id, 'move into one flat: ' + mv.msg);
  ok(building.units.find(u => u.id === flats[0].id).rentedOut, 'other flats stay rented after moving in');
  ok(building.units.find(u => u.id === shops[0].id).rentedOut, 'shop stays rented after moving in');
  const mvShop = moveIntoUnit(S, shops[1].id);
  ok(!mvShop.ok, 'cannot live in a shop: ' + mvShop.msg);

  const stop = stopUnitLease(S, flats[1].id);
  ok(stop.ok, 'stop one lease: ' + stop.msg);

  const before = building.units.length;
  const listed = listUnitForSale(S, flats[3].id);
  ok(listed.ok, 'list one flat for sale: ' + listed.msg);
  const cashBefore = S.money.cash;
  const sold = completeUnitSale(S, flats[3].id);
  ok(sold.ok && S.money.cash > cashBefore, 'sell one flat, money lands: ' + sold.msg);
  ok(building.units.length === before - 1 && !building.units.some(u => u.id === flats[3].id),
    'selling one flat removes only that flat');
  ok(S.housing.properties.some(p => p.id === building.id), 'the rest of the building is still yours');
  /* sold shops leave rent, staff and service completely, even after market rent rises */
  building.monthlyServiceNative = 100;
  const incomeBeforeShopSale = buildingMonthlyIncomeLocal(S, building);
  const serviceBeforeShopSale = building.monthlyServiceNative * building.units.length;
  for (const sh of building.units.filter(u => u.kind === 'shop')) completeUnitSale(S, sh.id);
  S.year += 5; migrateBuildingUnits(S);
  ok(!building.units.some(u => u.kind === 'shop'), 'sold shops are not recreated from the spec');
  ok(buildingMonthlyIncomeLocal(S, building) < incomeBeforeShopSale, 'sold shop stays out of the rent after market rent rose');
  ok(building.monthlyServiceNative * building.units.length < serviceBeforeShopSale,
    'sold shop leaves the service charge too, it is not his');
}

/* ---- old save migration: sitting tenant, deposit, value kept ---- */
{
  const { S, building } = cairoLife();
  building.rentedOut = true; building.tenantMode = 'long_term'; building.nativeMonthlyRent = 4000;
  building.landlord = { tenant: { name: 'Old Tenant', reliability: 80, monthsHere: 14, lateMonths: 0, arrearsLocal: 0 },
    lease: { termMonths: 12, monthsLeft: 5, count: 2, rentNative: 4000 },
    deposit: { held: true, amountLocal: 8000 }, damage: [], voidMonths: 0 };
  migrateBuildingUnits(S);
  const let1 = building.units.find(u => u.landlord?.tenant?.name === 'Old Tenant');
  ok(!!let1, 'old tenant kept, now on one flat');
  ok(let1.landlord.deposit.amountLocal === 8000, 'old deposit kept');
  ok(Math.abs(building.units.reduce((a, u) => a + u.nativeValue, 0) - 1200000) <= 2, 'value kept in migration');
  migrateBuildingUnits(S);
  ok(building.units.filter(u => u.landlord?.tenant).length === 1, 'migration runs twice without doubling the tenant');
}

/* ---- parents: one household, same answer, trust by class ---- */
function parentLife(cls) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1970, seed: 11, familyTier: cls });
  ensureExtendedState(S);
  S.player.age = 26; S.age = 26; S.year = 1996; S.month = 3; S.money.cash = 500;
  const father = S.people[S.relations.fatherId], mother = S.people[S.relations.motherId];
  father.alive = true; mother.alive = true;
  /* mother cold, father warm: the old bug gave opposite answers */
  Object.assign(mother, { affection: 5, trust: 5, resentment: 60 });
  Object.assign(father, { affection: 95, trust: 95, resentment: 0 });
  return { S, father, mother };
}
{
  const { S, father, mother } = parentLife('ultra_rich');
  ok(wealthClassOf(S) === 'ultra_rich', 'ultra-rich class chosen');
  const a = askParentsHousehold(S, mother);
  ok(a.ok && a.amount > 0, 'ultra-rich mother covers the ask: ' + a.msg);
  const b = askParentsHousehold(S, father);
  ok(b.alreadyDecided && b.msg === 'Your parents already decided this month. Asking the other one does not change it. You can ask again next month.',
    'father does not refuse the same need: ' + b.msg);
  S.month += 1;
  const c = askParentsHousehold(S, father);
  ok(c.ok && c.amount > 0, 'next month (not 3 months later) they cover again: ' + c.msg);
  const tr = familyTrustRecord(S);
  ok(tr.kind === 'fortune' && (tr.fundedLocal > 0 || (tr.payouts || []).length > 0),
    `ultra-rich trust fund exists (set aside ${tr.fundedLocal}, payouts ${(tr.payouts || []).length})`);
}
for (const cls of ['rich', 'middle', 'poor']) {
  const { S, mother } = parentLife(cls);
  const a = askParentsHousehold(S, mother);
  ok(a.msg.length > 20, `${cls}: answer names its reason: ${a.msg}`);
  if (!a.ok || !(a.amount > 0)) ok(/because|only|spare|limit|already|relationship/i.test(a.msg),
    `${cls}: refusal is a named, logical reason`);
  const tr = familyTrustRecord(S);
  if (cls === 'poor') ok(tr.kind === 'none' && /No trust fund/.test(tr.conditions), 'poor: no trust fund, said plainly');
  if (cls === 'middle') {
    tickMiddleTrust(S);
    ok(tr.kind === 'middle', 'middle: small trust fund record exists');
    ok(/small/i.test(tr.conditions), 'middle trust says its real limit: ' + tr.conditions);
  }
  if (cls === 'rich') ok(tr.kind === 'fortune', 'rich: trust fund exists');
}
/* old saves map to the four classes without losing the tier */
for (const [tier, cls] of [['struggling', 'poor'], ['working', 'poor'], ['middle', 'middle'],
  ['upper_middle', 'middle'], ['wealthy', 'rich'], ['very_wealthy', 'ultra_rich']]) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1970, seed: 3, familyTier: tier });
  delete S.wealthClass; ensureExtendedState(S);
  ok(wealthClassOf(S) === cls && S.familyTier === tier, `old save ${tier} -> ${cls}, tier and money kept`);
}
{
  const html = renderNewLifeModalHtml({});
  const choices = [...html.matchAll(/name="familyTier" value="([^"]+)"/g)].map(x => x[1]);
  ok(JSON.stringify(choices) === JSON.stringify(['poor', 'middle', 'rich', 'ultra_rich']),
    'new life offers four classes: ' + choices.join(', '));
  ok(Object.keys(WEALTH_CLASSES).length === 4, 'four wealth classes only');
}

/* ---- Skip ahead: visible button, visible result, real choice stops it ---- */
{
  const { S } = cairoLife();
  S.activeScene = null;
  const dock = renderBottomDockHtml(S, {});
  ok(dock.includes('Skip ahead up to 12 months'), 'Skip ahead button is on screen');
  const before = S.year * 12 + S.month;
  const r = fastForwardTurns(S, 12);
  const after = S.year * 12 + S.month;
  ok(r.stepsRun > 0 && after > before, `Skip ahead moved time ${r.stepsRun} month(s)`);
  const receipt = skipReceiptText({ span: r.stepsRun, unit: 'month', stop: r.pausedForScene ? 'scene' : 'cap', stopTitle: r.stopTitle });
  ok(!!receipt && /Skipped/.test(receipt.span), 'receipt shows what happened: ' + receipt.span + ' / ' + receipt.stop);
  /* a real choice blocks it, with the reason named, and is not answered */
  S.activeScene = { key: 'test_choice', title: 'A real choice', text: 'Pick one.',
    choices: [{ label: 'Pay a lot', effect: () => {} }, { label: 'Do not pay', effect: () => {} }] };
  const blocked = fastForwardTurns(S, 12);
  ok(blocked.stepsRun === 0 && blocked.stopTitle === 'A real choice', 'real choice stops Skip ahead and is named');
  const dockBlocked = renderBottomDockHtml(S, {});
  ok(dockBlocked.includes('answer the card first'), 'button stays visible and says why it cannot run');
  const r0 = skipReceiptText({ span: 0, stopTitle: 'A real choice' });
  ok(/did not move time/.test(r0.span) && /A real choice/.test(r0.stop), 'zero-month skip still explains itself');
}

console.log('batch9 building/parents/shops/skip: all assertions passed');
