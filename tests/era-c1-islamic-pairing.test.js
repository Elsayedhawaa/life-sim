#!/usr/bin/env node
/* era-c1 0002: Islamic banking is held by an Islamic bank. Before: 1997 Egypt listed "Junior Islamic Banking Specialist, EFG Hermes". */
const {employerCandidates,employerCanHold}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const e97=employerCandidates('egy',1997,'islamic_finance','banking');
check('1997 Egypt: EFG Hermes cannot hold Islamic banking',!e97.includes('EFG Hermes'),JSON.stringify(e97));
check('1997 Egypt: no conventional bank holds it',!e97.some(n=>/cib|national bank|nbe|misr|alexandria|aaib|british/i.test(n)),JSON.stringify(e97));
check('1997 Egypt: Faisal Islamic Bank of Egypt (est. 1977) holds it',e97.includes('Faisal Islamic Bank of Egypt'));
check('Faisal Islamic Bank is not offered before 1977',!employerCandidates('egy',1976,'islamic_finance','banking').includes('Faisal Islamic Bank of Egypt'));
check('conventional tracks are untouched: EFG Hermes still holds investment',employerCanHold('EFG Hermes','investment'));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
