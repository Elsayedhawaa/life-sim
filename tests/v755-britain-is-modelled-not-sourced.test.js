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
  assert.equal(row.kind, 'modelled', 'MODELLED, not sourced');
  assert.equal(row.sourced, false, 'and it does not claim to be measured');
  assert.ok(/261 to 607/.test(row.basis), 'the bracket is in the row, not only in a commit message');
  assert.ok(/B&M/.test(row.basis), 'with the publisher named');
  assert.equal(Math.round(row.rate * 100) / 100, 12.03, '261 pounds a square foot a year through the catalogue\'s 64-penny item');
});

test('a modelled rate is not a sourced one, and the two words never merge', () => {
  assert.notEqual(itemsPerSqmPerDayFor('gbr').kind, itemsPerSqmPerDayFor('usa').kind, 'Britain and America are not the same kind of row');
  assert.equal(itemsPerSqmPerDayFor('deu').kind, 'sourced', 'and Germany is sourced, a third kind of row');
});

/* v762 - BRITAIN IS OFF THE CONVERGENCE, AND THE ROW STAYS. Parent ruling, 6 December 2026: with the labour row wired, the modelled
   volume rate left a British shop earning 743 a month against a 133,593 opening cost. A figure that decides whether a country's shop
   exists has to be sourced at the right size, so Britain keeps the month it had until a size-matched source exists. The subject of
   this file is unchanged - the British row is MODELLED, never SOURCED, and its bracket is written beside it - but the gate now
   requires a sourced row, so a British player does NOT get the converged shop on an estimate. */
test('a British player does not get the converged shop on a modelled number', () => {
  const s = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 0);
  assert.ok(!b.enterprise.shopConvergedV749, 'the gate requires a sourced row, and Britain\'s is modelled');
  assert.ok(b.enterprise.shopCataloguePendingV757 === undefined || b.enterprise.shopCataloguePendingV757 === true, 'so the shop keeps the month it had');
  assert.equal(itemsPerSqmPerDayFor('gbr').kind, 'modelled', 'and the row stays in the file, labelled, for the day its source arrives');
});
