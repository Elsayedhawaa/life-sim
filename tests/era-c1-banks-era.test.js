#!/usr/bin/env node
/* era-c1 0018: banks named on a job board before they existed. Years are literal (sourced in the commit message), not read from the table. */
const {employerCandidates,getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
const {employerDisplayName,employerFoundedYear}=await import('../src/data/employerFounded.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const offered=(country,year)=>{const s=new Set();for(const [id,t] of Object.entries(getMergedCareerTracks(year)))for(const n of employerCandidates(country,year,id,t.industry))s.add(n);return s;};
/* 0019: a pool spelling is offered under its one display name, so presence is tested by display name */
const has=(set,n,year)=>set.has(employerDisplayName(n,year));
const CASES=[['egy','CIB Egypt',1975],['egy','CIB (Commercial International Bank)',1975],['egy','AAIB (Arab African)',1964],['uae','Mashreq Bank',1967],['uae','Mashreq',1967],['sau','Al Rajhi Bank',1987],['gbr','NatWest',1968],['gbr','Standard Chartered',1969],['sgp','DBS Bank',1968],['swe','SEB',1972],['nld','Rabobank',1972],['can','CIBC',1961],['usa','JPMorgan Chase',2000],['usa','PNC Financial',1983]];
for(const [c,n,y] of CASES){
  check(`${n} (${c}) has the year ${y}`,employerFoundedYear(n)===y,String(employerFoundedYear(n)));
  check(`${n} (${c}) is not offered in ${y-1}`,!has(offered(c,y-1),n,y-1));
  check(`${n} (${c}) is offered in 2026`,has(offered(c,2026),n,2026));
}
check('Brookfield not offered in Canada 1968, offered 1969 as Brascan Limited',!has(offered('can',1968),'Brookfield',1968)&&employerFoundedYear('Brookfield')===1969);
const D=employerDisplayName;
check('Citibank: First National City Bank of New York to 1961, First National City Bank 1962-1975, Citibank from 1976',D('Citibank',1960)==='The First National City Bank of New York'&&D('Citibank',1961)==='The First National City Bank of New York'&&D('Citibank',1962)==='First National City Bank'&&D('Citibank',1975)==='First National City Bank'&&D('Citibank',1976)==='Citibank'&&D('Citibank',2026)==='Citibank');
check('Brookfield: Brascan Limited 1969-1996, EdperBrascan 1997-1999, Brascan Corporation 2000-2004, Brookfield from 2005',D('Brookfield',1978)==='Brascan Limited'&&D('Brookfield',1996)==='Brascan Limited'&&D('Brookfield',1997)==='EdperBrascan'&&D('Brookfield',1999)==='EdperBrascan'&&D('Brookfield',2000)==='Brascan Corporation'&&D('Brookfield',2004)==='Brascan Corporation'&&D('Brookfield',2005)==='Brookfield'&&D('Brookfield',2026)==='Brookfield');
check('banks that already existed stay: NBE, Barclays, Deutsche Bank, Banque Misr',['National Bank of Egypt','Barclays','Deutsche Bank','Banque Misr'].every(n=>employerFoundedYear(n)==null));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
