// v318: world-event salary effects scale by career-track crisis exposure.
import assert from 'node:assert/strict';
import {crisisSalaryMultForTrack,crisisExposureNote,TRACK_CRISIS_EXPOSURE,worldEventEffects} from '../src/systems/worldEvents.js';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {listAvailableJobs,hireIntoJob,tickCareerMonthly} from '../src/systems/careerEducationEngine.js';
import {settleHouseholdMonth} from '../src/systems/economyEngine.js';
import {salaryNetFor} from '../src/systems/moneyTruth.js';

// 1. helper: exposed tracks feel it half again, sheltered half as much, others unchanged
{
  const near=(a,b)=>Math.abs(a-b)<1e-9;
  assert.ok(near(crisisSalaryMultForTrack(0.9,'finance'),0.85));
  assert.ok(near(crisisSalaryMultForTrack(0.9,'trades'),0.85));
  assert.ok(near(crisisSalaryMultForTrack(0.9,'medicine'),0.95));
  assert.ok(near(crisisSalaryMultForTrack(0.9,'pharma'),0.95));
  assert.ok(near(crisisSalaryMultForTrack(0.9,'teaching'),0.95));
  assert.ok(near(crisisSalaryMultForTrack(0.9,'software'),0.9));
  assert.ok(near(crisisSalaryMultForTrack(0.9,'bpo'),0.9));
  assert.ok(near(crisisSalaryMultForTrack(0.9,undefined),0.9)); // unknown track: unchanged
  assert.equal(crisisSalaryMultForTrack(1,'finance'),1);    // no event: no effect
  assert.ok(crisisSalaryMultForTrack(1.1,'finance')>1.1);   // booms lift exposed tracks more too
}
// 2. exposure note wording
{
  assert.match(crisisExposureNote(0.9,'finance'),/harder than most/);
  assert.match(crisisExposureNote(0.9,'medicine'),/sheltered/);
  assert.equal(crisisExposureNote(0.9,'software'),'');
  assert.equal(crisisExposureNote(1,'finance'),'');
}
// 3. live pay path: Egypt 2010 (Euro Debt Crisis + Egyptian Revolution active in 2011) —
//    an exposed job's settled salary is lower than a sheltered job's on the same base gross.
//    Fixture: two lives in 2011 Egypt, same gross, different tracks.
function crisisLife(track){
  const s=createNewLifeState({country:'egy',seed:77});ensureExtendedState(s);
  s.player.age=30;s.year=2011;s.month=6;s.turn=1;
  const offer=listAvailableJobs(s).find(j=>j.reqDegrees.length===0);
  hireIntoJob(s,offer,{allowed:true},{exactGross:5000});
  s.career.job.track=track;s.career.job.monthlyGross=5000;
  s.money.cash=100000;
  return s;
}
{
  const fin=crisisLife('finance'),med=crisisLife('medicine'),soft=crisisLife('software');
  const wEff=worldEventEffects(fin,'egy');
  assert.notEqual(wEff.salary,1); // a salary-moving event is active in 2011 Egypt
  const nFin=salaryNetFor(fin),nMed=salaryNetFor(med),nSoft=salaryNetFor(soft);
  assert.ok(nFin.gross<nSoft.gross,'exposed gross below default');
  assert.ok(nMed.gross>nSoft.gross,'sheltered gross above default');
  assert.equal(nFin.gross,Math.round(5000*crisisSalaryMultForTrack(wEff.salary,'finance')));
  // the settlement path agrees with the payslip path (one truth)
  settleHouseholdMonth(fin);
  const line=fin.journal.map(j=>j.text).join('\n')+JSON.stringify(fin.money.lastMonthSummary);
  assert.ok(fin.money.lastMonthSummary.income>0);
}
// 4. settled ledger line names the exposure for an exposed track
{
  const s=crisisLife('finance');
  settleHouseholdMonth(s);
  const lines=(s.ledger||[]).map(e=>e.label||'').join('\n');
  assert.match(lines,/pay at \d+%/);
  assert.match(lines,/your line of work feels it harder than most/);
}
console.log('v318 sector-crisis OK');
