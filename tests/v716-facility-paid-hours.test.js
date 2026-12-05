import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
import{facilityStackFor,facilityPricePerHour,FACILITY_PAID_HOURS_PER_MONTH}from'../src/data/facilityCostStack.js';
import{employerBurdenMonthly}from'../src/data/employerBurden.js';
/* v716 - THE FACILITY HOUR IS PRICED ON PAID HOURS, AND A COUNTRY WITH NO STACK DOES NOT OPEN.
   Before: the divisor was the unit's capacity, a figure about how much work the unit can take rather than how many hours the
   crew is paid for; and the USA, Germany and India priced a contract cleaning hour off the UK's percentages, which is one
   country's 8 and 6 wearing four names.
   After: the divisor is the crew's contracted month (39 hours a week, 39 x 52 / 12 = 169 a month), and a country with no
   sourced stack refuses the niche and says what is missing.
   https://sebids.co.uk/how-to-price-a-cleaning-tender-in-2026-with-a-worked-example/ */
const stack=facilityStackFor('gbr');
assert.equal(Math.round(stack.multiple*10000)/10000,1.3268,'the UK multiple is supervision 8 + materials 6 + overhead 10 at a 7 per cent margin');
assert.equal(Math.round(FACILITY_PAID_HOURS_PER_MONTH),169,'a facility operative is paid for 39 hours a week, 169 a month');
/* Two operatives, a London wage at the floor, and a price that follows the wage rather than the unit's capacity. */
const S=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;
const b=createBusiness(S,'enterprise_facility','F',{mode:'full_time'}).biz;
assert.equal(companyAction(S,b,'niche',0).ok,true,'the UK has a sourced stack, so the niche opens');
b.enterprise.progress=100;b.enterprise.stage='ready';
b.premises={kind:'home',label:'Run from home',monthlyRentLocal:0,conditionPct:90};
assert.equal(hireBusinessEmployee(S,b,'cleaner').ok,true,'a cleaner is hired');
assert.equal(hireBusinessEmployee(S,b,'security').ok,true,'and a second operative');
companyAction(S,b,'open');
for(let m=0;m<3;m++){S.month=((S.month)%12)+1;companyAction(S,b,'order','full');settleHouseholdMonth(S);}
const crew=b.staff.filter(w=>['cleaner','security'].includes(w.role));
const wages=crew.reduce((n,w)=>n+(Number(w.wageLocal)||0),0);
const burden=employerBurdenMonthly('gbr',crew.map(w=>Number(w.wageLocal)||0)).amount;
const paidHours=crew.length*FACILITY_PAID_HOURS_PER_MONTH;
const loadedPerHour=(wages+burden)/paidHours;
const expected=facilityPricePerHour('gbr',loadedPerHour);
assert.equal(b.enterprise.price,expected,'the price is the multiple times loaded direct labour over the crew\'s PAID hours');
assert.ok(b.enterprise.price>1&&Number.isFinite(b.enterprise.price),'and it is a real hourly rate');
assert.equal(b.enterprise.priceBasis,stack.basis,'and the month carries the basis it was priced on');
assert.equal(b.enterprise.priceSource,stack.source,'with the source on it');
/* The three countries with no sourced stack fail closed, and the refusal names what is missing. */
for(const c of['usa','deu','ind']){
  const X=createNewLifeState({country:c,seed:5});ensureExtendedState(X);X.year=2026;X.month=1;X.player.age=40;X.money.cash=1e9;
  const xb=createBusiness(X,'enterprise_facility','F',{mode:'full_time'}).biz;
  assert.equal(facilityStackFor(c),null,`${c} has no sourced cost stack`);
  const r=companyAction(X,xb,'niche',0);
  assert.equal(r.ok,false,`${c}: the facility niche refuses`);
  assert.match(r.msg,/No sourced cost stack/,'and says what is missing');
}
console.log('ok v716 facility paid hours and fail-closed countries');
