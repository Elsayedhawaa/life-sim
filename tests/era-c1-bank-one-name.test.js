#!/usr/bin/env node
/* era-c1 0019: one display name per bank. Before: the pools carried "Mashreq Bank" and "Mashreq", "NBE (National Bank of Egypt)" and "National Bank of Egypt", CIB under three spellings, RBC under three, BMO under two, SNB under two, and the pick index showed one or the other by year. */
const {employerCandidates,getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
const {employerDisplayName,BANK_ONE_NAME:T}=await import('../src/data/employerFounded.js');const BANK_ONE_NAME=T||[];
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const COUNTRIES=['usa','egy','gbr','deu','sau','uae','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
const YEARS=[1960,1970,1978,1990,1995,2000,2005,2010,2018,2026];
const seen=new Map(); // country -> Set of display names over every era and track
let dupInCell=[];
for(const c of COUNTRIES){const S=new Set();for(const y of YEARS)for(const [id,t] of Object.entries(getMergedCareerTracks(y))){const a=employerCandidates(c,y,id,t.industry);if(new Set(a).size!==a.length)dupInCell.push(`${c} ${y} ${id}`);a.forEach(n=>S.add(n));}seen.set(c,S);}
check('no cell lists the same name twice',dupInCell.length===0,dupInCell.slice(0,3).join(';'));
const key=n=>n.toLowerCase().replace(/\([^)]*\)/g,'').replace(/\bbank\b/g,'').replace(/[^a-z0-9]/g,'');
const BANKISH=/bank|banco|banque|banca|\bCIB|\bNBE|\bRBC|\bBMO|\bSNB|\bADCB|mashreq|hsbc|barclays|natwest|lloyds|chase|citi|wells fargo|PNC|scotia|westpac|\bANZ\b|\bNAB\b|commerz|sparkasse|rabo|\bSEB\b|handelsbanken|swedbank|\bUOB|\bDBS|OCBC|\bSBI\b|HDFC|ICICI|\bUBS\b|mufg|mizuho|unicredit|intesa|BNP|abn amro|\bING\b|crédit|société|goldman|morgan stanley|fidelity/i;
const bad=[];
for(const [c,S0] of seen){const S=new Set([...S0].filter(n=>BANKISH.test(n)));const names=[...S];
  for(const n of names){const m=/^(.*?)\s*\((.+)\)\s*$/.exec(n);if(m){for(const other of [m[1],m[2]])if(S.has(other))bad.push(`${c}: "${n}" and "${other}"`);const swapped=`${m[2]} (${m[1]})`;if(S.has(swapped))bad.push(`${c}: "${n}" and "${swapped}"`);}}
  const byKey=new Map();for(const n of names){const k=key(n);if(k.length<3)continue;(byKey.get(k)||byKey.set(k,[]).get(k)).push(n);}
  for(const [k,v] of byKey)if(v.length>1&&!v.some(x=>/typing|photo|travel|data|newspaper|computer|electronics|telephone|postal/i.test(x)))bad.push(`${c}: ${v.join(' / ')}`);}
check('no country shows one bank under two display names in any era',bad.length===0,bad.slice(0,6).join(' ; '));
const aliases=BANK_ONE_NAME.map(r=>r[0]);const shownAliases=[];
for(const [c,S] of seen)for(const a of aliases)if(S.has(a))shownAliases.push(c+': '+a);
check('no alias is ever shown as a display name',shownAliases.length===0,shownAliases.join(';'));
check('the table has the nine aliases and every target is a full pool name',BANK_ONE_NAME.length===9&&BANK_ONE_NAME.every(([a,t])=>a!==t&&!BANK_ONE_NAME.some(r=>r[0]===t)));
check('Mashreq reads Mashreq Bank in every year (UAE Islamic card at 2010 and 2026)',[1978,2010,2026].every(y=>employerDisplayName('Mashreq',y)==='Mashreq Bank'&&employerDisplayName('Mashreq Bank',y)==='Mashreq Bank'));
check('NBE (National Bank of Egypt) reads National Bank of Egypt',employerDisplayName('NBE (National Bank of Egypt)',2010)==='National Bank of Egypt');
check('CIB spellings read CIB (Commercial International Bank)',['CIB Egypt','Commercial International Bank (CIB)','CIB (Commercial International Bank)'].every(n=>employerDisplayName(n,2010)==='CIB (Commercial International Bank)'));
check('Nubank (tech) reads Nubank; RBC spellings read Royal Bank of Canada; BMO reads BMO (Bank of Montreal); SNB reads Saudi National Bank (SNB)',['RBC','Royal Bank of Canada (RBC)','Royal Bank of Canada'].every(n=>employerDisplayName(n,2010)==='Royal Bank of Canada')&&employerDisplayName('BMO',2010)==='BMO (Bank of Montreal)'&&employerDisplayName('SNB (Saudi National Bank)',2026)==='Saudi National Bank (SNB)'&&employerDisplayName('Nubank (tech)',2026)==='Nubank');
/* sourced renames stay: an alias and its target never differ across eras, and the dated renames keep their exact names */
check('alias and target read the same in every year 1960-2026',BANK_ONE_NAME.every(([a,t])=>{for(let y=1960;y<=2026;y++)if(employerDisplayName(a,y)!==employerDisplayName(t,y))return false;return true;}));
const names=n=>[...new Set(Array.from({length:67},(_,i)=>employerDisplayName(n,1960+i)))];
check('dated renames unchanged: HSBC Egypt 3 names, the three Bank of Alexandria rows read Bank of Alexandria / (Intesa) 2007-09 / AlexBank 2010 on, Citibank 3, Brookfield 4',names('HSBC Egypt').length===3&&['Bank of Alexandria','Bank of Alexandria (Intesa)','AlexBank'].every(n=>[1960,2006,2007,2009,2010,2026].map(y=>employerDisplayName(n,y)).join('|')==='Bank of Alexandria|Bank of Alexandria|Bank of Alexandria (Intesa)|Bank of Alexandria (Intesa)|AlexBank|AlexBank')&&names('Citibank').length===3&&names('Brookfield').length===4);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
