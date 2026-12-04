// era-c1 0026: uae, jpn and tur offer two or more store employers at 1960 (uae 1978: three), from sourced founding years.
const {employerCandidates}=await import('../src/systems/careerEducationEngine.js');
const {employerFoundedYear}=await import('../src/data/employerFounded.js');
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const t=(c,y)=>employerCandidates(c,y,'trades');
check('jpn 1960 has at least 2 and 1978 at least 3 (0027: Lawson opens in 1975, so 1960 has the two department stores): '+t('jpn',1960),t('jpn',1960).length>=2&&t('jpn',1978).length>=3&&t('jpn',1960).includes('Takashimaya')&&t('jpn',1960).includes('Mitsukoshi'));
check('tur 1960 has at least 2 and 1978 at least 3',t('tur',1960).length>=2&&t('tur',1978).length>=3&&t('tur',1960).includes('Vakko')&&!t('tur',1970).includes('Beymen')&&t('tur',1978).includes('Beymen'));
check('uae 1978 has at least 2 (0027: Lulu opens in 1995, so 1978 has the two sourced chains) and Spinneys Dubai and Choithrams open in 1962 and 1974',t('uae',1978).length>=2&&!t('uae',1961).includes('Spinneys Dubai')&&t('uae',1962).includes('Spinneys Dubai')&&!t('uae',1973).includes('Choithrams')&&t('uae',1974).includes('Choithrams'));
const Y={'Spinneys Dubai':1962,'Choithrams':1974,'Takashimaya':1831,'Mitsukoshi':1673,'Vakko':1934,'Beymen':1971};
check('founding years as sourced',Object.entries(Y).every(([n,y])=>employerFoundedYear(n)===y));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
