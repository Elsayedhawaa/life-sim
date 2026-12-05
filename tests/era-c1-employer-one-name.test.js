#!/usr/bin/env node
/* era-c1 0020: one display name per employer, outside banks (banks are 0019). Before: a board could list "Amazon" and "Amazon (retail)", "Enppi" and "Enppi (petroleum)", "Dar Al-Handasah" and "Dar Al-Handasah (Arch.)", "Phillips Academy" and "Andover (Phillips Academy)", "NHS" and "NHS (public)", "Toronto General Hospital" and "Toronto General Hospital (UHN)", "VOIS" and "Vodafone Intelligent Solutions (VOIS)", "Vancouver General" and "Vancouver General Hospital" and 16 more short/full pairs: one employer twice. The bracket is a sector tag, not part of the name, so the bare name survives; for VOIS the bracket is the expansion, so the full name survives. */
const {employerCandidates,getMergedCareerTracks}=await import('../src/systems/careerEducationEngine.js');
const {employerDisplayName,employerFoundedYear,EMPLOYER_ONE_NAME:T}=await import('../src/data/employerFounded.js');
const EMPLOYER_ONE_NAME=T||[];
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const COUNTRIES=['usa','egy','gbr','deu','sau','uae','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
const YEARS=[1960,1970,1978,1990,1995,2000,2005,2010,2018,2026];
const seen=new Map();let dup=[];
for(const c of COUNTRIES){const S=new Set();for(const y of YEARS)for(const [id,t] of Object.entries(getMergedCareerTracks(y))){const a=employerCandidates(c,y,id,t.industry);if(new Set(a).size!==a.length)dup.push(`${c} ${y} ${id}`);a.forEach(n=>S.add(n));}seen.set(c,S);}
check('no cell lists the same name twice',dup.length===0,dup.slice(0,3).join(';'));
/* a bracketed name never sits beside its own bare name or its swapped form in one country. Exempt, each a dated rename picked by year and never both in one era: Facebook (Meta)/Meta (2021), the Bank of Alexandria rows (0019). */
const EXEMPT=new Set(['Facebook (Meta)|Meta','Bank of Alexandria (Intesa)|Bank of Alexandria']);
const bad=[];
for(const [c,S] of seen)for(const n of S){const m=/^(.*?)\s*\((.+)\)\s*$/.exec(n);if(!m)continue;for(const o of [m[1],m[2],`${m[2]} (${m[1]})`])if(S.has(o)&&!EXEMPT.has(n+'|'+o))bad.push(`${c}: "${n}" and "${o}"`);}
check('no country shows one employer as "Name" and "Name (tag)"',bad.length===0,bad.slice(0,6).join(' ; '));
const shown=[];for(const [c,S] of seen)for(const [a] of EMPLOYER_ONE_NAME)if(S.has(a))shown.push(c+': '+a);
/* short form against full form (token prefix) in one country: the same employer under a short and a full spelling. The pairs below are different entities on purpose (a branch, subsidiary, division, office or a dated rename, each with its own founding row, so a branch never inherits its parent's year); every other pair fails, so a new duplicate has to be decided. */
const DISTINCT=new Set([
  'IBM|IBM Consulting',
  'First National City Bank|The First National City Bank of New York',
  'Al-Ahram|Al-Ahram Printing Press',
  'NHS|NHS Guy\'s & St Thomas\'',
  'HSBC|HSBC Canary Wharf',
  'HSBC|HSBC UK',
  'DeepMind|DeepMind London',
  'Revolut|Revolut Canary Wharf',
  'STC Solutions|stc (Saudi Telecom)',
  'Al Tamimi & Co|Al Tamimi & Co Dubai',
  'Emirates|Emirates Telegraph Office',
  'Emirates|Emirates Group IT',
  'Emirates|Emirates Airline',
  'Emirates|Emirates Palace',
  'Emirates|Emirates NBD',
  'Majid Al Futtaim|Majid Al Futtaim Retail',
  'Talabat|Talabat HQ Dubai',
  'G42 Abu Dhabi|G42 Group',
  'ASML|ASML Veldhoven',
  'University of Tokyo|University of Tokyo Hospital',
  'Uppsala University|Uppsala University Hospital',
  'Koç Holding|Koç University Hospital',
  'Turkcell|Turkcell Global Bilgi']);
const norm=n=>n.toLowerCase().replace(/\([^)]*\)/g,' ').replace(/[&,.'’]/g,' ').replace(/\b(the|and|of|plc|ltd|inc|co|company|group|holding|holdings|companies)\b/g,' ').split(/\s+/).filter(Boolean);
const pre=[];
for(const [c,S] of seen){const a=[...S];for(const x of a)for(const z of a){if(x>=z)continue;const A=norm(x),B=norm(z);if(!A.length||!B.length)continue;const [sh,lo]=A.length<=B.length?[A,B]:[B,A];if(sh.join('').length>=3&&lo.slice(0,sh.length).join(' ')===sh.join(' ')&&!DISTINCT.has(x+'|'+z))pre.push(`${c}: "${x}" and "${z}"`);}}
check('no country shows one employer under a short and a full spelling',pre.length===0,pre.slice(0,6).join(' ; '));
check('no alias is ever shown',shown.length===0,shown.join(';'));
check('the table has 35 aliases and no target is itself an alias',EMPLOYER_ONE_NAME.length===35&&EMPLOYER_ONE_NAME.every(([a,t])=>a!==t&&!EMPLOYER_ONE_NAME.some(r=>r[0]===t))); /* era-c1 0049c added King Faisal Hospital -> King Faisal Specialist Hospital, so the count is 35 */
check('each alias reads as its target in every year 1960-2026',EMPLOYER_ONE_NAME.every(([a,t])=>{for(let y=1960;y<=2026;y++)if(employerDisplayName(a,y)!==t||employerDisplayName(t,y)!==t)return false;return true;}));
check('Amazon, Enppi, Dar Al-Handasah, Phillips Academy read bare',employerDisplayName('Amazon (retail)',2010)==='Amazon'&&employerDisplayName('Enppi (petroleum)',2010)==='Enppi'&&employerDisplayName('Dar Al-Handasah (Arch.)',2010)==='Dar Al-Handasah'&&employerDisplayName('Andover (Phillips Academy)',2010)==='Phillips Academy');
check('Meta still reads Facebook (Meta) before 2021 (dated rename untouched)',employerDisplayName('Meta',2015)==='Facebook (Meta)'&&employerDisplayName('Meta',2022)==='Meta');
check('tech and engineering arms read as their parent, in every year',[['Monzo Tech','Monzo'],['Zalando Tech Berlin','Zalando'],['N26 Engineering','N26'],['Thndr Investing','Thndr'],['Noon Tech','Noon'],['Paymob Egypt','Paymob']].every(([a,b])=>[1960,1990,2010,2026].every(y=>employerDisplayName(a,y)===b)));
check('ARM Holdings and ARM Cambridge read as ARM, Noon.com as Noon, from the family year',[1990,2010,2026].every(y=>employerDisplayName('ARM Holdings',y)==='ARM'&&employerDisplayName('ARM Cambridge',y)==='ARM')&&[2017,2026].every(y=>employerDisplayName('Noon.com',y)==='Noon')&&employerFoundedYear('ARM Holdings')===1990&&employerFoundedYear('ARM Cambridge')===1990&&employerFoundedYear('ARM')===1990&&employerFoundedYear('Noon.com')===2017&&employerFoundedYear('Noon')===2017);
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
