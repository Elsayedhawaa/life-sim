import assert from 'node:assert/strict';
import {CHILD_SUPPORT_TABLES,childSupportQuote,supportEligible,inQualifyingEducation,supportDurationText} from '../src/data/childSupportTables.js';
import {createNewLifeState,ensureExtendedState,createPerson,newCoupleRecord,syncCoupleToLegacy} from '../src/core/schema.js';
import {recordMarriageAssets,settleGameDivorce,settleChildSupportMonth,divorceChildren} from '../src/systems/divorceModel.js';

/* UK CMS tiers, hand-checked against GOV.UK: basic 12/16/19% on the first
   £800/week, basic-plus 9/12/15% on £800-£3,000/week, nothing assessed
   above the £3,000/week cap. Monthly payer income = weekly x 52/12. */
const q=(children,payerWeekly,custody='spouse',year=2026)=>childSupportQuote({country:'gbr',year,children,custody,payerIncome:payerWeekly*52/12,recipientIncome:0});
assert.equal(q(1,600).monthly,312,'basic: 12% of £600 = £72/wk = £312/mo');
assert.equal(q(1,600).tier,'basic');
assert.equal(q(2,600).monthly,416,'basic: 16% of £600 = £96/wk');
assert.equal(q(1,800).monthly,416,'at threshold: 12% of £800 = £96/wk');
assert.equal(q(1,1000).monthly,494,'basic-plus: £96 + 9% of £200 = £114/wk = £494/mo');
assert.equal(q(1,1000).tier,'basic-plus');
assert.equal(q(2,1000).monthly,659,'basic-plus 2 children: £128 + 12% of £200 = £152/wk');
assert.equal(q(3,1000).monthly,789,'basic-plus 3 children: £152 + 15% of £200 = £182/wk');
assert.equal(q(1,3000).monthly,1274,'at cap: £96 + 9% of £2,200 = £294/wk');
assert.equal(q(2,3000).monthly,1699,'at cap 2 children: £128 + 12% of £2,200 = £392/wk');
assert.equal(q(3,3000).monthly,2089,'at cap 3 children: £152 + 15% of £2,200 = £482/wk');
for(const weekly of [3001,5000,20000]){
  assert.equal(q(1,weekly).monthly,1274,`above cap £${weekly}/wk pays the cap amount, no more`);
  assert.equal(q(1,weekly).tier,'capped');
  assert.equal(q(1,weekly).capped,true);
  assert.equal(q(1,weekly).assessedWeeklyIncome,3000);
}
assert.ok(q(1,2000).monthly<2000*52/12*.12,'basic-plus is below a flat 12% of all income');
assert.equal(q(1,2000,'shared').monthly,442,'equal shared nights halve (modelled)');
/* Era-scaled thresholds (modelled): 1980 threshold is far below £800, so a
   £800/month payer is already in basic-plus, not basic. */
assert.ok(q(1,185,'spouse',1980).basicThresholdWeekly<800);
assert.equal(childSupportQuote({country:'gbr',year:1980,children:1,custody:'spouse',payerIncome:800,recipientIncome:0}).tier,'basic-plus');
/* Labelling: sourced parts and modelled parts both named, no invented source. */
const row=CHILD_SUPPORT_TABLES.gbr;
assert.equal(row.label,'sourced');
assert.deepEqual(row.rates,[.12,.16,.19]);
assert.deepEqual(row.higherRates,[.09,.12,.15]);
assert.equal(row.basicThresholdWeekly,800);
assert.equal(row.capWeekly,3000);
assert.match(row.source,/GOV\.UK/);
assert.match(row.source,/£800\/week/);
assert.match(row.source,/£3,000\/week cap/);
assert.match(row.source,/Modelled:/);
assert.match(q(1,1000).basisLabel,/sourced:.*modelled:/);
assert.equal(supportDurationText(row),'to age 16, or to 20 while in qualifying education');

/* Age-16 education extension: only while the record shows qualifying
   (full-time non-advanced) education; ends otherwise, and at 20 regardless. */
const now={year:2026,month:3};
const elig=ch=>supportEligible('gbr',ch,now);
assert.equal(elig({alive:true,age:15}),true,'under 16 always eligible');
assert.equal(elig({alive:true,age:16}),false,'16 with no education record: ended');
assert.equal(elig({alive:true,age:16,career:{title:'Secondary Student'}}),true);
assert.equal(elig({alive:true,age:17,career:{title:'Secondary Student'}}),true);
assert.equal(elig({alive:true,age:17,career:{title:'Shop Assistant'}}),false,'left school for work: ended');
assert.equal(elig({alive:true,age:18,career:{title:'Secondary Student'}}),false,'stale title at 18 is not evidence');
assert.equal(elig({alive:true,age:18,education:{stage:'a-level'}}),true);
assert.equal(elig({alive:true,age:19,education:{qualifyingEducation:true}}),true);
assert.equal(elig({alive:true,age:19,education:{qualifyingEducation:false}}),false);
assert.equal(elig({alive:true,age:19,schoolEnrollment:{until:2026*12+9}}),true,'active prepaid school year');
assert.equal(elig({alive:true,age:19,schoolEnrollment:{until:2026*12+2}}),false,'paid school year ended, no renewal assumed');
assert.equal(elig({alive:true,age:17,career:{title:'University Student'},education:{universityName:'Some University'}}),false,'university is advanced, not qualifying');
assert.equal(elig({alive:true,age:18,parentFundedCourse:{monthsRemaining:30}}),false,'funded undergraduate course is advanced');
assert.equal(elig({alive:true,age:20,education:{stage:'a-level'}}),false,'ends at 20 even in qualifying education');
assert.equal(elig({alive:false,age:17,education:{stage:'a-level'}}),false);
assert.equal(inQualifyingEducation({age:17,education:{stage:'approved-training'}},now),true);
/* Other countries unchanged by the UK extension. */
assert.equal(supportEligible('deu',{alive:true,age:17,education:{stage:'a-level'}},now),true);
assert.equal(supportEligible('deu',{alive:true,age:18,education:{stage:'a-level'}},now),false);
assert.equal(supportEligible('egy',{alive:true,age:18,education:{stage:'a-level'}},now),false);

/* End to end: UK divorce with a 17-year-old in secondary education and a
   high-earning payer. Order carries tier + extension; support continues
   past 16, stops when the record shows education ended, arrears aside. */
{
  const s=createNewLifeState({country:'gbr',seed:7});ensureExtendedState(s);
  s.year=2026;s.month=3;s.player.age=42;s.money.cash=100000;s.money.savings=0;
  const wife=createPerson(s,{gender:'f',age:40,role:'spouse',nationality:'gbr',residenceCountry:'gbr'});
  s.people[wife.id]=wife;const c=newCoupleRecord(s,'player',wife.id,{stage:'married'});
  s.marriage.couples.push(c);syncCoupleToLegacy(s,c);recordMarriageAssets(s,c);
  s.career.job={monthlyGross:2000*52/12};wife.career={...(wife.career||{}),monthlyIncomeNative:0,savingsLocal:0};
  const child=createPerson(s,{gender:'f',age:17,role:'child',nationality:'gbr',residenceCountry:'gbr'});
  child.parentIds=['player',wife.id];child.career.title='Secondary Student';
  s.people[child.id]=child;s.relations.childIds.push(child.id);
  assert.equal(divorceChildren(s,wife.id).length,1,'17 in education is on the order');
  const order=settleGameDivorce(s,wife,c,{custody:'spouse'});
  assert.equal(order.monthlySupport,884,'£2,000/wk, 1 child: £96 + 9% of £1,200 = £204/wk = £884/mo');
  assert.equal(order.supportTier,'basic-plus');
  assert.equal(order.supportAgeLimit,16);
  assert.equal(order.supportEducationExtensionToAge,20);
  assert.match(JSON.stringify(s.journal||s.log||[]),/to age 16, or to 20 while in qualifying education/);
  assert.equal(settleChildSupportMonth(s,100000).outgoing,884,'continues past 16 in qualifying education');
  child.age=18;child.education={stage:'a-level'};
  assert.equal(settleChildSupportMonth(s,100000).outgoing,884,'still qualifying at 18 on the record');
  child.education={stage:'left'};child.career.title='Shop Assistant';
  assert.equal(settleChildSupportMonth(s,100000).outgoing,0,'ends when education ends');
  assert.equal(order.active,false);
}
/* A divorce when the child is already 18: included only in qualifying
   education, excluded otherwise. */
for(const [stage,expected] of [['a-level',1],['left',0]]){
  const s=createNewLifeState({country:'gbr',seed:8});ensureExtendedState(s);
  s.year=2026;s.month=3;
  const wife=createPerson(s,{gender:'f',age:40,role:'spouse',nationality:'gbr',residenceCountry:'gbr'});
  s.people[wife.id]=wife;
  const child=createPerson(s,{gender:'m',age:18,role:'child',nationality:'gbr',residenceCountry:'gbr'});
  child.parentIds=['player',wife.id];child.education={stage};child.career.title='Seeking Work';
  s.people[child.id]=child;s.relations.childIds.push(child.id);
  assert.equal(divorceChildren(s,wife.id).length,expected,`18, stage ${stage}`);
}
console.log('UK child support: CMS basic/basic-plus tiers to the £3,000/week cap, past 16 only in qualifying education on the record, sourced/modelled parts named.');
