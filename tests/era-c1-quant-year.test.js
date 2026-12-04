#!/usr/bin/env node
/* era-c1 0006: quant_risk is not on the Egyptian board before 2009 (estimate, CBE Basel strategy Oct 2009). Before: present from 1985. */
const {getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
check('Egypt 1997: no quant_risk track',!getMergedCareerTracks(1997,'egy').quant_risk);
check('Egypt 2008: still absent',!getMergedCareerTracks(2008,'egy').quant_risk);
check('Egypt 2009: present',!!getMergedCareerTracks(2009,'egy').quant_risk);
check('another country keeps the catalogue year (USA 1997 present)',!!getMergedCareerTracks(1997,'usa').quant_risk);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
