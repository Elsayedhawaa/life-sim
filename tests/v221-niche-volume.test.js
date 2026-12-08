import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction,COMPANY_SECTORS,nicheCapacity}from'../src/systems/companyLifecycle.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{settleHouseholdMonth}from'../src/systems/economyEngine.js';
/* Retail and tutoring niches sell at different volumes (a grocery item and an electronics item are not sold at the same rate); a minimal crew in four countries earns a thin, non-losing margin before owner pay. */
for(const id of['retail','education','food','construction','farming','manufacturing','logistics','pharmacy','clinic']){const p=COMPANY_SECTORS[id];
for(const c of['usa','gbr','ind']){for(let n=0;n<p.choices.length;n++){
const s=createNewLifeState({country:c,seed:5});ensureExtendedState(s);s.player.age=40;s.year=2026;s.month=1;s.money.cash=1e10;s.education.degrees=['pharmacy','medicine'];
const b=createBusiness(s,'enterprise_'+id,'F',{mode:'full_time'}).biz;{const _r=companyAction(s,b,'niche',n);assert.ok(_r.ok,"companyAction(s,b,'niche',n) refused: "+_r.msg);}
/* v757: a converged everyday-essentials shop's capacity is its floor's volume (82,042 items at the 250 m2 first
   unit in the USA, 90,198 in Britain), not the niche constant 7,540; every other brief keeps nicheCapacity. */
if(b.enterprise.shopConvergedV749){assert.ok(b.enterprise.capacity>Math.round(p.capacity*(p.choices[n][3]||1)),'converged shop capacity is the floor volume, above the niche constant');assert.ok(b.enterprise.capacityBasis,'converged capacity says its basis');}
else{assert.equal(b.enterprise.capacity,Math.round(p.capacity*(p.choices[n][3]||1)),'niche sets its own capacity');assert.equal(nicheCapacity(p,b.enterprise),b.enterprise.capacity);}
b.enterprise.progress=100;b.enterprise.stage='ready';let k=0;const fill=()=>{if(b.enterprise.stage==='trading'&&(b.enterprise.lastTeam||100)<100&&k<40){hireBusinessEmployee(s,b,p.production[k%p.production.length]);k++;}for(const r of p.production)if(!b.staff.some(w=>w.role===r)){const _r=hireBusinessEmployee(s,b,r);assert.ok(_r.ok,"hireBusinessEmployee(s,b,r) refused: "+_r.msg);}};fill();if(p.minPremises)for(let i=0;i<p.minPremises;i++){const _r=companyAction(s,b,'premises');assert.ok(_r.ok,"companyAction(s,b,'premises') refused: "+_r.msg);}{const _r=companyAction(s,b,'open');assert.ok(_r.ok,"companyAction(s,b,'open') refused: "+_r.msg);}
let rev=0,pr=0;for(let m=0;m<36;m++){s.month=(m%12)+1;if(m%12==0&&m)s.year++;fill();if(p.stock&&b.enterprise.stock<b.enterprise.capacity*.5)companyAction(s,b,'order','full');settleHouseholdMonth(s);
if(m>=24){const l=b.lastPL;rev+=l.revenue;pr+=l.revenue-l.wages-l.rent-l.manager-l.fixed-(p.stock?l.units*l.unitCost:l.variableCost);}}
const margin=pr/rev;assert.ok(margin>-.06&&margin<(id==="clinic"&&n===0?.3:.2),`${id}/${n} ${c} margin ${margin.toFixed(2)}`);}}}
console.log('ok v221 niche volume');
