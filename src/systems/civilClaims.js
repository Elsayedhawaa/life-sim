import {walletMove,recordJournal,nextId,moneyEvent} from '../core/schema.js';
import {chance,randInt} from '../core/rng.js';
import {convertCurrency} from '../data/economy.js';
import {formatMoney} from '../data/countries.js';
// Only an actual recorded loss can become a claim. One case per loss.
export function recordCivilLoss(S,kind,amount,source,opts={}){
 if(!Number.isSafeInteger(amount)||amount<=0)return null;S.legal.civilLosses??=[];
 /* a loss can sit in another country than the player (a contractor who failed on a plot abroad): the amount is in
    that country's money, the defendant is there, and the court that can reach him is there */
 const country=opts.country||S.country;
 const loss={id:nextId(S,'loss'),kind,amount,country,source,at:S.year*12+S.month,evidence:opts.evidence||'transaction',status:'open'};if(opts.ref)loss.ref=opts.ref;if(Number.isSafeInteger(opts.frozenLocal)&&opts.frozenLocal>0)loss.defendant={name:String(opts.defendantName||source),frozenLocal:Math.min(amount,opts.frozenLocal),country};else if(opts.traceable&&chance(S,.45)){loss.defendant={name:String(opts.defendantName||source),frozenLocal:Math.floor(amount*randInt(S,25,75)/100),country};}S.legal.civilLosses.push(loss);return loss;
}
export function civilClaimQuote(S,suitId){
 const kind={sue_scam_broker:'broker_fraud',sue_employer_wages:'unpaid_wages',sue_wrongful_dismissal:'wrongful_dismissal',sue_landlord_deposit:'deposit',sue_contractor:'contractor_failure'}[suitId];
 const loss=(S.legal.civilLosses||[]).find(x=>x.kind===kind&&x.status==='open');
 const recoverable=loss?.defendant&&loss.defendant.country===loss.country?Math.max(0,Math.min(Number(loss.amount)||0,Number(loss.defendant.frozenLocal)||0)):0;
 return{loss,available:!!loss,reason:loss?'Documented loss':'No dispute on file',collectionAvailable:recoverable>0,recoverableLocal:loss?Math.floor(convertCurrency(recoverable,loss.country,S.country,S.year)):0,collectionNote:recoverable>0?'Simulation · Traced funds frozen · Hearing 3 mo · Recovery capped at frozen funds.':'No identified defendant assets in this record. Paid review cannot recover cash in the current model.',amount:loss?Math.round(convertCurrency(loss.amount,loss.country,S.country,S.year)):0};
}
export function fileCivilClaim(S,suit){
 const q=suit.lossId?(()=>{const loss=(S.legal.civilLosses||[]).find(x=>x.id===suit.lossId&&x.status==='open');const base=civilClaimQuote(S,suit.id);return loss?{...base,loss,available:true}:base;})():civilClaimQuote(S,suit.id);if(!q.available)return{ok:false,msg:'No dispute on file. Nothing charged.'};
 const fee=Math.round(convertCurrency(suit.lawyerFeeUsd,'usa',S.country,S.year));if(S.money.cash<fee)return{ok:false,msg:'Not enough cash for counsel.'};
 moneyEvent(S,-fee,{line:m=>`You paid ${m} in counsel fees to file the claim against ${q.loss.defendant?.name||'the other side'}.`,label:'Civil claim counsel',category:'legal'});q.loss.status='filed';q.loss.dueAt=S.year*12+S.month+3;q.loss.suitId=suit.id;q.loss.filedCountry=S.country;q.loss.feePaidLocal=fee;
 return{ok:true,msg:'Filed · Review in 3 months'};
}
export function tickCivilClaims(S){
 for(const loss of S.legal.civilLosses||[]){if(loss.status!=='filed'||S.year*12+S.month<loss.dueAt)continue;
 // No recovery is fabricated when the simulation has no identified defendant/assets.
 const frozen=loss.defendant?.country===loss.country?Math.max(0,Math.min(Number(loss.amount)||0,Number(loss.defendant.frozenLocal)||0)):0;
 if(frozen>0){const recovered=Math.floor(convertCurrency(frozen,loss.country,S.country,S.year));walletMove(S,recovered,'Civil claim: released frozen funds','legal');loss.recovered=frozen;loss.recoveredCountry=loss.country;loss.paidLocal=recovered;loss.paidCountry=S.country;loss.defendant.frozenLocal=0;loss.status='settled';recordJournal(S,`The court released ${formatMoney(recovered,S.country)} of the ${formatMoney(Math.round(convertCurrency(loss.amount,loss.country,S.country,S.year)),S.country)} recorded loss${loss.source?` (${loss.source})`:''}; the counsel fee stays paid and the rest is not recovered.`,'legal');continue;}
 loss.status='reviewed';loss.recovered=0;
 recordJournal(S,`Counsel reviewed the recorded loss. No identified defendant assets; collection unavailable. No cash recovered.`,'legal');
 }
}
