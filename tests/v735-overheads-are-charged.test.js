import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
/* v735 - THE NON-WAGE LINES ARE CHARGED, AND THEY CARRY THEIR OWN NAME IN THE COST LINE.
   businessOverheads has carried country rates and a sourced basis since v560, and the month computed its lines, printed them on
   the card and charged them to nobody - for every sector, construction included. A figure on a screen that nothing pays for is
   worse than a missing figure. This fails on the tree before the change because the total did not exist and the cost line did
   not carry it. */
const ROLES={food:['barista','chef','waiter'],retail:['sales','cashier','packager'],manufacturing:['worker','technician','packager']};
for(const sec of['food','retail','manufacturing'])for(const c of['usa','gbr','deu','egy']){
  const S=createNewLifeState({country:c,seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
  const b=createBusiness(S,'enterprise_'+sec,'C',{mode:'full_time'}).biz;companyAction(S,b,'niche',1);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
  for(const r of ROLES[sec])hireBusinessEmployee(S,b,r);companyAction(S,b,'open');
  for(let m=0;m<13;m++){S.month=(m%12)+1;companyAction(S,b,'order','full');settleHouseholdMonth(S);}
  const pl=b.lastPL,tag=sec+' '+c;
  assert.ok(Number.isFinite(pl.overheadsTotal),tag+': the overhead total is a number');
  assert.ok(pl.overheadsTotal>0,tag+': the trade pays for its non-wage lines ('+pl.overheadsTotal+')');
  assert.ok(Array.isArray(pl.overheads)&&pl.overheads.length>0,tag+': and the lines it pays are the lines it prints');
  assert.equal(pl.costs,Math.round(pl.wages+pl.rent+pl.manager+pl.other+pl.overheadsTotal),tag+': the cost line carries the overhead term, named, rather than hiding it in other');
  assert.equal(pl.net,Math.round(pl.revenue-pl.costs-(pl.tax||0)),tag+': and the profit line charges it');
}
