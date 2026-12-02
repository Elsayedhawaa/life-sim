import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull as computeBusinessMonth } from '../src/systems/businessMonthly.js';
import { setBusinessDistrict, setBusinessHomePremises, rentBusinessPremises, renderBusinessPremisesSection, districtsForCity } from '../src/systems/businessPremises.js';
import { shopDemand } from '../src/systems/shopDemand.js';

function setup(typeId) {
  const s = createNewLifeState({ country: 'egy', seed: 515 }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  const r = createBusiness(s, typeId, 'Test ' + typeId, {});
  const biz = s.career.businesses.find(b => b.typeId === typeId) || r.business || r;
  return { s, biz };
}
const month = (s, biz) => { s.month = 4; biz.rngLock = 1; return computeBusinessMonth(s, biz); };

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
assert(setBusinessDistrict(s, biz, 'Smouha').ok);
assert.equal(biz.premises.district, 'Smouha');
const placed = month(s, biz);
assert(placed.districtCeiling && placed.districtCeiling.district === 'Smouha', 'ceiling record present');
assert(placed.revenue > 0, 'never zero');
assert(placed.revenue <= placed.districtCeiling.ceiling * 1.02 + 1000 || !placed.districtCeiling.limited);
console.log('CAFE chain', plain.revenue, 'placed', placed.revenue, JSON.stringify(placed.districtCeiling));
// a small district holds the shop to its ceiling, through the whole monthly pipeline
assert(setBusinessDistrict(s, biz, 'Borg El Arab').ok);
let held = 0;
for (let i = 0; i < 6; i++) { s.month = 5 + (i % 6); delete biz.receivables; const r = computeBusinessMonth(s, biz); assert(r.districtCeiling && r.revenue > 0); assert(r.revenue <= r.districtCeiling.ceiling, 'never past the ceiling: ' + r.revenue + ' vs ' + r.districtCeiling.ceiling); if (r.districtCeiling.limited) held++; }
assert(held > 0, 'Borg El Arab held the shop at least once');
assert(setBusinessDistrict(s, biz, 'Smouha').ok);
// small district holds the shop down more than a big one
const small = shopDemand({ typeId: 'cafe', district: 'Borg El Arab', year: 2026 });
const big = shopDemand({ typeId: 'cafe', district: 'Ameriya', year: 2026 });
assert(small.ceilingMonthly < big.ceilingMonthly);
// the renting keeps the district
assert(rentBusinessPremises(s, biz, 'comm_office').ok);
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
    const pl = month(x.s, x.biz);
    assert(!pl.districtCeiling && pl.revenue > 0);
    assert(/no district figure/.test(renderBusinessPremisesSection(x.s, x.biz)));
  }
}
console.log('v515 shop demand ok');
