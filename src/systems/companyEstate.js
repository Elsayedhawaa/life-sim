import{cloneWorld}from'../core/cloneWorld.js';
import{employeePerson}from'./businessPeople.js';
import{registerEstateReview}from'./companyEstateReview.js';
import{walletMove,nextId}from'../core/schema.js';
import{activateCompanyTrust}from'./companyTrust.js';
import{ownedCompanyNetValue}from'./companyLiability.js';
import{convertBusinessFiguresInPlace}from './businessLegacy.js';
import{computeBusinessMonthFull}from './businessMonthly.js';
import{migrateBusinesses}from './businessEngine.js';
import{businessValuation}from'../data/businessValuation.js';
import{convertCurrency,eraLocalCost}from'../data/economy.js';
import{estateSettlement}from'./estateShares.js';
import{formatMoney,aboutMoney}from'../data/countries.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function inheritedCompanyValue(S,b){return Math.max(0,Math.round(convertCurrency(Math.max(0,ownedCompanyNetValue(b,businessValuation({...b,equityOwned:100}))),b.figuresCurrency||b.country||S.country,S.country,S.year)));}
export function estateChargePlan(S,cashEstate,inherited=[]){const named=inherited.map(x=>({...x,value:inheritedCompanyValue(S,x.biz)})),namedValue=named.reduce((n,x)=>n+x.value,0),gross=Math.max(0,Math.round(cashEstate))+namedValue,charity=Math.round(gross*Math.max(0,Math.min(33,Number(S.willPlan?.charityPct)||0))/100),after=gross-charity,tax=S.country==='gbr'?Math.round(Math.max(0,after-eraLocalCost(325000,'gbr',S.year))*.4):0,charges=charity+tax,rate=gross?charges/gross:0;let assigned=0,seen=0;for(const x of named){seen+=x.value;const target=Math.round(seen*rate);x.charge=target-assigned;assigned=target;}const cashCharge=Math.max(0,charges-assigned);return{gross,charity,tax,charges,named,namedValue,cashCharge,cashPool:Math.max(0,Math.round(cashEstate)-cashCharge)};}
export function renderEstateRecord(S){const e=S.estateSettlement;if(!e)return'';return`<details class="estate-settlement"><summary>Last estate settlement · ${e.year}</summary><p>Estate ${formatMoney(e.gross,e.country)}<br>Charity ${formatMoney(e.charity,e.country)} · tax ${formatMoney(e.tax,e.country)}</p><p class="muted">Simple version: charity gifts (up to a third) come off first. Only the UK pays this tax here: 40% above 325,000 pounds, scaled to the era. Who inherits follows the law of the country of death. Not real legal or tax advice.</p>${(e.companies||[]).map(x=>`<p>${esc(x.name)} → ${esc(x.heirName)}<br>Share ${x.equity}% · worth about ${aboutMoney(x.value,e.country)}<br>Estate charge ${formatMoney(x.charge,e.country)}</p>`).join('')}<details><summary>Family company accounts</summary>${Object.values(S.people||{}).filter(p=>(p.ownedBusinesses||[]).length).map(p=>`<p>${esc(p.fullName||p.firstName)} · money owed ${formatMoney(p.estateDebtLocal||0,p.residenceCountry||S.country)}<br>${p.ownedBusinesses.map(b=>`${esc(b.name)} · ${b.equityOwned??100}% · ${b.dead?'closed':p.age<18?'trust, waiting':b.npcOwnerAccount?formatMoney(b.npcOwnerAccount.net,b.npcOwnerAccount.currency)+'/last month':'waiting for the month'}`).join('<br>')}</p>`).join('')||'<p>No other family company holdings.</p>'}</details><p class="muted">Each person pays their share of the company charge. Unpaid parts become money owed, at 0% interest.</p></details>`;}
export function remapInheritedCompany(b,remap){for(const l of b.growth?.locations||[])if(l.site)remapInheritedCompany(l.site,remap);if(b.manager?.employee?.personId)b.manager.employee.personId=remap(b.manager.employee.personId);if(b.heirId)b.heirId=remap(b.heirId);for(const e of b.staff||[])if(e.personId)e.personId=remap(e.personId);if(b.manager?.personId)b.manager.personId=remap(b.manager.personId);for(const c of [...(b.divorceCoOwners||[]),...(b.familyCoOwners||[])])c.personId=remap(c.personId);return b;}

export function settleNpcCompanyHoldings(S){const now=S.year*12+S.month;for(const owner of Object.values(S.people||{})){if(!owner?.alive||owner.id==='player'||owner.lastCompanyEstateMonth===now)continue;owner.lastCompanyEstateMonth=now;for(const b of owner.ownedBusinesses||[]){if(b.dead||b.lastNpcEstateMonth===now)continue;b.lastNpcEstateMonth=now;if(owner.age<18){b.estateTrust={untilAge:18,paused:true};continue;}delete b.estateTrust;/* v577: a company keeps the books of its own country (alignBusinessBooksToCountry runs in every settled month). Converting the figures to the owner's residence here was undone by that month, a two-pass round trip each time; the owner's share is converted below from book to residence money. */const shadow=cloneWorld(S);shadow.isNpcEstateShadow=true;shadow.country=owner.residenceCountry||S.country;shadow.player.age=owner.age;shadow.career.businesses=owner.ownedBusinesses||[b];shadow.career.business=b;/* v766 - THE SETTLEMENT LOADS ITS OWN HOLDINGS. This shadow world is a load of the NPC's companies, and the one-time migrations that used to reach them through a read path (premises size, staff wages, shelf restatement, books aligned to the trading country) run here, once, where the world is built. A render no longer runs them; a settlement does, because it is a writer. */migrateBusinesses(shadow);shadow.career.employed=!!(owner.career?.employed||owner.career?.monthlyIncomeNative>0);shadow.career.job=shadow.career.employed?{weeklyHours:40,hoursPerWeek:40}:null;const pl=computeBusinessMonthFull(shadow,b);if(!pl)continue;if(b.manager&&pl.costs>=b.manager.wage){const mgr=employeePerson(S,b,{id:b.manager.personId,personId:b.manager.personId,name:b.manager.name,role:'manager',wageLocal:b.manager.wage});mgr.career.savingsLocal=(mgr.career.savingsLocal||0)+convertCurrency(b.manager.wage,b.figuresCurrency||b.country||S.country,mgr.residenceCountry||S.country,S.year);mgr.career.npcCompanyPayroll=true;}owner.career??={};const currency=owner.residenceCountry||S.country,book=b.figuresCurrency||b.country||S.country;const debtFirst=Math.min(b.debtLocal||0,Math.max(0,pl.net));b.debtLocal=Math.max(0,(b.debtLocal||0)-debtFirst);const distributable=Math.max(0,pl.net-debtFirst);const retained=Math.round(distributable*(b.familyRetention||0));b.retainedCash=(b.retainedCash||0)+retained;let net=pl.net-debtFirst-retained-Math.round((pl.investorDistribution||0)*(1-(b.familyRetention||0))*distributable/Math.max(1,pl.net));if(pl.net>0){for(const co of [...(b.divorceCoOwners||[]),...(b.familyCoOwners||[])]){const amount=Math.round((distributable-retained)*(co.equityPercent||0)/100);net-=amount;if(co.personId==='player'){const amt=Math.round(convertCurrency(amount,book,S.country,S.year));if(amt>0)walletMove(S,amt,'Share of profit from '+b.name,'family');}const p=S.people[co.personId];if(p&&co.personId!=='player'){p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(amount,book,p.residenceCountry||S.country,S.year);}}}else net+=pl.fundingUsed||0;const delta=Math.round(convertCurrency(net,book,currency,S.year));owner.career.savingsLocal=(owner.career.savingsLocal||0)+delta;if(owner.career.savingsLocal<0){b.debtLocal=(b.debtLocal||0)+convertCurrency(-owner.career.savingsLocal,currency,book,S.year);owner.career.savingsLocal=0;b.npcMisses=(b.npcMisses||0)+1;if(b.npcMisses>=3){b.dead=true;b.deathCause=b.foundedByOwner?'months of losses used up the owner\'s savings':'Inherited company ran out of operating funds';owner.estateDebtLocal=(owner.estateDebtLocal||0)+convertCurrency(b.debtLocal,book,currency,S.year);b.debtLocal=0;}}else b.npcMisses=0;b.npcOwnerAccount={year:S.year,month:S.month,net:delta,currency,book,revenue:pl.revenue,costs:pl.costs,profit:pl.profit,tax:pl.tax,debtPaid:debtFirst,retained,manager:pl.manager||0};/* v709 - THE ACCOUNT CARRIES ITS OWN ARITHMETIC. profit and tax are stored with the month so the owner's change can be checked as an identity (revenue - costs = profit, profit - tax - bills paid - retained = the owner's net) instead of against a level. */}if(owner.estateDebtLocal>0){const pay=Math.min(Math.max(0,owner.career?.savingsLocal||0),Math.ceil(owner.estateDebtLocal/24));owner.career.savingsLocal-=pay;owner.estateDebtLocal-=pay;}}}
/* Plan who takes each company, without moving anything. The death record
   is built from this plan first, so charity and tax are struck once on
   the whole estate (cash, home, car, company, fortune) and the card
   prints the company part and its charge before anything transfers.
   The heir rule itself is unchanged: trust, then a named heir, then a
   child of the owner, then the player for a parent; nobody named and
   no child means the company is sold into the estate. */
export function planNpcCompanies(S,owner){
  const companies=(owner.ownedBusinesses||[]).filter(b=>!b.dead);
  const country=owner.residenceCountry||S.country,shadow={...S,country,willPlan:owner.willPlan||{charityPct:0}},entries=[],unallocated=[];
  /* Ruling (Elsayed, relayed 2026-12-16): company shares are split among
     the heirs at probate, not handed whole to one heir. A trust or a
     named heir on the company record is a legal instruction and still
     takes the whole holding; the default path divides the owner's equity
     between every heir on the estate lines, in their law shares. */
  for(const b of companies){
    const trust=activateCompanyTrust(S,b),explicit=b.heirId!==owner.id&&(b.heirId==='player'||S.people[b.heirId]?.alive)?b.heirId:null;
    if(trust){entries.push({biz:b,heir:S.people[trust.beneficiaries[0].personId],trust,shareFraction:1,equity:b.equityOwned??100});continue;}
    if(explicit){entries.push({biz:b,heir:explicit==='player'?{id:'player',fullName:S.player.firstName,residenceCountry:S.country}:S.people[explicit],shareFraction:1,equity:b.equityOwned??100});continue;}
    const totalValue=inheritedCompanyValue(shadow,b);
    const st=estateSettlement(S,owner.id,{pool:Math.max(1,totalValue),chargesApplied:true,mahrApplied:true});
    const lines=st?.ok?st.lines.filter(l=>l.amount>0):[];
    if(lines.length){
      let assigned=0;
      lines.forEach((l,i)=>{
        const fraction=l.amount/Math.max(1,totalValue);
        const value=i===lines.length-1?totalValue-assigned:Math.round(totalValue*fraction);assigned+=value;
        entries.push({biz:b,heir:l.id==='player'?{id:'player',fullName:S.player.firstName,residenceCountry:S.country}:S.people[l.id],
          shareFraction:fraction,equity:Math.round((b.equityOwned??100)*fraction*100)/100,value});
      });
      continue;
    }
    const child=Object.values(S.people).find(p=>p.alive&&p.id!==owner.id&&(p.parentIds||[]).includes(owner.id));
    const id=child?.id||(['father','mother'].includes(owner.role)?'player':null);
    if(id)entries.push({biz:b,heir:id==='player'?{id:'player',fullName:S.player.firstName,residenceCountry:S.country}:S.people[id],shareFraction:1,equity:b.equityOwned??100});
    else unallocated.push(b);
  }
  let sold=0;for(const b of unallocated)sold+=inheritedCompanyValue(shadow,b);
  const named=entries.map(x=>({...x,value:x.value??inheritedCompanyValue(shadow,x.biz)}));
  return{country,shadow,entries:named,unallocated,soldValue:sold,namedValue:named.reduce((n,x)=>n+x.value,0)};
}
/* precomputed: {gross,charity,tax,cashCharge,charges:[per entry],cashPool}
   from the one estate record. Without it (a direct call) the old plan is
   struck here, on personal cash only: a fortune hold inside the recorded
   savings is not the owner's cash and never joins the charge base. */
export function inheritNpcCompanies(S,owner,precomputed=null){if(owner.companyEstateSettlement)return owner.companyEstateSettlement;const companies=(owner.ownedBusinesses||[]).filter(b=>!b.dead);if(!companies.length)return null;const planned=planNpcCompanies(S,owner),country=planned.country,entries=planned.entries,unallocated=planned.unallocated,sold=planned.soldValue;
const personalCash=Math.max(0,(owner.career?.savingsLocal||0)-Math.max(0,owner.fortuneHoldLocal||0));
const plan=precomputed||estateChargePlan(planned.shadow,personalCash+sold,entries);
const named=entries.map((x,i)=>({...x,charge:precomputed?(precomputed.charges?.[i]||0):plan.named[i].charge}));
owner.career??={};owner.career.savingsLocal=precomputed?Math.max(0,personalCash-plan.cashCharge):plan.cashPool;owner.companyEstateCashAfterCharges=true;
const record={ownerId:owner.id,name:owner.fullName||owner.firstName,year:S.year,month:S.month,country,gross:plan.gross,charity:plan.charity,tax:plan.tax,cashCharge:plan.cashCharge,cashPool:plan.cashPool,companies:[]};
/* One holder keeps the company record; every other heir's share is a
   family co-ownership stake that pays them their part of the profit.
   The holder is the player where the player is an heir, else the
   largest shareholder. Each heir pays their own share of the charge. */
const holderOf={};
for(const entry of named){const cur=holderOf[entry.biz.id];
  if(!cur||entry.heir.id==='player'||(cur.heir.id!=='player'&&(entry.shareFraction??1)>(cur.shareFraction??1)))holderOf[entry.biz.id]=entry;}
for(const entry of named){const b=entry.biz,id=entry.heir.id,charge=entry.charge,holder=holderOf[b.id]===entry;
record.companies.push({id:b.id,name:b.name,heirId:id,heirName:entry.heir.fullName||entry.heir.firstName,value:entry.value,charge,equity:entry.equity??b.equityOwned??100});
if(entry.trust){const t=entry.trust;t.estateDebt=Math.round(convertCurrency(charge,country,t.currency,S.year));S.companyTrusts??=[];if(!S.companyTrusts.some(x=>x.id===t.id))S.companyTrusts.push(t);continue;}
if(holder){
  const others=named.filter(x=>x.biz.id===b.id&&x!==entry&&!x.trust);
  if(others.length){
    b.familyCoOwners=[...(b.familyCoOwners||[]).filter(c=>!others.some(x=>x.heir.id===c.personId)),
      ...others.map(x=>({personId:x.heir.id,equityPercent:x.equity??0}))];
    b.equityOwned=entry.equity??b.equityOwned??100;
  }
}
if(id==='player'){
  if(holder){registerEstateReview(S,b,entry,{country,tax:plan.tax,charity:plan.charity,explicit:b.heirId==='player',claimantId:Object.values(S.people||{}).find(p=>p.alive&&p.id!==owner.id&&p.id!=='player'&&((p.parentIds||[]).includes(owner.id)||(['father','mother'].includes(owner.role)&&S.relations.siblingIds.includes(p.id)))&&(p.rel?.trust??50)<40)?.id||null});convertBusinessFiguresInPlace(S,b,S.country);S.career.businesses??=[];if(!S.career.businesses.some(x=>x.id===b.id)){b.heirId=null;if(S.player.age<18)b.estateTrust={untilAge:18,paused:true};S.career.businesses.push(b);S.career.business=S.career.businesses[0];}}
  const due=Math.round(convertCurrency(charge,country,S.country,S.year)),paid=Math.min(Math.max(0,S.money.cash),due);if(paid)walletMove(S,-paid,'Inherited NPC company estate charge','inheritance');if(due>paid)S.money.loans.push({id:nextId(S,'estate'),label:'Estate charge: '+b.name,balance:due-paid,monthlyPayment:Math.max(1,Math.ceil((due-paid)/24)),annualRate:0,remainingMonths:24,country:S.country,purpose:'estate_charge',estateCompanyId:b.id});
}
else{const person=S.people[id];if(!person)continue;
  if(holder){person.ownedBusinesses??=[];if(!person.ownedBusinesses.some(x=>x.id===b.id))person.ownedBusinesses.push(b);}
  const due=Math.round(convertCurrency(charge,country,person.residenceCountry||S.country,S.year));person.career??={};const paid=Math.min(Math.max(0,person.career.savingsLocal||0),due);person.career.savingsLocal=(person.career.savingsLocal||0)-paid;person.estateDebtLocal=(person.estateDebtLocal||0)+due-paid;}}
owner.ownedBusinesses=[];owner.companyEstateSettlement=record;S.npcCompanyEstates??=[];S.npcCompanyEstates.unshift(record);S.npcCompanyEstates=S.npcCompanyEstates.slice(0,24);return record;}
export function renderNpcCompanyEstates(S){return(S.npcCompanyEstates||[]).map(e=>`<details class="npc-company-estate"><summary>${esc(e.name)} company estate · ${e.year}</summary><p>Cash and company together ${formatMoney(e.gross,e.country)}<br>Tax ${formatMoney(e.tax,e.country)} · charity ${formatMoney(e.charity,e.country)}<br>Charge on the cash ${formatMoney(e.cashCharge,e.country)}</p>${e.companies.map(c=>`<p>${esc(c.name)} → ${esc(c.heirId==='player'?S.player.firstName:S.people[c.heirId]?.fullName||c.heirId)}<br>${c.equity}% · share worth about ${aboutMoney(c.value,e.country)}<br>Their share of the charge ${formatMoney(c.charge,e.country)}</p>`).join('')}<p class="muted">Same simple charge. Pay from cash, or over 24 months at 0% interest. Company debt and other owners stay.</p></details>`).join('');}
