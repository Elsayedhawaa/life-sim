/* Batch 10 exact flows: Cairo building units/shops through real ticks,
   parents mother-then-father, ultra trust no refusal, four wealth classes,
   Skip ahead labels/runs. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, wealthClassOf } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, acceptShopOffer, stopUnitLease, tickLandlordMonth,
  moveIntoUnit, listUnitForSale, acceptSaleOffer } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { askParentsHousehold, familyTrustRecord, tickFamilyFortuneMonthly } from '../src/systems/familyFortune.js';
import { openAskHelpScene } from '../src/systems/soulEngine.js';
import { advanceSingleTurn, fastForwardTurns } from '../src/core/gameLoop.js';
import { renderRealEstateTabHtml, renderBottomDockHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function cairo(spec) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly'; S.player.age = 34; S.age = 34;
  S.money.cash = 900000; S.activeScene = null;
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, valueYear: 1996,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: spec || { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  return { S, b };
}

/* rent flat + shop, sell flat + shop: real monthly ticks pay rent and close sales */
{
  const { S, b } = cairo();
  const u = ensureBuildingUnits(S, b);
  const flats = u.filter(x => x.kind !== 'shop'), shops = u.filter(x => x.kind === 'shop');
  ok(rentOutUnit(S, flats[0].id).ok, 'rent one flat');
  /* batch14 gate B: the old pin expected one click to sign the shop
     lease. That contradicts the shop ruling as built in batch11: the
     owner rents the empty shop, the tenant chooses the business and
     offers, and the owner accepts, asks for more, or says no. */
  const rs = rentOutUnit(S, shops[0].id);
  ok(rs.ok && /wants to open a/.test(rs.msg) && /their business, their choice/.test(rs.msg)
    && /Nothing is signed yet/.test(rs.msg), 'rent shop shell, tenant chooses and offers: ' + rs.msg);
  const signed = acceptShopOffer(S, shops[0].id);
  ok(signed.ok && /They will open a/.test(signed.msg), 'owner accepts the shop offer: ' + signed.msg);
  ok(listUnitForSale(S, flats[1].id).ok, 'list one flat');
  ok(listUnitForSale(S, shops[1].id).ok, 'list one shop');
  const whole = sellOwnedProperty(S, b.id);
  ok(!whole.ok && /already listed/.test(whole.msg), 'whole building cannot also be listed (no double sale): ' + whole.msg);
  const cash0 = S.money.cash;
  for (let i = 0; i < 24 && b.units.length > 6; i++) { S.activeScene = null; advanceSingleTurn(S); for (const u of [...b.units]) if (u.salePending?.bestOffer && !u.salePending.accepted) acceptSaleOffer(S, u.id); }
  ok(b.units.length === 6, `both unit sales closed in ticks, 6 units left (got ${b.units.length})`);
  ok(S.money.cash > cash0 + 200000, `sale money + rent landed (cash ${Math.round(S.money.cash)})`);
  ok(b.units.find(x => x.id === flats[0].id).landlord?.tenant, 'rented flat tenant survives other sales');
  ok(b.units.find(x => x.id === shops[0].id).landlord?.tenant?.trade, 'shop tenant trade survives');
  /* move in, others stay let; stop shop lease, re-rent */
  ok(moveIntoUnit(S, flats[2].id).ok && S.housing.currentHomeUnitId === flats[2].id, 'move into one flat');
  ok(b.units.find(x => x.id === flats[0].id).rentedOut, 'other flat stays rented');
  const stopShop = stopUnitLease(S, shops[0].id);
  ok(stopShop.ok && stopShop.notice && shops[0].rentedOut, 'stop shop lease gives notice first (weak14-c): tenant stays, rent due');
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickLandlordMonth(S, shops[0]);
  ok(!shops[0].rentedOut && !shops[0].landlord?.tenant, 'notice runs out: shop tenant leaves, shell empty');
  ok(rentOutUnit(S, shops[0].id).ok, 're-rent shop shell: a new business offers');
  ok(acceptShopOffer(S, shops[0].id).ok, 'owner accepts, shop re-let to the new business');
}
/* whole-building listing blocks unit rent/move/sell */
{
  const { S, b } = cairo();
  const u = ensureBuildingUnits(S, b);
  ok(sellOwnedProperty(S, b.id).ok, 'list whole building');
  ok(!rentOutUnit(S, u[0].id).ok, 'no new tenant while whole building listed');
  ok(!moveIntoUnit(S, u[1].id).ok, 'no move-in while whole building listed');
  ok(!listUnitForSale(S, u[2].id).ok, 'no unit sale on top of whole sale');
}
/* legacy Cairo block with no spec, and 1 flat + 1 shop, open to units */
{
  const { S, b } = cairo(null);
  delete b.spec; b.shops = 0; b.rooms = 8;
  migrateBuildingUnits(S);
  ok(b.units?.length >= 4, `old no-spec building opens to flats (${b.units?.length})`);
  const html = renderRealEstateTabHtml(S, {});
  ok(/unit-rent/.test(html) && /unit-move-in/.test(html) && /unit-sell/.test(html),
    'legacy building screen has per-flat rent/move/sell');
}
{
  const { S, b } = cairo({ typeId: 'mixed_use_building', floors: 2, flatsPerFloor: 1,
    bedrooms: 2, bathrooms: 1, shops: 1, shopFrontage: 5, shopDepth: 9 });
  b.shops = 1;
  migrateBuildingUnits(S);
  ok(b.units?.some(x => x.kind === 'shop') && b.units?.some(x => x.kind !== 'shop'),
    'one flat over one shop still splits into flat + shop');
}
/* one ordinary flat never splits */
{
  const { S, b } = cairo(null);
  delete b.spec; b.shops = 0; b.areaM2 = 110; b.rooms = 4; b.name = 'Flat in Nasr City';
  migrateBuildingUnits(S);
  ok(!b.units?.length, 'single flat stays a single flat');
}

/* parents: mother then father, same answer; ultra never refused */
function parentLife(cls) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1970, seed: 11, familyTier: cls });
  ensureExtendedState(S);
  S.year = 1996; S.month = 3; S.player.age = 26; S.age = 26; S.money.cash = 500;
  const father = S.people[S.relations.fatherId], mother = S.people[S.relations.motherId];
  father.alive = mother.alive = true;
  Object.assign(mother.rel, { affection: 5, trust: 5, resentment: 60 });
  Object.assign(father.rel, { affection: 95, trust: 95, resentment: 0 });
  return { S, father, mother };
}
{
  const { S, father, mother } = parentLife('middle');
  const a = askParentsHousehold(S, mother);
  const b = askParentsHousehold(S, father);
  ok(a.ok === b.ok && b.alreadyDecided, 'mother then father: same decision, not opposite');
  if (a.ok && a.amount < 700) ok(/part of|can spare/.test(a.msg), 'partial middle help names its limit: ' + a.msg);
  /* through the real ask scene: father second shows the same answer in the journal */
  const scene = openAskHelpScene(S, father.id, true);
  ok(/decide together/.test(scene.choices[0].label), 'ask button says parents decide together');
  const before = S.journal.length;
  scene.choices[0].effect(S);
  ok(S.journal.length > before && /already covered|already decided/.test(S.journal[0].text),
    'asking father second is answered on screen, not silence');
}
{
  const { S, father, mother } = parentLife('ultra_rich');
  Object.assign(mother.rel, { affection: 0, trust: 0, resentment: 100 });
  Object.assign(father.rel, { affection: 0, trust: 0, resentment: 100 });
  const a = askParentsHousehold(S, mother);
  ok(a.ok && a.amount > 0, 'ultra-rich: no refusal even cut off, trust pays: ' + a.msg);
  const b = askParentsHousehold(S, father);
  ok(b.ok && b.alreadyDecided, 'ultra father same answer');
  S.month += 1;
  if (S.familyFortune) S.familyFortune.fundLocal = 0;
  const c = askParentsHousehold(S, father);
  ok(c.ok && c.amount > 0, 'ultra fund empty still covered from estate: ' + c.msg);
  ok(familyTrustRecord(S).kind === 'fortune', 'ultra trust fund record exists');
}
/* wealth classes + middle trust pays at 18/21/25 through the monthly tick */
for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1978, seed: 5, familyTier: cls });
  ensureExtendedState(S);
  ok(wealthClassOf(S) === cls, `class ${cls} chosen and read back`);
}
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1978, seed: 5, familyTier: 'middle' });
  ensureExtendedState(S);
  for (const age of [16, 18, 21, 25]) {
    S.player.age = age; S.age = age; S.year = 1978 + age; S.month = 6;
    tickFamilyFortuneMonthly(S);
  }
  const tr = familyTrustRecord(S);
  ok(tr.kind === 'middle' && tr.payouts.length >= 1,
    `middle small trust pays out (${JSON.stringify(tr.payouts)})`);
}
/* Skip ahead: adult runs months and stops at a real choice; child label honest */
{
  const { S } = cairo();
  ok(renderBottomDockHtml(S, 'life', {}).includes('Skip ahead up to 12 months'), 'adult skip label');
  const r = fastForwardTurns(S, 12);
  ok(r.stepsRun >= 1, `skip moved ${r.stepsRun} month(s), stopped: ${r.stopTitle || r.stopReason}`);
  S.activeScene = { key: 'x', title: 'A real choice', choices: [{ label: 'Pay' }, { label: 'Refuse' }] };
  const blocked = fastForwardTurns(S, 12);
  ok(blocked.stepsRun === 0 && blocked.stopTitle === 'A real choice', 'real choice stops skip, named');
  const kid = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(kid); kid.year = 2000; kid.player.age = 10;
  ok(renderBottomDockHtml(kid, 'life', {}).includes('Skip ahead 1 year'), 'child skip label says 1 year');
}
console.log('batch10 exact flows: all assertions passed');
