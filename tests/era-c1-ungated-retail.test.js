// era-c1 0027: Lulu Hypermarket and Lulu Group International from 1995, Lawson (Japan) from 1975, Migros Turkey from 1954.
const {employerCandidates}=await import('../src/systems/careerEducationEngine.js');
const {employerFoundedYear}=await import('../src/data/employerFounded.js');
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const t=(c,y)=>employerCandidates(c,y,'trades');
check('founding years 1995, 1995, 1975, 1954',employerFoundedYear('Lulu Hypermarket')===1995&&employerFoundedYear('Lulu Group International')===1995&&employerFoundedYear('Lawson')===1975&&employerFoundedYear('Migros Turkey')===1954);
check('Lulu is not offered in 1994 and is offered in 1995',!t('uae',1994).includes('Lulu Hypermarket')&&t('uae',1995).includes('Lulu Hypermarket')&&![1960,1978,1994].some(y=>[...['sales','trades']].some(tr=>employerCandidates('uae',y,tr).includes('Lulu Group International'))));
check('uae 1960 names no supermarket: '+t('uae',1960),t('uae',1960).every(n=>!/Lulu|Spinneys|Choithrams|Majid/.test(n)));
check('Lawson is not offered in 1974 and is offered in 1975',!t('jpn',1974).includes('Lawson')&&t('jpn',1975).includes('Lawson'));
check('Migros Turkey is offered in 1960 and not in 1953',t('tur',1960).includes('Migros Turkey')&&!t('tur',1953).includes('Migros Turkey'));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
