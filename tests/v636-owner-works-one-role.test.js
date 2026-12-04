import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{computeBusinessMonthFull}from'../src/systems/businessMonthly.js';
import{launchDistrictQuote}from'../src/systems/businessPremises.js';
/* v636 - the owner's hours go to one role, the one the shop is shortest of, not to every role at once. */
const month=(staffRoles,strip=false)=>{
  const S=createNewLifeState({country:'egy',seed:77});ensureExtendedState(S);S.year=2026;S.month=3;S.player.age=30;S.money.cash=1e9;S.money.savings=1e9;
  const q=launchDistrictQuote(S,'gym',null,S.city);assert.ok(q.ok);
  assert.ok(createBusiness(S,'gym','T',{district:q.unit?.district||null,unitId:q.unitId,unitLabel:q.unit&&q.unit.label,unitRent:q.rent,unitCondition:90,mode:'full_time',runBy:'self'}).ok);
  const b=S.career.businesses.at(-1);
  assert.equal(b.ownerOneRoleV636,true,'a new launch carries the flag');if(strip)delete b.ownerOneRoleV636;
  b.staff=b.staff.filter(w=>staffRoles.includes(w.role));b.employees=b.staff.length;
  for(const k of Object.keys(b.shelf||{}))b.shelf[k]=1e7;b.shelfSeeded=true;b.rngLock=1;S.month++;
  return computeBusinessMonthFull(S,b);
};
const units=pl=>Math.round(pl.items.reduce((a,x)=>a+x.units,0));
/* nobody on the payroll: one owner cannot be the trainer and the receptionist in the same forty hours, so a gym needing both sells nothing */
assert.equal(units(month([])),0,'an owner alone cannot cover both roles of a gym');
/* a trainer hired: the owner takes the role that is short (the front desk), so the gym trades */
assert.ok(units(month(['trainer']))>0,'one trainer plus the owner at the desk trades');
/* a shop already on the books (no flag) keeps the old reading: the owner covers every role, so the empty gym still trades */
assert.ok(units(month([],true))>0,'an unflagged gym with nobody trades as before');
console.log('The owner works one role: a gym with nobody sells nothing, with a trainer it trades.');
