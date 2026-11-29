// v319: applicant age feeds the one interview rule (disclosed ageism curve).
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {scoreJobInterview,resolveJobInterview,listAvailableJobs,checkJobApplication} from '../src/systems/careerEducationEngine.js';

function life(age){
  const s=createNewLifeState({country:'egy',year:2010,name:'Age Probe',gender:'male'});
  ensureExtendedState(s);
  s.skills=s.skills||{};
  s.player.age=age;
  s.player.vitals.smarts=50;
  s.player.vitals.charisma=50;
  s.career.yearsExperience=3;
  s.skills.charisma=45;
  s.skills.wasta=35;
  return s;
}
const offer={employer:'Test Co',title:'Analyst',track:'finance',monthlyGross:6000,reqDegrees:[],qualifiedByDegree:true};

// 1. same candidate, same seed: over-50 scores lower by the disclosed curve
{
  const young=life(25), older=life(65);
  young.rngState=older.rngState=12345;
  const a=scoreJobInterview(young,offer);
  young.rngState=older.rngState=12345;
  const b=scoreJobInterview(older,offer);
  const near=(x,y)=>Math.abs(x-y)<1e-9;
  assert.ok(near(a.score-b.score,6)); // 15 years over 50 x 0.4, under the -8 cap
  assert.ok(near(b.agePenalty,6));
  assert.equal(a.agePenalty,0);
}
// 2. penalty caps at −8
{
  const s=life(90); s.rngState=7;
  const r=scoreJobInterview(s,offer);
  assert.ok(Math.abs(r.agePenalty-8)<1e-9);
}
// 3. borderline rejection names the age when it cost the offer
{
  // find a seed where the older applicant lands just under 46
  let hit=null;
  for(let seed=1;seed<20000&&!hit;seed++){
    const s=life(60); s.rngState=seed;
    const r=scoreJobInterview(s,offer);
    if(!r.hired&&r.ageCostThem) hit={s,r};
  }
  assert.ok(hit,'expected a seed where age costs the offer');
  assert.match(hit.r.reason,/weighed your age \(60\) against you/);
  assert.match(hit.r.reason,/without that, the offer was yours/);
  // the same seed at 25 clears the bar and shows no age line
  const y=life(25); y.rngState=hit.s.rngState;
  const yr=scoreJobInterview(y,offer);
  assert.ok(yr.hired);
  assert.doesNotMatch(yr.reason,/weighed your age/);
}
// 4. rejection with plenty of margin stays silent about age
{
  const s=life(80);
  s.player.vitals.smarts=10; s.career.yearsExperience=0; s.skills.charisma=10; s.skills.wasta=10;
  s.rngState=1;
  const r=scoreJobInterview(s,offer);
  assert.ok(!r.hired);
  assert.equal(r.ageCostThem,false);
  assert.doesNotMatch(r.reason,/weighed your age/);
}
// 5. the interview-scene path tells the same story (no divergent reason)
{
  const probe=life(60);
  const jobs=listAvailableJobs(probe);
  const open=jobs.filter(j=>checkJobApplication(probe,j).ok);
  assert.ok(open.length>0,'expected at least one listing the probe can apply for');
  let hit=null;
  for(let seed=1;seed<20000&&!hit;seed++){
    for(const job of open.slice(0,5)){
      const s=life(60); s.rngState=seed;
      const r=resolveJobInterview(s,{...job},'preparation');
      if(!r.hired&&/weighed your age/.test(r.msg||'')) { hit=r; break; }
    }
  }
  assert.ok(hit,'expected a scene-path rejection that names age');
}
console.log('v319 age-hiring OK');
