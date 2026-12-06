import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{roleWageLocal,withWageFloor}from'../src/systems/businessStaff.js';
import{wageFloorFor,floorMonthlyWage}from'../src/data/wageFloors.js';
/* v729 - A FLOOR FROM 2025 DOES NOT PRICE A 1998 WAGE.
   v715 put the statutory floor under every wage. The rows carry the date the statute took effect, and every wage in the game
   is era-scaled to the year played, but the floor was compared against that wage raw: Egypt's 7,000 a month lifted a 1998
   Cairo barista from 471 to 7,000, a law passed twenty-seven years after the month being billed. His own cafe's opening month
   went from a 732 profit with 110 of tax to a 31,671 loss, and the plan lost its tax row with it.
   The relationship, not the figure: a year before the row's date has no sourced floor, so the model's own wage stands, and a
   year at or after it gets the floor. https://www.sis.gov.eg/Story/204802/Egypt-raises-minimum-wage-for-private-sector-to-EGP-7,000?lang */
const floor=wageFloorFor('egy');
assert.equal(floor.status,'floor','Egypt has a statutory floor on file');
const fromYear=Number(String(floor.date).slice(0,4));
assert.ok(fromYear>1998,'and the floor on file took effect long after the year his cafe trades in');
/* The floor is asked for a year, and the date on the row decides. */
assert.equal(floorMonthlyWage('egy',fromYear-1),null,'a year before the row date has no sourced floor');
assert.equal(floorMonthlyWage('egy',1998),null,'so 1998 Egypt has none');
assert.equal(floorMonthlyWage('egy',fromYear),floor.monthly,'the year the row took effect gets it');
assert.equal(floorMonthlyWage('egy'),floor.monthly,'a caller that names no year is asking about the rate on file today');
/* A wage made in a year before the floor is not lifted to it, and the same wage in the floor's year is. */
const past=createNewLifeState({country:'egy',seed:5});ensureExtendedState(past);past.year=1998;past.month=5;
const now=createNewLifeState({country:'egy',seed:5});ensureExtendedState(now);now.year=fromYear;now.month=5;
const pastWage=roleWageLocal(past,'barista','egy');
const nowWage=roleWageLocal(now,'barista','egy');
assert.ok(pastWage>0,'a 1998 barista is still priced by the model');
assert.ok(pastWage<floor.monthly,'and not lifted to a floor from twenty-seven years later: '+pastWage);
assert.ok(nowWage>=floor.monthly,'the floor\'s own year is held to it: '+nowWage);
assert.equal(withWageFloor(471,'egy',1998),471,'the floor leaves a 1998 wage where the model put it');
assert.equal(withWageFloor(471,'egy',fromYear),floor.monthly,'and lifts the same wage in the floor\'s year');
/* A country with no row at all still fails closed, whatever the year: nothing is invented. */
assert.equal(withWageFloor(1234,'xx',1998),1234,'a country nobody sourced gets no floor in any year');
console.log('ok v729 floor year');
