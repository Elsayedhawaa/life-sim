/* v756 - GERMANY IS SOURCED, AND FROM TWO ROUTES. Route one: HDE's sales-area series puts Germany's retail sales area at 124.8
   million square metres in 2025 and HDE's turnover series puts in-store retail at 591.4 billion euros the same year - 4,738.78
   euros a square metre a year. Route two: Action, whose largest market is Germany, publishes net sales per square metre at about
   5,540 in its own investor presentation. The two land within seventeen per cent of each other, which is the standard the American
   row met, so the conservative route is taken and the other is named beside it. */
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

test('the German row is sourced from HDE, with the second route named', () => {
  const row = itemsPerSqmPerDayFor('deu');
  assert.equal(row.kind, 'sourced', 'Germany is sourced now');
  assert.equal(row.sourced, true, 'and says so');
  assert.ok(/HDE/.test(row.basis), 'the row names the publisher');
  assert.ok(/Action/.test(row.basis), 'and the second route that checked it');
  assert.equal(Math.round(row.rate * 100) / 100, 17.31, '4,738.78 euros a square metre a year through the catalogue\'s 75-cent item');
});

test('Germany sells what its floor carries', () => {
  assert.equal(shopItemsPerMonth(250, 'deu'), 129830, 'a 250 square metre German shop sells 129,830 items a month');
});

test('and a German player gets the converged shop', () => {
  const s = createNewLifeState({ country: 'deu', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 1);
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  assert.equal(b.enterprise.shopConvergedV749, true, 'the gate is open for Germany');
  assert.equal(b.premises.areaM2, 250, 'on a household-goods floor');
  assert.equal(b.lastPL.units, shopItemsPerMonth(250, 'deu'), 'selling what the floor carries');
  assert.ok(b.lastPL.profit > 0, 'and making money: ' + Math.round(b.lastPL.profit));
});
