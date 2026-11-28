/* Diagnostic, not a test: manager-run venture over 24-36 months, per seed.
   usage: node scripts/probe-manager-run.mjs accounting_firm [months] [seeds comma list] */
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {findVentureRow,evaluateBusinessLaunch,createBusiness}=await import('../src/systems/businessEngine.js');
const {computeBusinessMonthFull}=await import('../src/systems/businessMonthly.js');
const {managerShortlist}=await import('../src/systems/businessManager.js');
const id=process.argv[2]||'accounting_firm',months=+(process.argv[3]||24),seeds=(process.argv[4]||'7,11,19,23,31').split(',').map(Number);
for(const seed of seeds){
 const S=createNewLifeState({seed,country:'usa',birthYear:1990,familyTier:'wealthy',gender:'m'});ensureExtendedState(S);S.year=2025;S.month=3;S.player.age=35;S.money.cash=1e15;S.education.degrees=['cs','business','law','medicine','engineering','architecture','accounting'];
 const bp=findVentureRow(S,id);const ev=evaluateBusinessLaunch(S,bp);
 createBusiness(S,id,'Probe',{runBy:'manager',manager:managerShortlist(S,{country:'usa',monthlyRev:ev.revLocal,capitalInvested:ev.capitalLocal,staff:[],mode:'part_time',manager:null})[0]});
 const biz=S.career.businesses[S.career.businesses.length-1];const nets=[];let m=0;
 for(;m<months&&!biz.dead;m++){S.month++;if(S.month>12){S.month=1;S.year++;}const pl=computeBusinessMonthFull(S,biz);nets.push(pl?Math.round(pl.net):null);if(process.env.TRACE)console.log(' m',m+1,Math.round(pl?.net||0),'rev',Math.round(pl?.revenue||0),'rep',(biz.repeatRate??0).toFixed(3),'events',(biz.activeEvents||[]).map(e=>e.id||e.name).join('/'));}
 const tot=nets.reduce((a,x)=>a+(x||0),0);
 console.log(id,'seed',seed,'dead',!!biz.dead,'months',m,'cause',biz.deathCause||'-','mean net/mo',Math.round(tot/Math.max(1,nets.length)),'repeatRate',(biz.repeatRate??'').toString().slice(0,5),'last6',nets.slice(-6).join(','));
}
