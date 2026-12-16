import {hashSeed,clamp} from '../core/rng.js';
import {walletMove,recordJournal} from '../core/schema.js';
import {eraLocalCost,convertCurrency} from '../data/economy.js';
import {getCountry} from '../data/countries.js';
import {personMind,rememberChoice} from './personMind.js';
import {rememberDeed} from './soulEngine.js';
import {checkSocialEnergy,spendSocialEnergy,noteSocialContact} from './socialEnergy.js';
export const PEOPLE_REQUESTS={call:'Called to catch up.',help:'Could you help me with something? It would take some of your time.',money:'Could you lend a hand with my bills?',illness:'I am unwell. Can you check in?',fallout:'I need to clear the air with you.'};
/* A money ask needs three facts, all on records: the person is actually
   short in their own country, the player can actually spare it, and the
   last answer is remembered. A wealthy relative does not beg; a broke
   player is not asked. */
export function moneyNeedFor(S,p){
 if(!p?.residenceCountry||p.age<18)return null;
 const basket=getCountry(p.residenceCountry).monthlyBasket2026;
 const essentials=Math.round(eraLocalCost((basket.foodAdult||0)+(basket.rentModest||0)*.5,p.residenceCountry,S.year));
 const savings=Math.max(0,Number(p.career?.savingsLocal)||0);
 const income=Math.max(0,Number(p.career?.monthlyIncomeNative)||0);
 if(savings>=essentials*3)return null;
 if(income>=essentials&&savings>=essentials)return null;
 const amountLocal=Math.max(1,Math.round(essentials*.5));
 return{amountLocal,country:p.residenceCountry,essentials,savings,income};
}
export function playerCanSpare(S,amountPlayer){
 const liquid=(Number(S.money.cash)||0)+(Number(S.money.savings)||0);
 const debt=(S.money.loans||[]).reduce((n,l)=>n+(Number(l.balance)||0),0);
 return liquid>amountPlayer*3&&debt<liquid;
}
function recentMoneyAnswer(S,p,now){
 const m=personMind(S,p);
 return (m.history||[]).find(h=>h.kind==='money'&&now-h.at<12)||null;
}
export function tickPeopleAutonomy(S){
 const now=S.year*12+S.month;let slots=2-Object.values(S.people).filter(p=>p?.mind?.pending&&p.role!=='spouse'&&p.role!=='boss').length;
 for(const p of Object.values(S.people)){
  if(!p?.alive||p.id==='player')continue;const m=personMind(S,p);
  /* A boss is a work relationship, handled by career scenes; the people
     circle does not render a boss card, so a personal ask put here was
     invisible and expired unseen. Clear any old one with no penalty. */
  if(p.role==='boss'){if(m.pending)m.pending=null;continue;}
  if(p.role==='spouse'||S.relations.spouseIds.includes(p.id)||p.age<4)continue;
  if(m.pending){if(now-m.pending.at>=3){p.rel.affection=clamp(p.rel.affection-3);rememberChoice(S,p,m.pending.kind,'unanswered');m.pending=null;}continue;}
  if(m.noContactUntil&&now<m.noContactUntil)continue;
  if(m.lastDecision!=null&&now-m.lastDecision<6)continue;
  const roll=hashSeed(`${S.seed}|${p.id}|people|${now}`);
  if(roll%12!==0)continue;
  if(p.age>=16&&p.rel.trust<20&&p.rel.respect<25&&m.independence>55){m.noContactUntil=now+6;rememberChoice(S,p,'no_contact','six month boundary');recordJournal(S,`${p.firstName} asked for six months without contact.`,'relationship');continue;}
  if(slots<=0)continue;
  let kind,need=null;
  if(p.rel.trust<40||p.rel.respect<35)kind='fallout';
  else if(p.vitals.health<40)kind='illness';
  else {const choices=['call','help'];
   need=S.player.age>=18&&p.rel.trust>=55&&m.independence<70&&!recentMoneyAnswer(S,p,now)?moneyNeedFor(S,p):null;
   if(need){const amountPlayer=Math.round(convertCurrency(need.amountLocal,need.country,S.country,S.year));if(playerCanSpare(S,amountPlayer))choices.push('money');else need=null;}
   kind=choices[Math.floor(roll/12)%choices.length];}
  const amount=kind==='money'&&need?need.amountLocal:0;
  m.pending={kind,at:now,amount,country:kind==='money'?need.country:S.country};m.goal=kind;m.lastDecision=now;slots--;
 }
}
export function peopleRequestAmount(S,p){const req=p.mind?.pending;return req?.amount&&req.country?Math.round(convertCurrency(req.amount,req.country,S.country,S.year)):0;}
export function answerPeopleDecision(S,id,accept){
 const p=S.people[id];if(!p?.alive||p.role==='spouse')return{ok:false,msg:'Person unavailable.'};const m=personMind(S,p),req=m.pending;if(!req)return{ok:false,msg:'No request waiting.'};
 if(accept){const amount=peopleRequestAmount(S,p),energy=req.kind==='call'?1:2;if(req.kind==='money'&&!amount)return{ok:false,msg:'The request holds no country, so the amount cannot be paid honestly.'};if(S.money.cash<amount)return{ok:false,msg:'Not enough cash.'};const e=checkSocialEnergy(S,energy);if(!e.ok)return e;spendSocialEnergy(S,energy);
 if(amount){walletMove(S,-amount,`Help for ${p.firstName}`,'family');
  if(p.residenceCountry)p.career.savingsLocal=(Number(p.career.savingsLocal)||0)+Math.round(convertCurrency(amount,S.country,p.residenceCountry,S.year));
  else p.helpHeld={amount:(p.helpHeld?.amount||0)+amount,country:S.country};}
 noteSocialContact(S,p);if(req.kind==='help')rememberDeed(S,p,'visited',`You made time when ${p.firstName} asked for help.`,{});p.rel.affection=clamp(p.rel.affection+5);p.rel.trust=clamp(p.rel.trust+3);p.rel.respect=clamp(p.rel.respect+(req.kind==='fallout'?4:1));p.vitals.happiness=clamp(p.vitals.happiness+3);
 }else{p.rel.affection=clamp(p.rel.affection-2);if(req.kind==='fallout')p.rel.trust=clamp(p.rel.trust-3);}
 rememberChoice(S,p,req.kind,accept?'helped':'declined');m.pending=null;return{ok:true,msg:accept?'You made time':'Not this time'};
}
