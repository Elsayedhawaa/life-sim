/* v755 - BRITAIN IS MODELLED, AND THE WORD IS THE POINT. One publisher, two trades: B&M's Annual Report 2025 gives 5.6bn of Group
   revenue against about 21,500 thousand square feet of average selling space (261 pounds a square foot a year) and gives its Heron
   arm at 546m across stores averaging 3,000 square feet (607). The small-format figure is frozen food at our shop's size; the group
   figure is household goods at four times it. The row takes the conservative end and is labelled MODELLED, never SOURCED, so it
   can never be mistaken for a measured rate - and a British player gets the converged shop on a number that says out loud what it is. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {itemsPerSqmPerDayFor,shopItemsPerMonth}=await import('../src/data/shopVolume.js');
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');

test('the British row is the conservative end of one publisher\'s range', () => {
  const row = itemsPerSqmPerDayFor('gbr');
  assert.equal(row.kind, 'estimated', 'an estimate, not sourced');
  assert.equal(row.sourced, false, 'and it does not claim to be measured');
  assert.ok(/261 to 607/.test(row.basis), 'the bracket is in the row, not only in a commit message');
  assert.ok(/B&M/.test(row.basis), 'with the publisher named');
  assert.equal(Math.round(row.rate * 100) / 100, 12.03, '261 pounds a square foot a year through the catalogue\'s 64-penny item');
});

test('a modelled rate is not a sourced one, and the two words never merge', () => {
  assert.notEqual(itemsPerSqmPerDayFor('gbr').kind, itemsPerSqmPerDayFor('usa').kind, 'Britain and America are not the same kind of row');
  assert.equal(itemsPerSqmPerDayFor('deu').kind, 'sourced', 'and Germany is sourced, a third kind of row');
});

/* v763 - BRITAIN CONVERGES ON ITS OWN FLAG, NOT ON THE GENERAL RULE. v762 closed Britain on the rule that an estimate cannot decide
   whether a country's shop exists; measured, the month Britain kept was worse - a loss of 14,691 a month at the smallest floor. So the
   gate requires a sourced row for every country that has not been measured, and Britain carries converge: true on its own row, MODELLED,
   with the 261 to 607 bracket written beside it. This file asserts both halves: the row says what it is, and a British player gets the
   converged shop on a number that says out loud what it is. */
test('a British player gets the converged shop, on a modelled number that says so', () => {
  const s = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 0);
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  assert.equal(b.enterprise.shopConvergedV749, true, 'the flag on its own row opens the gate for Britain');
  assert.equal(itemsPerSqmPerDayFor('gbr').kind, 'estimated', 'and the row still says it is an estimate, never a sourced rate');
  assert.equal(b.lastPL.units, shopItemsPerMonth(b.premises.areaM2, 'gbr'), 'selling what its floor carries');
  assert.ok(b.lastPL.profit > 0, 'and making money on the modelled rate: ' + Math.round(b.lastPL.profit));
});
