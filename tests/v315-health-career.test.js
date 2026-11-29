// v315: health feeds back into monthly work performance (tickCareerMonthly).
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {listAvailableJobs,hireIntoJob,tickCareerMonthly} from '../src/systems/careerEducationEngine.js';

function employedLife(){
  const s=createNewLifeState({country:'gbr',seed:77});ensureExtendedState(s);
  s.player.age=30;s.year=2026;s.month=1;
  const offer=listAvailableJobs(s).find(j=>j.reqDegrees.length===0);
  hireIntoJob(s,offer,{allowed:true},{exactGross:offer.monthlyGross});
  s.career.job.workMode='normal';s.career.job.performance=60;
  return s;
}
const careerJournals=s=>s.journal.filter(j=>j.category==='career'&&/health/i.test(j.text));

// 1. healthy: no drag, no tier, no journal
{
  const s=employedLife();s.player.vitals.health=80;
  tickCareerMonthly(s);
  assert.equal(s.career.job.healthPerfDrag,0);
  assert.equal(s.career.job.performance,60.4); // only the balanced-pace drift
  assert.equal(careerJournals(s).length,0);
}
// 2. health < 30: heavy drag 1/mo, attendance dragged, journal once per tier change
{
  const s=employedLife();s.player.vitals.health=20;
  tickCareerMonthly(s);
  assert.equal(s.career.job.healthPerfDrag,1);
  assert.equal(s.career.job.healthDragTier,'heavy');
  assert.equal(s.career.job.performance,59.4); // +0.4 pace, -1 health
  assert.equal(careerJournals(s).length,1);
  tickCareerMonthly(s); // same tier: no second line
  assert.equal(careerJournals(s).length,1);
  assert.equal(s.career.job.performance,58.8); // 59.4 + 0.4 pace - 1 health
}
// 3. health 30-49: light drag 0.5/mo
{
  const s=employedLife();s.player.vitals.health=40;
  tickCareerMonthly(s);
  assert.equal(s.career.job.healthPerfDrag,.5);
  assert.equal(s.career.job.healthDragTier,'light');
  assert.equal(s.career.job.performance,59.9);
}
// 4. unmanaged serious conditions add 0.25 each, capped at 0.75; managed ones do not
{
  const s=employedLife();s.player.vitals.health=70;
  s.medical.conditions.push({id:'heart_disease',managed:false},{id:'copd',managed:false},{id:'ckd',managed:false},{id:'dementia',managed:false},{id:'stroke_recovery',managed:true});
  tickCareerMonthly(s);
  assert.equal(s.career.job.healthPerfDrag,.75); // capped, managed one ignored
  assert.equal(s.career.job.performance,59.65);
}
// 5. recovery lifts the drag and journals the lift
{
  const s=employedLife();s.player.vitals.health=20;
  tickCareerMonthly(s);
  s.player.vitals.health=90;
  tickCareerMonthly(s);
  assert.equal(s.career.job.healthPerfDrag,0);
  assert.equal(s.career.job.healthDragTier,'none');
  assert.match(careerJournals(s).at(0).text,/has lifted/); // journal is newest-first
}
// 6. clamp floor: drag cannot push performance below 0
{
  const s=employedLife();s.player.vitals.health=10;s.career.job.performance=0.5;
  tickCareerMonthly(s);
  assert.equal(s.career.job.performance,0);
}
console.log('v315 health-career feedback OK');
