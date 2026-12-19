import {hashSeed,clamp} from '../core/rng.js';
import {walletMove,recordJournal,recordJournalCapped} from '../core/schema.js';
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
 const now=S.year*12+S.month;
 /* A dead or absent person's unanswered ask is closed, not left holding
    a slot or reading as a fresh card from someone who is gone. */
 for(const p of Object.values(S.people)){if(p&&!p.alive&&p.mind?.pending)p.mind.pending=null;}
 let slots=2-Object.values(S.people).filter(p=>p?.alive&&p?.mind?.pending&&p.role!=='spouse'&&p.role!=='boss').length;
 /* One fresh ask at a time across the whole circle: a new card every
    month from a different person read as the same card repeating. */
 const freshAsk=Object.values(S.people).some(p=>p?.alive&&p?.mind?.pending&&now-p.mind.pending.at<2);
 for(const p of Object.values(S.people)){
  if(!p?.alive||p.id==='player')continue;const m=personMind(S,p);
  /* A boss is a work relationship, handled by career scenes; the people
     circle does not render a boss card, so a personal ask put here was
     invisible and expired unseen. Clear any old one with no penalty. */
  if(p.role==='boss'){if(m.pending)m.pending=null;continue;}
  if(p.role==='spouse'||S.relations.spouseIds.includes(p.id)||p.age<4)continue;
  if(m.pending){const expiresAt=m.pending.expiresAt??(m.pending.at+3);if(now>=expiresAt){const kind=m.pending.kind;const waited=now-m.pending.at;p.rel.affection=clamp(p.rel.affection-3);rememberChoice(S,p,kind,'unanswered');m.pending=null;m.lastDecision=now+6;recordJournalCapped(S,`people_request_closed_${p.firstName}` /* by printed name: two people can share it */,[`${p.firstName}'s request waited ${waited>=12?'a year':waited===3?'three months':waited+' month'+(waited===1?'':'s')} without an answer, so it closed unsettled. They will not ask again for a year.`],'relationship',3); /* capped at three per person: the card still shows each closure, the journal does not repeat it for decades */}continue;}
  if(m.noContactUntil&&now<m.noContactUntil)continue;
  if(m.lastDecision!=null&&now-m.lastDecision<6)continue;
  const roll=hashSeed(`${S.seed}|${p.id}|people|${now}`);
  if(roll%12!==0)continue;
  if(p.age>=16&&p.rel.trust<20&&p.rel.respect<25&&m.independence>55){m.noContactUntil=now+6;rememberChoice(S,p,'no_contact','six month boundary');recordJournal(S,`${p.firstName} asked for six months without contact.`,'relationship');continue;}
  if(slots<=0||freshAsk)continue;
  let kind,need=null;
  if(p.rel.trust<40||p.rel.respect<35)kind='fallout';
  else if(p.vitals.health<40)kind='illness';
  else {const choices=['call','help'];
   need=S.player.age>=18&&p.rel.trust>=55&&m.independence<70&&!recentMoneyAnswer(S,p,now)?moneyNeedFor(S,p):null;
   if(need){const amountPlayer=Math.round(convertCurrency(need.amountLocal,need.country,S.country,S.year));if(playerCanSpare(S,amountPlayer))choices.push('money');else need=null;}
   kind=choices[Math.floor(roll/12)%choices.length];}
  const amount=kind==='money'&&need?need.amountLocal:0;
  /* Childhood turns are yearly: a three-month request made in one yearly
     turn expired unseen at the next. A child's request waits until the
     next yearly turn has passed; an adult's waits three months. */
  const waitMonths=(S.player?.age??18)<18?13:3;
  m.pending={kind,at:now,expiresAt:now+waitMonths,amount,country:kind==='money'?need.country:S.country};m.goal=kind;m.lastDecision=now;slots--;
 }
}
export function peopleRequestAmount(S,p){const req=p.mind?.pending;return req?.amount&&req.country?Math.round(convertCurrency(req.amount,req.country,S.country,S.year)):0;}
export function answerPeopleDecision(S,id,accept){
 const p=S.people[id];if(!p?.alive||p.role==='spouse')return{ok:false,msg:'Person unavailable.'};const m=personMind(S,p),req=m.pending;if(!req)return{ok:false,msg:'No request waiting.'};
 if(S.year*12+S.month>=(req.expiresAt??(req.at+3))){m.pending=null;return{ok:false,msg:`That request from ${p.firstName} is no longer waiting. It closed ${req.expiresAt&&req.expiresAt-req.at>3?'without an answer':'after three months without an answer'}.`};}
 if(accept){const amount=peopleRequestAmount(S,p),energy=req.kind==='call'?1:2;if(req.kind==='money'&&!amount)return{ok:false,msg:'The request holds no country, so the amount cannot be paid honestly.'};if(S.money.cash<amount)return{ok:false,msg:'Not enough cash.'};const e=checkSocialEnergy(S,energy);if(!e.ok)return e;spendSocialEnergy(S,energy);
 if(amount){walletMove(S,-amount,`Help for ${p.firstName}`,'family');
  if(p.residenceCountry)p.career.savingsLocal=(Number(p.career.savingsLocal)||0)+Math.round(convertCurrency(amount,S.country,p.residenceCountry,S.year));
  else p.helpHeld={amount:(p.helpHeld?.amount||0)+amount,country:S.country};}
 noteSocialContact(S,p);if(req.kind==='help')rememberDeed(S,p,'visited',`You made time when ${p.firstName} asked for help.`,{});p.rel.affection=clamp(p.rel.affection+5);p.rel.trust=clamp(p.rel.trust+3);p.rel.respect=clamp(p.rel.respect+(req.kind==='fallout'?4:1));p.vitals.happiness=clamp(p.vitals.happiness+3);
 }else{p.rel.affection=clamp(p.rel.affection-2);if(req.kind==='fallout')p.rel.trust=clamp(p.rel.trust-3);}
 rememberChoice(S,p,req.kind,accept?'helped':'declined');m.pending=null;return{ok:true,msg:accept?'You made time':'Not this time'};
}
