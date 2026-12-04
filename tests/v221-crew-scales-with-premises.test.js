import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction,COMPANY_SECTORS}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
/* Bigger premises need a bigger crew: the same crew covers a site at the sector's operating size but not one two sizes up. A company saved before this rule (no crewScaled flag) keeps the old behaviour. */
function run(scaled){const p=COMPANY_SECTORS.farming;const s=createNewLifeState({country:'usa',seed:5});ensureExtendedState(s);s.player.age=40;s.year=2026;s.month=1;s.money.cash=1e10;
const b=createBusiness(s,'enterprise_farming','F',{mode:'full_time'}).biz;
/* v581: a new company opens in a rented unit that comes with its own roster of six, and this test is about three
   production staff against a premises two sizes above operating size, so the roster is cleared to leave exactly those
   three. A home office, which started empty, no longer exists. */
b.staff=[];
b.premises={kind:'rented',unitId:'comm_shop',label:'Small shop',monthlyRentLocal:5000,conditionPct:90,leaseMonthsLeft:12};{const _r=companyAction(s,b,'niche',0);assert.ok(_r.ok,"companyAction(s,b,'niche',0) refused: "+_r.msg);}if(!scaled)delete b.enterprise.crewScaled;b.enterprise.progress=100;b.enterprise.stage='ready';
for(const r of p.production){const _r=hireBusinessEmployee(s,b,r);assert.ok(_r.ok,"hireBusinessEmployee(s,b,r) refused: "+_r.msg);}{const _r=companyAction(s,b,'premises');assert.ok(_r.ok,"companyAction(s,b,'premises') refused: "+_r.msg);}s.month=2;{const _r=companyAction(s,b,'premises');assert.ok(_r.ok,"companyAction(s,b,'premises') refused: "+_r.msg);}{const _r=companyAction(s,b,'open');assert.ok(_r.ok,"companyAction(s,b,'open') refused: "+_r.msg);}
for(let m=0;m<3;m++){s.month=m+3;settleHouseholdMonth(s);}return b.enterprise.lastTeam;}
const fresh=run(true),old=run(false);
assert.ok(fresh<100,'a new company two premises sizes above operating size with three staff is short of crew: '+fresh);
assert.equal(old,100,'an old save without the flag keeps the old crew rule');
console.log('ok v221 crew scales with premises');
