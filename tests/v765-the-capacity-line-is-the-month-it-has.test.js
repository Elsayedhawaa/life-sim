/* v765 - THE CAPACITY LINE IS THE MONTH THE SHOP HAS. Specialist gifts and Electronics keep the month they had while their own
   catalogues are pending, and the shelf is ordered to that month's figure. The card was still multiplying that figure by the
   staffing, space and gear factors, so it read 1,278 against a month that can never sell more than 1,196. The month is unchanged;
   what changed is that the reported capacity no longer promises stock the shop cannot buy. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction,nicheCapacity}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');

function matured(niche) {
  const s=createNewLifeState({country:'egy',seed:5}); ensureExtendedState(s);
  s.player.age=40; s.year=2026; s.month=1; s.money.cash=1e9; s.city='Cairo';
  const b=createBusiness(s,'enterprise_retail','C',{mode:'full_time'}).biz;
  companyAction(s,b,'niche',niche);
  b.enterprise.progress=100; b.enterprise.stage='ready'; b.enterprise.office=1;
  for(const r of ['sales','cashier','packager']) hireBusinessEmployee(s,b,r);
  companyAction(s,b,'open');
  for(let m=0;m<13;m++){ s.month=(m%12)+1; companyAction(s,b,'order','full'); settleHouseholdMonth(s); }
  return b;
}

for (const niche of [1,2]) {
  test('brief '+niche+': the capacity line is the figure the month can reach, not a factored one', () => {
    const b=matured(niche), pl=b.lastPL;
    assert.equal(b.enterprise.shopCataloguePendingV757, true, 'this brief is one of the two on the month it had');
    assert.equal(pl.capacity, b.enterprise.capacity, 'the card and the shop carry one capacity figure');
    assert.equal(pl.capacity, pl.units, 'and it is the figure the month sells at maturity, not a number above it');
    assert.ok(pl.capacity > 0, 'the brief still has a month: ' + pl.capacity);
    assert.ok(pl.capacity <= nicheCapacity({capacity:1000, choices:{0:[0,0,0,1],1:[0,0,0,1],2:[0,0,0,1]}}, {niche}) * 2, 'and it is not an arbitrary figure');
  });
}
test('the household brief is untouched by the cap', () => {
  const b=matured(0), pl=b.lastPL;
  assert.equal(b.enterprise.shopCataloguePendingV757, undefined, 'the household brief is not one of the two');
  assert.equal(pl.capacity, pl.units, 'and its capacity is still its floor');
  assert.ok(pl.capacity > 10000, 'a 250 square metre floor, not a 45 square metre one: ' + pl.capacity);
});
