import assert from 'node:assert/strict';
import {COUNTRIES,COUNTRY_IDS} from '../src/data/countries.js';
import {CHILD_SUPPORT_TABLES,CHILD_SUPPORT_COUNTRY_IDS,assertChildSupportCoverage,childNeedPool2026,childSupportQuote,supportEligible} from '../src/data/childSupportTables.js';
import {createNewLifeState,ensureExtendedState,createPerson,newCoupleRecord,syncCoupleToLegacy} from '../src/core/schema.js';
import {recordMarriageAssets,settleGameDivorce,settleChildSupportMonth} from '../src/systems/divorceModel.js';

/* Every existing country has its own row, none extra, none a silent copy. */
assert.equal(assertChildSupportCoverage(COUNTRY_IDS),true);
assert.deepEqual([...CHILD_SUPPORT_COUNTRY_IDS].sort(),[...COUNTRY_IDS].sort());
assert.equal(COUNTRY_IDS.length,18);
for(const id of COUNTRY_IDS){
  const row=CHILD_SUPPORT_TABLES[id];
  assert.ok(row.basis&&row.law&&row.sharedAdjustment&&row.ageLimit>=16,id);
  assert.ok(['sourced','modelled'].includes(row.label),id);
  if(row.label==='sourced')assert.ok(row.source&&row.source.length>30,id+' sourced row names its source');
  else assert.ok(row.derivation&&row.derivation.length>30,id+' modelled row states its derivation');
}
/* Only the published UK CMS rates are claimed sourced. */
assert.deepEqual(COUNTRY_IDS.filter(id=>CHILD_SUPPORT_TABLES[id].label==='sourced'),['gbr']);
assert.match(CHILD_SUPPORT_TABLES.gbr.source,/12%.*16%.*19%/);
/* All four basis classes are actually used. */
assert.deepEqual([...new Set(Object.values(CHILD_SUPPORT_TABLES).map(r=>r.basis))].sort(),
  ['fixed-minimum','income-share','needs-court','percent-of-payer']);

/* Egypt and USA numbers unchanged from the old income-percentage model. */
for(const id of ['egy','usa']){
  const q=(children,custody,payerIncome)=>childSupportQuote({country:id,year:2026,children,custody,payerIncome,recipientIncome:0}).monthly;
  assert.equal(q(1,'spouse',10000),2000,id);
  assert.equal(q(2,'spouse',10000),2500,id);
  assert.equal(q(1,'shared',10000),1000,id);
  assert.equal(q(9,'spouse',10000),4000,id+' 40% cap');
}
/* UK sourced rates, shared-care reduction, age limit. */
assert.equal(childSupportQuote({country:'gbr',year:2026,children:1,custody:'spouse',payerIncome:1000,recipientIncome:9999}).monthly,120);
assert.equal(childSupportQuote({country:'gbr',year:2026,children:3,custody:'spouse',payerIncome:1000,recipientIncome:0}).monthly,190);
assert.equal(childSupportQuote({country:'gbr',year:2026,children:1,custody:'shared',payerIncome:1000,recipientIncome:0}).monthly,60);
assert.equal(supportEligible('gbr',{alive:true,age:15}),true);
assert.equal(supportEligible('gbr',{alive:true,age:16}),false);
assert.equal(supportEligible('sgp',{alive:true,age:20}),true);
assert.equal(supportEligible('jpn',{alive:true,age:19}),true);

/* Income-share / needs logic: equal incomes + equal shared care = no
   transfer; a higher-earning payer in shared care still pays; sole custody
   splits the pool by income, so a rich recipient lowers the transfer. */
for(const id of ['aus','can','sau','fra','tur']){
  const mid=COUNTRIES[id].annualSalaryTiers2026.mid/12;
  const q=(custody,payerIncome,recipientIncome,children=1)=>childSupportQuote({country:id,year:2026,children,custody,payerIncome,recipientIncome}).monthly;
  assert.equal(q('shared',mid,mid),0,id+' equal shared');
  assert.ok(q('shared',mid*2,mid)>0,id+' higher earner shared pays');
  if(CHILD_SUPPORT_TABLES[id].basis==='income-share')assert.equal(q('spouse',mid,0),q('spouse',mid,mid),id+' income-share sole transfer tracks payer income');
  else assert.ok(q('spouse',mid,0)>q('spouse',mid,mid),id+' recipient income counts');
  assert.ok(q('spouse',mid,mid,2)>q('spouse',mid,mid,1),id+' per-child scaling');
  assert.ok(q('spouse',mid,mid,2)<2*q('spouse',mid,mid,1),id+' second child is not double');
  assert.equal(q('spouse',0,mid),0,id+' no payer income, no invented money');
}
/* Modelled pool derivation really is the country's own basket, and the
   income-share pool rate lands near that basket pool at the mid salary. */
for(const id of COUNTRY_IDS){
  const b=COUNTRIES[id].monthlyBasket2026;
  const expected=1.5*b.foodChild+.35*b.rentModest+.3*(b.utilities+b.transport+b.phoneInternet);
  assert.ok(Math.abs(childNeedPool2026(id,1)-expected)<1e-9,id+' basket derivation');
  const row=CHILD_SUPPORT_TABLES[id];
  if(row.basis==='income-share'){
    const mid=COUNTRIES[id].annualSalaryTiers2026.mid/12;
    const pool=2*mid*row.poolRate;
    assert.ok(pool>expected*.7&&pool<expected*1.4,`${id} pool rate vs basket ${pool} vs ${expected}`);
  }
}
/* Fixed-minimum floor binds for a low-share payer in sole custody. */
{
  const mid=COUNTRIES.deu.annualSalaryTiers2026.mid/12;
  const q=childSupportQuote({country:'deu',year:2026,children:1,custody:'spouse',payerIncome:mid,recipientIncome:mid*3});
  assert.ok(q.monthly>=childNeedPool2026('deu',1)*.7,`deu floor ${q.monthly}`);
  assert.match(q.basisLabel,/Duesseldorfer.*modelled/);
}
/* Unknown country refuses instead of copying Egypt/USA. */
assert.throws(()=>childSupportQuote({country:'xxx',year:2026,children:1,custody:'spouse',payerIncome:1,recipientIncome:0}),/refusing to copy/);

/* End to end: a German divorce order carries its basis, and support runs
   to the table age limit; the settlement journal names the law/basis. */
{
  const s=createNewLifeState({country:'deu',seed:5});ensureExtendedState(s);
  s.year=2026;s.month=3;s.player.age=40;s.money.cash=50000;s.money.savings=0;
  const wife=createPerson(s,{gender:'f',age:38,role:'spouse',nationality:'deu',residenceCountry:'deu'});
  s.people[wife.id]=wife;const c=newCoupleRecord(s,'player',wife.id,{stage:'married'});
  s.marriage.couples.push(c);syncCoupleToLegacy(s,c);recordMarriageAssets(s,c);
  s.career.job={monthlyGross:5167};wife.career={...(wife.career||{}),monthlyIncomeNative:5167,savingsLocal:0};
  const child=createPerson(s,{gender:'f',age:17,role:'child',nationality:'deu',residenceCountry:'deu'});
  child.parentIds=['player',wife.id];s.people[child.id]=child;s.relations.childIds.push(child.id);
  const order=settleGameDivorce(s,wife,c,{custody:'spouse'});
  assert.equal(order.supportBasis,'fixed-minimum');
  assert.equal(order.supportLabel,'modelled');
  assert.equal(order.supportAgeLimit,18);
  assert.ok(order.monthlySupport>0);
  assert.match(JSON.stringify(s.journal||s.log||[]),/Duesseldorfer/);
  const pay=settleChildSupportMonth(s,100000);
  assert.equal(pay.outgoing,order.monthlySupport);
  child.age=18;const pay2=settleChildSupportMonth(s,100000);
  assert.equal(pay2.outgoing,0,'stops at the table age limit, arrears aside');
}
console.log('Child support: 18 country rows, UK sourced CMS rates, rest modelled from local basket/salary, Egypt/USA unchanged, basis named on the order.');
