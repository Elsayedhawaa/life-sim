// era-c1 0029: "Junior Analyst / Teller" is offered only where there is a counter; elsewhere the entry rung reads "Junior Financial Analyst", same pay.
import {listAvailableJobs} from '../src/systems/careerEducationEngine.js';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const NO=/^efg hermes|^goldman sachs|^morgan stanley|^fidelity|^pwc|^deloitte|^allianz|^public investment fund|^difc partners|^mubadala|^manulife|^sun life|^brascan|^brookfield|^julius baer|^swiss re|^zurich insurance|^mnt-halan|^n26|^revolut|^nubank|canary wharf/i;
const C=['usa','egy','gbr','deu','sau','uae','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
const bad=[],dup=[];let tellers=0,changed=0;
for(const c of C)for(const y of [1960,1978,1995,1997,2010,2026]){
 const S=createNewLifeState({seed:3,country:c,birthYear:1960,gender:'m'});ensureExtendedState(S);S.year=y;S.player.age=y-1960;
 const jobs=listAvailableJobs(S);
 for(const j of jobs){const e=j.employer||'';if(/Teller/.test(j.title)){tellers++;if(NO.test(e))bad.push(`${c}|${y} ${j.title} @ ${e}`)}if(j.title==='Junior Financial Analyst'){changed++;if(!NO.test(e))bad.push(`${c}|${y} Junior Financial Analyst @ ${e}`)}}
 const t=jobs.map(j=>j.title);if(new Set(t).size!==t.length)dup.push(c+'|'+y);
}
check('no Teller row at an employer with no counter: '+bad.slice(0,3).join('; '),bad.length===0);
check('Teller rows still exist at counter banks ('+tellers+') and the new title is used ('+changed+')',tellers>0&&changed>0);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
