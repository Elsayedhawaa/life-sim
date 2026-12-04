#!/usr/bin/env node
/* era-c1 0011: the Islamic-banking refusal is per bank, not per country. Before: UAE 1978 had no Islamic row (Mashreq refused by an Egypt-only regex, DIB missing), UAE 1995+ paired it with conventional UAE, and US/UK/India/Switzerland paired it with Citibank, Barclays, SBI, Swiss Re. */
const {employerCandidates}=await import('../src/systems/careerEducationEngine.js');
const {islamicBankingEntry,ISLAMIC_BANKING_EMPLOYERS}=await import('../src/data/islamicBankingBasis.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const c=(k,y)=>employerCandidates(k,y,'islamic_finance','banking');
check('UAE 1974: nothing (DIB opens 15 Sep 1975)',c('uae',1974).length===0,JSON.stringify(c('uae',1974)));
check('UAE 1978: Dubai Islamic Bank holds it',JSON.stringify(c('uae',1978))===JSON.stringify(['Dubai Islamic Bank']),JSON.stringify(c('uae',1978)));
check('UAE 2008: Mashreq (window since 2009) not yet; UAE never (no sourced Islamic start year)',!c('uae',2008).some(n=>/mashreq/i.test(n)),JSON.stringify(c('uae',2008)));
check('UAE 2010 and 2026: Mashreq in, UAE out',c('uae',2010).some(n=>/mashreq/i.test(n))&&[1995,2010,2026].every(y=>!c('uae',y).some(n=>/commercial/i.test(n))),JSON.stringify(c('uae',2010)));
check('UK 2002: none; 2003 HSBC; 2004 Islamic Bank of Britain; 2015 Al Rayan Bank',c('gbr',2002).length===0&&c('gbr',2003).includes('HSBC')&&c('gbr',2004).includes('Islamic Bank of Britain')&&c('gbr',2015).includes('Al Rayan Bank')&&!c('gbr',2026).includes('Islamic Bank of Britain'),JSON.stringify([c('gbr',2002),c('gbr',2003),c('gbr',2004),c('gbr',2015)]));
check('UK 1978 and 1995: no bank had one (Barclays, Standard Chartered out)',c('gbr',1978).length===0&&c('gbr',1995).length===0);
check('HSBC Egypt is not the UK Amanah window',!c('egy',2026).some(n=>/hsbc/i.test(n)));
check('Mashreq Egypt is not the UAE window',!c('egy',2026).some(n=>/mashreq/i.test(n)));
check('KSA 1986: no Islamic bank yet; 1987 Al Rajhi',c('sau',1986).length===0&&c('sau',1987).includes('Al Rajhi Bank'),JSON.stringify([c('sau',1986),c('sau',1987)]));
check('KSA 2005: Riyad Bank (conventional, no sourced start) is out; 2006 Alinma in',!c('sau',2005).includes('Riyad Bank')&&c('sau',2006).includes('Alinma Bank'));
check('Egypt unchanged: Faisal 1977, ADIB Egypt 2007',c('egy',1978).join()==='Faisal Islamic Bank of Egypt'&&c('egy',2010).includes('ADIB Egypt'));
for(const k of ['usa','ind','che','deu','jpn','can','aus','fra','ita','nld','bra','sgp'])check(k+': no conventional bank holds it, 2026',c(k,2026).length===0,JSON.stringify(c(k,2026)));
check('every entry names a source and a basis',ISLAMIC_BANKING_EMPLOYERS.every(e=>e.source&&['sourced','estimate'].includes(e.basis)&&e.from>1900));
check('lookup is by bank name only',!!islamicBankingEntry('Dubai Islamic Bank')&&!islamicBankingEntry('Citibank'));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
