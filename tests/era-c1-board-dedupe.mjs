#!/usr/bin/env node
/* era-c1 0001: one employer, one name, one row on the 1997 Egyptian board. Before: "Junior Analyst / Teller, NBE (National Bank of Egypt)" 618 and
   "Junior Analyst, National Bank of Egypt" 393 both listed. After: only the core finance row. */
const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(String(k),String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {listAvailableJobs}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const mk=()=>{const S=createNewLifeState({seed:777,country:'egy',birthYear:1975,familyTier:'middle',gender:'m',ambition:'family'});ensureExtendedState(S);S.year=1997;S.month=1;S.player.age=22;S.education.stage='graduated_high';S.education.degrees=['business'];return S;};
const S=mk();const jobs=listAvailableJobs(S);
const nbe=jobs.filter(j=>/national bank of egypt|nbe/i.test(j.employer));
check('the National Bank of Egypt is listed once in 1997',nbe.length===1,nbe.map(j=>`${j.title} ${j.employer} ${j.monthlyGross}`).join(' / '));
check('the surviving row is the core finance track',nbe[0]?.track==='finance');
const S2=mk();S2.career.trackExperience.business=3;
check('a player with experience on the V1 business track still sees it',listAvailableJobs(S2).some(j=>j.track==='business'));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
