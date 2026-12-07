import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull as computeBusinessMonth } from '../src/systems/businessMonthly.js';
import { setBusinessDistrict, setBusinessHomePremises, rentBusinessPremises, renderBusinessPremisesSection, districtsForCity } from '../src/systems/businessPremises.js';
import { shopDemand, applyShopCeiling } from '../src/systems/shopDemand.js';
import { shelfOrder, catalogItemIds } from '../src/systems/businessCatalog.js';

function setup(typeId) {
  const s = createNewLifeState({ country: 'egy', seed: 515 }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  const r = createBusiness(s, typeId, 'Test ' + typeId, { unitId: 'comm_shop', unitLabel: 'Small shop' });
  /* v562: a shop opens in a unit now and pays rent from its first month, so the fixture gives it the working capital a
     player would before measuring six months of trade. Nothing about the ceiling changes; the shop simply survives long
     enough for the ceiling to be the thing that limits it. */
  const shop = s.career.businesses.find(b => b.typeId === typeId);
  if (shop) shop.retainedCash = 2000000;
  const biz = s.career.businesses.find(b => b.typeId === typeId) || r.business || r;
  return { s, biz };
}
/* v574 - THE SHOP IS STOCKED THE WAY A PLAYER STOCKS IT. The fixture opened a cafe with nothing on the shelf, so the
   month - which sells only what is on the shelf - had nothing to sell and the shop starved to death on a fixture defect
   rather than on a defect in the ceiling this test guards. Every assertion below is unchanged: the shop is simply given
   stock through the same shelfOrder a player uses on the Products tab, six weeks of cover at its own rate, before each
   month it trades. */
const stockUp = () => { for (const id of catalogItemIds(biz.typeId)) shelfOrder(s, biz, id, 45); };
const month = (s, biz, m = 4) => { s.month = m; biz.rngLock = 1; stockUp(); return computeBusinessMonth(s, biz); };

const { s, biz } = setup('cafe');
assert(biz && biz.typeId === 'cafe', 'cafe built');
const rent = rentBusinessPremises(s, biz, 'comm_shop');
assert(rent.ok, 'rent: ' + rent.msg);
assert.deepEqual(districtsForCity('Alexandria').includes('Smouha'), true);
assert.equal(biz.premises.district || null, null);
const plain = month(s, biz);
assert(!plain.districtCeiling, 'no district: old chain, no ceiling record');
const t = shopDemand({ typeId: 'cafe', district: 'Smouha', year: 2026 });
assert(t.ok && t.ceilingMonthly > 0 && t.poolMonthly > t.ceilingMonthly);
const refusedPlace = setBusinessDistrict(s, biz, 'Maadi');
assert(!refusedPlace.ok, 'a Cairo district is refused for an Alexandria shop');
/* v764 (parent ruling, 6 Dec 2026): A FIRST PLACEMENT IS NOT A MOVE. The shop has no street on record, so placing it sets
   the street and reprices the rent from next month, charges no fit-out and loses no month of trade, once per shop, and it
   does not ask for a confirmation it does not need. v532's preview belongs to a real move, asserted on one below. */
const cashBefore = Number(s.money.cash) || 0;
const moveIdxBefore = Number(biz.premises.moveMonthIdx) || 0;
const placeAsk = setBusinessDistrict(s, biz, 'Smouha');
assert(placeAsk.ok, 'the first placement goes through: ' + placeAsk.msg);
assert.equal(placeAsk.needsMoveConfirm, undefined, 'a first placement does not ask for confirmation');
assert.equal(biz.premises.district, 'Smouha');
assert.equal(Number(s.money.cash) || 0, cashBefore, 'a first placement charges no fit-out');
assert.equal(Number(biz.premises.moveMonthIdx) || 0, moveIdxBefore, 'a first placement marks no new fitted-out month');
/* v557: a move costs a fit-out and one month trades nothing; v572: that month is the month AFTER the move, so the month he
   taps in still trades. A first placement loses no month: the month after it trades. */
assert(Math.round(month(s, biz, 5).revenue) > 0, 'the month after a first placement still trades');
/* v532: a REAL MOVE, off a street he already chose, is previewed and confirmed, and carries the fit-out and the lost month. */
const dAsk = setBusinessDistrict(s, biz, 'Borg El Arab');
assert.equal(dAsk.needsMoveConfirm, true, 'a move off a street he already chose is confirmed');
assert(setBusinessDistrict(s, biz, 'Borg El Arab', { confirmedMove: true }).ok);
assert.equal(biz.premises.district, 'Borg El Arab');
/* v844 - A FIT-OUT IS DAYS, NOT A WIPED MONTH. Parent ruling, 7 Dec 2026: a move shuts the shop for ten days on the same
   street and twenty on a different one, and the lost trade is the share of the month those days represent. This assertion used
   to require a zero month, which is the rule the ruling replaced. The expectation is derived from the rule and the day count
   the premises record carries, not pinned to a figure. */
const fitMonth = month(s, biz, 6);
assert.equal(Number(fitMonth.fitOutDays), 20, 'a move to a different street shuts the shop for twenty days');
const openShare = 1 - (20 / 30.4);
assert(Math.round(fitMonth.revenue) > 0, 'the fitted-out month trades the days it is open');
assert(Math.abs(fitMonth.revenue - Math.round(fitMonth.revenueBeforeMove * openShare)) <= 2,
  'the lost trade is exactly the shut days share: ' + fitMonth.revenue + ' against ' + Math.round(fitMonth.revenueBeforeMove * openShare));
const placed = month(s, biz, 7);
assert(placed.districtCeiling && placed.districtCeiling.district === 'Borg El Arab', 'ceiling record present');
assert(placed.revenue > 0, 'never zero');
assert(placed.revenue <= placed.districtCeiling.ceiling * 1.02 + 1000 || !placed.districtCeiling.limited);
console.log('CAFE chain', plain.revenue, 'placed', placed.revenue, JSON.stringify(placed.districtCeiling));
// a small district holds the shop to its ceiling, through the whole monthly pipeline
/* v764: pressing Place it on the street the shop already stands on changes nothing and charges nothing - it is not a move. */
const sameStreet = setBusinessDistrict(s, biz, 'Borg El Arab', { confirmedMove: true });
assert(sameStreet.ok, 'the street it already stands on is accepted without a charge: ' + sameStreet.msg);
assert.equal(biz.premises.district, 'Borg El Arab');
/* v572: the fitted-out month is the month after the move, so it is the only month here that trades nothing */
const fitOut = Number(biz.premises.moveMonthIdx);
for (let i = 0; i < 6; i++) { s.month = 5 + (i % 6); if (s.year * 12 + s.month === fitOut) continue; delete biz.receivables; biz.retainedCash = 2000000; biz.capitalInvested = Math.max(Number(biz.capitalInvested) || 0, 2000000); stockUp(); const r = computeBusinessMonth(s, biz); assert(r.districtCeiling && r.revenue > 0); assert(r.revenue <= r.districtCeiling.ceiling, 'never past the ceiling: ' + r.revenue + ' vs ' + r.districtCeiling.ceiling); }
/* v554: a district ceiling caps what a district can spend; it is not a quota a shop must reach.
   Measured on this head: a cafe in Borg El Arab settles 14,276 / 14,065 / 13,929 / 13,797 / 13,619 / 13,490
   a month against a 90,916 ceiling, so no month is limited, and that is the corrected behaviour: the
   district no longer strangles a shop trading below what its population can afford. The old assertion
   demanded the ceiling bite a shop trading at a sixth of it, which is the defect the chain removes.
   The cap is asserted where it belongs: at the ceiling and above it. */
const borg = shopDemand({ typeId: 'cafe', district: 'Borg El Arab', year: 2026 });
const capped = applyShopCeiling(s, biz, Math.round(borg.ceilingMonthly * 3), 2026);
assert.equal(capped.limited, true, 'a shop demanding three times the district ceiling is capped');
assert(Math.abs(capped.raw - capped.ceilingMonthly) < 1e-6, 'the cap holds the shop at the ceiling: ' + capped.raw + ' vs ' + capped.ceilingMonthly);
assert.equal(capped.chainMonthly, Math.round(borg.ceilingMonthly * 3), 'the uncapped demand is what the shop asked for');
const under = applyShopCeiling(s, biz, Math.round(borg.ceilingMonthly * 0.16), 2026);
assert.equal(under.limited, false, 'a shop trading at a sixth of the ceiling is not held');
assert.equal(under.raw, Math.round(borg.ceilingMonthly * 0.16), 'and keeps every pound it earns');
assert(setBusinessDistrict(s, biz, 'Smouha', { confirmedMove: true }).ok);
// small district holds the shop down more than a big one
const small = shopDemand({ typeId: 'cafe', district: 'Borg El Arab', year: 2026 });
const big = shopDemand({ typeId: 'cafe', district: 'Ameriya', year: 2026 });
assert(small.ceilingMonthly < big.ceilingMonthly);
// the renting keeps the district
/* v532: a shop that has traded is moved only through the confirm panel, so the test confirms it the way the screen does */
const firstAsk = rentBusinessPremises(s, biz, 'unit_shop_medium');
assert.equal(firstAsk.ok, false, 'a traded shop is not moved on one tap');
assert.equal(firstAsk.needsMoveConfirm, true);
assert(firstAsk.preview && firstAsk.preview.ok, 'the panel has numbers to show');
assert(rentBusinessPremises(s, biz, 'unit_shop_medium', { confirmedMove: true }).ok);
assert.equal(biz.premises.district, 'Smouha');
// the face
const html = renderBusinessPremisesSection(s, biz);
assert(/Smouha/.test(html) && /How the district figure works/.test(html));
assert(!/modelled/i.test(html), 'no developer word in player text');
// bakery and mobile shop are refused by name and stay on the chain
for (const id of ['bakery', 'mobile_shop']) {
  const r = shopDemand({ typeId: id, district: 'Smouha', year: 2026 });
  assert(!r.ok && r.kind === 'refused' && r.refusal.length > 40);
  const x = setup(id);
  if (x.biz && x.biz.typeId === id) {
    rentBusinessPremises(x.s, x.biz, 'comm_shop');
    /* v572: signing the first lease is a fit-out too, so the shop trades from the month after it */
    const pl = month(x.s, x.biz, 5);
    assert(!pl.districtCeiling && pl.revenue > 0);
    assert(/no district figure/.test(renderBusinessPremisesSection(x.s, x.biz)));
  }
}
// two and three cafes of his in one district share the room
{
  const a = setup('cafe'); rentBusinessPremises(a.s, a.biz, 'comm_shop'); setBusinessDistrict(a.s, a.biz, 'Borg El Arab');
  const r1 = month(a.s, a.biz).districtCeiling;
  createBusiness(a.s, 'cafe', 'Second', { allowDuplicate: true }); const b2 = a.s.career.businesses.filter(b => b.typeId === 'cafe').slice(-1)[0];
  rentBusinessPremises(a.s, b2, 'comm_shop'); setBusinessDistrict(a.s, b2, 'Borg El Arab');
  createBusiness(a.s, 'cafe', 'Third', { allowDuplicate: true }); const b3 = a.s.career.businesses.filter(b => b.typeId === 'cafe').slice(-1)[0];
  rentBusinessPremises(a.s, b3, 'comm_shop'); setBusinessDistrict(a.s, b3, 'Borg El Arab');
  a.s.month = 6; delete a.biz.receivables; delete b2.receivables; delete b3.receivables;
  const c1 = computeBusinessMonth(a.s, a.biz), c2 = computeBusinessMonth(a.s, b2), c3 = computeBusinessMonth(a.s, b3);
  assert.equal(c1.districtCeiling.shops, 3);
  assert(Math.abs(c1.districtCeiling.ceiling * 3 - r1.ceiling) <= 3, 'a third each');
  const total = c1.revenue + c2.revenue + c3.revenue;
  assert(total <= r1.ceiling + 3, 'together never past the one district ceiling: ' + total + ' vs ' + r1.ceiling);
  assert(c1.revenue < r1.ceiling, 'the first cafe earns less once there are three');
  // a cafe in another district is not shared with
  const o = setup('cafe'); rentBusinessPremises(o.s, o.biz, 'comm_shop'); setBusinessDistrict(o.s, o.biz, 'Smouha');
  assert.equal(month(o.s, o.biz).districtCeiling.shops, 1);
}
console.log('v515 shop demand ok');
