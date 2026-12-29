import {walletMove,recordJournal,nextId,moneyEvent} from '../core/schema.js';
import {chance,randInt} from '../core/rng.js';
import {convertCurrency} from '../data/economy.js';
// Only an actual recorded loss can become a claim. One case per loss.
export function recordCivilLoss(S,kind,amount,source,opts={}){
 if(!Number.isSafeInteger(amount)||amount<=0)return null;S.legal.civilLosses??=[];
 const loss={id:nextId(S,'loss'),kind,amount,country:S.country,source,at:S.year*12+S.month,evidence:'transaction',status:'open'};if(Number.isSafeInteger(opts.frozenLocal)&&opts.frozenLocal>0)loss.defendant={name:String(opts.defendantName||source),frozenLocal:Math.min(amount,opts.frozenLocal),country:S.country};else if(opts.traceable&&chance(S,.45)){loss.defendant={name:String(opts.defendantName||source),frozenLocal:Math.floor(amount*randInt(S,25,75)/100),country:S.country};}S.legal.civilLosses.push(loss);return loss;
}
/* Weak14-D: a modelled six-year filing window. Before this a deposit
   from 34 years ago was still claimable and the other side's money
   was still 'held back' for it. Real limits differ by country and
   claim; the card names this as the game's limit, not a statute. */
export const CIVIL_CLAIM_WINDOW_MONTHS=72;
export function civilClaimQuote(S,suitId){
 const kind={sue_scam_broker:'broker_fraud',sue_employer_wages:'unpaid_wages',sue_wrongful_dismissal:'wrongful_dismissal',sue_landlord_deposit:'deposit',sue_workplace_injury:'workplace_injury'}[suitId];
 const loss=(S.legal.civilLosses||[]).find(x=>x.kind===kind&&x.status==='open');
 const tooOld=!!loss&&Number.isFinite(loss.at)&&(S.year*12+S.month-loss.at)>CIVIL_CLAIM_WINDOW_MONTHS;
 if(tooOld)return{loss,available:false,tooOld:true,reason:'This loss is more than 6 years old, so the court will not take it now (modelled limit). Nothing is charged.',collectionAvailable:false,recoverableLocal:0,collectionNote:'',amount:Math.round(convertCurrency(loss.amount,loss.country,S.country,S.year))};
 const recoverable=loss?.defendant&&loss.defendant.country===loss.country?Math.max(0,Math.min(Number(loss.amount)||0,Number(loss.defendant.frozenLocal)||0)):0;
 return{loss,available:!!loss,reason:loss?'Documented loss':'No dispute on file',collectionAvailable:recoverable>0,recoverableLocal:loss?Math.floor(convertCurrency(recoverable,loss.country,S.country,S.year)):0,collectionNote:recoverable>0?'Their money is held back. A hearing in 3 months can pay you up to the held money.':'None of their money is held back in this record. A paid review cannot recover cash here.',amount:loss?Math.round(convertCurrency(loss.amount,loss.country,S.country,S.year)):0};
}
export function fileCivilClaim(S,suit){
 const q=civilClaimQuote(S,suit.id);if(!q.available)return{ok:false,msg:'No dispute on file. Nothing charged.'};
 const fee=Math.round(convertCurrency(suit.lawyerFeeUsd,'usa',S.country,S.year));if(S.money.cash<fee)return{ok:false,msg:'Not enough cash for counsel.'};
 moneyEvent(S,-fee,{line:m=>`You paid ${m} in counsel fees to file the claim against ${q.loss.defendant?.name||'the other side'}.`,label:'Civil claim counsel',category:'legal'});q.loss.status='filed';q.loss.dueAt=S.year*12+S.month+3;q.loss.suitId=suit.id;q.loss.filedCountry=S.country;q.loss.feePaidLocal=fee;
 return{ok:true,msg:'Filed · Review in 3 months'};
}
export function tickCivilClaims(S){
 for(const loss of S.legal.civilLosses||[]){if(loss.status!=='filed'||S.year*12+S.month<loss.dueAt)continue;
 // No recovery is fabricated when the simulation has no identified defendant/assets.
 const frozen=loss.defendant?.country===loss.country?Math.max(0,Math.min(Number(loss.amount)||0,Number(loss.defendant.frozenLocal)||0)):0;
 if(frozen>0){const recovered=Math.floor(convertCurrency(frozen,loss.country,S.country,S.year));walletMove(S,recovered,'Civil claim: released frozen funds','legal');loss.recovered=frozen;loss.recoveredCountry=loss.country;loss.paidLocal=recovered;loss.paidCountry=S.country;loss.defendant.frozenLocal=0;loss.status='settled';recordJournal(S,`Court released traced funds from the recorded loss. Recovered ${recovered} in current currency; counsel fee remains paid.`,'legal');continue;}
 loss.status='reviewed';loss.recovered=0;
 recordJournal(S,`Counsel reviewed the recorded loss. No money of the other side is held back, so nothing could be collected. No cash recovered.`,'legal');
 }
}
