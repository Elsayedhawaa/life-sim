import {hashSeed,clamp} from '../core/rng.js';
import {walletMove,recordJournal,recordJournalCapped} from '../core/schema.js';
import {eraLocalCost,convertCurrency} from '../data/economy.js';
import {getCountry,formatMoney,countryNameInSentence} from '../data/countries.js';
import {personMind,rememberChoice} from './personMind.js';
import {rememberDeed} from './soulEngine.js';
import {checkSocialEnergy,spendSocialEnergy,noteSocialContact,monthsSinceContact,quietSpan} from './socialEnergy.js';
import {npcVoiceClause} from './npcReaction.js';
import {REQUEST_WINDOW_MONTHS} from './deadlineGuard.js';
export const PEOPLE_REQUESTS={call:'Called to catch up.',help:'Could you help me with something? It would take some of your time.',money:'Could you lend a hand with my bills?',illness:'I am unwell. Can you check in?',fallout:'I need to clear the air with you.'};

/* Weak13-B: the ask card is the person speaking (text only, never audio),
   not one stock sentence per kind for mother, sibling, friend, partner
   and child alike. Every line is built from the record: who they are to
   you, where they live, how long the silence has been, the illness on
   their record, the amount and country of a money ask, their age, and
   their trait voice. The variant is hashed from the ask itself, so one
   ask reads the same on every render and the next ask is said in their
   other words. Nothing is invented: no illness name without a record,
   no silence length without a contact record, no place they do not live. */
export function peopleRequestLine(S,p,req=p?.mind?.pending){
 if(!p||!req)return '';
 const kind=req.kind,at=req.at??(S.year*12+S.month);
 const pick=arr=>arr[hashSeed(`${S.seed}|${p.id}|ask|${kind}|${at}`)%arr.length];
 const abroad=p.residenceCountry&&p.residenceCountry!==S.country;
 const place=abroad?countryNameInSentence(p.residenceCountry):null;
 const gap=p.rel?.lastContactUnknown?null:monthsSinceContact(S,p);
 const partner=p.role==='partner'||S.relations?.partnerId===p.id;
 let core;
 if(p.age<13){
  core=pick({
   call:[`Can we talk? I have things to tell you.`,`Will you call me? I miss talking to you.`,`Talk to me properly today, please.`],
   help:[`Will you spend time with me? Proper time, not a minute.`,`Can you help me with something? It will not take long.`,`I need you for a bit. Can you come?`],
   illness:[`I do not feel well. Will you check on me?`,`I feel sick. Can you stay near?`],
   fallout:[`I am upset with you. Can we talk about it?`,`You hurt my feelings. I want to say it properly.`],
  }[kind]||[`Can we talk?`]);
 }else if(p.age<18){
  core=pick({
   call:[`Can we talk properly? Not a quick hello.`,`Will you call? There is stuff I want to tell you.`],
   help:[`Could you help me with something? It would take some of your time.`,`I need a hand with something. Are you free this month?`],
   illness:[`I am not well. Can you check in on me?`,`I have been feeling rough. Will you look in?`],
   fallout:[`We need to clear the air. I do not want it hanging over us.`,`Something is wrong between us. Can we say it out loud?`],
  }[kind]||[`Can we talk?`]);
 }else if(kind==='call'){
  const silence=gap!=null&&gap>=2?` It has been ${quietSpan(gap)} since we really talked.`:'';
  core=pick([
   `Called to catch up.${silence}`,
   abroad?`I am calling from ${place}. Can we talk properly, not in passing?${silence}`:`Can we talk properly this month?${silence}`,
   partner?`I miss us actually talking. Can we make time?${silence}`:`No reason and no favour. I just want to hear how you are.${silence}`,
  ]);
 }else if(kind==='help'){
  core=pick([
   `Could you help me with something? It would take some of your time.`,
   abroad?`Could you help me with something? I cannot sort it from ${place} alone. It would take some of your time.`:`Could you help me with something? It would take some of your time this month.`,
   partner?`Could you help me with something? Beside me, not from a distance. It would take some of your time, properly.`:`Could you help me with something? You are the person I trust with this. It would take some of your time, in person if you can.`,
  ]);
 }else if(kind==='money'&&p.age<18){core=`I need help with something I cannot sort out myself.`;
 }else if(kind==='money'){
  const amount=peopleRequestAmount(S,p);
  const sum=amount?formatMoney(amount,S.country):'some money';
  core=pick([
   `Could you lend a hand with my bills? ${sum} would cover the worst of it.`,
   abroad?`Bills here in ${place} have got ahead of me. Could you send ${sum}? I would not ask lightly.`:`I have counted it twice: ${sum} short on the bills. Could you cover that much?`,
   `My own savings do not reach this month. Could you help with ${sum}?`,
  ]);
 }else if(kind==='illness'){
  const ill=p.illness?.kind?` The ${p.illness.kind} is not letting up.`:'';
  core=pick([
   `I am unwell. Can you check in?${ill}`,
   abroad?`I have not been well here in ${place}. A real call from you would do me good.${ill}`:`My health has taken a turn. Will you come and check on me?${ill}`,
   `I am managing, but only just. Can you look in on me this month?${ill}`,
  ]);
 }else if(kind==='fallout'){
  const resent=(p.rel?.resentment||0)>=35?' I am still carrying how things went.':'';
  core=pick([
   `I need to clear the air with you.${resent}`,
   partner?`Something is wrong between us and I will not pretend otherwise. Can we talk?${resent}`:`We have been polite and distant. I would rather say it plainly.${resent}`,
   `Before this gets older: can we talk about what happened between us?${resent}`,
  ]);
 }else core=PEOPLE_REQUESTS[kind]||kind;
 const voice=p.age>=18?npcVoiceClause(S,p,`${kind}|${at}`):'';
 return `${p.firstName}: "${core}${voice?' '+voice:''}"`;
}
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
  if(m.pending){const expiresAt=m.pending.expiresAt??(m.pending.at+REQUEST_WINDOW_MONTHS.people);if(now>=expiresAt){const kind=m.pending.kind;const waited=now-m.pending.at;p.rel.affection=clamp(p.rel.affection-3);rememberChoice(S,p,kind,'unanswered');m.pending=null;m.lastDecision=now+6;recordJournalCapped(S,`people_request_closed_${p.firstName}` /* cap by the name the line prints: two Hannahs capped per id printed the same line four times */,[`${p.firstName}'s request waited ${waited>=12?'a year':waited+' month'+(waited===1?'':'s')} without an answer, so it closed unsettled. They will not ask again for a year.`],'relationship',2); /* Weak18-D: capped at two per person by id, and the advance stops before the expiry once, so a closure is a choice the player made, not bundle spam */}continue;}
  if(m.noContactUntil&&now<m.noContactUntil)continue;
  if(m.lastDecision!=null&&now-m.lastDecision<6)continue;
  const roll=hashSeed(`${S.seed}|${p.id}|people|${now}`);
  if(roll%12!==0)continue;
  if(p.age>=16&&p.rel.trust<20&&p.rel.respect<25&&m.independence>55){m.noContactUntil=now+6;rememberChoice(S,p,'no_contact','six month boundary');recordJournal(S,`${p.firstName} asked for six months without contact.`,'relationship');continue;}
  if(slots<=0||freshAsk)continue;
  /* What they already asked, and what you already answered, is on the
     record (mind.history). The same ask declined last season is not
     re-asked as if new, a checked-on illness is not re-asked for a
     year, and clearing the air refused twice becomes space taken,
     not the same card for a decade. */
  const answered=(k,results,within)=> (m.history||[]).filter(h=>h.kind===k&&results.includes(h.result)&&now-h.at<within);
  let kind,need=null;
  if(p.rel.trust<40||p.rel.respect<35){
   const stoppedAt=(m.history||[]).find(h=>h.kind==='no_contact'&&h.result==='stopped asking to clear the air')?.at??-Infinity;
   if(p.age>=16&&answered('fallout',['declined','unanswered'],24).filter(h=>h.at>stoppedAt).length>=(stoppedAt>-Infinity?1:2)){
    m.noContactUntil=now+6;rememberChoice(S,p,'no_contact','stopped asking to clear the air');
    recordJournal(S,`${p.firstName} stopped asking to clear the air and took six months of space instead.`,'relationship');continue;
   }
   kind='fallout';
  }
  else if(p.vitals.health<40&&!answered('illness',['helped','declined','unanswered'],12).length)kind='illness';
  else {const choices=[];
   /* A catch-up call is asked after a silence, not the month after you
      talked: contact is on the record, so read it. No contact record,
      no claimed silence, and the call may still be asked. */
   if(p.rel?.lastContactUnknown||monthsSinceContact(S,p)>=2)choices.push('call');
   choices.push('help');
   const open=choices.filter(k=>!answered(k,['declined','unanswered'],12).length);
   if(open.length)choices.splice(0,choices.length,...open);
   need=S.player.age>=18&&p.rel.trust>=55&&m.independence<70&&!recentMoneyAnswer(S,p,now)?moneyNeedFor(S,p):null;
   if(need){const amountPlayer=Math.round(convertCurrency(need.amountLocal,need.country,S.country,S.year));if(playerCanSpare(S,amountPlayer))choices.push('money');else need=null;}
   kind=choices[Math.floor(roll/12)%choices.length];}
  const amount=kind==='money'&&need?need.amountLocal:0;
  /* Childhood turns are yearly: a short request made in one yearly
     turn expired unseen at the next. A child's request waits until the
     next yearly turn has passed. Weak18-D: an adult's waits nine months
     and the advance bundle stops before it lapses once, because three
     months inside an eight-month bundle was a guaranteed unseen expiry. */
  const waitMonths=(S.player?.age??18)<18?REQUEST_WINDOW_MONTHS.peopleChild:REQUEST_WINDOW_MONTHS.people;
  m.pending={kind,at:now,expiresAt:now+waitMonths,amount,country:kind==='money'?need.country:S.country};m.goal=kind;m.lastDecision=now;slots--;
 }
}
export function peopleRequestAmount(S,p){const req=p.mind?.pending;return req?.amount&&req.country?Math.round(convertCurrency(req.amount,req.country,S.country,S.year)):0;}
export function answerPeopleDecision(S,id,accept){
 const p=S.people[id];if(!p?.alive||p.role==='spouse')return{ok:false,msg:'Person unavailable.'};const m=personMind(S,p),req=m.pending;if(!req)return{ok:false,msg:'No request waiting.'};
 if(S.year*12+S.month>=(req.expiresAt??(req.at+REQUEST_WINDOW_MONTHS.people))){m.pending=null;return{ok:false,msg:`That request from ${p.firstName} is no longer waiting. It closed without an answer.`};}
 const kind=req.kind,abroad=p.residenceCountry&&p.residenceCountry!==S.country;
 if(accept){const amount=peopleRequestAmount(S,p),energy=kind==='call'?1:2;if(kind==='money'&&!amount)return{ok:false,msg:'The request holds no country, so the amount cannot be paid honestly.'};if(S.money.cash<amount)return{ok:false,msg:'Not enough cash.'};const e=checkSocialEnergy(S,energy);if(!e.ok)return e;spendSocialEnergy(S,energy);
 if(amount){walletMove(S,-amount,`Help for ${p.firstName}`,'family');
  if(p.residenceCountry)p.career.savingsLocal=(Number(p.career.savingsLocal)||0)+Math.round(convertCurrency(amount,S.country,p.residenceCountry,S.year));
  else p.helpHeld={amount:(p.helpHeld?.amount||0)+amount,country:S.country};}
 noteSocialContact(S,p);
 /* Each kind answered is a different act, and the record says which:
    a call is not a sick visit, money is remembered as money, and
    clearing the air actually lets resentment down instead of leaving
    it untouched to ask again next season. */
 const done={
  call:{aff:4,trust:2,resp:1,happy:3,deed:['visited',`You answered when ${p.firstName} called to catch up.`],msg:`You talked with ${p.firstName}.`,journal:`You answered ${p.firstName}'s call and talked properly.`},
  help:{aff:5,trust:3,resp:2,happy:3,deed:['visited',`You made time when ${p.firstName} asked for help.`],msg:`You made time for ${p.firstName}.`,journal:`You made time when ${p.firstName} asked for help.`},
  money:{aff:4,trust:4,resp:3,happy:2,deed:['helped_money',`You helped ${p.firstName} with ${formatMoney(amount,S.country)} toward the bills.`],msg:`You sent ${formatMoney(amount,S.country)} to ${p.firstName}.`,journal:`You helped ${p.firstName} with ${formatMoney(amount,S.country)} toward the bills.`},
  illness:{aff:6,trust:3,resp:2,happy:4,resent:-4,deed:['supported_crisis',`You checked in while ${p.firstName} was unwell.`],msg:abroad?`You called ${p.firstName} and checked in properly.`:`You checked in on ${p.firstName}.`,journal:abroad?`You called ${p.firstName} abroad to check in while they were unwell.`:`You checked in on ${p.firstName} while they were unwell.`},
  fallout:{aff:3,trust:6,resp:4,happy:2,resent:-14,deed:['visited',`You cleared the air with ${p.firstName} instead of letting it sit.`],msg:`You cleared the air with ${p.firstName}.`,journal:`You and ${p.firstName} cleared the air instead of letting it sit.`},
 }[kind]||{aff:5,trust:3,resp:1,happy:3,msg:'You made time',journal:`You answered ${p.firstName}'s request.`};
 if(done.deed)rememberDeed(S,p,done.deed[0],done.deed[1],kind==='money'?{amountLocal:amount}:{});
 p.rel.affection=clamp(p.rel.affection+done.aff);p.rel.trust=clamp(p.rel.trust+done.trust);p.rel.respect=clamp(p.rel.respect+done.resp);
 if(done.resent)p.rel.resentment=clamp((p.rel.resentment||0)+done.resent);
 p.vitals.happiness=clamp(p.vitals.happiness+done.happy);
 recordJournalCapped(S,`people_answered_${p.id}_${kind}`,[done.journal],'relationship',3);
 rememberChoice(S,p,kind,'helped');m.pending=null;return{ok:true,msg:done.msg};
 }
 /* A refusal is remembered as the refusal it was: turning away a sick
    check-in or a clear-the-air talk costs more than skipping a call. */
 const refused={
  call:{aff:-2,msg:`Not this time. ${p.firstName} heard the no.`,journal:`You let ${p.firstName}'s catch-up call go unanswered by choice.`},
  help:{aff:-2,trust:-1,msg:`Not this time. ${p.firstName} will find another way.`,journal:`You told ${p.firstName} you could not make time to help.`},
  money:{aff:-2,trust:-2,msg:`You said no to the money. ${p.firstName} heard it plainly.`,journal:`You said no when ${p.firstName} asked for help with the bills.`},
  illness:{aff:-4,resent:4,msg:`You did not check in. ${p.firstName} noticed.`,journal:`You did not check in while ${p.firstName} was unwell.`},
  fallout:{aff:-2,trust:-4,resent:6,msg:`You would not clear the air. ${p.firstName} will remember that.`,journal:`You would not clear the air with ${p.firstName}.`},
 }[kind]||{aff:-2,msg:'Not this time',journal:`You turned down ${p.firstName}'s request.`};
 p.rel.affection=clamp(p.rel.affection+refused.aff);
 if(refused.trust)p.rel.trust=clamp(p.rel.trust+refused.trust);
 if(refused.resent)p.rel.resentment=clamp((p.rel.resentment||0)+refused.resent);
 recordJournalCapped(S,`people_refused_${p.id}_${kind}`,[refused.journal],'relationship',3);
 rememberChoice(S,p,kind,'declined');m.pending=null;return{ok:true,msg:refused.msg};
}
