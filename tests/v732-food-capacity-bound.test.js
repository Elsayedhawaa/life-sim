import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{capacityBoundFor,paidHoursFor,labourMinutesFor}from'../src/data/capacityBound.js';
import{unitPriceFor}from'../src/data/unitPrices.js';
/* v732 - THE CAPACITY BOUND EXISTS AS A CHAIN, AND THIS FAILS ON THE HEAD BEFORE THE FILE.
   Heads x paid hours x 60 / labour minutes is what the people can deliver; times the unit's price is what it is worth. The
   minutes are the trade's, not the counter's: the cafe row's two minutes is the service touch, and reading it here would claim
   three people can serve 15,210 orders a month. The labour share the chain reports is the test the model has to pass, and the
   wall tells the player whether the trade is capped by the hours or by the customers. */
for(const c of['usa','gbr','deu','egy']){
  const S=createNewLifeState({country:c,seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
  const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;companyAction(S,b,'niche',1);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
  for(const r of['barista','chef','waiter'])hireBusinessEmployee(S,b,r);companyAction(S,b,'open');
  const bound=capacityBoundFor(S,b);
  assert.ok(bound,c+' has a capacity bound');
  assert.equal(bound.heads,4,c+': three staff and the owner, who works the trade full time');
  const hours=paidHoursFor(c).hours;
  assert.equal(bound.paidHoursPerHead,hours,c+' reads its country paid hours');
  assert.equal(bound.labourMinutesPerUnit,9,c+' reads the trade minutes, not the counter touch');
  assert.equal(bound.unitsPerMonth,Math.floor(4*hours*60/9),c+' units are heads x hours x 60 / minutes');
  assert.equal(bound.revenueBound,bound.unitsPerMonth*bound.price,c+' the bound is those units at the unit price');
  assert.ok(bound.labourShare>0&&bound.labourShare<1,c+' labour share is a fraction of the bound: '+bound.labourShare.toFixed(3));
  assert.ok(bound.wallSentence&&/hours|demand/.test(bound.wallSentence),c+' the bound says which wall the trade hits');
  /* The counter touch is on the price row and is not what the bound reads. */
  const row=unitPriceFor('food',c);
  if(row){assert.equal(row.minutes,2,c+' cafe row carries the two-minute touch');assert.notEqual(row.minutes,bound.labourMinutesPerUnit,c+' and the bound does not read it');}
  console.log(c,'bound: heads',bound.heads,'hours',bound.paidHoursPerHead,'minutes',bound.labourMinutesPerUnit,'units',bound.unitsPerMonth,'price',bound.price,'revenue',bound.revenueBound,'labour share',bound.labourShare.toFixed(3));
}
/* A trade with no minutes figure gets no bound rather than an invented one. */
assert.equal(labourMinutesFor('logistics',null),null,'logistics has no labour-minutes row yet');
const S2=createNewLifeState({country:'usa',seed:5});ensureExtendedState(S2);S2.player.age=40;S2.year=2026;S2.month=1;S2.money.cash=1e9;
const l=createBusiness(S2,'enterprise_logistics','L',{mode:'full_time'}).biz;companyAction(S2,l,'niche',0);
assert.equal(capacityBoundFor(S2,l),null,'and a business in that trade reports no bound instead of one nobody stands behind');
console.log('ok v732 food capacity bound');
