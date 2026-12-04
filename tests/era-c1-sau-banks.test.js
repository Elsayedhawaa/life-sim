// era-c1 0024: Saudi Arabia offers at least three banks on the banking track at 1978 and 1995, with National Commercial Bank (1953) and Saudi British Bank (1978) from their sourced years.
const {employerCandidates,getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
const {employerDisplayName,employerFoundedYear}=await import('../src/data/employerFounded.js');
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const banks=y=>{const S=new Set();for(const [id,t] of Object.entries(getMergedCareerTracks(y)))if(t.industry==='banking')employerCandidates('sau',y,id,t.industry).forEach(n=>S.add(n));return S;};
const b78=banks(1978),b95=banks(1995),b10=banks(2010),b26=banks(2026);
check('1978 has at least 3 Saudi banks incl. NCB and Saudi British Bank: '+[...b78],b78.size>=3&&b78.has('National Commercial Bank')&&b78.has('Saudi British Bank'));
check('1952 has neither (sourced founding years 1953 and 1978)',!banks(1952).has('National Commercial Bank')&&!banks(1977).has('Saudi British Bank')&&banks(1977).has('National Commercial Bank'));
check('1995 has at least 4',banks(1995).size>=4);
check('NCB reads Saudi National Bank (SNB) from 2021 and never beside it: '+[...b26],employerDisplayName('National Commercial Bank',2020)==='National Commercial Bank'&&employerDisplayName('National Commercial Bank',2021)==='Saudi National Bank (SNB)'&&!b26.has('National Commercial Bank')&&banks(2021).has('Saudi National Bank (SNB)')&&[...banks(2026)].filter(n=>/National/.test(n)).length===1);
check('Saudi British Bank reads Saudi Awwal Bank from 2023',employerDisplayName('Saudi British Bank',2022)==='Saudi British Bank'&&employerDisplayName('Saudi British Bank',2023)==='Saudi Awwal Bank'&&b26.has('Saudi Awwal Bank')&&!b26.has('Saudi British Bank'));
check('founding rows 1953 and 1978',employerFoundedYear('National Commercial Bank')===1953&&employerFoundedYear('Saudi British Bank')===1978);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
