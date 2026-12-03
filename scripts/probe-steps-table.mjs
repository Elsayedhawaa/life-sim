const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness,evaluateBusinessLaunch,findVentureRow}=await import('../src/systems/businessEngine.js');
const {computeBusinessMonthFull}=await import('../src/systems/businessMonthly.js');
const {companyAction,COMPANY_SECTORS,companyOpenBlocker}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
for(const sec of Object.keys(COMPANY_SECTORS)){
 const S=createNewLifeState({seed:5,country:'egy',birthYear:1990,familyTier:'middle',gender:'m'});ensureExtendedState(S);
 S.year=2026;S.month=3;S.player.age=35;S.money.cash=5e7;
 const id='enterprise_'+sec,p=COMPANY_SECTORS[sec];
 const bp=findVentureRow(S,id);const ev=evaluateBusinessLaunch(S,bp);
 const res=createBusiness(S,id,'S',{runBy:'self',mode:'part_time'});
 if(!res.ok){console.log(sec.padEnd(13),'REFUSED',res.msg.slice(0,45));continue;}
 const b=S.career.businesses.at(-1),t=b.enterprise;const cash0=S.money.cash;const steps=[];
 steps.push(['choose market',0]);
 companyAction(S,b,'niche',0);
 for(let i=0;i<(p.minPremises||0);i++){const c0=S.money.cash;companyAction(S,b,'premises');steps.push(['premises '+p.premises[t.office],Math.round(c0-S.money.cash)]);}
 if(p.core){const c0=S.money.cash;const r=hireBusinessEmployee(S,b,p.core,undefined);if(r.ok)steps.push(['hire '+p.core,Math.round(c0-S.money.cash)]);}
 if(p.stock){const c0=S.money.cash;companyAction(S,b,'order','full');steps.push(['first stock order',Math.round(t.pendingStockCost||0)]);}
 const bl=companyOpenBlocker(b);
 const o=companyAction(S,b,'open');
 steps.push(['open',0]);
 let firstNet=null;
 if(o.ok){for(let m=1;m<=3;m++){S.month++;if(S.month>12){S.month=1;S.year++;}const pl=computeBusinessMonthFull(S,b);
  if(Math.round(pl?.revenue||0)>0){firstNet={m,rev:Math.round(pl.revenue),net:Math.round(pl.net)};break;}}}
 const spent=Math.round(cash0-S.money.cash);
 console.log(sec.padEnd(13),'steps',steps.length,JSON.stringify(steps),'capital',ev.capitalLocal,'spent',spent,'allIn',ev.capitalLocal+spent,'first',JSON.stringify(firstNet),'blocker',bl||'-');
}
