import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
import{capacityBoundFor}from'../src/data/capacityBound.js';
/* v733 - THE CHAIN IS THE WALL, NOT A CEILING UNDER THE OLD CONSTANT.
   v732 built the chain and asserted it; the month still served the flat 3,300 orders the catalogue carried, so the chain changed
   nothing and read as tested. This runs a cafe whose people can deliver fewer orders than 3,300 - one barista and the owner -
   and asserts the month serves what the chain says rather than the constant. It also guards the silent-null failure: a bound
   that returns nothing for a trade it is supposed to cover is worse than no bound, because it reads as tested. */
for(const c of['usa','gbr','deu','egy']){
  const S=createNewLifeState({country:c,seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
  const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;companyAction(S,b,'niche',1);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
  hireBusinessEmployee(S,b,'barista');companyAction(S,b,'open');
  /* the guard: the bound must answer for a covered sector, at the business the month is run on */
  const bound=capacityBoundFor(S,b);
  assert.ok(bound,c+': the bound answers for food, rather than returning nothing and reading as tested');
  assert.ok(bound.unitsPerMonth>0,c+': the chain produces units');
  assert.ok(bound.unitsPerMonth<3300,c+': this cafe can deliver fewer orders than the old constant, or the assertion below proves nothing');
  let last;
  for(let m=0;m<14;m++){S.month=(m%12)+1;if(m===12)S.year++;companyAction(S,b,'order','full');settleHouseholdMonth(S);last=b.lastPL;}
  assert.ok(last.units<=bound.unitsPerMonth,c+': the month serves no more than the people can deliver ('+last.units+' vs '+bound.unitsPerMonth+')');
}
