const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {computeBusinessMonthFull}=await import('../src/systems/businessMonthly.js');
const {companyAction,COMPANY_SECTORS,companyOpenBlocker}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const ids=['food','retail','pharmacy','construction','manufacturing','farming','logistics','clinic','hospitality','facility','education'];
for(const sec of ids){
 const S=createNewLifeState({seed:5,country:'egy',birthYear:1990,familyTier:'middle',gender:'m'});ensureExtendedState(S);
 S.year=2026;S.month=3;S.player.age=35;S.money.cash=5e7;
 const id='enterprise_'+sec;const p=COMPANY_SECTORS[sec];
 const res=createBusiness(S,id,'S',{runBy:'self',mode:'part_time'});
 if(!res.ok){console.log(sec,'LAUNCH REFUSED',res.msg.slice(0,60));continue;}
 const b=S.career.businesses.at(-1),t=b.enterprise;const cash0=S.money.cash;
 companyAction(S,b,'niche',0);
 let openMonth=null,firstSale=null,months=0;
 for(let m=1;m<=24;m++){
  if(t.stage==='ready'&&openMonth===null){
   if(t.office<(p.minPremises||0)) companyAction(S,b,'premises');
   if(p.core&&!(b.staff||[]).some(w=>w.role===p.core)) hireBusinessEmployee(S,b,p.core,undefined);
   const bl=companyOpenBlocker(b);
   if(!bl){const o=companyAction(S,b,'open');if(o.ok)openMonth=m;}
  }
  if(t.stage==='trading'&&p.stock&&(t.stock||0)<=0&&!t.pendingStock)companyAction(S,b,'order','full');
  S.month++;if(S.month>12){S.month=1;S.year++;}months++;
  const pl=computeBusinessMonthFull(S,b);
  if(t.stage==='trading'&&firstSale===null&&Math.round(pl?.revenue||0)>0){firstSale={m,rev:Math.round(pl.revenue),net:Math.round(pl.net)};break;}
 }
 console.log(sec.padEnd(14),'openM',openMonth,'firstSale',JSON.stringify(firstSale),'spent',Math.round(cash0-S.money.cash),'stage',t.stage,'prem',t.office,'staff',(b.staff||[]).length,'stock',Math.round(t.stock||0));
}
