import{maritalCompanyValue,companyMaritalShare}from'./companyMarital.js';
/* Asset split is a simplified game settlement. Child support comes from
   the per-country table in data/childSupportTables.js, labelled there as
   sourced (published rates) or modelled from local salary/rent data. */
import {nextId,recordJournal,walletMove,moveBalance,getCoupleForSpouse,propertyDebtPrincipalLocal} from '../core/schema.js';
import {getCountry,formatMoney} from '../data/countries.js';
import {eraLocalCost,convertCurrency} from '../data/economy.js';
import {carValueInPlayerMoney} from './carResale.js';
import {childSupportQuote,supportEligible,supportDurationText} from '../data/childSupportTables.js';
import {getMarriageProfile} from '../data/visasAndMarriage.js';
import {buildSettlementPlan,applyPensionRoute} from './divorceSettlement.js'; /* Weak34-A */
export function recordMarriageAssets(S,couple){
  couple.assetBaseline={year:S.year,country:S.country,liquid:S.money.cash+S.money.savings,
    propertyIds:(S.housing.properties||[]).map(p=>p.id),landIds:(S.housing.lands||[]).map(p=>p.id),carIds:(S.cars||[]).map(p=>p.id),luxuryIds:(S.luxury?.assets||[]).map(p=>p.id),certificates:(S.money.certificates||[]).reduce((n,c)=>n+Math.max(0,Number(c.principal)||0),0),goldGrams21k:Math.max(0,Number(S.money.goldGrams21k)||0),investments:(S.investments||[]).map(i=>({assetId:i.assetId,valueLocal:i.valueLocal||0})),businesses:(S.career.businesses||[]).map(b=>({id:b.id,equityOwned:b.equityOwned??100,netValue:maritalCompanyValue(b),currency:b.figuresCurrency||b.country||S.country})),pensionPot:S.career.market?.pension?.pot||0};
}
/* Children a support order can cover: the order country's table decides
   (UK past 16 only in qualifying education on the record), not a flat 18. */
export function divorceChildren(S,spouseId){return(S.relations.childIds||[]).map(id=>S.people[id]).filter(ch=>{try{return supportEligible(S.country,ch,{year:S.year,month:S.month});}catch{return !!ch?.alive&&ch.age<18;}}).filter(ch=>!(ch.parentIds||[]).length||ch.parentIds.includes(spouseId));}
function payCost(S,amount,label){
  const pull=Math.min(Math.max(0,amount-S.money.cash),Math.max(0,S.money.savings));
  if(pull){moveBalance(S,'savings',-pull,label,'bank');walletMove(S,pull,label,'bank');}
  const paid=Math.min(Math.max(0,S.money.cash),amount);if(paid)walletMove(S,-paid,label,'family');
  const debt=amount-paid;if(debt)S.money.loans.push({id:nextId(S,'loan'),label,balance:debt,monthlyPayment:Math.max(1,Math.ceil(debt/24)),annualRate:0,remainingMonths:24,country:S.country,missedMonths:0,inCollections:true,purpose:'divorce_cost'});
}

/* One legal fee, read by the settlement that charges it and by the
   buyout quote that gates it, so quote and charge cannot drift. */
export function divorceLegalFee(S,couple,contested=false){
  const lawCountry=couple?.country||S.country;
  const estimate=getMarriageProfile(lawCountry,S.year).divorce?.costEstimate2026;
  return estimate!=null
    ?Math.round(convertCurrency(eraLocalCost(estimate*(contested?1:0.4),lawCountry,S.year),lawCountry,S.country,S.year))
    :eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest*(contested?3:1),S.country,S.year);
}
function assetValuePlayer(S,a){return Math.max(0,Number(a.valueInPlayerMoney)||convertCurrency(a.nativeValue||0,a.country||S.country,S.country,S.year));}
function propertyDebt(p){return propertyDebtPrincipalLocal(p)+(p.units||[]).reduce((n,u)=>n+propertyDebtPrincipalLocal(u),0);}
/* Equity the buyout keeps: marital homes, land and cars after their
   debts, premarital titles excluded. The settlement's kept list and
   the buyout quote both read this shape. */
function buyoutEquityOf(S,baseline){
  const homes=(S.housing.properties||[]).filter(p=>!baseline?.propertyIds?.includes(p.id)).reduce((n,p)=>n+Math.max(0,assetValuePlayer(S,p)-propertyDebt(p)),0);
  const lands=(S.housing.lands||[]).filter(p=>!baseline?.landIds?.includes(p.id)).reduce((n,p)=>n+assetValuePlayer(S,p),0);
  const cars=(S.cars||[]).filter(p=>!baseline?.carIds?.includes(p.id)).reduce((n,p)=>n+Math.max(0,carValueInPlayerMoney(S,p)-(S.money.loans||[]).filter(l=>l.carId===p.id).reduce((a,l)=>a+(l.balance||0),0)),0);
  /* Weak35-A: a marital yacht, jet, horse, art, watch or wine
     cellar is equity like a car, at its stored value less
     arrears; one owned at the wedding is premarital. */
  const luxury=(S.luxury?.assets||[]).filter(a=>a&&!baseline?.luxuryIds?.includes(a.id)).reduce((n,a)=>n+Math.max(0,(Number(a.valueLocal)||0)-(Number(a.arrearsLocal)||0)),0);
  return homes+lands+cars+luxury;
}
export function settleGameDivorce(S,spouse,couple,opts={}){
  const {custody='shared',contested=false,prenup=false,assetMode='sell'}=opts;
  S.marriage.divorceOrders??=[];
  if(couple?.divorceSettledAt)return S.marriage.divorceOrders.find(o=>o.id===couple.divorceSettledAt.orderId)||{alreadySettled:true,spouseAward:0,soldAssets:[],keptAssets:[]};
  const baseline=couple?.assetBaseline;
  /* Weak-area slice B: the legal fee is the marriage country's own modelled
     divorce-cost estimate (contested in full, an agreed divorce at 40% of
     it — the estimates describe lawyer-heavy cases), era-scaled and
     converted into the player's money. It used to be one month's modest
     rent (three contested) in every country: 15,000 INR in India against a
     modelled 100,000, 85,000 JPY in Japan against 500,000. Countries whose
     profile carries no numeric estimate (Egypt, UK court-fee-only) keep
     the rent-based fee exactly. */
  const fee=divorceLegalFee(S,couple,contested);
  /* Certificates liquidate before the fee is paid, so money the
     settlement itself frees can pay the settlement's own first bill
     instead of a collections loan being raised beside it. */
  if(!prenup){
    for(const cd of S.money.certificates||[])walletMove(S,Math.max(0,Number(cd.principal)||0),'Certificate liquidated for divorce','family');
    S.money.certificates=[];
  }
  payCost(S,fee,'Divorce legal fees');
  const sold=[];const kept=[];let assetProceeds=0;let buyoutEquity=0;const financialTransfers=[];
  if(!prenup){
    S.housing.properties=(S.housing.properties||[]).filter(p=>{
      if(baseline?.propertyIds?.includes(p.id))return true;
      const value=Math.max(0,Number(p.valueInPlayerMoney)||convertCurrency(p.nativeValue||0,p.country||S.country,S.country,S.year));
      const debt=propertyDebtPrincipalLocal(p)+(p.units||[]).reduce((n,u)=>n+propertyDebtPrincipalLocal(u),0);
      if(assetMode==='buyout'){buyoutEquity+=Math.max(0,value-debt);kept.push({id:p.id,name:p.name,country:p.country,value,debt,kind:'property'});return true;}
      const closingFee=Math.round(value*.025);assetProceeds+=value-closingFee-debt;sold.push({id:p.id,name:p.name,country:p.country,value,debt,closingFee,kind:'property'});
      /* A sold home leaves nothing behind: its mortgage loan is cleared
         from the proceeds (the debt above), and a tenant's held deposit
         is returned to the tenant, not kept as settlement money. */
      S.money.loans=(S.money.loans||[]).filter(l=>l.propertyId!==p.id);
      const heldDeposit=p.landlord?.deposit?.held?Math.max(0,Number(p.landlord.deposit.amountLocal)||0):0;
      if(heldDeposit>0){assetProceeds-=heldDeposit;sold[sold.length-1].tenantDepositReturned=heldDeposit;if(p.landlord?.tenant)p.landlord.tenant=null;p.landlord.deposit.held=false;}
      if(S.housing.currentHomeId===p.id){S.housing.mode='rent';S.housing.currentHomeId=null;S.housing.currentHomeName='Post-divorce modest rental';S.housing.monthlyRent=eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest,S.country,S.year);S.housing.rentIndexedYear=S.year;}
      return false;
    });
    S.housing.lands=(S.housing.lands||[]).filter(land=>{
      if(baseline?.landIds?.includes(land.id))return true;
      const value=Math.max(0,Number(land.valueInPlayerMoney)||convertCurrency(land.nativeValue||0,land.country||S.country,S.country,S.year));
      if(assetMode==='buyout'){buyoutEquity+=value;kept.push({id:land.id,name:land.name,country:land.country,value,debt:0,kind:'land'});return true;}
      const closingFee=Math.round(value*.025);assetProceeds+=value-closingFee;sold.push({id:land.id,name:land.name,country:land.country,value,debt:0,closingFee,kind:'land'});return false;
    });
    S.cars=(S.cars||[]).filter(car=>{
      if(baseline?.carIds?.includes(car.id))return true;
      const loans=S.money.loans.filter(l=>l.carId===car.id);const debt=loans.reduce((n,l)=>n+(Number(l.balance)||0),0);
      const carValue=carValueInPlayerMoney(S,car);
      if(assetMode==='buyout'){buyoutEquity+=Math.max(0,carValue-debt);kept.push({id:car.id,name:car.name,country:S.country,value:carValue,debt,kind:'car'});return true;}
      S.money.loans=S.money.loans.filter(l=>l.carId!==car.id);assetProceeds+=carValue-debt;
      sold.push({id:car.id,name:car.name,kind:'car',country:S.country,value:carValue,debt});return false;
    });
    /* Weak35-A: marital luxury assets settle like cars, sold at
       value less arrears (the resale spread is the luxury
       owner's own sale road; a court-ordered settlement sale
       here takes value less arrears, named on the order), or
       kept through the buyout. Premarital pieces stay. */
    if(S.luxury&&Array.isArray(S.luxury.assets))S.luxury.assets=S.luxury.assets.filter(a=>{
      if(!a||baseline?.luxuryIds?.includes(a.id))return true;
      const value=Math.max(0,Number(a.valueLocal)||0);const debt=Math.max(0,Number(a.arrearsLocal)||0);
      if(assetMode==='buyout'){buyoutEquity+=Math.max(0,value-debt);kept.push({id:a.id,name:a.name,country:S.country,value,debt,kind:'luxury'});return true;}
      assetProceeds+=value-debt;sold.push({id:a.id,name:a.name,kind:'luxury',country:S.country,value,debt});return false;
    });
    if(assetProceeds>=0)walletMove(S,assetProceeds,'Marital assets sold, debts cleared (settlement)','family');else payCost(S,-assetProceeds,'Marital asset sale debt shortfall');
  }
  const protectedLiquid=baseline?convertCurrency((baseline.liquid||0)+(baseline.certificates||0),baseline.country,S.country,S.year):0;
  const divisible=prenup?0:Math.max(0,S.money.cash+S.money.savings-protectedLiquid);
  /* Weak34-A: the settlement plan is priced before the award so
     pension offsetting capital and capital maintenance land inside
     the one award, exact, instead of beside it. Child support is
     priced separately below and never counted in adult needs. */
  const planChildren=divorceChildren(S,spouse.id);
  const planPlayerIncome=Math.max(0,S.career.job?.monthlyGross||S.career.monthlyPension||0);
  const planSpouseIncome=Math.max(0,convertCurrency(spouse.career?.monthlyIncomeNative||0,spouse.residenceCountry||S.country,S.country,S.year));
  const plan=buildSettlementPlan(S,spouse,couple,{...opts,prenup,
    lawCountry:couple?.country||S.country,
    playerIncome:planPlayerIncome,spouseIncome:planSpouseIncome,
    minorChildren:planChildren.length,
    youngestChildAge:planChildren.length?Math.min(...planChildren.map(c=>c.age??18)):null});
  const capitalToSpouse=plan.capitalRecipient==='spouse'?plan.capitalDue:0;
  const spouseAward=Math.round((divisible+buyoutEquity)*.5)+plan.offsetCapital+capitalToSpouse;payCost(S,spouseAward,`Divorce share paid to ${spouse.firstName}`);
  if(spouse.career)spouse.career.savingsLocal=(spouse.career.savingsLocal||0)+convertCurrency(spouseAward,S.country,spouse.residenceCountry||S.country,S.year);
  if(plan.consentFee>0)payCost(S,plan.consentFee,`Consent order court fee (modelled)`);
  let capitalArrears=0;
  if(plan.capitalDue>0&&plan.capitalRecipient==='player'){
    const held=Math.round(convertCurrency(Math.max(0,Number(spouse.career?.savingsLocal)||0),spouse.residenceCountry||S.country,S.country,S.year));
    const paidCapital=Math.min(plan.capitalDue,held);
    if(paidCapital>0){spouse.career.savingsLocal=Math.max(0,(Number(spouse.career.savingsLocal)||0)-convertCurrency(paidCapital,S.country,spouse.residenceCountry||S.country,S.year));walletMove(S,paidCapital,`Capital maintenance from ${spouse.firstName} (modelled)`,'family');}
    capitalArrears=plan.capitalDue-paidCapital;
  }
  if(!prenup){
    for(const inv of S.investments||[]){const base=convertCurrency(baseline?.investments?.find(x=>x.assetId===inv.assetId)?.valueLocal||0,baseline?.country||S.country,S.country,S.year);const transfer=Math.max(0,(inv.valueLocal||0)-base)*.5;if(transfer>0){const old=inv.valueLocal;inv.valueLocal-=transfer;inv.costBasisLocal=(inv.costBasisLocal||0)*(inv.valueLocal/old);spouse.divorceInvestments??=[];spouse.divorceInvestments.push({assetId:inv.assetId,value:transfer,country:S.country});financialTransfers.push({kind:'investment',name:inv.name||inv.assetId,value:transfer});}}
    for(const biz of S.career.businesses||[]){if(biz.dead)continue;const share=companyMaritalShare(S,biz,couple);if(share<=0)continue;biz.equityOwned=(biz.equityOwned??100)-share;biz.divorceCoOwners??=[];biz.divorceCoOwners.push({personId:spouse.id,equityPercent:share});financialTransfers.push({kind:'business-equity',name:biz.name,percent:share});}
    {const excessGold=Math.max(0,(Number(S.money.goldGrams21k)||0)-(baseline?Number(baseline.goldGrams21k)||0:0));const transferGrams=Math.round(excessGold*5)/10;if(transferGrams>0){S.money.goldGrams21k=Math.round(((Number(S.money.goldGrams21k)||0)-transferGrams)*10)/10;spouse.goldGrams21k=Math.round(((Number(spouse.goldGrams21k)||0)+transferGrams)*10)/10;financialTransfers.push({kind:'gold',name:'21K gold',grams:transferGrams});}}
    /* Weak34-A: the chosen pension route, not a silent split. */
    if(plan.pension.transfer>0)financialTransfers.push({kind:'private-pension',mode:plan.pension.mode,value:plan.pension.transfer});
  }
  const children=divorceChildren(S,spouse.id);
  let result=custody;
  if(contested){
    const score=p=>(p?.rel?.trust??65)+(p?.vitals?.health??70)+(p?.traits?.warmth??50);
    result=Math.abs(score(S.player)-score(spouse))<25?'shared':score(S.player)>score(spouse)?'player':'spouse';
  }
  const playerIncome=Math.max(0,S.career.job?.monthlyGross||S.career.monthlyPension||0);
  const spouseIncome=Math.max(0,convertCurrency(spouse.career?.monthlyIncomeNative||0,spouse.residenceCountry||S.country,S.country,S.year));
  const payer=result==='player'?'spouse':result==='spouse'?'player':playerIncome>=spouseIncome?'player':'spouse';
  const support=childSupportQuote({country:S.country,year:S.year,children:children.length,custody:result,payerIncome:payer==='player'?playerIncome:spouseIncome,recipientIncome:payer==='player'?spouseIncome:playerIncome});
  const monthly=support.monthly;
  const order={id:nextId(S,'divorce'),spouseId:spouse.id,year:S.year,month:S.month,country:S.country,legalFees:fee,spouseAward,soldAssets:sold,keptAssets:kept,financialTransfers,assetMode,custody:result,childIds:children.map(c=>c.id),payer,monthlySupport:monthly,arrears:0,contested,baselineKnown:!!baseline,supportBasis:support.basis,supportLaw:support.law,supportLabel:support.label,supportSource:support.source,supportDerivation:support.derivation,supportAgeLimit:support.ageLimit,supportEducationExtensionToAge:support.educationExtensionToAge,supportTier:support.tier,supportBasisLabel:support.basisLabel,pricedIncomes:{player:playerIncome,ex:spouseIncome},pricedOtherChildren:Object.values(S.people||{}).filter(x=>x?.alive&&x.age<18&&!children.some(c=>c.id===x.id)&&((x.parentIds||[]).includes('player')||(x.parentIds||[]).includes(spouse.id))).length,schedule:{playerNightsPer14:result==='shared'?7:result==='player'?11:3,pricedByNights:false,how:'divorce-order'},settlement:(()=>{const st=applyPensionRoute(S,spouse,plan);if(capitalArrears>0){st.maintenance.capitalArrears=capitalArrears;st.maintenance.active=true;}return st;})()};
  S.marriage.divorceOrders.push(order);
  if(couple)couple.divorceSettledAt={year:S.year,month:S.month,orderId:order.id};
  for(const ch of children){ch.custody={orderId:order.id,arrangement:result,otherParentId:spouse.id,playerNightsPer14:result==='shared'?7:result==='player'?11:3};ch.householdWith=result==='spouse'?spouse.id:'player';}
  spouse.householdWith=spouse.id;spouse.maritalStatus='divorced';spouse.spouseIds=(spouse.spouseIds||[]).filter(id=>id!=='player');spouse.role='ex_spouse';spouse.relationLabel='Ex-spouse';
  recordJournal(S,`Divorce settled: ${sold.length} marital assets sold, ${kept.length} kept through buyout; debts remain with kept titles; ${formatMoney(spouseAward,S.country)} awarded to ${spouse.firstName}. Legal fees ${formatMoney(fee,S.country)}. Who the children live with ${result}; ${formatMoney(monthly,S.country)}/month child support from ${payer} under ${support.basisLabel}, ${supportDurationText(support)}. ${baseline?'Premarital assets are protected.':'Legacy marriage has no premarital inventory: existing properties/cars treated as shared.'} No automatic fault penalty for infidelity. ${plan.words.join(' ')}`,'family');
  return order;
}
export function settleChildSupportMonth(S,available){
  completeSupportReviews(S);
  let outgoing=0,incoming=0;
  for(const order of S.marriage.divorceOrders||[]){
    /* A dead former spouse neither receives support into a dead
       savings record nor pays it from beyond the grave, and arrears
       stop growing: what was already owed stays on the record as a
       claim, the monthly order itself ends. Named once. */
    const ex=S.people[order.spouseId];
    if(ex&&!ex.alive){
      order.active=false;
      /* Weak20-D: arrears already owed at the death are a claim on
         the estate, not a line that sits on the record for ever.
         Modelled settlement: savings first, then the divorce
         pension, then divorce investments. If the player is the one
         who owes, the estate collects from what the month can pay,
         month by month until the arrears clear. Any remainder the
         estate cannot cover is named, not silently forgiven. */
      const arrearsLocal=Math.round(convertCurrency(Math.max(0,order.arrears||0),order.country,S.country,S.year));
      let estateNote='';
      if(arrearsLocal>0&&order.payer!=='player'&&!order.estateClaimSettledAt){
        order.estateClaimSettledAt={year:S.year,month:S.month};
        const exCountry=ex.residenceCountry||S.country;
        ex.career??={};
        let left=arrearsLocal;
        const fromSavings=Math.min(left,Math.round(convertCurrency(Math.max(0,Number(ex.career.savingsLocal)||0),exCountry,S.country,S.year)));
        if(fromSavings>0){ex.career.savingsLocal=Math.max(0,(Number(ex.career.savingsLocal)||0)-convertCurrency(fromSavings,S.country,exCountry,S.year));left-=fromSavings;}
        let fromPension=0;
        if(left>0&&ex.divorcePension?.balance>0){
          fromPension=Math.min(left,Math.round(convertCurrency(ex.divorcePension.balance,ex.divorcePension.country||S.country,S.country,S.year)));
          ex.divorcePension.balance=Math.max(0,ex.divorcePension.balance-convertCurrency(fromPension,S.country,ex.divorcePension.country||S.country,S.year));left-=fromPension;
        }
        let fromInvestments=0;
        if(left>0)for(const inv of ex.divorceInvestments||[]){
          if(left<=0)break;
          const take=Math.min(left,Math.round(convertCurrency(Math.max(0,Number(inv.value)||0),inv.country||S.country,S.country,S.year)));
          if(take>0){inv.value=Math.max(0,(Number(inv.value)||0)-convertCurrency(take,S.country,inv.country||S.country,S.year));left-=take;fromInvestments+=take;}
        }
        const collected=arrearsLocal-left;
        incoming+=collected;order.lastPaid=collected;
        order.arrears=convertCurrency(left,S.country,order.country,S.year);
        order.estateClaim={collected,remaining:left,fromSavings,fromPension,fromInvestments,year:S.year,month:S.month,basis:'modelled'};
        estateNote=collected>0
          ? ` ${formatMoney(collected,S.country)} of the arrears was collected from ${ex.firstName}'s estate (${[fromSavings?`savings ${formatMoney(fromSavings,S.country)}`:null,fromPension?`pension ${formatMoney(fromPension,S.country)}`:null,fromInvestments?`investments ${formatMoney(fromInvestments,S.country)}`:null].filter(Boolean).join(', ')}; modelled settlement)${left>0?`; ${formatMoney(left,S.country)} remains unpaid because the estate could not cover it`:''}.`
          : ` The ${formatMoney(arrearsLocal,S.country)} arrears could not be collected: ${ex.firstName}'s estate has nothing left to pay it from, so it remains on the record unpaid.`;
      }else if(arrearsLocal>0&&order.payer==='player'){
        const paid=Math.min(arrearsLocal,Math.max(0,(Number(available)||0)-outgoing));
        if(paid>0){
          outgoing+=paid;order.lastPaid=paid;
          const left=arrearsLocal-paid;
          order.arrears=convertCurrency(left,S.country,order.country,S.year);
          ex.career??={};ex.career.savingsLocal=(Number(ex.career.savingsLocal)||0)+convertCurrency(paid,S.country,ex.residenceCountry||S.country,S.year);
          order.estateClaim={collected:(order.estateClaim?.collected||0)+paid,remaining:left,year:S.year,month:S.month,basis:'modelled'};
          estateNote=` ${formatMoney(paid,S.country)} of arrears you owed was paid to ${ex.firstName}'s estate${left>0?`; ${formatMoney(left,S.country)} is still owed to the estate`:', clearing what you owed'}.`;
        }else if(!order.supportEndedAt){
          estateNote=` ${formatMoney(arrearsLocal,S.country)} you owed remains a claim of ${ex.firstName}'s estate and will be collected as money allows.`;
        }
      }
      if(!order.supportEndedAt){order.supportEndedAt={year:S.year,month:S.month,reason:'other_parent_died'};order.reviewPending=null;
        recordJournal(S,`Child support with ${ex.firstName} ended when ${ex.gender==='f'?'she':'he'} died. No further monthly support is paid either way.${estateNote}`,'family');}
      else if(estateNote)recordJournal(S,estateNote.trim(),'family');
      continue;
    }
    const alive=order.childIds.filter(id=>{try{return supportEligible(order.country,S.people[id],{year:S.year,month:S.month});}catch{return S.people[id]?.alive&&S.people[id].age<(order.supportAgeLimit??18);}});
    order.active=alive.length>0;
    if(!alive.length&&!(order.arrears>0))continue;
    const amount=Math.round(convertCurrency(order.monthlySupport*alive.length/order.childIds.length,order.country,S.country,S.year));
    if(order.payer==='player'){
      const due=amount+Math.round(convertCurrency(order.arrears||0,order.country,S.country,S.year));
      const paid=Math.min(due,Math.max(0,available-outgoing));outgoing+=paid;
      const ex=S.people[order.spouseId];if(ex){ex.career??={};ex.career.savingsLocal=(ex.career.savingsLocal||0)+convertCurrency(paid,S.country,ex.residenceCountry||S.country,S.year);}
      order.arrears=convertCurrency(due-paid,S.country,order.country,S.year);order.lastPaid=paid;
    }else if(S.people[order.spouseId]?.alive){
      const ex=S.people[order.spouseId];ex.career??={};
      const exCountry=ex.residenceCountry||S.country;
      const savings=convertCurrency(Math.max(0,Number(ex.career.savingsLocal)||0),exCountry,S.country,S.year);
      const income=convertCurrency(Math.max(0,Number(ex.career.monthlyIncomeNative)||0),exCountry,S.country,S.year);
      const due=amount+Math.round(convertCurrency(order.arrears||0,order.country,S.country,S.year));
      /* Support is paid from income as it arrives, not only from a
         savings pile that runs dry: a wealthy ex does not stop paying
         before the child is 18 because savingsLocal hit zero. */
      const paid=Math.min(due,savings+income);
      const fromSavings=Math.min(paid,savings);
      ex.career.savingsLocal=Math.max(0,(Number(ex.career.savingsLocal)||0)-convertCurrency(fromSavings,S.country,exCountry,S.year));incoming+=paid;order.lastPaid=paid;
      order.arrears=convertCurrency(due-paid,S.country,order.country,S.year);
    }
  }
  return{outgoing,incoming};
}

/* Review is requested, not an automatic self-declared income cut. Pending
   review leaves the current obligation and arrears intact until next month.
   The new amount is re-quoted from the order country's support table. */
export function requestSupportReview(S,orderId){
 const o=(S.marriage.divorceOrders||[]).find(x=>x.id===orderId);
 if(o&&S.people[o.spouseId]&&!S.people[o.spouseId].alive)return{ok:false,msg:'The other parent has died, so the support order has ended and cannot be reviewed.'};
 if(!o||!o.childIds.some(id=>{try{return supportEligible(o.country,S.people[id],{year:S.year,month:S.month});}catch{return S.people[id]?.alive&&S.people[id].age<(o.supportAgeLimit??18);}}))return{ok:false,msg:'No active minor-child support order.'};
 if(o.reviewPending)return{ok:false,msg:'A support review is already pending.'};
 const now=S.year*12+S.month;if(o.lastReviewAt!=null&&now-o.lastReviewAt<6)return{ok:false,msg:'Another review is allowed after six months.'};
 o.reviewPending={filedAt:now,dueAt:now+1};recordJournal(S,'Requested support review. Existing monthly support and late payments remain due while current income and parenting arrangements are reviewed. Review takes one month; this is not a local court timetable.','family');return{ok:true,msg:'Support review filed. Current order stays due pending review.'};
}
export function completeSupportReviews(S){
 const now=S.year*12+S.month;
 for(const o of S.marriage.divorceOrders||[]){if(!o.reviewPending||now<o.reviewPending.dueAt)continue;
  if(S.people[o.spouseId]&&!S.people[o.spouseId].alive){o.reviewPending=null;o.active=false;continue;}
  const count=o.childIds.filter(id=>{try{return supportEligible(o.country,S.people[id],{year:S.year,month:S.month});}catch{return S.people[id]?.alive&&S.people[id].age<(o.supportAgeLimit??18);}}).length;
  const player=Math.max(0,S.career.retired?S.career.monthlyPension||0:S.career.job?.monthlyGross||0);
  const ex=S.people[o.spouseId];const exIncome=Math.max(0,convertCurrency(Number(ex?.career?.monthlyIncomeNative)||0,ex?.residenceCountry||S.country,S.country,S.year));
  const payer=o.custody==='player'?'spouse':o.custody==='spouse'?'player':player>=exIncome?'player':'spouse';
  if(payer!==o.payer&&o.arrears>0){o.reviewPending=null;o.lastReviewAt=now;recordJournal(S,'Support review requires a separate late payments settlement before changing payer here. Existing late payments and order preserved.','family');continue;}
  /* Weak28-B: an order priced by an exact nights schedule is reviewed
     by the same nights, both directions; other orders keep the binary
     arrangement pricing exactly. Other minor children reduce assessed
     income (modelled); a new spouse's income is never counted. */
  let quote,payerFinal=payer;
  if(o.schedule?.pricedByNights){
    const nights=o.schedule.playerNightsPer14??7;
    const others=who=>Object.values(S.people||{}).filter(x=>x?.alive&&x.age<18&&!(o.childIds||[]).includes(x.id)&&(x.parentIds||[]).includes(who)).length;
    const assessed=(inc,who)=>convertCurrency(inc,S.country,o.country,S.year)*Math.pow(.88,Math.min(3,others(who)));
    const mine=childSupportQuote({country:o.country,year:S.year,children:count,custody:'shared',payerIncome:assessed(player,'player'),recipientIncome:assessed(exIncome,o.spouseId),payerCareShare:nights/14});
    const theirs=childSupportQuote({country:o.country,year:S.year,children:count,custody:'shared',payerIncome:assessed(exIncome,o.spouseId),recipientIncome:assessed(player,'player'),payerCareShare:(14-nights)/14});
    const signed=mine.monthly-theirs.monthly;
    payerFinal=signed>0?'player':signed<0?'spouse':o.payer;
    quote={...mine,monthly:Math.abs(signed)};
    if(payerFinal!==o.payer&&o.arrears>0){o.reviewPending=null;o.lastReviewAt=now;recordJournal(S,'Support review requires a separate late payments settlement before changing payer here. Existing late payments and order preserved.','family');continue;}
  }else{
    quote=childSupportQuote({country:o.country,year:S.year,children:count,custody:o.custody,payerIncome:convertCurrency(payer==='player'?player:exIncome,S.country,o.country,S.year),recipientIncome:convertCurrency(payer==='player'?exIncome:player,S.country,o.country,S.year)});
  }
  const monthly=quote.monthly;o.supportBasis=quote.basis;o.supportLaw=quote.law;o.supportLabel=quote.label;o.supportSource=quote.source;o.supportDerivation=quote.derivation;o.supportAgeLimit=quote.ageLimit;o.supportEducationExtensionToAge=quote.educationExtensionToAge;o.supportTier=quote.tier;o.supportBasisLabel=quote.basisLabel;
  const old=o.monthlySupport;o.monthlySupport=monthly*(o.childIds.length/Math.max(1,count));o.payer=payerFinal;o.pricedIncomes={player,ex:exIncome};o.reviewDue=null;o.lastReviewAt=now;o.reviewPending=null;
  o.reviews??=[];o.reviews.push({at:now,oldMonthly:old,newMonthly:o.monthlySupport,arrearsPreserved:o.arrears||0});
  recordJournal(S,`Support review completed: prospective order ${formatMoney(monthly,o.country)}/month from ${payerFinal}. Prior late payments are unchanged. Basis: ${quote.basisLabel}.`,'family');
 }
}

export function divorceBuyoutRequired(S,spouseId,opts={}){
 /* The exact cash the buyout path will take, in the order it takes
    it: the contract settlement first (deferred mahr remainder,
    qa'ima half and iddah for a husband; the same money received by
    a wife; khula returns the prompt mahr instead), then the legal
    fee, then half the divisible liquid and kept equity. Land, a
    home priced only in its own currency, certificates and a signed
    prenup all count the way the settlement counts them — before
    this the quote ignored land entirely and charged half the home
    even under a prenup, so the gate both passed players into a
    collections loan and refused players who could pay. */
 const contested=opts===true||!!opts.contested;
 const mode=opts.mode||'standard';
 const couple=getCoupleForSpouse(S,spouseId);
 const base=couple?.assetBaseline;
 const spouse=S.people[spouseId];
 const contract=(S.marriage.contracts||[]).find(c=>c.spouseId===spouseId&&c.active)||{};
 const money=couple?couple.money:contract;
 const prenup=!!money.prenupSigned;
 const mahrDeferredOwed=Math.max(0,(money.mahrDeferred||0)-(money.mahrDeferredPaid||0));
 const mahrPromptPaid=money.mahrPromptPaid||0;
 const qaimaVal=money.qaimaSigned?(money.qaimaValueLocal||0):0;
 const lawCountry=couple?.country||S.country;
 const muslim=['muslim','islam'].includes(String(S.player?.religion||'').toLowerCase())
   ||['muslim','islam'].includes(String(spouse?.religion||spouse?.faith||'').toLowerCase());
 const hasMahr=!!(getMarriageProfile(lawCountry,S.year).hasMahr||muslim||mahrDeferredOwed>0||qaimaVal>0);
 let preSettlement=0;
 if(mode==='khula'&&hasMahr)preSettlement=S.player.gender==='f'?mahrPromptPaid:-mahrPromptPaid;
 else if(hasMahr){
   const iddah=eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest*3,S.country,S.year);
   preSettlement=S.player.gender==='m'
     ?mahrDeferredOwed+Math.round(qaimaVal*0.5)+iddah
     :-(mahrDeferredOwed+iddah);
 }
 const fee=divorceLegalFee(S,couple,contested);
 const certificates=prenup?0:(S.money.certificates||[]).reduce((n,c)=>n+Math.max(0,Number(c.principal)||0),0);
 const protectedLiquid=base?convertCurrency((base.liquid||0)+(base.certificates||0),base.country,S.country,S.year):0;
 const liquidAfter=(S.money.cash||0)+(S.money.savings||0)-preSettlement-fee+certificates;
 const divisible=prenup?0:Math.max(0,liquidAfter-protectedLiquid);
 const award=prenup?0:Math.round((divisible+buyoutEquityOf(S,base))*.5);
 /* Weak34-A: pension offsetting capital, capital maintenance to
    the former spouse and the consent-order fee are cash the
    settlement will take, so the buyout gate prices them too. */
 const planKids=spouse?divorceChildren(S,spouseId):[];
 const plan=spouse?buildSettlementPlan(S,spouse,couple,{prenup,lawCountry,
   pensionMode:opts.pensionMode,consentOrder:opts.consentOrder,cleanBreak:opts.cleanBreak,
   khula:mode==='khula',deferredMahrPaid:mode==='khula'?0:mahrDeferredOwed,
   minorChildren:planKids.length,
   youngestChildAge:planKids.length?Math.min(...planKids.map(c=>c.age??18)):null}):null;
 const settlementExtra=plan?plan.offsetCapital+(plan.capitalRecipient==='spouse'?plan.capitalDue:0)+plan.consentFee:0;
 return Math.ceil(preSettlement+fee+award+settlementExtra);
}
