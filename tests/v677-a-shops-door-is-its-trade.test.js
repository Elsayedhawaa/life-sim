// v677: a shop's door is its trade, not the census ward behind it.
// A shopfront that settles from its catalogue and was built before the demand anchor moves onto the trade's turnover per
// full-time head at the reference rota for its floor area, once, silently, with its own city's street term. The counter cap
// is untouched, and the month now carries which of the two limits bound it, in words the card can print before a hire.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listCommercialPremises, rentBusinessPremises } from '../src/systems/businessPremises.js';
import { migrateBusinesses, migrateShopDoorAnchor, doorLimitLine } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { shopLocationTerm } from '../src/data/propertyMarket.js';

function shopIn(country, city, year) {
  const S = createNewLifeState({ country, seed: 677 });
  ensureExtendedState(S);
  S.year = year; S.month = 4;
  S.money.cash = 50_000_000;
  const biz = { id: 'biz_door', name: 'Door Test Shop', country, figuresCurrency: country, city, staff: [], typeId: 'roastery_chain' };
  S.career.businesses = [biz];
  S.career.business = biz;
  const unit = listCommercialPremises(S, city, country, country, biz, null).find(u => u.unitId === 'comm_shop');
  assert.ok(unit, `${city}: the desk must offer a small shop`);
  const signed = rentBusinessPremises(S, biz, unit.unitId);
  assert.equal(signed.ok, true, signed.msg);
  biz.staff = [];
  biz.mode = 'part_time';
  return { S, biz };
}

/* v766 - a shop that exists in a save that has been opened: the load migrations have run once. The month no longer runs them
   (they were reaching the world through resolveBusiness inside consumeReinvestBoost, which is the read-writes-the-save fault the
   render fix removed), so a fixture that means "a shop in a loaded game" says so. */
function loaded(country, city, year) {
  const r = shopIn(country, city, year);
  migrateBusinesses(r.S);
  return r;
}

function roster(n) {
  const staff = [];
  for (let i = 0; i < n; i++) {
    const role = i === 0 ? 'chef' : (i % 2 ? 'waiter' : 'cashier');
    staff.push({ role, wageLocal: role === 'chef' ? 1520 : 760, skill: 55, name: `Person ${i + 1}` });
  }
  return staff;
}

function settleMonths(S, biz, months) {
  let pl = null;
  for (let i = 0; i < months; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    pl = computeBusinessMonthFull(S, biz, { varianceOff: true });
  }
  return pl;
}

// 1. THE LOAD PATH CONVERTS A SHOP THAT PREDATES THE ANCHOR, AND THE DOOR BECOMES THE TRADE.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  assert.equal(biz.doorAnchoredV677, undefined, 'a shop that predates the anchor does not carry the flag yet');
  biz.staff = roster(2);
  /* v766 - THE LOAD CONVERTS IT, SO THE TEST LOADS. This block used to reach the conversion through a read the month happened to
     make (consumeReinvestBoost -> resolveBusiness -> migrateBusinesses), which is the write the render fix removed: a month and a
     screen both normalised the save as a side effect of reading it. The conversion this block pins is a load-path conversion, so
     the fixture takes the load path. The assertions below are unchanged. */
  migrateBusinesses(S);
  const pl = settleMonths(S, biz, 3);
  assert.equal(biz.doorAnchoredV677, true, 'the load path puts it on the trade anchor');
  /* the door is no longer the ward: the ward's pavement brought about 1,400 units a month to this shop, and the anchored
     door brings more than the two people on the floor can hand over, so the month is the counter and far above the ward */
  assert.ok(pl.chain.unitsMonth > 4000, `the anchored door must sell several times the ward door (sold ${pl.chain.unitsMonth})`);
  assert.ok(['people', 'service'].includes(pl.chain.limit), 'and the month records which of the two stopped it');
  assert.equal(pl.doorLimit.limit, pl.chain.limit, 'the sentence and the month agree on the limit');
}

// 2. THE MIGRATION IS ONE FLAG, SILENT, AND A NO-OP THE SECOND TIME.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  const ledgerBefore = S.ledger.length;
  assert.equal(migrateShopDoorAnchor(S), 1, 'the first run converts the shop');
  assert.equal(S.ledger.length, ledgerBefore, 'and writes no journal line');
  assert.ok(!S.businessRepairPending, 'and raises no repair line');
  assert.equal(migrateShopDoorAnchor(S), 0, 'a second run converts nothing');
  migrateBusinesses(S);
  assert.equal(S.ledger.length, ledgerBefore, 'the load path writes no journal line for it either');
  assert.equal(biz.doorAnchoredV677, true, 'the shop stays converted');
  const snapshot = JSON.stringify(S.career.businesses);
  migrateBusinesses(S);
  assert.equal(JSON.stringify(S.career.businesses), snapshot, 'and a further load changes nothing at all');
}

// 3. WHO IS SKIPPED: a v656 launch, a home business, a venture with no footfall.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  const launched = { ...biz, id: 'biz_launch', demandAnchorV656: true, premises: { ...biz.premises } };
  delete launched.doorAnchoredV677;
  const home = { ...biz, id: 'biz_home', premises: { ...biz.premises, kind: 'home' } };
  delete home.doorAnchoredV677;
  const studio = { ...biz, id: 'biz_studio', typeId: 'software_studio', premises: { ...biz.premises } };
  delete studio.doorAnchoredV677;
  S.career.businesses = [launched, home, studio];
  const converted = migrateShopDoorAnchor(S);
  assert.equal(converted, 0, 'none of the three is converted');
  assert.equal(launched.doorAnchoredV677, undefined, 'a v656 launch keeps the national anchor it was priced on');
  assert.equal(home.doorAnchoredV677, undefined, 'a home business has no street to be anchored to');
  assert.equal(studio.doorAnchoredV677, undefined, 'a venture whose demand is not footfall is not anchored');
}

// 4. THE COUNTER IS STILL THE LIMIT WHEN THE STREET IS BUSY, AND THE MONTH SAYS SO IN WORDS.
{
  const { S, biz } = loaded('gbr', 'Manchester', 1998);
  biz.staff = roster(2);
  biz.repeatRate = 0.83;
  const pl = settleMonths(S, biz, 3);
  assert.equal(pl.chain.limit, 'service', 'two people on the floor bind the month when the street is busy, not the street');
  assert.equal(pl.doorLimit.limit, 'service', 'and the month records which limit bound it');
  assert.match(pl.doorLimit.sentence, /counter is the limit/, 'in a sentence the card can print');
  assert.equal(biz.lastPL.doorLimit.limit, 'service', 'the limit is in the state, on the month it settled');
}

// 5. THE STREET BECOMES THE LIMIT WHEN THE COUNTER CAN SERVE IT, AND SAYS SO.
{
  const { S, biz } = loaded('gbr', 'Edinburgh', 1998);
  biz.staff = roster(6);
  const pl = settleMonths(S, biz, 3);
  assert.equal(pl.chain.limit, 'people', 'six people on a small street serve everything that walks past');
  assert.equal(pl.doorLimit.limit, 'people');
  assert.match(pl.doorLimit.sentence, /street is the limit/, 'and the sentence tells him a hire would add wages and not customers');
  assert.match(pl.doorLimit.sentence, /add wages and not customers/);
}

// 6. THE STREET TERM IS THE CITY'S RENT AGAINST THE NATIONAL MEDIAN, AND IT SEPARATES THE TWO CITIES AS THEY GROW.
{
  const man = shopLocationTerm('Manchester', 'gbr');
  const edi = shopLocationTerm('Edinburgh', 'gbr');
  assert.ok(man && edi, 'both cities have a shop rent row');
  assert.ok(man.term > edi.term, 'Manchester rents above Edinburgh, so its street term is the larger');
  assert.match(man.basis, /not a trade measure/, 'the term says what it is not');
  assert.equal(shopLocationTerm('Cairo', 'egy'), null, 'a country with no reference reads no term rather than a borrowed one');

  /* v810 - SIX HEADS, NOT FOUR, AND THE REASON IS THE PART-TIME CUT. v806 stopped charging the 0.6 part-time cut once somebody is
     behind the counter, which raised this fixture's demand by 1/0.6. At four heads both cities now hit the counter cap before the
     door does, and that cap is a figure about the rota, not about the street: both shops booked 15,185 with limit "service". The
     assertion below is about the street term separating the two cities as they grow, so the fixture grows to six heads, where the
     door binds again and the term has something to separate (Manchester 16,457 against Edinburgh 15,257, limit people). The model
     is unchanged; the fixture was standing on a cut that no longer exists. */
  const rows = {};
  for (const city of ['Manchester', 'Edinburgh']) {
    const { S, biz } = loaded('gbr', city, 1998);
    biz.staff = roster(6);
    rows[city] = settleMonths(S, biz, 3);
  }
  assert.ok(rows.Manchester.revenue > rows.Edinburgh.revenue,
    `at six heads the two cities must not book the same month (Manchester ${rows.Manchester.revenue}, Edinburgh ${rows.Edinburgh.revenue})`);
  assert.ok(rows.Manchester.net > 0 && rows.Edinburgh.net > 0, 'and both cover their costs');
}

// 7. A MONTH THAT DID NOT RECORD A LIMIT SAYS SO RATHER THAN SAYING NOTHING (v486, which reverses the empty-string reading
//    this test used to pin): the sentence is never empty, and it never invents a limit either.
{
  assert.equal(doorLimitLine(null).limit, 'not recorded');
  assert.ok(doorLimitLine(null).sentence.length > 0, 'never empty');
  assert.match(doorLimitLine(null).sentence, /did not record/, 'and it says the month did not record one');
  assert.match(doorLimitLine({ limit: 'not recorded' }).sentence, /did not record/);
}

console.log("v677: a shop's door is its trade, not a census ward - all assertions passed");
