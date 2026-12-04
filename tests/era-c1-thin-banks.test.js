// era-c1 0025: uae, nld, bra and ind each offer at least three banks on the banking track at 1978 and 1995, from sourced founding years.
const {employerCandidates,getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
const {employerDisplayName,employerFoundedYear}=await import('../src/data/employerFounded.js');
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const banks=(c,y)=>{const S=new Set();for(const [id,t] of Object.entries(getMergedCareerTracks(y)))if(t.industry==='banking')employerCandidates(c,y,id,t.industry).forEach(n=>S.add(n));return S;};
for(const c of ['uae','nld','bra','ind'])for(const y of [1978,1995])check(`${c} ${y} has at least 3 banks: ${[...banks(c,y)]}`,banks(c,y).size>=3);
const Y={'Commercial Bank of Dubai':1969,'RAKBANK':1976,'Algemene Bank Nederland':1964,'Amsterdam-Rotterdam Bank':1964,'Banco do Brasil':1808,'Caixa Econômica Federal':1861,'Punjab National Bank':1894,'Bank of Baroda':1908};
check('founding years as sourced',Object.entries(Y).every(([n,y])=>employerFoundedYear(n)===y));
check('RAKBANK is not offered in 1975, CBD is not offered in 1968',!banks('uae',1975).has('RAKBANK')&&!banks('uae',1968).has('Commercial Bank of Dubai')&&banks('uae',1976).has('RAKBANK'));
check('ABN and AMRO read ABN AMRO from 1991 and never beside it',employerDisplayName('Algemene Bank Nederland',1990)==='Algemene Bank Nederland'&&employerDisplayName('Amsterdam-Rotterdam Bank',1991)==='ABN AMRO'&&[1991,1995,2010,2026].every(y=>[...banks('nld',y)].filter(n=>/ABN|Amsterdam-Rotterdam|Algemene/.test(n)).length===1));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
