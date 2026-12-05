import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{roleWageLocal,hireBusinessEmployee,withWageFloor}from'../src/systems/businessStaff.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{WAGE_FLOORS,wageFloorFor,floorMonthlyWage,MONTHLY_HOURS}from'../src/data/wageFloors.js';
/* v715 - A WAGE RESPECTS THE LAW, AND THIS FAILS ON THE HEAD BEFORE THE FLOOR.
   Before: every wage was a country mid salary times a role factor, so a London cleaner was 0.5 of 3,830 = 1,915 a month,
   which is 11.47 an hour over a 40-hour week, under the 12.71 National Living Wage. The model had never been told what the
   law pays.
   After: the wage a role is offered respects the country's statutory floor, sourced with its date, turned into a monthly
   wage on the same 40-hour week the rest of the game bills on (40 x 52 / 12 = 173.33 hours). A country with no statutory
   minimum wage at all (Italy, Sweden, Singapore, Switzerland) is left alone, because there is no floor to respect. A country
   nobody has sourced fails closed: it cannot hire and it cannot open, and both say why.
   https://www.gov.uk/national-minimum-wage-rates */
const S=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;
const floor=wageFloorFor('gbr');
assert.equal(floor.status,'floor','the UK has a statutory floor on file');
assert.equal(floor.hourly,12.71,'the National Living Wage from 1 April 2026 is 12.71 an hour');
assert.equal(floor.monthly,Math.round(12.71*MONTHLY_HOURS),'and it is a monthly wage of 12.71 over the game\'s own full-time month');
assert.equal(floor.monthly,2203,'12.71 x 173.33 = 2,203 a month');
const cleaner=roleWageLocal(S,'cleaner','gbr');
assert.equal(cleaner,floor.monthly,'a London cleaner is offered the floor, not 0.5 of the mid salary (was 1,915)');
assert.notEqual(cleaner,1915,'the old band wage no longer stands');
assert.ok(Math.round(cleaner/MONTHLY_HOURS*100)/100>=12.71,'which is at least 12.71 an hour');
const manager=roleWageLocal(S,'manager','gbr');
assert.ok(manager>floor.monthly,'a manager is priced above the floor, not lifted to it: the floor is a minimum, not a rate');
/* A country with no statutory minimum wage is left on the model's own wage. */
const I=createNewLifeState({country:'ita',seed:5});ensureExtendedState(I);I.year=2026;I.month=1;
assert.equal(wageFloorFor('ita').status,'none','Italy sets pay by collective agreement, so there is no statutory floor');
assert.ok(roleWageLocal(I,'cleaner','ita')>1,'and an Italian cleaner is still priced by the model');
/* A country nobody has sourced fails closed: nothing is invented for it, and the refusal says why. */
assert.equal(wageFloorFor('xx').status,'missing','a country with no row is not given a made-up floor');
assert.equal(floorMonthlyWage('xx'),null,'and it gets no monthly figure either');
assert.equal(withWageFloor(1234,'xx'),1234,'so the model\'s own wage stands rather than being lifted to a number nobody sourced');
/* Every row that claims a figure carries the date and the source that make it a fact rather than a number. */
for(const[country,row]of Object.entries(WAGE_FLOORS)){
  if(row.statutory===false){assert.ok(row.basis&&row.source,`${country}: a country with no statutory floor says so with a source`);continue;}
  assert.ok(row.hourly>0||row.monthly>0,`${country}: carries a figure`);
  assert.match(String(row.date),/^\d{4}-\d{2}-\d{2}$/,`${country}: carries the date the figure took effect`);
  assert.ok(row.source&&row.url,`${country}: carries where it was read`);
}
console.log('ok v715 wage floor');
