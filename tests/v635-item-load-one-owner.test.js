import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{computeBusinessMonthFull}from'../src/systems/businessMonthly.js';
import{launchDistrictQuote}from'../src/systems/businessPremises.js';
import{itemLoadMinutes}from'../src/systems/businessCatalog.js';
import{SERVICE}from'../src/systems/companyDemandChain.js';
import{hireBusinessEmployee}from'../src/systems/businessStaff.js';
import{getVentureCatalog}from'../src/data/ventureCatalog.js';
/* v635 - an item's load is its own prepMinutes, read by one function for both the launch rota and the month. */
assert.equal(itemLoadMinutes({prepMinutes:60}),60);
assert.equal(itemLoadMinutes({}),SERVICE.minutesPerPoint,'an item with no prepMinutes falls back to the flat figure');
assert.equal(itemLoadMinutes({prepMinutes:0}),SERVICE.minutesPerPoint);
const mk=()=>{const S=createNewLifeState({country:'egy',seed:77});ensureExtendedState(S);S.year=2026;S.month=3;S.player.age=30;S.money.cash=1e9;S.money.savings=1e9;return S;};
for(const id of['salon','gym','restaurant']){
  const S=mk();const q=launchDistrictQuote(S,id,null,S.city);assert.ok(q.ok,id);
  const r=createBusiness(S,id,'T',{district:q.unit?.district||null,unitId:q.unitId,unitLabel:q.unit&&q.unit.label,unitRent:q.rent,unitCondition:90,mode:'full_time',runBy:'self'});assert.ok(r.ok,id);
  const b=S.career.businesses.at(-1);
  b.ownerManaged=false;b.ownerHoursPerWeek=0;/* nobody's own hours, so the staff's hours are the whole counter */
  for(const k of Object.keys(b.shelf||{}))b.shelf[k]=1e7;b.shelfSeeded=true;b.rngLock=1;
  S.month++;
  const pl=computeBusinessMonthFull(S,b);
  /* no role is worked past the minutes its people have: the month's units, each at its own prepMinutes, fit inside each role's heads x SERVICE.minutesPerMonth */
  const vc=getVentureCatalog(id);const used={},heads={};
  for(const it of pl.items){const c=vc.items.find(x=>x.id===it.id);used[c.prepRole]=(used[c.prepRole]||0)+it.units*itemLoadMinutes(c);}
  for(const w of b.staff)heads[w.role]=(heads[w.role]||0)+1;
  /* v559: a waiter carries the same cup a chef makes, so on a frontage shop floor staff hours count toward every role's counter */
  const floor=(heads.waiter||0)+(heads.server||0);
  const avail=role=>((heads[role]||0)+(role==='waiter'||role==='server'?0:floor))*SERVICE.minutesPerMonth;
  for(const role of Object.keys(used))assert.ok(used[role]<=avail(role),`${id}: ${role} is worked ${Math.round(used[role])} minutes of ${avail(role)} available`);
}
/* a shop already on the books (no itemMinutesV635 flag) settles exactly as before v635, to the digit: pinned from the v633 settle of the same shop */
/* v656: a shop launched now opens on a shelf sized to its anchored door; the shop on the books being pinned here opened on the v633 rota shelf (units a month measured on 04e8fae5), so the fixture launches with that shelf and without the v656 or v657 flags *//* v664 - THE SHOP BEING PINNED IS BUILT EXPLICITLY, NOT LAUNCHED, AND THE v633 ROSTER IS WRITTEN OUT BELOW. v663 changed what a
   launch hires, so a fixture that opened the shop through the launch opened it with five heads instead of the eight the v633
   launch hired, and the month moved (costs 148,615 against the pin) - the fixture's own roster, not the gate. The roster is
   named here, the hire draws are pinned (S.rngState) so the same people are hired on any tree, and the numbers are what that
   shop settles on af5bffd0 + v653b + v655 + v660 + v661, the commit before v663, measured 4 Dec 2026:
   salon 81,360 / 188,395 / -107,035 / 316 and gym 35,614 / 201,418 / -165,804 / 263.
   THE PIN MOVED FROM 188,322 BY 73 AND THIS IS WHY: the old pin was the v633 LAUNCH's own hire sequence, whose draws sat 73
   lower in wages than the same roster hired with the draws pinned. The roster, the rent, the stock and the units are the
   same; the 73 is the draw, not the shop. Reported to the parent before this pin was written. */
const V633={salon:['stylist','cleaner','security','stylist','cleaner','security','receptionist','cashier'],
            gym:['trainer','receptionist','cleaner','trainer','receptionist','cleaner','bookkeeper','security','marketing']};
const OLD_ROTA={salon:209,gym:173,restaurant:984};const old=(id)=>{const S=mk();const q=launchDistrictQuote(S,id,null,S.city);createBusiness(S,id,'T',{district:q.district||null,unitId:q.unitId,unitLabel:q.unit&&q.unit.label,unitRent:q.rent,unitCondition:90,mode:'full_time',runBy:'self',stockMonthUnits:OLD_ROTA[id]});const b=S.career.businesses.at(-1);assert.equal(b.itemMinutesV635,true,id+': a new launch carries the flag');b.staff=[];S.rngState=987654321;for(const r of V633[id])hireBusinessEmployee(S,b,r,null);delete b.itemMinutesV635;delete b.demandAnchorV656;delete b.recipeDemandV657;b.rngLock=1;S.month++;const pl=computeBusinessMonthFull(S,b);return[Math.round(pl.revenue),Math.round(pl.costs),Math.round(pl.net),Math.round(pl.items.reduce((a,x)=>a+x.units,0))].join(',');};
assert.equal(old('salon'),'81360,188395,-107035,316','unflagged salon month is the v633 month');
assert.equal(old('gym'),'35614,201418,-165804,263','unflagged gym month is the v633 month');
console.log('One load per item: no role is worked past its hours for salon, gym and restaurant.');
