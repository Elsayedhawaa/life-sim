import{cloneWorld}from'../core/cloneWorld.js';
import{employeePerson}from'./businessPeople.js';
import{registerEstateReview}from'./companyEstateReview.js';
import{walletMove,nextId,recordJournal,netWorthLines}from'../core/schema.js';
import{activateCompanyTrust}from'./companyTrust.js';
import{ownedCompanyNetValue}from'./companyLiability.js';
import{convertBusinessFiguresInPlace,getBusinesses,resolveBusinessHeir}from './businessLegacy.js';
import{computeBusinessMonthFull}from './businessMonthly.js';
import{migrateBusinesses}from './businessEngine.js';
import{businessValuation}from'../data/businessValuation.js';
import{convertCurrency,eraLocalCost}from'../data/economy.js';
import{estateSettlement,deferredMahrDebt,estateTaxLocal,estateTaxLabel,estateTaxDetail,giftLookback,heirsOf}from'./estateShares.js';
import{ensureEstateDepth,probateQuote,contestResolution,missingHeirs,missingHeirPlan,digitalEstatePlan}from'./estateSettlementDepth.js'; /* Weak31-D */
import{formatMoney,aboutMoney}from'../data/countries.js';
import{lifeInsurancePayout,deathInServiceQuote}from'./insuranceCompletion.js';
import{settleFuneralAtDeath}from'./funeralWishes.js';
import{settleDeferredAtDeath}from'./careFunding.js'; /* Weak31-B */
import{esc}from'../core/htmlEscape.js';
export function inheritedCompanyValue(S,b){return Math.max(0,Math.round(convertCurrency(Math.max(0,ownedCompanyNetValue(b,businessValuation({...b,equityOwned:100}))),b.figuresCurrency||b.country||S.country,S.country,S.year)));}
export function estateChargePlan(S,cashEstate,inherited=[]){const named=inherited.map(x=>({...x,value:inheritedCompanyValue(S,x.biz)})),namedValue=named.reduce((n,x)=>n+x.value,0),gross=Math.max(0,Math.round(cashEstate))+namedValue,charity=Math.round(gross*Math.max(0,Math.min(33,Number(S.willPlan?.charityPct)||0))/100),after=gross-charity,tax=estateTaxLocal(S.country,after,S.year),charges=charity+tax,rate=gross?charges/gross:0;let assigned=0,seen=0;for(const x of named){seen+=x.value;const target=Math.round(seen*rate);x.charge=target-assigned;assigned=target;}const cashCharge=Math.max(0,charges-assigned);return{gross,charity,tax,charges,named,namedValue,cashCharge,cashPool:Math.max(0,Math.round(cashEstate)-cashCharge)};}
export function renderEstateRecord(S){const e=S.estateSettlement;if(!e||typeof e!=='object'||!e.country)return'';/* Weak19-E old-save shape: a bare or string estate record has no country to price in and crashed the finance tab; it is not a settlement, so nothing renders. */return`<details class="estate-settlement"><summary>Last estate settlement · ${e.year}</summary><p>Estate ${formatMoney(e.gross,e.country)}<br>Charity ${formatMoney(e.charity,e.country)} · tax ${formatMoney(e.tax,e.country)}</p><p class="muted">Simple version: charity gifts (up to a third) come off first. The tax is ${estateTaxLabel(e.country)}. Who inherits follows the law of the country of death. Not real legal or tax advice.</p>${(Array.isArray(e.companies)?e.companies:[]).map(x=>`<p>${esc(x.name)} → ${esc(x.heirName)}<br>Share ${x.equity}% · worth about ${aboutMoney(x.value,e.country)}<br>Estate charge ${formatMoney(x.charge,e.country)}</p>`).join('')}<details><summary>Family company accounts</summary>${Object.values(S.people||{}).filter(p=>Array.isArray(p.ownedBusinesses)&&p.ownedBusinesses.length).map(p=>`<p>${esc(p.fullName||p.firstName)} · money owed ${formatMoney(p.estateDebtLocal||0,p.residenceCountry||S.country)}<br>${p.ownedBusinesses.map(b=>`${esc(b.name)} · ${b.equityOwned??100}% · ${b.dead?'closed':p.age<18?'trust, waiting':b.npcOwnerAccount?formatMoney(b.npcOwnerAccount.net,b.npcOwnerAccount.currency)+'/last month':'waiting for the month'}`).join('<br>')}</p>`).join('')||'<p>No other family company holdings.</p>'}</details><p class="muted">Each person pays their share of the company charge. Unpaid parts become money owed, at 0% interest.</p></details>`;}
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
export function inheritNpcCompanies(S,owner,precomputed=null){if(owner.companyEstateSettlement)return owner.companyEstateSettlement;const companies=(owner.ownedBusinesses||[]).filter(b=>!b.dead);if(!companies.length)return null;const planned=planNpcCompanies(S,owner),country=planned.country,entries=planned.entries,sold=planned.soldValue;
const personalCash=Math.max(0,(owner.career?.savingsLocal||0)-Math.max(0,owner.fortuneHoldLocal||0));
const plan=precomputed||estateChargePlan(planned.shadow,personalCash+sold,entries);
const named=entries.map((x,i)=>({...x,charge:precomputed?(precomputed.charges?.[i]||0):plan.named[i].charge}));
return executeCompanyTransfer(S,owner,country,plan,named,{precomputed:!!precomputed});}
/* Probate transfer: the death record printed the company shares and
   their charges, so probate executes THAT record on the due date; it
   does not re-plan against whoever is alive then. A named heir who
   died during the wait passes their share in kind to their own heirs
   in their law shares (the cash share already goes to their estate);
   with no heir of their own the share is sold for charity and the
   state, named, never stranded on a dead record. A trust is activated
   now, for its living beneficiaries. Companies with no named heir
   were sold into the cash pool on the record and leave with the rest.
   An old save whose company already transferred at the death carries
   companyEstateSettlement and is never charged or moved twice. */
export function transferProbateCompanies(S,owner,record){
  if(!owner||owner.companyEstateSettlement)return owner?.companyEstateSettlement||null;
  const businesses=(owner.ownedBusinesses||[]).filter(b=>!b.dead);
  if(!businesses.length)return null;
  const country=record?.estate?.country||owner.residenceCountry||S.country;
  const plan=record?.companyPlan||{gross:record?.estate?.grossWithCompany||0,charity:record?.charity||0,tax:record?.tax||0,cashCharge:0,cashPool:0};
  const heirOf=id=>id==='player'?{id:'player',fullName:S.player.firstName,residenceCountry:S.country}:S.people[id];
  const named=[];
  /* An old record with companies on the dead record but no company
     list printed: the shares are planned now, in the law shares, with
     no second charge (the cash lines already bore the charges that
     record printed). The companies are never deleted untransferred. */
  if(!(record?.companies||[]).length){
    const planned=planNpcCompanies(S,owner);
    for(const e of planned.entries)named.push({biz:e.biz,heir:e.heir,trust:e.trust||null,shareFraction:e.shareFraction,equity:e.equity,value:e.value,charge:0});
    for(const b of planned.unallocated)named.push({biz:b,heir:{id:'charity_state',fullName:'charity and the state'},shareFraction:1,equity:b.equityOwned??100,value:inheritedCompanyValue(planned.shadow,b),charge:0,soldForCharity:true,deadHeirName:null});
    return executeCompanyTransfer(S,owner,country,{...plan,cashCharge:0},named,{precomputed:true,probate:true});
  }
  for(const c of record?.companies||[]){
    const biz=businesses.find(b=>b.id===c.id);if(!biz)continue;
    const trust=(c.trust||biz.trustPlan)?activateCompanyTrust(S,biz):null;
    if(trust){named.push({biz,heir:heirOf(trust.beneficiaries[0].personId),trust,shareFraction:1,equity:c.equity,value:c.value,charge:c.charge});continue;}
    const heir=heirOf(c.heirId);
    if(c.heirId==='player'||heir?.alive){named.push({biz,heir,shareFraction:c.shareFraction??((c.equity??100)/Math.max(1,biz.equityOwned??100)),equity:c.equity,value:c.value,charge:c.charge});continue;}
    const sub=estateSettlement(S,c.heirId,{pool:Math.max(1,c.value||0),chargesApplied:true,mahrApplied:true});
    const lines=sub?.ok?sub.lines.filter(l=>l.amount>0):[];
    if(!lines.length){named.push({biz,heir:{id:'charity_state',fullName:'charity and the state'},shareFraction:c.shareFraction??1,equity:c.equity,value:c.value,charge:c.charge,soldForCharity:true,deadHeirName:c.heirName});continue;}
    let valueLeft=c.value||0,chargeLeft=c.charge||0,equityLeft=c.equity||0;
    lines.forEach((l,i)=>{
      const last=i===lines.length-1,fraction=l.amount/Math.max(1,c.value||0);
      const value=last?valueLeft:Math.round((c.value||0)*fraction);
      const charge=last?chargeLeft:Math.round((c.charge||0)*fraction);
      const equity=last?Math.round(equityLeft*100)/100:Math.round((c.equity||0)*fraction*100)/100;
      valueLeft-=value;chargeLeft-=charge;equityLeft-=equity;
      named.push({biz,heir:heirOf(l.id),shareFraction:(c.shareFraction??1)*fraction,equity,value,charge,deadHeirName:c.heirName});
    });
    recordJournal(S,`${c.heirName}\u2019s share of ${c.name} went to their own heirs, because they died before probate paid.`,'inheritance');
  }
  return executeCompanyTransfer(S,owner,country,plan,named,{precomputed:true,probate:true});
}
function executeCompanyTransfer(S,owner,country,plan,namedIn,{precomputed=false,probate=false}={}){
/* One heir can reach the same company twice (their own share plus a
   dead heir's redirected share): merge before choosing the holder, so
   the holder's equity is their whole holding, not one piece of it. */
const named=[];for(const x of namedIn){const prev=!x.trust&&!x.soldForCharity?named.find(y=>y.biz.id===x.biz.id&&y.heir.id===x.heir.id&&!y.trust&&!y.soldForCharity):null;
  if(prev){prev.equity=Math.round(((prev.equity||0)+(x.equity||0))*100)/100;prev.value=(prev.value||0)+(x.value||0);prev.charge=(prev.charge||0)+(x.charge||0);prev.shareFraction=(prev.shareFraction??1)+(x.shareFraction??1);}
  else named.push({...x});}
const personalCash=Math.max(0,(owner.career?.savingsLocal||0)-Math.max(0,owner.fortuneHoldLocal||0));
owner.career??={};owner.career.savingsLocal=precomputed?Math.max(0,personalCash-(plan.cashCharge||0)):plan.cashPool;owner.companyEstateCashAfterCharges=true;
const record={ownerId:owner.id,name:owner.fullName||owner.firstName,year:S.year,month:S.month,country,gross:plan.gross,charity:plan.charity,tax:plan.tax,cashCharge:plan.cashCharge,cashPool:plan.cashPool,companies:[]};
/* One holder keeps the company record; every other heir's share is a
   family co-ownership stake that pays them their part of the profit.
   The holder is the player where the player is an heir, else the
   largest shareholder. Each heir pays their own share of the charge. */
const holderOf={};
for(const entry of named){if(entry.trust||entry.soldForCharity)continue;const cur=holderOf[entry.biz.id];
  if(!cur||entry.heir.id==='player'||(cur.heir.id!=='player'&&(entry.shareFraction??1)>(cur.shareFraction??1)))holderOf[entry.biz.id]=entry;}
for(const entry of named){const b=entry.biz,id=entry.heir.id,charge=entry.charge,holder=holderOf[b.id]===entry;
record.companies.push({id:b.id,name:b.name,heirId:id,heirName:entry.heir.fullName||entry.heir.firstName,value:entry.value,charge,equity:entry.equity??b.equityOwned??100});
if(entry.soldForCharity){if(probate)recordJournal(S,`Probate finished on ${owner.fullName||owner.firstName}\u2019s estate. ${entry.equity}% of ${b.name} was sold for charity and the state, ${entry.deadHeirName?`because ${entry.deadHeirName} died before probate paid and left no heir recorded`:'because no heir is recorded'}.`,'inheritance');continue;}
if(entry.trust){const t=entry.trust;if(probate)recordJournal(S,`Probate finished on ${owner.fullName||owner.firstName}\u2019s estate. ${b.name} passed into its trust for ${t.beneficiaries.map(x=>x.personId==='player'?S.player.firstName:(S.people[x.personId]?.fullName||x.personId)).join(' and ')}.`,'inheritance');t.estateDebt=Math.round(convertCurrency(charge,country,t.currency,S.year));S.companyTrusts??=[];if(!S.companyTrusts.some(x=>x.id===t.id))S.companyTrusts.push(t);continue;}
if(probate)recordJournal(S,`Probate finished on ${owner.fullName||owner.firstName}\u2019s estate. ${entry.equity}% of ${b.name} passed to ${entry.heir.id==='player'?S.player.firstName:(entry.heir.fullName||entry.heir.firstName)}.`,'inheritance');
if(holder){
  const others=named.filter(x=>x.biz.id===b.id&&x!==entry&&!x.trust&&!x.soldForCharity);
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

/* ONE PLAYER ESTATE RECORD. The will panel while the player is alive,
   the death page and the hand-over all read this one record, so the
   printed preview is the payout: same gross (cash estate + sold
   companies + family stake + named companies), charity and UK tax
   struck once on that gross after the deferred mahr, named companies
   as in-kind lines net of their charge, cash lines from the one share
   engine. While the player lives nothing is frozen; at the death the
   record is frozen on the save. An old save whose frozen record is
   missing the fields the hand-over pays from is rebuilt from the
   death state it was loaded in, rather than crashing the hand-over. */
export function buildPlayerEstateRecord(S) {
  const frozen = S.playerEstateRecord;
  if (frozen && frozen.deathYear === S.year && frozen.settlement
    && Array.isArray(frozen.settlement.cashLines) && Array.isArray(frozen.named)
    && Array.isArray(frozen.sold) && Array.isArray(frozen.companies)) return frozen;
  const named = [], sold = [], closedExcluded = [];
  for (const biz of getBusinesses(S)) {
    if (!biz) continue;
    if (biz.dead || biz.closedYear) { closedExcluded.push({ biz, name: biz.name }); continue; }
    const trustBeneficiary = biz.trustPlan?.beneficiaries?.find(x => S.people[x.personId]?.alive);
    if (trustBeneficiary) {
      named.push({ biz, heir: S.people[trustBeneficiary.personId], trust: true, value: inheritedCompanyValue(S, biz) });
      continue;
    }
    const { heir } = resolveBusinessHeir(S, biz);
    if (heir) named.push({ biz, heir, value: inheritedCompanyValue(S, biz) });
    else sold.push({ biz, value: inheritedCompanyValue(S, biz) });
  }
  const f = S.familyFortune;
  const stakeValue = f?.own && f.company && !f.company.sold
    ? Math.max(0, Math.round((Number(f.companyLocal) || 0) * (Number(f.own.player) || 0) / 100)) : 0;
  const baseLines = netWorthLines(S).filter(l => !String(l.id).startsWith('company:') && l.id !== 'familyStake' && l.id !== 'pension'); /* pension is a survivor benefit, not estate cash */
  const base = baseLines.reduce((n, l) => n + l.value, 0);
  const soldValue = sold.reduce((n, x) => n + x.value, 0);
  const namedValue = named.reduce((n, x) => n + x.value, 0);
  /* Weak20-A: life insurance is the beneficiary's money, outside the
     estate — no charity share, no estate tax struck on it — and the
     record prints it beside the estate. With no living beneficiary
     it falls into the estate cash pool instead, once. While the
     player lives this is a preview of the same figure. */
  const lifePay = S.lifeInsurancePayout
    ? { amount: S.lifeInsurancePayout.amount, beneficiaryId: S.lifeInsurancePayout.beneficiaryId,
        beneficiaryName: S.lifeInsurancePayout.beneficiaryName, premiumsOnly: !!S.lifeInsurancePayout.premiumsOnly }
    : (() => { const p = lifeInsurancePayout(S); return p && p.amount > 0
        ? { amount: p.amount, beneficiaryId: p.beneficiary?.id || null,
            beneficiaryName: p.beneficiary ? (p.beneficiary.fullName || p.beneficiary.firstName) : null,
            premiumsOnly: !!p.premiumsOnly } : null; })();
  const lifeToEstate = lifePay && !lifePay.beneficiaryId ? lifePay.amount : 0;
  /* Weak29-C: death in service prints beside the estate on the same
     terms — beneficiary's money outside it, estate pool only with
     no living spouse or child, once. While the player lives and is
     employed this previews the same figure the job card prints. */
  const disPay = S.deathInServicePayout
    ? { amount: S.deathInServicePayout.amount, beneficiaryId: S.deathInServicePayout.beneficiaryId,
        beneficiaryName: S.deathInServicePayout.beneficiaryName, multiple: S.deathInServicePayout.multiple }
    : (() => { const q = (S.gameOver || S.player.alive === false) ? null : deathInServiceQuote(S);
        if (!q) return null;
        const spouse = (S.relations?.spouseIds || []).map(id => S.people?.[id]).find(x => x?.alive);
        const kids = (S.relations?.childIds || []).map(id => S.people?.[id]).filter(x => x?.alive)
          .sort((a, b) => (b.age || 0) - (a.age || 0));
        const ben = spouse || kids[0] || null;
        return { amount: q.amount, beneficiaryId: ben?.id || null,
          beneficiaryName: ben ? (ben.fullName || ben.firstName) : null, multiple: q.multiple }; })();
  const disToEstate = disPay && !disPay.beneficiaryId ? disPay.amount : 0;
  const cashGross = base + soldValue + stakeValue + lifeToEstate + disToEstate;
  const netEstate = cashGross + namedValue;
  const grossAssets = baseLines.filter(l=>l.value>0).reduce((n,l)=>n+l.value,0) + soldValue + stakeValue + namedValue + lifeToEstate + disToEstate;
  const estateDebts = -baseLines.filter(l=>l.value<0).reduce((n,l)=>n+l.value,0);
  const gross = Math.max(0, netEstate);
  const mahr = deferredMahrDebt(S, 'player');
  const mahrPaid = Math.min(mahr.owed || 0, gross);
  /* Weak26-D: the funeral the player chose is a charge on the estate
     before charity and tax, quoted and stamped once by its owner
     (funeralWishes). No recorded wish and no plan means no charge,
     exactly as before this slice. Capped at what the estate holds;
     any shortfall is printed, never invented from the heirs. */
  const funeralQ = settleFuneralAtDeath(S);
  const funeralDue = funeralQ.applies ? Math.max(0, Math.round(funeralQ.due || 0)) : 0;
  const funeralPaid = Math.min(funeralDue, Math.max(0, gross - mahrPaid));
  const funeral = funeralQ.applies ? { kind: funeralQ.kind, tier: funeralQ.tier, total: Math.round(funeralQ.total || 0), covered: Math.round(funeralQ.covered || 0), due: funeralDue, paid: funeralPaid, unpaid: funeralDue - funeralPaid, modelled: true } : null;
  /* Weak31-B: the deferred care charge already sits in the base as
     the negative careDeferred net-worth line, so it is deducted
     once in gross; this only stamps and prints it. */
  const deferredQ = settleDeferredAtDeath(S);
  const deferredCare = deferredQ.applies ? { due: Math.round(deferredQ.due || 0), homeName: deferredQ.homeName || null, interestPaid: Math.round(deferredQ.interestPaid || 0), modelled: true } : null;
  /* Weak31-D: unreachable self-custody crypto leaves the divided
     estate before charity and tax, named as lost; it is in the gross
     assets, so conservation counts it once as lost, never as a share. */
  const depth = ensureEstateDepth(S);
  const digital = digitalEstatePlan(S);
  const digitalLost = Math.min(digital.lost, Math.max(0, gross - mahrPaid - funeralPaid));
  const available = Math.max(0, gross - mahrPaid - funeralPaid - digitalLost);
  const charityPct = Math.max(0, Math.min(33, Number(S.willPlan?.charityPct) || 0));
  const charity = Math.round(available * charityPct / 100);
  /* Weak21-D: gifts inside seven years are added back to the taxable
     base (modelled taper, estateShares owns it); the tax still comes
     out of the estate that is actually here. Weak31-D: the tax is the
     full detail — spouse and charity exemption, residence band,
     charity rate, business and agricultural relief, US state tax —
     struck once here, before shares, capped at what the estate holds
     with any shortfall named, never invented from the heirs. */
  const lookback = giftLookback(S);
  const provisional = estateSettlement(S, 'player', { pool: Math.max(0, available - charity), chargesApplied: true, mahrApplied: true });
  const spouseFraction = provisional.ok && available - charity > 0
    ? provisional.lines.filter(l => l.relation === 'wife' || l.relation === 'husband')
        .reduce((n, l) => n + l.amount, 0) / (available - charity) : 0;
  const residenceValue = baseLines.filter(l => String(l.id).startsWith('home:') && l.value > 0)
    .reduce((n, l) => n + l.value, 0);
  const agriculturalValue = baseLines.filter(l => String(l.id).startsWith('land:') && l.value > 0)
    .reduce((n, l) => n + l.value, 0);
  const taxDetail = estateTaxDetail(S.country, {
    taxableEstate: available - charity + lookback.taxable, charity, netEstate: available,
    spouseFraction, residenceValue,
    residenceToDescendants: (heirsOf(S, 'player')?.children || []).length > 0,
    businessValue: namedValue + soldValue + stakeValue, agriculturalValue, year: S.year });
  const tax = Math.min(taxDetail.tax, Math.max(0, available - charity));
  const taxUnpaid = taxDetail.tax - tax;
  /* Weak31-D probate, contest and missing-heir money, in that order,
     each capped at what is left so the divided pool never goes below
     zero and every shortfall is named on its own line. */
  let remaining = Math.max(0, available - charity - tax);
  const probateQ = depth.probateRoute ? probateQuote(S, gross)[depth.probateRoute] : null;
  const probateFee = probateQ ? Math.min(probateQ.fee, remaining) : 0;
  remaining -= probateFee;
  const contest = contestResolution(S, gross);
  const contestCost = Math.min(contest.cost || 0, remaining);
  remaining -= contestCost;
  const contestAward = Math.min(contest.award || 0, remaining);
  remaining -= contestAward;
  const missingPlans = [];
  let missingHeld = 0, missingFoundAmount = 0, missingSearchFees = 0;
  for (const person of missingHeirs(S)) {
    /* Their provisional share on a shadow where they are present, so
       everyone else's relative share does not move. */
    let fraction = 0;
    if (remaining > 0) {
      person.absent = false;
      try {
        const shadow = estateSettlement(S, 'player', { pool: remaining, chargesApplied: true, mahrApplied: true });
        const line = shadow.ok ? shadow.lines.find(l => l.id === person.id) : null;
        fraction = line && remaining > 0 ? line.amount / remaining : 0;
      } finally { person.absent = true; }
    }
    const share = Math.min(remaining, Math.round(remaining * fraction));
    const plan = missingHeirPlan(S, person, share);
    const searchFee = Math.min(plan.searchFee || 0, Math.max(0, remaining - share));
    plan.searchFee = searchFee;
    missingSearchFees += searchFee;
    if (plan.found) missingFoundAmount += plan.paidToHeir || 0;
    else missingHeld += plan.held || 0;
    remaining -= share + searchFee;
    missingPlans.push(plan);
  }
  const fees = probateFee + contestCost + missingSearchFees;
  const charges = charity + tax + funeralPaid + fees + digitalLost + missingHeld + missingFoundAmount + contestAward;
  const rate = gross > 0 ? charges / gross : 0;
  let assigned = 0, seen = 0;
  for (const x of named) { seen += x.value; const target = Math.round(seen * rate); x.charge = target - assigned; assigned = target; }
  const cashCharge = Math.max(0, charges - assigned);
  const distributableCash = Math.max(0, cashGross - mahrPaid - cashCharge);
  const split = estateSettlement(S, 'player', { pool: distributableCash, chargesApplied: true, mahrApplied: true });
  const cashLines = split.ok ? split.lines.map(l => ({ ...l, kind: 'cash' })) : [];
  /* Weak31-D: a contest award and a found missing heir are paid lines
     of the settlement, so the column the player reads is the money
     that moves. Relationship damage from a contest lands once, at
     death, never on an alive preview. */
  if (contestAward > 0) cashLines.push({ id: contest.contestantId, name: contest.contestantName,
    relation: contest.outcome === 'settled' ? 'contest settlement' : 'contest award',
    kind: 'cash', amount: contestAward, fraction: 0 });
  for (const plan of missingPlans) if (plan.found && plan.paidToHeir > 0)
    cashLines.push({ id: plan.personId, name: plan.name, relation: 'missing heir, found',
      kind: 'cash', amount: plan.paidToHeir, fraction: 0 });
  if ((S.gameOver || S.player.alive === false) && contest.applies && !depth.contestAppliedAbs) {
    depth.contestAppliedAbs = S.year * 12 + S.month;
    const person = S.people?.[contest.contestantId];
    if (person?.rel) {
      person.rel.affection = Math.max(0, (Number(person.rel.affection) || 0) + (contest.relationshipDamage?.affection || 0));
      person.rel.trust = Math.max(0, (Number(person.rel.trust) || 0) + (contest.relationshipDamage?.trust || 0));
      person.rel.resentment = Math.min(100, (Number(person.rel.resentment) || 0) + 20);
    }
  }
  const companyLines = named.map(x => ({
    id: x.heir.id, name: x.heir.fullName || x.heir.firstName, relation: x.biz.name + ' (company, in kind)',
    kind: 'company', bizId: x.biz.id, value: x.value, charge: x.charge,
    amount: x.value - x.charge, fraction: 0
  }));
  const distributable = cashLines.reduce((n, l) => n + l.amount, 0) + companyLines.reduce((n, l) => n + l.amount, 0);
  /* One base for every printed percentage: the whole amount divided,
     including capital held for a life interest. Cash lines used to be
     percentages of the cash pool and company lines percentages of the
     gross, so the column added to more than the whole. */
  const held = split.lifeInterest?.amount || 0;
  for (const l of [...cashLines, ...companyLines]) l.fraction = (distributable + held) > 0 ? l.amount / (distributable + held) : 0;
  const parts = baseLines.map(l => ({ label: l.id === 'cash' ? 'cash in hand' : /^(home|car|land):/.test(l.id) ? 'the sale of ' + l.label : l.label.toLowerCase(), amount: l.value }));
  for (const x of sold) parts.push({ label: 'the sale of ' + x.biz.name, amount: x.value });
  if (stakeValue > 0) parts.push({ label: 'your stake in ' + f.company.name + ', sold', amount: stakeValue });
  for (const x of named) parts.push({ label: x.biz.name + ', passing to ' + (x.heir.fullName || x.heir.firstName), amount: x.value });
  if (lifeToEstate > 0) parts.push({ label: 'life insurance with no living beneficiary, falling into the estate (modelled)', amount: lifeToEstate });
  if (disToEstate > 0) parts.push({ label: 'death in service with no living spouse or child, falling into the estate (modelled)', amount: disToEstate });
  if (tax > 0) parts.push({ label: 'inheritance tax paid', amount: -tax });
  if (probateFee > 0) parts.push({ label: 'probate fee paid', amount: -probateFee });
  if (contestCost > 0) parts.push({ label: 'contest court costs paid', amount: -contestCost });
  if (missingSearchFees > 0) parts.push({ label: 'missing heir search fee paid', amount: -missingSearchFees });
  if (digitalLost > 0) parts.push({ label: 'self-custody crypto unreachable, key lost', amount: -digitalLost });
  if (missingHeld > 0) parts.push({ label: 'missing heir share held unclaimed', amount: -missingHeld });
  if (funeral && funeral.total > 0) parts.push({ label: `the ${funeral.tier} ${funeral.kind} you chose${funeral.covered > 0 ? `, ${formatMoney(funeral.covered, S.country)} covered by your prepaid plan` : ''} (modelled)`, amount: -funeralPaid });
  const wifeLines = cashLines.filter(l => l.relation === 'wife'); /* Phase A: both wives count */
  /* Weak31-D death lines: each fact once, singular counts. The tax
     total itself is on the tax line; these name the reliefs, the
     grant, the contest, the missing heir and the digital estate. */
  const depthLines = [
    ...taxDetail.lines,
    ...(taxUnpaid > 0 ? [`The estate cannot pay the last ${formatMoney(taxUnpaid, S.country)} of the modelled estate tax.`] : []),
    ...(lookback.giftLines || []).map(g => g.words),
    probateQ
      ? `Probate by ${depth.probateRoute === 'diy' ? 'the executor alone' : 'a solicitor'}: ${formatMoney(probateFee, S.country)} fee${probateFee < probateQ.fee ? ` of the ${formatMoney(probateQ.fee, S.country)} quoted, all the estate holds` : ''}, about ${probateQ.waitMonths} months to the ${probateQuote(S, gross).grant} (modelled).`
      : null,
    ...contest.lines,
    ...missingPlans.flatMap(plan => plan.lines),
    ...digital.lines,
  ].filter(Boolean);
  const partsSum = parts.reduce((n, x) => n + x.amount, 0);
  /* Conservation, exact: shares (heir, company, contest and found
     lines, plus capital held for a life interest) + charity + tax +
     fees + funeral + mahr + debts paid + lost crypto + held missing
     share = gross assets. Debts beyond the assets are unpaid, named. */
  const conservation = {
    grossAssets, debts: estateDebts,
    debtsPaid: Math.min(estateDebts, grossAssets),
    debtsUnpaid: Math.max(0, estateDebts - grossAssets),
    mahr: mahrPaid, funeral: funeralPaid, charity, tax, fees,
    probateFee, contestCost, missingSearchFees, contestAward,
    digitalLost, missingHeld, missingFoundAmount,
    shares: distributable + held,
    total: distributable + held + charity + tax + fees + funeralPaid + mahrPaid
      + Math.min(estateDebts, grossAssets) + digitalLost + missingHeld,
    balanced: false,
  };
  conservation.balanced = conservation.total === grossAssets;
  const settlement = {
    ok: !!split.ok, reason: split.ok ? null : (split.reason || null),
    law: split.law || null, lawLabel: split.lawLabel || null,
    estate: { total: partsSum, gross: grossAssets, debts: estateDebts, net: partsSum, parts, country: S.country, insolvent: netEstate <= 0 },
    insolvent: netEstate <= 0, charityWilledPct: charityPct,
    charityNote: charityPct > 0 && charity === 0 && netEstate <= 0 ? `The will leaves ${charityPct}% to charity, but the debts are larger than the estate, so there is nothing for charity or the heirs to take.` : null,
    charity, charityPct, charityBase: available, tax, estateTax: tax, taxDetail, taxUnpaid, giftsLookback: lookback, funeral, deferredCare,
    probate: probateQ ? { route: depth.probateRoute, fee: probateFee, quotedFee: probateQ.fee, waitMonths: probateQ.waitMonths, grant: probateQuote(S, gross).grant } : null,
    contest, missing: missingPlans, digital, depthLines, conservation, fees,
    distributable, distributableCash, lines: [...cashLines, ...companyLines], cashLines, companyLines,
    mahr: { ...mahr, owed: mahrPaid, owedFull: mahr.owed || 0, unpaid: Math.max(0, (mahr.owed || 0) - mahrPaid) },
    widowTotal: mahrPaid + wifeLines.reduce((n, l) => n + l.amount, 0),
    lifeInsurance: lifePay ? { ...lifePay, toEstate: lifeToEstate > 0, modelled: true } : null,
    deathInService: disPay ? { ...disPay, toEstate: disToEstate > 0, modelled: true } : null,
    primaryHeirName: split.primaryHeirName || null,
    closedExcluded: closedExcluded.map(x => x.name),
    lifeInterest: split.lifeInterest || null
  };
  const record = {
    deathYear: S.year, deathMonth: S.month, country: S.country,
    gross, netEstate, grossAssets, estateDebts, cashGross, namedValue, soldValue, stakeValue, charity, charityPct, tax, taxDetail, funeral, deferredCare, fees, conservation, depthLines,
    cashCharge, distributableCash, named, sold, closedExcluded: closedExcluded.map(x => x.name), closedExcludedBusinesses: closedExcluded, settlement,
    companies: named.map(x => ({ id: x.biz.id, name: x.biz.name, heirId: x.heir.id, heirName: x.heir.fullName || x.heir.firstName, equity: x.biz.equityOwned ?? 100, value: x.value, charge: x.charge }))
  };
  if (S.gameOver || S.player.alive === false) S.playerEstateRecord = record;
  return record;
}
