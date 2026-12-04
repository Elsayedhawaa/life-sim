import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness,listAllBusinessVentures}from'../src/systems/businessEngine.js';
import{companyAction,COMPANY_SECTORS}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
import{listCommercialPremises,rentBusinessPremises}from'../src/systems/businessPremises.js';
import{SECTOR_STAFF}from'../src/systems/companyWorkforce.js';
/* The cleaning and security contractor: billed service-hours, labour is most of the cost (contract cleaning and guarding run on labour of about 65-80% of revenue, thin net margins). */
const s0=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(s0);
assert.ok(listAllBusinessVentures(s0).some(v=>v.id==='enterprise_facility'),'listed as a venture');
const p=COMPANY_SECTORS.facility;assert.ok(p&&p.unit==='service-hours'&&p.roles.includes('cleaner')&&p.roles.includes('security'));
assert.equal(SECTOR_STAFF.facility.primary,'cleaner');
for(const c of['gbr','usa','deu','ind']){
const s=createNewLifeState({country:c,seed:5});ensureExtendedState(s);s.player.age=40;s.year=2026;s.month=1;s.money.cash=1e9;
const b=createBusiness(s,'enterprise_facility','F',{mode:'full_time'}).biz;{const _r=companyAction(s,b,'niche',2);assert.ok(_r.ok,"companyAction(s,b,'niche',2) refused: "+_r.msg);}b.enterprise.progress=100;b.enterprise.stage='ready';
/* The niche choice now leases a small shop for every country, so the home cap is tested on a company that trades from home (the state a move back home writes in businessEngine.js: premises kind 'home'). Signing a lease lifts the cap, asserted below. */
assert.equal(b.premises.kind,'rented',c+' the niche leases a shop');b.premises={kind:'home',label:'Run from home',monthlyRentLocal:0,conditionPct:90};
/* v557 - A COMPANY WITH NO PREMISES OPERATES FROM THE HOME, AND A HOME HOLDS TWO PEOPLE. The cap applies to companies
   too: two hires stand, the third is refused in plain words, and signing a lease lifts it. */
assert.ok(hireBusinessEmployee(s,b,'cleaner').ok,c+' cleaner');
assert.ok(hireBusinessEmployee(s,b,'security').ok,c+' security');
const capped=hireBusinessEmployee(s,b,'bookkeeper');
assert.equal(capped.ok,false,c+' third hire refused at home');
assert.match(String(capped.msg),/home holds two people/i,c+' refusal says why');
const units=listCommercialPremises(s,b.city,c,'gbr',b);
assert.ok(units.length>0,c+' a unit to lease');
const leased=rentBusinessPremises(s,b,units[0].unitId);
assert.ok(leased.ok,c+' lease signed: '+leased.msg);
assert.ok(hireBusinessEmployee(s,b,'bookkeeper').ok,c+' third hire after the lease');
{const _r=companyAction(s,b,'open');assert.ok(_r.ok,"companyAction(s,b,'open') refused: "+_r.msg);}
let last;for(let m=0;m<24;m++){s.month=(m%12)+1;if(m%12==0&&m)s.year++;companyAction(s,b,'order','full');settleHouseholdMonth(s);last=b.lastPL;assert.ok(last.units<=last.capacity+1e-6);}
assert.ok(last.units>0&&last.revenue>0,c+' books service-hours');assert.ok(last.units>=last.capacity*.9,c+' one crew of three fills the base capacity: '+last.units+'/'+last.capacity);
const share=last.wages/last.revenue;assert.ok(share>=.6&&share<=.85,c+' labour share '+share.toFixed(2));
assert.ok(last.net>0&&last.net/last.revenue<.15,c+' thin positive margin '+(last.net/last.revenue).toFixed(2));}
console.log('ok v221 facility sector');
