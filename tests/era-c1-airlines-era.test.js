// era-c1 0027: Virgin Atlantic from 1984, easyJet from 1995 and British Airways from 1974 (sourced in employerFounded.js).
const {employerCandidates,getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
const {employerFoundedYear}=await import('../src/data/employerFounded.js');
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const offered=(c,y)=>{const S=new Set();for(const [id,t] of Object.entries(getMergedCareerTracks(y)))employerCandidates(c,y,id,t.industry).forEach(n=>S.add(n));return S;};
check('founding years 1984, 1995, 1974',employerFoundedYear('Virgin Atlantic')===1984&&employerFoundedYear('easyJet')===1995&&employerFoundedYear('British Airways')===1974);
check('Virgin Atlantic not offered in 1983, easyJet not in 1994, British Airways not in 1973',!offered('gbr',1983).has('Virgin Atlantic')&&!offered('gbr',1994).has('easyJet')&&!offered('gbr',1973).has('British Airways'));
check('each is offered from its year',offered('gbr',1984).has('Virgin Atlantic')&&offered('gbr',1995).has('easyJet')&&offered('gbr',1974).has('British Airways'));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
