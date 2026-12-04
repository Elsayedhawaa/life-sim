#!/usr/bin/env node
/* era-c1 0003: a quantitative risk seat is not a retail-bank desk. Before: 1997 Egypt listed "Junior Quantitative Risk Specialist, Bank of Alexandria". */
const {employerCandidates}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
for(const y of [1997,2026]){const e=employerCandidates('egy',y,'quant_risk','banking');
check(`${y}: no retail bank holds quant risk`,!e.some(n=>/alexandria|national bank|nbe|misr|cib|aaib|british|credit agricole|mashreq|ahli united|adib/i.test(n)),JSON.stringify(e));
check(`${y}: EFG Hermes holds it`,e.includes('EFG Hermes'));}
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
