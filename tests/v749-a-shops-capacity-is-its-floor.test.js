/* v749 - A SHOP'S CAPACITY IS ITS FLOOR. The retail month used a per-country number chosen for it (1,196 items) and a per-country
   scale that moved price and volume together. Now the lease decides: a 45 square metre shop carries this country's rate of items a
   month, the stock order buys to that figure, and the month sells it. Until there is a lease there is nothing to know, and the shop
   does not guess. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');
const {shopItemsPerMonth,itemsPerSqmPerDayFor,SHOP_DAYS_PER_MONTH}=await import('../src/data/shopVolume.js');
const {shopItemPriceLocal}=await import('../src/data/shopPricing.js');

function matured(country) {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  /* v764 - THE HOUSEHOLD BRIEF IS THE ONE WHOSE CAPACITY IS ITS FLOOR. v757 keeps Specialist gifts and Electronics (briefs 1 and 2) on the
     month they had, in their own family's first unit, so their capacity is deliberately not the household floor's figure. The shop this
     test describes is the household-goods shop, brief 0. */
  companyAction(s, b, 'niche', 0);
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  return b;
}

for (const c of ['usa', 'gbr', 'deu', 'egy']) {
  test(c + ': the month sells what the floor carries, at the catalogue price', () => {
    const b = matured(c), pl = b.lastPL;
    const area = b.premises.areaM2, want = shopItemsPerMonth(area, c);
    assert.ok(want > 0, c + ': the floor has a volume');
    assert.equal(pl.capacity, want, c + ': capacity is the floor\'s, not a number chosen for the trade');
    assert.equal(b.enterprise.capacity, want, c + ': and the shop carries that figure for its stock order and its screen');
    assert.equal(pl.units, want, c + ': it sells what the floor carries at maturity');
    assert.ok(Math.abs(pl.revenue - want * shopItemPriceLocal(c, 2026).price) < 1, c + ': takings are those items at the catalogue price');
  });
}

test('a shop with no lease has no capacity to guess at', () => {
  const s = createNewLifeState({ country: 'usa', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 1);
  assert.equal(shopItemsPerMonth(0, 'usa'), null, 'no floor, no items to claim');
  /* v764 - 10,305 WAS THE EGYPTIAN ANCHOR'S FIGURE, NOT AMERICA'S. v753 sourced the American rate (300 dollars a square foot a year at the
     catalogue's 82-cent item, 10.94 items a square metre a day), so the figure is derived from America's own row instead of pinned to a
     number that belonged to another country's. */
  const usaRate = itemsPerSqmPerDayFor('usa').rate;
  assert.equal(shopItemsPerMonth(45, 'usa'), Math.round(45 * usaRate * SHOP_DAYS_PER_MONTH), 'and a 45 square metre shop carries the rate the volume function gives it');
});
