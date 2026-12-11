import assert from'node:assert/strict';import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';import{childSchoolQuote,enrollChildSchoolYear}from'../src/systems/educationFunding.js';import{nextIntake,schoolPlaceOpensNow}from'../src/systems/schoolCalendar.js';
const s=createNewLifeState({country:'uae',seed:2});ensureExtendedState(s);s.money.cash=100000;const child=s.people[s.relations.fatherId];child.age=10;child.residenceCountry='uae';s.relations.childIds=[child.id];
/* The place is arranged in the intake month and the two months before it, and nowhere else. */
for(const m of [7,8,9]){s.year=2026;s.month=m;assert(schoolPlaceOpensNow(s),'month '+m+' is in the arrangement window');assert(enrollChildSchoolYear(s,child.id).ok,'enrolment opens in month '+m);delete child.schoolEnrollment;child.schoolHistory=[];}
for(const m of [1,3,6,10,11,12]){s.year=2026;s.month=m;assert(!schoolPlaceOpensNow(s),'month '+m+' is inside the terms');const r=enrollChildSchoolYear(s,child.id);assert(!r.ok,'enrolment is refused in month '+m);assert(/intake/.test(r.msg),'the refusal names the intake');}
/* The refusal tells the player when to come back, and the quote dates the year to that intake. */
s.year=2026;s.month=10;assert.equal(nextIntake(s).monthsUntil,11);assert.match(enrollChildSchoolYear(s,child.id).msg,/next one is 11 months away/);assert.equal(childSchoolQuote(s,child.id).from,2027*12+9);
/* Money does not move on a refused enrolment. */
const cash=s.money.cash;enrollChildSchoolYear(s,child.id);assert.equal(s.money.cash,cash);
console.log('School places are arranged for the September intake and the two months before it only, the refusal names the date, and a refused enrolment charges nothing');
