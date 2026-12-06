import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{computeBusinessMonth}from'../src/systems/businessEngine.js';
/* Reviewer finding: the part-time cuts (0.6 revenue, 0.75 other costs) are the owner's 18 hours a week. With a manager set they no longer apply. Owner-run part-time keeps them. */
/* v554: a cafe's takings come from the demand chain (stock, staff, premises), so a hand-built business with staff [] and no
   premises settles 0 in every mode. The fixture is now a real cafe from createBusiness, then the mode and manager are set. */
import{createBusiness}from'../src/systems/businessEngine.js';
const mk=(mode,manager)=>{const S=createNewLifeState({country:'usa',seed:4});ensureExtendedState(S);S.year=2026;S.month=3;S.money.cash=1e9;S.player.age=35;
const biz=createBusiness(S,'cafe','Test cafe',{mode:'full_time'}).biz;biz.mode=mode;biz.ownerManaged=false;if(manager)biz.manager={personId:null,wageLocal:3000,loyalty:70,skill:60};else delete biz.manager;
S.career.businesses=[biz];return[S,biz]};
const rev=(m,mg)=>{const[S,b]=mk(m,mg);const r=computeBusinessMonth(S,b);return r&&(r.revenue!==undefined?r:r.pl||r)};
/* v806 - THE CUT IS THE OWNER'S ABSENCE, SO IT HAS NO SUBJECT ONCE SOMEBODY IS WORKING THE FLOOR. This test used to assert
   that a manager-run part-time shop earns MORE than an owner-run one, because only the manager lifted the cut. That premise
   died with the parent's ruling of 6 Dec 2026: the cut is the price of nobody working the shop, so a part-time shop with a
   barista behind the counter is not paying it either. What is asserted now is the rule itself, on both branches: the door is
   cut only when nobody serves it. The fixture is a real cafe from createBusiness, so the owner-run shop has its roster. */
const pt=rev('part_time',false),ptm=rev('part_time',true),ft=rev('full_time',true);
assert.ok(pt.revenue>0&&Math.abs(pt.revenue-ptm.revenue)<=1,
  `a part-time shop with its roster on the floor earns what a manager-run one does: ${pt.revenue} vs ${ptm.revenue}`);
assert.ok(Math.abs(ptm.revenue-ft.revenue)<=1,`with a manager part-time equals full-time revenue: ${ptm.revenue} vs ${ft.revenue}`);
/* AND WITH NOBODY ON THE FLOOR IT STILL PAYS IT: the same part-time shop, its team and its legacy headcount cleared, reads the
   0.6 door and takes nothing. The cut did not disappear; it lost its subject only where somebody is serving. */
{
  const[S,b]=mk('part_time',false);b.staff=[];b.employees=0;
  const r=computeBusinessMonth(S,b);
  const door=r&&r.chain&&r.chain.demandMult;
  assert.equal(door,0.6,`a part-time shop with nobody on the floor still reads the owner's cut on the door: ${door}`);
}
console.log('ok v221 manager skips part-time cut');
