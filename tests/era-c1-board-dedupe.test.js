/* era-c1 0001: one employer, one name, one row on the 1997 Egyptian board. Before: "Junior Analyst / Teller, NBE (National Bank of Egypt)" 618 and
   "Junior Analyst, National Bank of Egypt" 393 both listed. After: only the core finance row. */
const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(String(k),String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {listAvailableJobs}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,c,x='')=>{console.log(`${c?'PASS':'FAIL'} ${n}${x?' | '+x:''}`);if(!c)fail++;};
const mk=()=>{const S=createNewLifeState({seed:777,country:'egy',birthYear:1975,familyTier:'middle',gender:'m',ambition:'family'});ensureExtendedState(S);S.year=1997;S.month=1;S.player.age=22;S.education.stage='graduated_high';S.education.degrees=['business'];return S;};
/* era-c1 0019: with one display name per bank the 1997 employer pick moved (finance now EFG Hermes, no National Bank of Egypt row at all in this seed), so "listed exactly once" no longer pins the intent. The intent is "never listed twice": checked for every year 1990-2010 on the same seed, and 1997 itself still passes. Before 0019 the 1997 count was 1 (core finance row). */
for(let y=1990;y<=2010;y++){const Sy=mk();Sy.year=y;Sy.player.age=y-1975;const nbe=listAvailableJobs(Sy).filter(j=>/national bank of egypt|nbe/i.test(j.employer));
check(`the National Bank of Egypt is listed at most once in ${y}`,nbe.length<=1,nbe.map(j=>`${j.title} ${j.employer} ${j.monthlyGross}`).join(' / '));}
const S2=mk();S2.career.trackExperience.business=3;
check('a player with experience on the V1 business track still sees it',listAvailableJobs(S2).some(j=>j.track==='business'));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
