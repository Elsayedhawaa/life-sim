import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
/* v734 - CAPACITY BOUNDS WHAT CAN BE MADE, DEMAND BOUNDS WHAT IS ORDERED.
   Egypt's cafe can make 5,546 orders a month and its door takes about 3,250. "Order full" bought the made figure, so the player
   paid for a month of stock they could never move, and the trade read worse than the same cafe did under the flat constant. The
   shelf is now sized to the lesser of the two, and this fails on the tree before the change because the shelf then held 5,546. */
for(const c of['egy']){
  const S=createNewLifeState({country:c,seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
  const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;companyAction(S,b,'niche',1);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
  for(const r of['barista','chef','waiter'])hireBusinessEmployee(S,b,r);companyAction(S,b,'open');
  for(let m=0;m<14;m++){S.month=(m%12)+1;if(m===12)S.year++;companyAction(S,b,'order','full');settleHouseholdMonth(S);}
  /* the door figure is the month's own demand; on the tree before this change the field does not exist, so the units the
   month actually sold stand in for it and the assertion below still fails on the real shelf. */
  const door=Number(b.enterprise.demandLastMonth)||Number(b.lastPL&&b.lastPL.units)||0,made=Number(b.enterprise.capacity)||0;
  assert.ok(door>0,c+': the door figure is recorded, so an order can be sized on it');
  assert.ok(made>door,c+': this trade can make more than its door takes, or the assertion below proves nothing');
  const r=companyAction(S,b,'order','full');
  const shelf=Number(b.enterprise.stock)||0;
  assert.ok(r.ok!==false||shelf<=door,c+': order full is refused or it sizes the shelf to the door');
  assert.ok(shelf<=door*1.02,c+': the shelf is stocked to what the door took ('+Math.round(shelf)+' vs '+door+'), not to what the people could make ('+made+')');
}
