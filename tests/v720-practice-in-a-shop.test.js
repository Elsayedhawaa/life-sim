import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{launchUnitFor,listCommercialPremises,UNIT_FAMILIES}from'../src/systems/businessPremises.js';
/* v720 - A PRACTICE DOES NOT OPEN IN A SHOP WINDOW.
   The premises rule was applied to three niches and missed two: a small law firm and an accounting firm still opened in a
   Small shop of 45 m2 at the London shop median, 1,080 a month, while the law chambers and the tax practice next door opened
   in a consulting room at 930. Same city, same trade, two answers, because the shop family's own list still named both
   niches. The family list is the fix: a niche that belongs to a practice belongs to the office family and to nothing else. */
for(const fam of UNIT_FAMILIES){
  if(!fam.for)continue;
  for(const niche of['law_chambers','audit_tax_firm']){
    if(fam.id==='shop')assert.ok(!fam.for.includes(niche),`the shop family no longer offers ${niche} a shop window`);
  }
}
for(const type of['law_chambers','audit_tax_firm']){
  const S=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;S.education.degrees=['law','accounting','business'];
  const r=createBusiness(S,type,'P',{mode:'full_time'});assert.ok(r.ok,type+' opens: '+r.msg);
  const biz=r.biz;
  const unit=launchUnitFor(S,type,null,S.city)||listCommercialPremises(S,S.city,'gbr','gbr',biz)[0];
  assert.equal(unit.typeKind,'office',type+' opens on an office floor, not a shop: '+unit.unitId);
  assert.notEqual(unit.unitId,'comm_shop',type+' no longer opens in a Small shop');
  assert.notEqual(unit.monthlyRentLocal,1080,type+' no longer pays the London shop median');
}
console.log('ok v720 practice in a shop');
