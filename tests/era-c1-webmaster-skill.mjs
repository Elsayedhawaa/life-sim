#!/usr/bin/env node
/* era-c1 0004: Webmaster asks for coding. Before: a business graduate with no experience was "Open to you". */
const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(String(k),String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {listAvailableJobs,jobEligibility}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const mk=(deg,exp)=>{const S=createNewLifeState({seed:777,country:'egy',birthYear:1975,familyTier:'middle',gender:'m',ambition:'family'});ensureExtendedState(S);S.year=1997;S.month=1;S.player.age=22;S.education.stage='graduated_high';S.education.degrees=deg;Object.assign(S.career.trackExperience,exp||{});return S;};
const web=S=>listAvailableJobs(S).find(j=>j.track==='web_development');
let S=mk(['business']);check('webmaster is still on the 1997 board',!!web(S));
check('a business graduate with no code is not open to it',web(S)&&!jobEligibility(S,web(S)).eligible,JSON.stringify(jobEligibility(S,web(S)).rows.filter(r=>!r.met).map(r=>r.label)));
S=mk(['cs']);check('a computer science graduate is open to it',jobEligibility(S,web(S)).eligible);
S=mk(['business'],{legacy_pc_support:2});check('a business graduate who has worked PC support is open to it',jobEligibility(S,web(S)).eligible);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
