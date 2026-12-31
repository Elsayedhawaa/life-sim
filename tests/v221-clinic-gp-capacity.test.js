import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction,renderCompany}from'../src/systems/companyLifecycle.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
/* A GP sees about 29-31 consultations a working day (gov.ie supply-demand analysis; Pulse GP workload report): about 580 a month. A one-doctor clinic must book a doctor's real workload, and not lose money on it.

   v624 - EGYPT IS PINNED RED, ON PURPOSE, WITH ITS REASON. This test used to assert that a one-doctor clinic makes money in
   every country, and Egypt failed it for months. The numbers are now sourced and the loss is the truth, not a bug:
   - the visit is 250 EGP, the midpoint of the band the head of the Egyptian Medical Syndicate gave on 2 June 2026
     (elbalad.news/6990977: a private-clinic consultation runs 200 to 300), and the operations lever charges it at 213;
   - the rent is New Cairo's sourced 1,200 EGP a m2 (propertyMarket.js, November 2026 asks) on the 30 m2 consulting room a
     first practice rents, so 36,000 a month;
   - the doctor is 20,000 a month, a consultant's wage by Egyptian medical pay (talentsnexus.io, March 2026: specialist
     8,000 to 15,000, consultant 15,000 to 40,000).
   v751 - THE PIN MOVED BECAUSE THE ECONOMY MOVED, AND HERE IS THE WHOLE OF IT. v735 gave every trade an overheads bill it had
   never paid: card fees on takings, power, repairs at a tenth of the rent, insurance by size. The clinic's -5,408 was computed
   with no overheads at all, so it was stale the moment the bill existed. Two of the new rows were also wrong in kind for a
   practice, and both are fixed: a 30 m2 consulting room was billed at a shop's power intensity because the words "consulting
   room" matched no premises family, and a practice with no shelf was charged a four per cent write-off on stock it does not keep.
   What is left is an ordinary overheads bill of about 8,900 a month - card fees 1,423, power 1,677, repairs 3,600, insurance
   2,200 - and no part of it is sourced for a clinic: it is the general business bill, which is the weakness in this row and is
   named rather than hidden. The three sourced numbers above are untouched.
   At those three sourced numbers the clinic now nets -14,218 a month, overheads included: the unit needs about 343 appointments a
   month and the
   last settled month brought 334 (313 on the average of the three months before it). At the other reading of 250, where the patient pays the 250 rather than the 213 the lever charges, the
   same clinic is +4,198. If the street volume is ever the thing that turns out to be wrong, that is the number to start
   from, and it is a volume to source, not a rent or a wage to bend.
   Nobody may clear this by tuning a sourced figure. If it goes green, it goes green because a source moved. */
/* v830 - THE PIN MOVES BECAUSE THE POWER LINE MOVED, AND ONLY THAT. The -14,218 was read before the CIBSE TM46 power row
   (v830): measured on the same fixture, the only line that differs is utilities, 1,677 before and 986 now, 691 a month of
   the 829 the pin was off by; the other 138 was already inside the 500 tolerance when the pin was written. Everything else
   is identical to the pound - takings 71,142, wages 20,000, rent 36,000, other 16,539, card fees 1,423, repairs 3,600,
   insurance 2,200, consultations 313. The loss is still the sourced truth the comment above describes; its size moved with
   a sourced power row, not with a nudge. */
/* weak33b (2026-12-31): journal ids got their own counter (S.journalSeq), so the clinic is biz_4 where it was biz_5
   and the street draw moved: needs 344 -> 345, brings 334 -> 324, measured on this fixture. The three sourced
   numbers, the price and the rent are untouched, and units (313.7 against the 313 pin) and net (-13,423 against
   the -13,543 pin) stayed inside their tolerances, so only the two exact screen figures are repinned. */
const PINNED={egy:{net:-13543,units:313,needs:345,brings:324}}; /* margin rules: charged price is exactly 212.50 (piastre rounding) */
for(const c of['gbr','usa','deu']){
const s=createNewLifeState({country:c,seed:5});ensureExtendedState(s);s.player.age=40;s.year=2026;s.month=1;s.money.cash=1e9;s.education.degrees=['medicine'];
const b=createBusiness(s,'enterprise_clinic','C',{mode:'full_time'}).biz;companyAction(s,b,'niche',0);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
/* v624 - the clinic opens with its own doctor (the opening roster was the core role alone; since bf318b1 a company launches with the owner and nobody else, so the fixture hires the one doctor), so the fixture no longer
   hires a second one: the second doctor made even the Western clinics lose money, and the subject here is a
   one-doctor clinic booking a doctor's real workload. */if(!b.staff.some(w=>w.role==='doctor'))assert.ok(hireBusinessEmployee(s,b,'doctor').ok,'the clinic hires its one doctor');
{const o=companyAction(s,b,'open');assert.ok(o.ok,'the clinic opens: '+o.msg);}
let net=0,units=0;for(let m=0;m<6;m++){s.month=m+1;settleHouseholdMonth(s);if(m>=3){net+=b.lastPL.net;units+=b.lastPL.units;}}
/* v624 - WHAT THIS PINS. The 380-620 band was written as a doctor's workload, but it was reading the appointments the month
   BOOKED, which is demand, not capacity: the capacity is 580 and a street fills about 325 of it. Now that the clinic's price
   response is the sourced one (see PRICE_ELASTICITY_BY_SECTOR), the booked figure is 325 in every country and the band above
   was failing on a number it never meant to pin. The workload claim moves to the capacity, where it belongs, and the booked
   figure is pinned as the street's own. */
assert.ok(b.enterprise.capacity>=380&&b.enterprise.capacity<=620,c+' a doctor books a real workload: capacity '+b.enterprise.capacity);
assert.ok(Math.abs(units/3-325)<=10,c+' appointments a month '+Math.round(units/3));
assert.ok(net/3>0,c+' a one-doctor clinic is profitable');}
/* Egypt: the loss is pinned with its numbers, not left as an unexplained red. */
{
const s=createNewLifeState({country:'egy',seed:5});ensureExtendedState(s);s.player.age=40;s.year=2026;s.month=1;s.money.cash=1e9;s.education.degrees=['medicine'];
const b=createBusiness(s,'enterprise_clinic','C',{mode:'full_time'}).biz;companyAction(s,b,'niche',0);b.enterprise.progress=100;b.enterprise.stage='ready';b.enterprise.office=1;
if(!b.staff.some(w=>w.role==='doctor'))assert.ok(hireBusinessEmployee(s,b,'doctor').ok,'the clinic hires its one doctor');
{const o=companyAction(s,b,'open');assert.ok(o.ok,'the clinic opens: '+o.msg);}
let net=0,units=0;for(let m=0;m<6;m++){s.month=m+1;settleHouseholdMonth(s);if(m>=3){net+=b.lastPL.net;units+=b.lastPL.units;}}
const pin=PINNED.egy;
assert.equal(Math.round(b.lastPL.price),213,'the lever charges the 250 list price at 213');
assert.equal(Math.round(b.premises.monthlyRentLocal),36000,'a first practice rents the 30 m2 consulting room at New Cairo\'s sourced 1,200 a m2');
assert.ok(Math.abs(units/3-pin.units)<=10,'egypt consultations a month '+Math.round(units/3)+', pinned '+pin.units);
assert.ok(Math.abs(net/3-pin.net)<=500,'egypt a one-doctor clinic nets '+Math.round(net/3)+', pinned '+pin.net+': the loss is sourced, see the comment above');
/* and the screen says why, in one line, with both numbers */
const html=renderCompany(s,b,'operations');
assert.ok(new RegExp('needs about '+pin.needs+' appointments a month').test(html),'the screen names the appointments the unit needs');
assert.ok(new RegExp('This street brings '+pin.brings).test(html),'and the appointments the street brings');
assert.ok(/A customer pays 213 EGP\. Your list price is 250 EGP; the operations lever takes 15%\./.test(html),'the screen says what a customer pays and why it is not the list price');
}
console.log('ok v221 clinic gp capacity');
