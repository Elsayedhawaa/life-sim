// v322: NPC retirement timing reads actual savings (early from 60 with 5x
// annual income, delayed past 64 when under 1x, hard stop at 70).
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {tickNpcAutonomyYearly} from '../src/systems/soulEngine.js';

function life(){
  const s=createNewLifeState({country:'egy',year:2010,month:3,name:'Probe',gender:'male'});
  ensureExtendedState(s);
  return s;
}
const father=s=>s.people[s.relations.fatherId];
function setWorker(p,{age,income,savings,materialism=50}){
  p.age=age; p.alive=true;
  p.career=p.career||{};
  p.career.title='Department Manager';
  p.career.monthlyIncomeNative=income;
  p.career.savingsLocal=savings;
  p.traits=p.traits||{}; p.traits.materialism=materialism;
  delete p.career.retiredYear;
}
const jtext=s=>(s.journal||[]).map(j=>typeof j==='string'?j:j.text).join('\n');

// 1. rich 61-year-old father retires early, pension 52%, journalled
{
  const s=life(); const f=father(s);
  setWorker(f,{age:61,income:10000,savings:10000*12*6});
  tickNpcAutonomyYearly(s);
  assert.equal(f.career.title,'Retired');
  assert.equal(f.career.monthlyIncomeNative,5200);
  assert.equal(f.career.previousIncomeLocal,10000);
  assert.equal(f.career.retiredYear,s.year);
  assert.match(jtext(s),/retired early at 61/);
}
// 2. broke 65-year-old keeps working, note journalled once
{
  const s=life(); const f=father(s);
  setWorker(f,{age:65,income:8000,savings:20000}); // < 1x annual (96k)
  tickNpcAutonomyYearly(s);
  assert.equal(f.career.title,'Department Manager','still working');
  assert.ok(f.career.monthlyIncomeNative>0);
  assert.match(jtext(s),/keeps working/);
  const n1=(jtext(s).match(/keeps working/g)||[]).length;
  tickNpcAutonomyYearly(s);
  const n2=(jtext(s).match(/keeps working/g)||[]).length;
  assert.equal(n1,1); assert.equal(n2,1,'no yearly repeat of the keeps-working note');
  // and a worker past 62 still accrues savings
  assert.ok(f.career.savingsLocal>20000,'still saving while working');
}
// 3. broke 70-year-old retires regardless
{
  const s=life(); const f=father(s);
  setWorker(f,{age:70,income:8000,savings:1000});
  tickNpcAutonomyYearly(s);
  assert.equal(f.career.title,'Retired');
  assert.match(jtext(s),/finally retired at 70/);
}
// 4. ordinary 64-year-old (between 1x and 5x) retires as before
{
  const s=life(); const f=father(s);
  setWorker(f,{age:64,income:10000,savings:10000*12*2});
  tickNpcAutonomyYearly(s);
  assert.equal(f.career.title,'Retired');
  assert.equal(f.career.monthlyIncomeNative,5200);
  assert.match(jtext(s),/retired at 64/);
}
// 5. young worker untouched; retired NPCs not re-processed
{
  const s=life(); const f=father(s);
  setWorker(f,{age:45,income:10000,savings:10000*12*9}); // rich but under 60
  tickNpcAutonomyYearly(s);
  assert.equal(f.career.title,'Department Manager','no early retirement before 60');
  f.career.title='Retired'; f.career.monthlyIncomeNative=5200; f.career.retiredYear=2008;
  const before={...f.career};
  tickNpcAutonomyYearly(s);
  assert.equal(f.career.title,'Retired');
  assert.equal(f.career.retiredYear,2008,'not re-retired');
  assert.equal(f.career.monthlyIncomeNative,5200,'pension unchanged');
}
console.log('v322 parent-retirement OK');
