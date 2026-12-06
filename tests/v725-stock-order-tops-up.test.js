import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
/* v725 - THE ORDER TOPS THE SHELF UP; IT DOES NOT PILE ON IT. AND THIS FAILS ON THE HEAD BEFORE THE CHANGE.
   Before: "Order full" bought a whole month of capacity whatever was already on the shelf. A shop selling below capacity paid
   for the same stock again every month and the pile grew: the Cairo cafe held 10,380 units against 1,348 sold and carried
   188,100 of goods in a month that sold 1,348. After: the order is the shortfall to the shelf's target, so the shelf holds a
   month's cover and the month is charged for the goods it sells. A shop whose shelf empties every month orders exactly what it
   ordered before. */
const open=(c)=>{const s=createNewLifeState({country:c,seed:5});ensureExtendedState(s);s.player.age=40;s.year=2026;s.month=1;s.money.cash=1e12;
  const b=createBusiness(s,'enterprise_food','C',{mode:'full_time'}).biz;companyAction(s,b,'niche',1);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
  for(const r of['barista','chef','waiter'])hireBusinessEmployee(s,b,r);assert.equal(companyAction(s,b,'open').ok,true,'opens');
  return{s,b,t:b.enterprise};};
/* The Cairo cafe sells about half its capacity, so after a month there is stock left and the next order is only the shortfall. */
const A=open('egy');companyAction(A.s,A.b,'order','full');settleHouseholdMonth(A.s);
const left=Math.round(A.t.stock);assert.ok(left>0,'the Cairo cafe ends the month with stock on the shelf: '+left);
/* v734 - the target is the lesser of what the trade can make and what its door took, so a shelf that already covers the door is
   not asked to buy another month. The Cairo cafe holds 2,345 against a door of about 955, so the order is refused and says so. */
const door=Math.round(Number(A.t.demandLastMonth)||0);assert.ok(door>0,'the Cairo cafe records what its door took: '+door);
assert.ok(left>=door,'and its shelf already covers that door: '+left+' against '+door);
const r=companyAction(A.s,A.b,'order','full');assert.equal(r.ok,false,'so a covered shelf is not asked to buy another month: '+(r.msg||''));
assert.ok(/covers the \d+ a month/.test(r.msg||''),'and the refusal names the door figure: '+r.msg);
/* A shop that sells its whole capacity every month has an empty shelf and orders what it always ordered. */
const B=open('gbr');companyAction(B.s,B.b,'order','full');settleHouseholdMonth(B.s);
assert.equal(Math.round(B.t.stock),0,'the London cafe sells out: '+Math.round(B.t.stock));
assert.equal(companyAction(B.s,B.b,'order','full').ok,true,'and orders again');
assert.equal(B.t.pendingStock,Math.round(Number(B.t.demandLastMonth)),'and a shelf that empties every month buys what its door takes, which is less than it could make');
console.log('ok v725 stock order tops up');
