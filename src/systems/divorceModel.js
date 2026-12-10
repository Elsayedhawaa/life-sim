import{maritalCompanyValue,companyMaritalShare}from'./companyMarital.js';
/* Settlement follows the marriage country's own profile: separate-property
   countries keep titles and savings separate (mahr/maintenance are settled
   by the marriage engine), shared-gains countries split what the marriage
   built, and discretionary countries weigh need. Amounts stay labelled
   with their country; a missing residence is held, never guessed. */
import {nextId,recordJournal,walletMove,moveBalance,getCoupleForSpouse} from '../core/schema.js';
import {getCountry,formatMoney} from '../data/countries.js';
import {eraLocalCost,convertCurrency} from '../data/economy.js';
import {getMarriageProfile} from '../data/visasAndMarriage.js';
export function recordMarriageAssets(S,couple){
  couple.assetBaseline={year:S.year,country:S.country,liquid:S.money.cash+S.money.savings,
    propertyIds:(S.housing.properties||[]).map(p=>p.id),carIds:(S.cars||[]).map(p=>p.id),investments:(S.investments||[]).map(i=>({assetId:i.assetId,valueLocal:i.valueLocal||0})),businesses:(S.career.businesses||[]).map(b=>({id:b.id,equityOwned:b.equityOwned??100,netValue:maritalCompanyValue(b),currency:b.figuresCurrency||b.country||null})),pensionPot:S.career.market?.pension?.pot||0};
}

export function divorceLawFor(S,couple){
  const country=couple?.country||null;
  const lawCountry=country||S.country;
  const prof=getMarriageProfile(lawCountry,S.year);
  const regime=String(prof.propertyRegime||'');
  const split=String(prof.fullProfile?.divorce?.assetSplit?.v||'');
  const separate=/separate_property/.test(regime)||/^(Separate property|No community property)/.test(split);
  const discretionary=!separate&&(/equitable_needs/.test(regime)||/Court discretion/.test(split));
  const prenupRaw=prof.prenupEnforceability;
  const prenup=prenupRaw===false?'none':prenupRaw===true?'strong':/limited/i.test(String(prenupRaw))?'limited':/persuasive/i.test(String(prenupRaw))?'persuasive':/strong/i.test(String(prenupRaw))?'strong':'standard';
  const supportText=String(prof.fullProfile?.divorce?.supportDefault?.v||'');
  return{country:lawCountry,countryRecorded:!!country,profile:prof,regime,assetSplit:split,
    kind:separate?'separate':discretionary?'discretionary':'shared_gains',prenup,
    fatherPaysSupport:/father pays/i.test(supportText),
    custodyDefault:String(prof.fullProfile?.divorce?.custodyDefault?.v||''),
    waitingDays:Number(prof.fullProfile?.divorce?.waitingPeriodDays?.v)||0};
}
function spouseShareFor(S,spouse,couple,law,prenup,children,custody){
  if(law.kind==='separate')return 0;
  let share=.5;
  if(law.kind==='discretionary'){
    const playerIncome=Math.max(0,S.career.job?.monthlyGross||S.career.monthlyPension||0);
    const spouseIncome=spouse.residenceCountry?Math.max(0,convertCurrency(spouse.career?.monthlyIncomeNative||0,spouse.residenceCountry,S.country,S.year)):0;
    const total=playerIncome+spouseIncome;
    if(total>0)share+=Math.max(-.15,Math.min(.15,(playerIncome-spouseIncome)/total*.15));
    if(children.length&&custody==='spouse')share+=.05;
    if(children.length&&custody==='player')share-=.05;
    share=Math.max(.3,Math.min(.7,share));
  }
  if(prenup){
    if(law.prenup==='none')return share;
    if(law.prenup==='limited'||law.prenup==='persuasive')return children.length?Math.min(share,.25):Math.min(share,.1);
    return 0;
  }
  return share;
}
function creditPerson(S,person,amount,fromCountry){
  if(!(amount>0))return;
  if(!person.residenceCountry){person.divorceAwardHeld={amount:(person.divorceAwardHeld?.amount||0)+amount,country:fromCountry};return;}
  person.career??={};person.career.savingsLocal=(person.career.savingsLocal||0)+convertCurrency(amount,fromCountry,person.residenceCountry,S.year);
}
export function divorceChildren(S,spouseId){return(S.relations.childIds||[]).map(id=>S.people[id]).filter(ch=>ch?.alive&&ch.age<18&&(!(ch.parentIds||[]).length||ch.parentIds.includes(spouseId)));}
function payCost(S,amount,label){
  const pull=Math.min(Math.max(0,amount-S.money.cash),Math.max(0,S.money.savings));
  if(pull){moveBalance(S,'savings',-pull,label,'bank');walletMove(S,pull,label,'bank');}
  const paid=Math.min(Math.max(0,S.money.cash),amount);if(paid)walletMove(S,-paid,label,'family');
  const debt=amount-paid;if(debt)S.money.loans.push({id:nextId(S,'loan'),label,balance:debt,monthlyPayment:Math.max(1,Math.ceil(debt/24)),annualRate:0,remainingMonths:24,country:S.country,missedMonths:0,inCollections:true});
}
export function settleGameDivorce(S,spouse,couple,{custody='shared',contested=false,prenup=false,assetMode='sell'}={}){
  S.marriage.divorceOrders??=[];
  const law=divorceLawFor(S,couple);
  const childrenEarly=divorceChildren(S,spouse.id);
  let custodyResult=custody,custodyReason='';
  const motherId=S.player.gender==='f'?'player':spouse.gender==='f'?spouse.id:null;
  if(childrenEarly.length&&['egy','sau'].includes(law.country)&&childrenEarly.some(c=>c.age<15)&&motherId){
    custodyResult=motherId==='player'?'player':'spouse';
    custodyReason='Custody (hadana) stays with the mother until 15 under the marriage country\'s law.';
  }else if(contested&&childrenEarly.length){
    const care=(person,isPlayer)=>{let n=50;
      if(childrenEarly.some(c=>c.householdWith===(isPlayer?'player':person.id)))n+=15;
      if(person.residenceCountry&&person.residenceCountry!==S.country)n-=20;
      if((person.vitals?.health??70)<35)n-=20;
      n+=Math.max(-10,Math.min(10,((person.traits?.warmth??50)-50)/5));
      return n;};
    const ps=care(S.player,true),ss=care(spouse,false);
    custodyResult=Math.abs(ps-ss)<12?'shared':ps>ss?'player':'spouse';
    custodyReason='Custody followed who the children live with, health and presence, not a coin toss.';
  }
  const share=spouseShareFor(S,spouse,couple,law,prenup,childrenEarly,custodyResult);
  const baseline=couple?.assetBaseline;
  const fee=eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest*(contested?3:1),S.country,S.year);
  payCost(S,fee,'Divorce legal fees');
  const sold=[];const kept=[];let assetProceeds=0;let buyoutEquity=0;const financialTransfers=[];
  if(share>0){
    S.housing.properties=(S.housing.properties||[]).filter(p=>{
      if(baseline?.propertyIds?.includes(p.id))return true;
      const value=Math.max(0,Number(p.valueInPlayerMoney)||(p.country?convertCurrency(p.nativeValue||0,p.country,S.country,S.year):0));
      const debt=p.nativeInstallmentRemaining!=null&&p.country?convertCurrency(p.nativeInstallmentRemaining,p.country,S.country,S.year):Number(p.installmentRemaining)||0;
      if(assetMode==='buyout'){buyoutEquity+=Math.max(0,value-debt);kept.push({id:p.id,name:p.name,country:p.country,value,debt,kind:'property'});return true;}
      const closingFee=Math.round(value*.025);assetProceeds+=value-closingFee-debt;sold.push({id:p.id,name:p.name,country:p.country,value,debt,closingFee,kind:'property'});
      if(S.housing.currentHomeId===p.id){S.housing.mode='rent';S.housing.currentHomeId=null;S.housing.currentHomeName='Post-divorce modest rental';S.housing.monthlyRent=eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest,S.country,S.year);S.housing.rentIndexedYear=S.year;}
      return false;
    });
    S.cars=(S.cars||[]).filter(car=>{
      if(baseline?.carIds?.includes(car.id))return true;
      const loans=S.money.loans.filter(l=>l.carId===car.id);const debt=loans.reduce((n,l)=>n+(Number(l.balance)||0),0);
      if(assetMode==='buyout'){buyoutEquity+=Math.max(0,(Number(car.valueLocal)||0)-debt);kept.push({id:car.id,name:car.name,country:S.country,value:car.valueLocal||0,debt,kind:'car'});return true;}
      S.money.loans=S.money.loans.filter(l=>l.carId!==car.id);assetProceeds+=(Number(car.valueLocal)||0)-debt;
      sold.push({id:car.id,name:car.name,kind:'car',country:S.country,value:Number(car.valueLocal)||0,debt});return false;
    });
    if(assetProceeds>=0)walletMove(S,assetProceeds,'Marital assets sold, debts cleared (settlement)','family');else payCost(S,-assetProceeds,'Marital asset sale debt shortfall');
  }
  if(share>0){
    for(const cd of S.money.certificates||[])walletMove(S,Math.max(0,Number(cd.principal)||0),'Certificate liquidated for divorce','family');
    S.money.certificates=[];
  }
  const protectedLiquid=baseline?convertCurrency(baseline.liquid,baseline.country,S.country,S.year):0;
  const divisible=share>0?Math.max(0,S.money.cash+S.money.savings-protectedLiquid):0;
  const spouseAward=Math.round((divisible+buyoutEquity)*share);payCost(S,spouseAward,`Divorce asset award to ${spouse.firstName}`);
  creditPerson(S,spouse,spouseAward,S.country);
  if(share>0){
    for(const inv of S.investments||[]){const base=baseline?.country?convertCurrency(baseline.investments?.find(x=>x.assetId===inv.assetId)?.valueLocal||0,baseline.country,S.country,S.year):0;const transfer=Math.max(0,(inv.valueLocal||0)-base)*share;if(transfer>0){const old=inv.valueLocal;inv.valueLocal-=transfer;inv.costBasisLocal=(inv.costBasisLocal||0)*(inv.valueLocal/old);spouse.divorceInvestments??=[];spouse.divorceInvestments.push({assetId:inv.assetId,value:transfer,country:S.country});financialTransfers.push({kind:'investment',name:inv.name||inv.assetId,value:transfer});}}
    for(const biz of S.career.businesses||[]){if(biz.dead)continue;const bizShare=companyMaritalShare(S,biz,couple,law);if(bizShare<=0)continue;biz.equityOwned=(biz.equityOwned??100)-bizShare;biz.divorceCoOwners??=[];biz.divorceCoOwners.push({personId:spouse.id,equityPercent:bizShare});financialTransfers.push({kind:'business-equity',name:biz.name,percent:bizShare});}
    const pen=S.career.market?.pension;if(pen){const transfer=Math.max(0,(pen.pot||0)-(baseline?.country?convertCurrency(baseline.pensionPot||0,baseline.country,S.country,S.year):0))*share;pen.pot-=transfer;spouse.divorcePension={balance:(spouse.divorcePension?.balance||0)+transfer,country:S.country};if(transfer)financialTransfers.push({kind:'private-pension',value:transfer});}
  }
  const children=childrenEarly;
  const result=custodyResult;
  const playerIncome=Math.max(0,S.career.job?.monthlyGross||S.career.monthlyPension||0);
  const spouseIncome=spouse.residenceCountry?Math.max(0,convertCurrency(spouse.career?.monthlyIncomeNative||0,spouse.residenceCountry,S.country,S.year)):0;
  const fatherIsPlayer=S.player.gender==='m';
  const payer=law.fatherPaysSupport&&children.length?(fatherIsPlayer?'player':'spouse')
    :result==='player'?'spouse':result==='spouse'?'player':playerIncome>=spouseIncome?'player':'spouse';
  const payerIncome=payer==='player'?playerIncome:spouseIncome;
  const otherIncome=payer==='player'?spouseIncome:playerIncome;
  const supportBase=result==='shared'&&!law.fatherPaysSupport?Math.max(0,payerIncome-otherIncome):payerIncome;
  const monthly=children.length?Math.round(supportBase*Math.min(.4,(result==='shared'?.20:.20)+Math.max(0,children.length-1)*.05)):0;
  const order={id:nextId(S,'divorce'),spouseId:spouse.id,year:S.year,month:S.month,country:S.country,legalFees:fee,spouseAward,soldAssets:sold,keptAssets:kept,financialTransfers,assetMode,custody:result,custodyRequested:custody,custodyReason,lawKind:law.kind,lawCountry:law.country,lawCountryRecorded:law.countryRecorded,spouseShare:share,prenupEnforceability:law.prenup,childIds:children.map(c=>c.id),payer,monthlySupport:monthly,arrears:0,contested,baselineKnown:!!baseline};
  S.marriage.divorceOrders.push(order);
  for(const ch of children){ch.custody={orderId:order.id,arrangement:result,otherParentId:spouse.id,playerNightsPer14:result==='shared'?7:result==='player'?11:3};ch.householdWith=result==='spouse'?spouse.id:'player';}
  spouse.householdWith=spouse.id;spouse.maritalStatus='divorced';spouse.spouseIds=(spouse.spouseIds||[]).filter(id=>id!=='player');spouse.role='ex_spouse';spouse.relationLabel='Ex-spouse';
  recordJournal(S,`Divorce settled under ${law.country.toUpperCase()} rules (${law.kind.replace('_',' ')}): ${law.kind==='separate'?'each keeps their own property and savings; contract rights were settled separately':`${sold.length} marital properties/cars sold, ${kept.length} kept through buyout, ${formatMoney(spouseAward,S.country)} to ${spouse.firstName}`}. Legal fees ${formatMoney(fee,S.country)}.${children.length?` Custody ${result}; ${formatMoney(monthly,S.country)}/month child support from ${payer==='player'?'you':spouse.firstName}.`:''}${custodyReason?' '+custodyReason:''}${law.countryRecorded?'':' The marriage record held no country, so current residence was used and marked on the order.'}`,'family');
  return order;
}
export function settleChildSupportMonth(S,available){
  completeSupportReviews(S);
  let outgoing=0,incoming=0;
  for(const order of S.marriage.divorceOrders||[]){
    const alive=order.childIds.filter(id=>S.people[id]?.alive&&S.people[id].age<18);
    order.active=alive.length>0;
    if(!alive.length&&!(order.arrears>0))continue;
    const amount=Math.round(convertCurrency(order.monthlySupport*alive.length/order.childIds.length,order.country,S.country,S.year));
    if(order.payer==='player'){
      const due=amount+Math.round(convertCurrency(order.arrears||0,order.country,S.country,S.year));
      const paid=Math.min(due,Math.max(0,available-outgoing));outgoing+=paid;
      const ex=S.people[order.spouseId];if(ex)creditPerson(S,ex,paid,S.country);
      order.arrears=convertCurrency(due-paid,S.country,order.country,S.year);order.lastPaid=paid;
    }else if(S.people[order.spouseId]?.alive){
      const ex=S.people[order.spouseId];ex.career??={};
      const exCountry=ex.residenceCountry;if(!exCountry){order.arrears=(order.arrears||0)+amount;continue;}
      const savings=convertCurrency(Math.max(0,Number(ex.career.savingsLocal)||0),exCountry,S.country,S.year);
      const due=amount+Math.round(convertCurrency(order.arrears||0,order.country,S.country,S.year));
      const paid=Math.min(due,savings);ex.career.savingsLocal=Math.max(0,(Number(ex.career.savingsLocal)||0)-convertCurrency(paid,S.country,exCountry,S.year));incoming+=paid;order.lastPaid=paid;
      order.arrears=convertCurrency(due-paid,S.country,order.country,S.year);
    }
  }
  return{outgoing,incoming};
}

/* Review is requested, not an automatic self-declared income cut. Pending
   review leaves the current obligation and arrears intact until next month.
   Process reference: https://acf.gov/css/parents . Formula remains game-only. */
export function requestSupportReview(S,orderId){
 const o=(S.marriage.divorceOrders||[]).find(x=>x.id===orderId);
 if(!o||!o.childIds.some(id=>S.people[id]?.alive&&S.people[id].age<18))return{ok:false,msg:'No active minor-child support order.'};
 if(o.reviewPending)return{ok:false,msg:'A support review is already pending.'};
 const now=S.year*12+S.month;if(o.lastReviewAt!=null&&now-o.lastReviewAt<6)return{ok:false,msg:'Another review is allowed after six months.'};
 o.reviewPending={filedAt:now,dueAt:now+1};recordJournal(S,'Requested support review. Existing monthly support and arrears remain due while current income and parenting arrangements are reviewed. Review takes one month; this is not a local court timetable.','family');return{ok:true,msg:'Support review filed. Current order stays due pending review.'};
}
export function completeSupportReviews(S){
 const now=S.year*12+S.month;
 for(const o of S.marriage.divorceOrders||[]){if(!o.reviewPending||now<o.reviewPending.dueAt)continue;
  const count=o.childIds.filter(id=>S.people[id]?.alive&&S.people[id].age<18).length;
  const player=Math.max(0,S.career.retired?S.career.monthlyPension||0:S.career.job?.monthlyGross||0);
  const ex=S.people[o.spouseId];const exIncome=ex?.residenceCountry?Math.max(0,convertCurrency(Number(ex.career?.monthlyIncomeNative)||0,ex.residenceCountry,S.country,S.year)):0;
  const payer=o.custody==='player'?'spouse':o.custody==='spouse'?'player':player>=exIncome?'player':'spouse';
  if(payer!==o.payer&&o.arrears>0){o.reviewPending=null;o.lastReviewAt=now;recordJournal(S,'Support review requires a separate arrears settlement before changing payer here. Existing arrears and order preserved.','family');continue;}
  const payerIncome=payer==='player'?player:exIncome,otherIncome=payer==='player'?exIncome:player;const income=o.custody==='shared'?Math.max(0,payerIncome-otherIncome):payerIncome;const rate=Math.min(.4,.2+Math.max(0,count-1)*.05);
  const monthly=count?Math.round(convertCurrency(income*rate,S.country,o.country,S.year)):0;
  const old=o.monthlySupport;o.monthlySupport=monthly*(o.childIds.length/Math.max(1,count));o.payer=payer;o.lastReviewAt=now;o.reviewPending=null;
  o.reviews??=[];o.reviews.push({at:now,oldMonthly:old,newMonthly:o.monthlySupport,arrearsPreserved:o.arrears||0});
  recordJournal(S,`Support review completed: prospective order ${formatMoney(monthly,o.country)}/month from ${payer}. Prior arrears are unchanged. This simplified income-percentage calculation is not a state guideline.`,'family');
 }
}

export function divorceBuyoutRequired(S,spouseId){
 const couple=getCoupleForSpouse(S,spouseId);const law=divorceLawFor(S,couple);if(law.kind==='separate')return eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest,S.country,S.year);
 const base=couple?.assetBaseline;
 const homes=(S.housing.properties||[]).filter(p=>!base?.propertyIds?.includes(p.id)).reduce((n,p)=>n+Math.max(0,(p.valueInPlayerMoney||0)-(p.installmentRemaining||0)),0);
 const cars=(S.cars||[]).filter(p=>!base?.carIds?.includes(p.id)).reduce((n,p)=>n+Math.max(0,(p.valueLocal||0)-(S.money.loans||[]).filter(l=>l.carId===p.id).reduce((a,l)=>a+(l.balance||0),0)),0);
 const liquid=Math.max(0,S.money.cash+S.money.savings-(base?convertCurrency(base.liquid,base.country,S.country,S.year):0));
 return Math.ceil((homes+cars+liquid)*spouseShareFor(S,S.people[spouseId]||{},couple,law,!!couple?.money?.prenupSigned,divorceChildren(S,spouseId),'shared'))+eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest,S.country,S.year);
}
