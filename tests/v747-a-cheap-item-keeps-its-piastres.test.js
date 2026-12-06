/* v747 - A CHEAP ITEM KEEPS ITS PIASTRES. The month's own price writer clamped every row that carries its own figure to a whole
   unit of currency (`Math.max(1, t.price)`), which is invisible on a 45 pound item and fatal on a 0.82 dollar one: the shop would
   sell at a dollar and lose eighteen cents on every sale. A row's own figure is the price; the guard against a zero price is one
   piastre, not one unit. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');

function shop(country, price, cost) {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 1);
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  b.enterprise.price = price; b.enterprise.unitCost = cost;
  b.enterprise.priceUnitPriceRow = { unit: 'item', price, basis: 'test', date: '2026-01-01', source: 'test' };
  companyAction(s, b, 'open');
  companyAction(s, b, 'order', 'full');
  settleHouseholdMonth(s);
  return b.lastPL;
}

test('an 0.82 dollar item sells at 0.82 dollars, not at a dollar', () => {
  const pl = shop('usa', 0.82, 0.53);
  assert.equal(pl.price, 0.82, 'the row\'s own figure is the price, to the cent');
  assert.ok(Math.abs(pl.revenue - pl.units * 0.82) < 1e-6, 'and the month banks units times that price');
});

test('and a 45.51 pound item is unchanged by the rule', () => {
  const pl = shop('egy', 45.51, 29.64);
  assert.equal(pl.price, 45.51, 'a price above one unit was never clipped and still is not');
});

test('a price of nothing is still refused', () => {
  const pl = shop('usa', 0, 0.53);
  assert.ok(pl.price >= 0.01, 'the guard against a zero price survives: it is one piastre, not one unit');
});
