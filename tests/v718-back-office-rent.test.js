import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
import{listCommercialPremises}from'../src/systems/businessPremises.js';
import{facilityBackOfficeRent}from'../src/data/facilityBackOfficeRents.js';
/* v718 - A CLEANING CONTRACTOR'S BACK OFFICE IS A SECONDARY INDUSTRIAL UNIT, AND THIS FAILS ON THE HEAD BEFORE THE ROW.
   Before: the back office sat on the office rate, so a London contractor paid 31.39 a square metre a month, 930 for 30 m2 -
   the prime-office median for a unit with a shop window and a reception. That rent alone was the difference between the
   trade clearing its sourced margin and losing 14 per cent of its revenue.
   After: Glenny's Industrial Databook for Q1 2026 puts Thurrock, the secondary industrial market on London's eastern edge, at
   a new high of 17.50 a square foot a year = 188.37 a square metre a year = 15.70 a square metre a month, so a 30 m2 back
   office reads 480.
   https://www.glenny.co.uk/dam/jcr:6c418241-77fd-48ae-be3f-b7c0da491845/databookpdf-q1-2026-industrial.pdf */
const row=facilityBackOfficeRent('gbr','london');
assert.ok(row,'London has a sourced back-office row');
assert.equal(row.perSqmMonth,15.7,'17.50 a square foot a year over 10.7639 square feet and 12 months is 15.70 a square metre');
assert.equal(row.date,'2026-Q1','with the quarter it was read');
assert.ok(row.source&&row.url,'and the source on it');
const S=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;
const b=createBusiness(S,'enterprise_facility','F',{mode:'full_time'}).biz;
assert.equal(companyAction(S,b,'niche',2).ok,true,'the UK facility niche opens');
const units=listCommercialPremises(S,S.city,'gbr','gbr',b);
const back=units.find(u=>u.unitId.includes('backoffice'));
assert.ok(back,'the facility trade is offered a back office');
assert.equal(back.areaM2,30,'the smallest rung is 30 m2');
assert.equal(back.rentPerSqm,16,'London reads 15.70 rounded to the pound, not the office median of 31.39');
assert.equal(back.monthlyRentLocal,480,'so a 30 m2 back office is 480 a month, not 930');
assert.notEqual(back.monthlyRentLocal,930,'and the prime-office figure is gone');
assert.match(String(back.rentBasis),/Glenny/,'the unit says which source its rate came from');
console.log('ok v718 London back office rent');
