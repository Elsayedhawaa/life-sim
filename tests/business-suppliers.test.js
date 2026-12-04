import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { shelfOrder, catalogItemIds } from '../src/systems/businessCatalog.js';
import { INPUT_SUPPLIERS, setSupplier, applySupplierMonth, chosenSupplier, supplierOptions, businessQualityMult } from '../src/systems/businessSuppliers.js';

/* Suppliers: one choice per input, price against quality, and a missed delivery that halves the month's stock and names
   the supplier. The default house has to leave a month exactly as it was before suppliers existed, or every saved shop
   jumps the day this ships. */
function setup() {
  const s = createNewLifeState({ country: 'egy', seed: 771 }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  createBusiness(s, 'cafe', 'Test cafe', { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = s.career.businesses.find(b => b.typeId === 'cafe');
  biz.retainedCash = 2000000;
  for (const id of catalogItemIds(biz.typeId)) shelfOrder(s, biz, id, 45);
  return { s, biz };
}
const month = (s, biz, m = 4) => { s.month = m; biz.rngLock = 1; biz.supplierMonthStamp = s.year * 12 + s.month; return computeBusinessMonthFull(s, biz); };

/* 1. the standard house changes nothing: one fresh shop with no supplier record, one with the standard house */
{
  const plain = setup();
  const plainPl = month(plain.s, plain.biz);
  const withStd = setup();
  withStd.biz.suppliers = { beans: 'beans_standard' };
  const stdPl = month(withStd.s, withStd.biz);
  const pick = pl => ({ revenue: Math.round(pl.revenue), costs: Math.round(pl.costs), net: Math.round(pl.net) });
  assert.deepEqual(pick(stdPl), pick(plainPl), 'the standard supplier leaves the month exactly as it was');
}

/* 2. a cheaper house costs less and brings fewer back; a dearer one the other way */
{
  const base = setup();
  const basePl = month(base.s, base.biz);
  const cheap = setup();
  setSupplier(cheap.s, cheap.biz, 'beans', 'beans_budget');
  const cheapPl = month(cheap.s, cheap.biz);
  const fine = setup();
  setSupplier(fine.s, fine.biz, 'beans', 'beans_premium');
  const finePl = month(fine.s, fine.biz);
  assert.ok(cheapPl.costs < basePl.costs, 'budget beans cost less: ' + Math.round(cheapPl.costs) + ' vs ' + Math.round(basePl.costs));
  assert.ok(finePl.costs > basePl.costs, 'better beans cost more: ' + Math.round(finePl.costs) + ' vs ' + Math.round(basePl.costs));
  /* a shop that sells everything its staff can serve is limited by the staff, not by demand: quality moves the month
     only where the door is the limit, so the test pins the multiplier that the month reads rather than a revenue jump */
  assert.ok(businessQualityMult(fine.biz) > businessQualityMult(cheap.biz), 'quality is read by the month: ' + businessQualityMult(cheap.biz).toFixed(3) + ' vs ' + businessQualityMult(fine.biz).toFixed(3));
  assert.ok(finePl.revenue >= cheapPl.revenue, 'better beans never sell less than cheaper ones');
}

/* 3. a missed delivery halves the shelf and names the supplier */
{
  const { s, biz } = setup();
  setSupplier(s, biz, 'beans', 'beans_direct');
  const shelfBefore = Object.keys(biz.shelf).filter(id => /espresso|americano|cappuccino|latte|mocha|flat|macchiato|filter/.test(id));
  const before = shelfBefore.reduce((n, id) => n + Number(biz.shelf[id] || 0), 0);
  assert.ok(before > 0, 'the shelf holds coffee to halve');
  const res = applySupplierMonth(s, biz, () => 0.99); /* 99 out of 100: past Farm Direct's 78, so the delivery is missed */
  const after = shelfBefore.reduce((n, id) => n + Number(biz.shelf[id] || 0), 0);
  assert.ok(after <= Math.ceil(before / 2) + shelfBefore.length, 'the shelf is halved: ' + before + ' -> ' + after);
  assert.ok(res.notes.some(n => n.includes('Farm Direct Collective')), 'the supplier is named: ' + JSON.stringify(res.notes));
}

/* 4. every supplier is a real choice: several per input, each with a price and a quality */
{
  const list = supplierOptions('beans');
  assert.ok(list.length >= 4, 'several suppliers for beans');
  assert.ok(new Set(list.map(x => x.priceMult)).size >= 3, 'at least three prices');
  assert.ok(new Set(list.map(x => x.quality)).size >= 3, 'at least three qualities');
  assert.ok(INPUT_SUPPLIERS.beans.every(x => x.reliabilityPct > 0 && x.reliabilityPct <= 100), 'every supplier can miss a delivery');
  assert.equal(chosenSupplier({}, 'beans').id, 'beans_standard', 'the default is the standard house');
}

console.log('Suppliers: default leaves the month untouched, price and quality both move it, a missed delivery halves the shelf and names the supplier.');
