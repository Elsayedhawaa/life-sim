import{nextId,walletMove,recordJournal,moneyEvent,receivableCountedLocal}from'../core/schema.js';
import{formatMoney}from'../data/countries.js';
import{convertCurrency}from'../data/economy.js';
import{noteSocialContact}from'./socialEnergy.js';
import{attorneyGiftQuote}from'./careFunding.js'; /* Weak31-B: attorney gift bound */
export function lendPersonalMoney(S,personId,amount){const p=S.people[personId];if(!p?.alive||!Number.isSafeInteger(amount)||amount<=0||S.money.cash<amount)return{ok:false};S.money.personalReceivables??=[];if(S.money.personalReceivables.some(l=>l.personId===personId&&l.status==='open'))return{ok:false};moneyEvent(S,-amount,{line:m=>`You lent ${p.firstName} ${m}, due back next month.`,label:'Personal loan to '+p.firstName,category:'family'});noteSocialContact(S,p);p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(amount,S.country,p.residenceCountry||S.country,S.year);const l={id:nextId(S,'receivable'),personId,principal:amount,balance:amount,country:S.country,dueAt:S.year*12+S.month+1,status:'open',repaid:0};S.money.personalReceivables.push(l);return{ok:true,loan:l};}
export function settlePersonalReceivable(S,id,fraction=1,forgiveRest=false){const l=(S.money.personalReceivables||[]).find(x=>x.id===id&&x.status==='open');const p=l&&S.people[l.personId];if(!p?.alive||![0,.5,1].includes(fraction)||(fraction>0&&S.year*12+S.month<l.dueAt))return{ok:false};const owed=Math.ceil(l.balance*fraction),native=Math.max(0,Number(p.career?.savingsLocal)||0),available=Math.max(0,Math.floor(convertCurrency(native,p.residenceCountry||S.country,l.country,S.year))),paid=Math.min(owed,available);if(owed>0&&paid<=0)return{ok:false};if(paid){p.career.savingsLocal=Math.max(0,native-convertCurrency(paid,l.country,p.residenceCountry||S.country,S.year));moneyEvent(S,Math.round(convertCurrency(paid,l.country,S.country,S.year)),{line:m=>`You recovered ${m} of what ${p.firstName} owed you.`,label:'Personal loan repayment from '+p.firstName,category:'family'});l.balance-=paid;l.repaid+=paid;}if(forgiveRest){if(l.balance>0)recordJournal(S,`You forgave the remaining ${formatMoney(l.balance,l.country||S.country)} ${p.firstName} still owed you.`,'family');l.forgiven=l.balance;l.balance=0;}if(l.balance<=0)l.status=l.forgiven?'forgiven':'settled';return{ok:true,paid};}
export function givePersonalMoney(S,personId,amount){const p=S.people[personId];if(!p?.alive||!Number.isSafeInteger(amount)||amount<=0||S.money.cash<amount)return{ok:false};const attGift=attorneyGiftQuote(S,amount);if(!attGift.ok)return{ok:false,msg:attGift.lock};/* a gift can be repeated, and one fixed sentence four times in a life is the repeat w386 exists to stop: the wording rotates with the count, and it stays one money line */S.money.personalGiftCounts??={};const n=S.money.personalGiftCounts[p.id]||0;S.money.personalGiftCounts[p.id]=n+1;const giftLines=[m=>`You gave ${p.firstName} ${m} as a gift.`,m=>`You sent ${p.firstName} ${m}, no strings attached.`,m=>`You handed ${p.firstName} ${m} as a gift.`,m=>`You gave ${p.firstName} another ${m}.`,m=>`${p.firstName} had ${m} from you as a gift.`];moneyEvent(S,-amount,{line:giftLines[n%giftLines.length],label:'Gift to '+p.firstName,category:'family'});
/* Weak21-D: a gift is recorded, not just counted. Before this, any
   amount could be handed over the month before death and the estate
   simply shrank — no lookback, no advance-against-share record, no
   cap or tax consequence anywhere (measured: five gifts of 1,000,000
   in one month, all ok, only a count kept). The record feeds the
   modelled seven-year estate lookback in estateShares and names a
   gift to a child from age 55 as an advance on their inheritance. */
S.money.giftsGiven??=[];const isChild=(S.relations?.childIds||[]).includes(p.id)||['child','son','daughter'].includes(p.role);
S.money.giftsGiven.push({personId:p.id,amount,year:S.year,month:S.month,country:S.country,advance:!!(isChild&&(S.player?.age??0)>=55)});
if(S.money.giftsGiven.length>200)S.money.giftsGiven=S.money.giftsGiven.slice(-200);p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(amount,S.country,p.residenceCountry||S.country,S.year);noteSocialContact(S,p);return{ok:true,advance:!!(isChild&&(S.player?.age??0)>=55)};}

/* P4 - A RENT DEBT THE PLAYER WILL NEVER SEE CAN BE CLEARED BY THE PLAYER, not only by the borrower dying. It uses the same record
   and the same 'written_off' state the death path uses, so net worth stops counting it the moment it is written off, and the line
   names the amount and says the net worth fell by it. */
export function writeOffTenantDebt(S,id){
  const l=(S.money.personalReceivables||[]).find(x=>x.id===id&&x.status==='open');
  if(!l)return{ok:false,msg:'That debt is not on your books.'};
  const amount=Math.round(Number(l.balance)||0);
  if(amount<=0)return{ok:false,msg:'Nothing is owed on it.'};
  const p=S.people[l.personId];
  const name=p?`${p.firstName||''} ${p.lastName||''}`.trim()||'Your former tenant':'Your former tenant';
  const counted=receivableCountedLocal(S,l);
  l.status='written_off';l.writtenOff=amount;l.balance=0;l.countedAtWriteOff=counted;l.reason='You wrote it off.';
  /* v676df - THE SENTENCE NAMES THE REASON THE NET WORTH DID NOT MOVE. It assumed the only reason a rent debt counted at nothing was
     an empty pocket, but a debt whose tenancy is still running is not in net worth at all, and the player can now write one off from
     Finance during an eviction. */
  const liveProp=(S.housing?.properties||[]).find(x=>x&&x.id===l.propId);
  const liveTenancy=!!(liveProp&&liveProp.landlord&&liveProp.landlord.tenant&&liveProp.landlord.tenant.personId===l.personId);
  const nwWords=counted>0?`Your net worth is ${formatMoney(counted,l.country||S.country)} lower for it.`:(liveTenancy?`The rental contract is still running, so the balance was not in your net worth: your net worth does not move.`:`None of it was counted in your net worth, since ${name} had nothing to pay it with, so your net worth does not move.`);
  recordJournal(S,`You wrote off the ${formatMoney(amount,l.country||S.country)} ${name} still owed you for rent. ${nwWords}`,'money');
  return{ok:true,amount,counted,msg:`Written off: ${formatMoney(amount,l.country||S.country)}.`};
}
/* A DEBT IS WRITTEN OFF WHEN THE BORROWER IS RECORDED DEAD, NOT WHEN THE RECORD IS MISSING. The test used to be
   !S.people[id]?.alive, which also caught every debt whose person record was absent (an old save, a tenant seeded without a
   person): the balance was zeroed with no line and no consent. A missing record is unknown, not dead, so it is left alone. */
export function reviewPersonalReceivables(S){for(const l of S.money.personalReceivables||[]){const p=S.people?.[l.personId];if(l.status!=='open'||!p||p.alive!==false)continue;l.status='written_off';l.writtenOff=l.balance;l.balance=0;l.reason='Borrower deceased; personal estate recovery not covered.';}}
