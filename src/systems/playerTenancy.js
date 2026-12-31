import{playerDepositValue}from'../core/playerDeposit.js';
export{playerDepositValue};
import{walletMove,recordJournal,moneyEvent}from'../core/schema.js';
import{formatMoney}from'../data/countries.js';
import{chance}from'../core/rng.js';
import{convertCurrency}from'../data/economy.js';
import{recordCivilLoss}from'./civilClaims.js';
// Explicit new leases only. Old setup fees are never reclassified as deposits.
export function closePlayerLease(S,{disputed=false}={}){
 const lease=S.housing.playerLease;if(!lease||lease.status!=='active')return{ok:false,msg:'No refundable deposit on file.'};
 const local=Math.max(0,Math.floor(convertCurrency(lease.deposit,lease.country,S.country,S.year)));
 const arrears=Math.min(local,Math.max(0,Math.floor(Number(lease.rentArrears)||0)));
 const damages=(Array.isArray(lease.damage)?lease.damage:[]).filter(x=>x.status==='open'&&x.playerCaused&&x.recorded);
 const damageTotal=damages.reduce((n,x)=>n+Math.max(0,Number(x.cost)||0),0);
 const cap=Number.isFinite(Number(lease.adjudicatedDamageCapLocal))?Math.max(0,Math.floor(Number(lease.adjudicatedDamageCapLocal))):null; /* Weak33-C: scheme adjudication cap stamped by homeRetrofit; absent on every older lease, so the refund and its preview are unchanged there */
 const damageDeduction=Math.min(local-arrears,cap==null?damageTotal:Math.min(damageTotal,cap));
 lease.deductedForDamage=damageDeduction;lease.inspection={at:S.year*12+S.month,items:damages.map(x=>({...x})),total:damageTotal,deducted:damageDeduction};
 const remaining=local-arrears-damageDeduction;
 if(arrears>0){lease.deductedForRent=arrears;lease.rentArrears-=arrears;recordJournal(S,'Your rental deposit was used against the unpaid rent. No new cash came in.','housing');}
 lease.status=disputed?'disputed':'ended';lease.endedAt=S.year*12+S.month;
 if(disputed){const loss=recordCivilLoss(S,'deposit',remaining,lease.landlord,{frozenLocal:remaining,defendantName:lease.landlord});lease.lossId=loss?.id;recordJournal(S,'Your paid rental deposit is disputed. Traced funds are reserved for settlement or a separate paid court claim.','housing');}
 else{if(remaining>0)walletMove(S,remaining,'Refund of paid rental deposit','housing');lease.refundedLocal=remaining;lease.refundCountry=S.country;
  /* The refund is named with its parts, so a cash rise on moving day
     (buying a home, signing a new lease) is never unexplained. */
  if(local>0)recordJournal(S,`Your rental deposit came back: ${formatMoney(local,S.country)} was held${arrears>0?`, ${formatMoney(arrears,S.country)} went against unpaid rent`:''}${damageDeduction>0?`, ${formatMoney(damageDeduction,S.country)} was kept for damage`:''}, and ${formatMoney(remaining,S.country)} was refunded to your cash.`,'housing');}
 for(const d of damages)d.status='settled';
 const damageRemainder=Math.max(0,damageTotal-damageDeduction);
 if(damageRemainder>0)lease.rentArrears=(lease.rentArrears||0)+damageRemainder;
 if(lease.rentArrears>0){S.money.loans.push({id:'rentarrears_'+lease.id,label:'Rental money still owed after the deposit',balance:lease.rentArrears,monthlyPayment:Math.max(1,Math.ceil(lease.rentArrears/12)),annualRate:0,remainingMonths:12,country:S.country,missedMonths:0});lease.rentArrears=0;}
 S.housing.leaseHistory??=[];S.housing.leaseHistory.push({...lease});S.housing.playerLease=null;return{ok:true,msg:disputed?'The deposit is now under dispute.':'Rental deposit returned.',depositHeldLocal:local,arrearsDeducted:arrears,damageDeducted:damageDeduction,refundedLocal:disputed?0:remaining};
}
/* What closing the lease would refund today, without closing it. */
export function playerLeaseRefundPreview(S){
 const lease=S.housing?.playerLease;if(!lease||lease.status!=='active')return{depositHeldLocal:0,arrearsDeducted:0,damageDeducted:0,refundedLocal:0};
 const local=Math.max(0,Math.floor(convertCurrency(lease.deposit,lease.country,S.country,S.year)));
 const arrears=Math.min(local,Math.max(0,Math.floor(Number(lease.rentArrears)||0)));
 const damageTotal=(Array.isArray(lease.damage)?lease.damage:[]).filter(x=>x.status==='open'&&x.playerCaused&&x.recorded).reduce((n,x)=>n+Math.max(0,Number(x.cost)||0),0);
 const cap=Number.isFinite(Number(lease.adjudicatedDamageCapLocal))?Math.max(0,Math.floor(Number(lease.adjudicatedDamageCapLocal))):null; /* Weak33-C: scheme adjudication cap stamped by homeRetrofit; absent on every older lease, so the refund and its preview are unchanged there */
 const damageDeduction=Math.min(local-arrears,cap==null?damageTotal:Math.min(damageTotal,cap));
 return{depositHeldLocal:local,arrearsDeducted:arrears,damageDeducted:damageDeduction,refundedLocal:local-arrears-damageDeduction};
}
export function reconcilePlayerLease(S){const l=S.housing?.playerLease;if(l?.status==='active'&&(S.housing.mode!=='rent'||S.housing.currentHomeId!==l.homeId||S.country!==l.country))closePlayerLease(S);}

export function recordPlayerRentDue(S,amount,available){const l=S.housing?.playerLease;if(!l||l.status!=='active')return{unpaid:0};const due=Math.max(0,Math.round(amount));const unpaid=Math.min(due,Math.max(0,due-Math.max(0,Number(available)||0)));l.rentArrears=(Number(l.rentArrears)||0)+unpaid;if(!Array.isArray(l.rentHistory))l.rentHistory=[]; /* Weak33-E: a string rent history crashed settlement. */l.rentHistory.push({year:S.year,month:S.month,due,paid:due-unpaid,unpaid,country:S.country});if(l.rentHistory.length>36)l.rentHistory.shift();return{unpaid};}

export function recordRentalDamage(S,label,cost){const l=S.housing?.playerLease;if(!l||l.status!=='active'||!Number.isSafeInteger(cost)||cost<=0)return null;if(!Array.isArray(l.damage))l.damage=[];const d={id:'damage_'+l.id+'_'+l.damage.length,label,cost,playerCaused:true,recorded:true,status:'open',at:S.year*12+S.month};l.damage.push(d);return d;}
export function tickPlayerRentalDamage(S){const l=S.housing?.playerLease;if(!l||l.status!=='active'||l.lastDamageTick===S.year*12+S.month)return;l.lastDamageTick=S.year*12+S.month;if(!(Array.isArray(l.damage)?l.damage:[]).some(x=>x.status==='open')&&chance(S,.02)){const cost=Math.max(1,Math.round(l.deposit*.15));recordRentalDamage(S,'Accidental broken cupboard door',cost);recordJournal(S,'You broke a cupboard door in your rented home. Repair cost is recorded against your paid deposit; fix it before moving or it appears in the inspection.','housing');}}
export function repairPlayerRentalDamage(S,id){const l=S.housing?.playerLease;const d=(Array.isArray(l?.damage)?l.damage:[]).find(x=>x.id===id&&x.status==='open');if(!d)return{ok:false,msg:'No rental damage on file.'};if(S.money.cash<d.cost)return{ok:false,msg:'Not enough cash for this repair.'};moneyEvent(S,-d.cost,{line:m=>`You paid ${m} to repair the ${String(d.label).toLowerCase()}.`,label:'Rental damage repair: '+d.label,category:'housing'});d.status='repaired';d.paid=d.cost;return{ok:true,msg:'The damage is repaired. Nothing is taken from your deposit for it.'};}

export function payPlayerRentArrears(S){
 const l=S.housing?.playerLease;const amount=Math.max(0,Math.ceil(Number(l?.rentArrears)||0));
 if(!l||l.status!=='active'||amount<=0)return{ok:false,msg:'No unpaid rent on file.'};
 if(!Number.isSafeInteger(amount)||!Number.isFinite(S.money.cash)||S.money.cash<amount)return{ok:false,msg:'Not enough cash to clear unpaid rent.'};
 moneyEvent(S,-amount,{line:m=>`You paid ${m} of unpaid rent to pay what is late.`,label:'Paying late rent',category:'housing'});l.rentArrears=0;l.arrearsPayments??=[];l.arrearsPayments.push({year:S.year,month:S.month,amount,country:S.country});S.money.missedRentMonths=0;
 return{ok:true,msg:'The unpaid rent is cleared. Your deposit stays refundable.'};
}
