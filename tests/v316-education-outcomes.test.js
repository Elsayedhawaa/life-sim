// v316: funded education feeds grown children's first-job outcomes.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {tickNpcAutonomyYearly} from '../src/systems/soulEngine.js';

function lifeWithChild(age){
  const s=createNewLifeState({country:'gbr',seed:91});ensureExtendedState(s);
  s.player.age=45;s.year=2026;s.month=1;
  s.people.kid1={id:'kid1',firstName:'Maya',familyName:'Test',fullName:'Maya Test',gender:'f',
    age,birthYear:s.year-age,alive:true,role:'child',relationLabel:'Your daughter',
    residenceCountry:'gbr',city:'London',traits:{ambition:50,materialism:50,reliability:50},
    vitals:{smarts:80},rel:{affection:70,trust:70,resentment:0,memories:[],promises:[]},
    career:{title:'',monthlyIncomeNative:0}};
  s.relations.childIds=['kid1'];
  return s;
}
const kid=s=>s.people.kid1;

// 1. 18-22 label: no funded course -> School Leaver, not University Student
{
  const s=lifeWithChild(19);tickNpcAutonomyYearly(s);
  assert.equal(kid(s).career.title,'School Leaver');
}
// 2. active funded course -> University Student; paused course does not count
{
  const s=lifeWithChild(19);
  kid(s).parentFundedCourse={monthsRemaining:20,monthlyTuition:500,country:'gbr',paid:0,paused:false};
  tickNpcAutonomyYearly(s);assert.equal(kid(s).career.title,'University Student');
  const s2=lifeWithChild(19);
  kid(s2).parentFundedCourse={monthsRemaining:20,monthlyTuition:500,country:'gbr',paid:0,paused:true};
  tickNpcAutonomyYearly(s2);assert.equal(kid(s2).career.title,'School Leaver');
}
// 3. age 22 without funded education: unchanged baseline formula and title
{
  const s=lifeWithChild(22);tickNpcAutonomyYearly(s);
  assert.equal(kid(s).career.title,'Analyst'); // smarts 80 >= 78
  assert.ok(kid(s).career.monthlyIncomeNative>0);
  assert.match(s.journal[0].text,/finished school and started working/);
}
// 4. completed funded degree: graduate band (x1.35) and graduate title, journal names the cause
{
  const s=lifeWithChild(22);const base=lifeWithChild(22);
  kid(s).education={degree:'Game undergraduate course'};
  tickNpcAutonomyYearly(s);tickNpcAutonomyYearly(base);
  assert.equal(kid(s).career.title,'Graduate Analyst');
  assert.ok(Math.abs(kid(s).career.monthlyIncomeNative/kid(base).career.monthlyIncomeNative-1.35)<0.01);
  assert.match(s.journal[0].text,/graduated with the degree you funded/);
}
// 5. 6+ international years: x1.10 premium, no title change; fewer years: no premium
{
  const s=lifeWithChild(22);const base=lifeWithChild(22);
  kid(s).schoolHistory=Array.from({length:6},(_,i)=>({tier:'international'}));
  tickNpcAutonomyYearly(s);tickNpcAutonomyYearly(base);
  assert.equal(kid(s).career.title,kid(base).career.title);
  assert.ok(Math.abs(kid(s).career.monthlyIncomeNative/kid(base).career.monthlyIncomeNative-1.10)<0.01);
  assert.match(s.journal[0].text,/international schooling you funded/);
  const s2=lifeWithChild(22);
  kid(s2).schoolHistory=Array.from({length:5},()=>({tier:'international'}));
  tickNpcAutonomyYearly(s2);
  assert.equal(kid(s2).career.monthlyIncomeNative,kid(base).career.monthlyIncomeNative);
}
// 6. legacy guard: empty schoolHistory is ordinary schooling, not a punishment (same pay as no record)
{
  const s=lifeWithChild(22);kid(s).schoolHistory=[];
  const base=lifeWithChild(22);
  tickNpcAutonomyYearly(s);tickNpcAutonomyYearly(base);
  assert.equal(kid(s).career.monthlyIncomeNative,kid(base).career.monthlyIncomeNative);
}
console.log('v316 education-outcomes OK');
