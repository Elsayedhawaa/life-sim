#!/usr/bin/env node
/* era-c1 0005: hours by sector. Before: every office role printed the statutory 48 in Egypt. */
const {weeklyHoursForTrack}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
check('Egypt bank desk (finance) 40 not 48',weeklyHoursForTrack('finance',48)===40,weeklyHoursForTrack('finance',48));
check('Egypt software 40',weeklyHoursForTrack('software',48)===40);
check('Egypt university post 34',weeklyHoursForTrack('academia',48)===34);
check('retail stays at the statutory 48',weeklyHoursForTrack('entry',48)===48&&weeklyHoursForTrack('trades',48)===48);
check('law and engineering sites stay 48',weeklyHoursForTrack('law',48)===48&&weeklyHoursForTrack('engineering',48)===48);
check('a shorter statutory week is not raised (Australia 38)',weeklyHoursForTrack('finance',38)===38);
check('existing rules unchanged: resident 64, teacher 32, pilot 40',weeklyHoursForTrack('surgery',48)===64&&weeklyHoursForTrack('teaching',48)===32&&weeklyHoursForTrack('aviation',48)===40);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
