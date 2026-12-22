import {clamp,hashSeed} from '../core/rng.js';
import {recordJournal,walletMove,queueScene,MONTH_NAMES} from '../core/schema.js';
import {eraSalary,eraLocalCost} from '../data/economy.js';
import {getCountry,formatMoney} from '../data/countries.js';
import {personMind,rememberChoice,tryingWithSpouse,setTryingWithSpouse} from './personMind.js';
import {checkSocialEnergy,spendSocialEnergy,noteSocialContact,monthsSinceContact} from './socialEnergy.js';
import {moveIntoOwnedProperty} from './economyEngine.js';
export const spouseMind=personMind;
export const SPOUSE_DECISIONS={career:'I accepted a job. Can we share the bills?',kids:'I would like a child. Are you ready?',no_kids:'I do not want a child.',budget:'Can we cut our household spending?',move:'Can we move into our other home?',spending:'Can we buy something for the house?',boundary:'I need us to spend time together.',reconcile:'I would like to try again.'};
export function spouseRequestCost(S,kind){return kind==='spending'?Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult*.5,S.country,S.year)):0;}
/* A spouse is a person with the shared account: now and then they buy
   something without asking first. It lands in the ledger, named, so
   you see it there and can talk about it. At most once a year, only
   when the money is truly spare and no debt is in trouble. */
export function tickSpouseUntoldSpending(S){
 const now=S.year*12+S.month;
 for(const id of S.relations.spouseIds||[]){const sp=S.people[id];
  if(!sp?.alive||sp.residenceCountry!==S.country)continue;
  const m=personMind(S,sp);
  if(m.thrift>=55)continue;
  if(sp.untoldSpendingAt!=null&&now-sp.untoldSpendingAt<12)continue;
  if((S.money.loans||[]).some(l=>l.inCollections||l.missedMonths>0))continue;
  const hash=hashSeed(`${S.seed}|${sp.id}|untold|${S.year}`);
  if(hash%3!==0)continue;
  const basket=getCountry(S.country).monthlyBasket2026;
  /* Cost and thing read different bits than the hash%3 gate above:
     hash%3 is 0 exactly when this runs, so every untold purchase
     cost one food basket and the dearer two sizes were dead code. */
  const cost=Math.round(eraLocalCost(basket.foodAdult*(1+(Math.floor(hash/3)%3)),S.country,S.year));
  if(!(S.money.cash>cost*6))continue;
  const things=['a new sofa','a washing machine','a weekend trip deposit','new clothes for the family','a television'];
  const thing=things[Math.floor(hash/9)%things.length];
  walletMove(S,-cost,`${sp.firstName} bought ${thing}`, 'family');
  sp.untoldSpendingAt=now;
  sp.untoldSpending=[...(sp.untoldSpending||[]),{year:S.year,month:S.month,thing,costLocal:cost}];
  recordJournal(S,`You saw it in the ledger: ${sp.firstName} bought ${thing} for ${formatMoney(cost,S.country)} without asking first.`,'family');
 }
}
export function tickSpouseAutonomy(S){
 tickSpouseUntoldSpending(S);
 const now=S.year*12+S.month;
 for(const id of S.relations.spouseIds||[]){const sp=S.people[id];if(!sp?.alive){if(sp?.mind?.pending)sp.mind.pending=null;continue;}const m=personMind(S,sp),r=sp.relationshipProgress??={stage:'together'};
 if(m.pending?.kind==='boundary'&&m.pending.reason==='distance'&&monthsSinceContact(S,sp)<3){m.pending=null;continue;}
 if(m.pending){if(now-m.pending.at>=3){const kind=m.pending.kind;sp.rel.trust=clamp(sp.rel.trust-4);rememberChoice(S,sp,kind,'unanswered');m.pending=null;m.lastDecision=now+6;recordJournal(S,`${sp.firstName} waited three months for an answer about ${kind.replaceAll('_',' ')}, so it closed unsettled. It will not come up again for a year.`,'family');}continue;}
 if(m.lastDecision!=null&&now-m.lastDecision<6)continue;
 const hash=hashSeed(`${S.seed}|${sp.id}|spouse|${now}`);
 // Spread initiative over time rather than asking every spouse on one date.
 if(hash%6!==0)continue;
 if(r.stage==='separated'){
  if(!r.courtCase&&sp.rel.trust>=65&&sp.rel.affection>=60){m.pending={kind:'reconcile',at:now};m.goal='reconcile';m.lastDecision=now;}
  continue;
 }
 if(sp.rel.trust<25&&sp.rel.affection<30&&m.independence>55){r.stage='separated';r.separatedBy='spouse';r.separatedAt=now;sp.householdWith=sp.id;setTryingWithSpouse(S,sp.id,false);if(m.pending&&['kids','no_kids','boundary'].includes(m.pending.kind))m.pending=null;rememberChoice(S,sp,'leave','moved out');recordJournal(S,`${sp.firstName} moved out. Trust had broken down.`,'family');continue;}
 let kind;
 if(sp.rel.trust<45||sp.rel.respect<35)kind='boundary';
 else if(!m.wantsChildren&&tryingWithSpouse(S,sp.id)){setTryingWithSpouse(S,sp.id,false);kind='no_kids';}
 else {
  const options=[];
  if(monthsSinceContact(S,sp)>=3)options.push('boundary');
  if(m.ambition>65&&!m.careerActed&&sp.age>=22&&sp.age<63&&sp.residenceCountry&&!(sp.career.monthlyIncomeNative>0))options.push('career');
  const femaleAge=sp.gender==='f'?sp.age:S.player.age;
  const youngest=Math.min(...(S.relations.childIds||[]).map(id=>S.people[id]).filter(c=>c?.alive).map(c=>c.age??99),99); /* a dead baby's frozen age must not block children forever */
  /* Wanting children is not wanting them without end: she asks until the
     family size her family-mindedness points to, then stops asking. The
     player can still turn trying on together after that. Modelled. */
  const livingKids=(S.relations.childIds||[]).filter(id=>S.people[id]?.alive).length;
  const wantedKids=m.family>70?4:m.family>55?3:2;
  if(m.wantsChildren&&m.family>55&&livingKids<wantedKids&&femaleAge>=18&&femaleAge<43&&S.player.age>=18&&sp.age>=18&&youngest>=2&&sp.gender!==S.player.gender&&sp.residenceCountry===S.country&&!S.marriage.pregnancy&&!tryingWithSpouse(S,sp.id))options.push('kids');
  if(m.thrift>65&&S.money.lifestyleMode!=='frugal')options.push('budget');
  const target=(S.housing.properties||[]).find(p=>p.id!==S.housing.currentHomeId&&p.country===S.country&&!p.pendingSale&&!p.rentedOut);
  if(m.adventure>65&&target)options.push('move');
  if(m.thrift<45&&S.money.cash>spouseRequestCost(S,'spending')*4&&!(S.money.loans||[]).some(l=>l.inCollections||l.missedMonths>0))options.push('spending');
  if(!options.length)continue;
  kind=options[Math.floor(hash/6)%options.length];
  if(kind==='career'){m.careerActed=true;sp.career.monthlyIncomeNative=eraSalary(getCountry(sp.residenceCountry).annualSalaryTiers2026.entry/12,sp.residenceCountry,S.year);sp.career.title=sp.education?.degree?(S.year>=1990?'Analyst':'Clerk'):(S.year>=1980?'Office Coordinator':'Clerk');rememberChoice(S,sp,'career','accepted work');recordJournal(S,`${sp.firstName} accepted a job. Shared income starts next month.`,'family');}
  if(kind==='move')m.moveTargetId=target.id;
 }
 m.goal=kind;m.lastDecision=now;m.pending={kind,at:now};
 if(kind==='boundary'){m.pending.reason=sp.rel.trust<45||sp.rel.respect<35?'trust':'distance';queueScene(S,buildSpouseConversation(S,id,now));}
 }
}
export function answerSpouseDecision(S,id,accept){
 const sp=S.people[id];if(!sp?.alive||!S.relations.spouseIds.includes(id))return{ok:false,msg:'Spouse unavailable.'};const m=personMind(S,sp),p=m.pending;if(!p)return{ok:false,msg:'No request waiting.'};
 if(S.year*12+S.month-p.at>=3){m.pending=null;return{ok:false,msg:`That request from ${sp.firstName} is no longer waiting. It closed after three months without an answer.`};}const kind=p.kind;
 if(accept&&['boundary','reconcile'].includes(kind)){
  if(kind==='reconcile'&&(sp.relationshipProgress?.courtCase||sp.relationshipProgress?.stage!=='separated'))return{ok:false,msg:'Making peace is not possible now.'};
  const e=checkSocialEnergy(S,3);if(!e.ok)return e;spendSocialEnergy(S,3);noteSocialContact(S,sp);
 }
 if(accept&&kind==='spending'){const cost=spouseRequestCost(S,kind);if(S.money.cash<cost)return{ok:false,msg:'Not enough shared cash.'};walletMove(S,-cost,'Agreed household purchase','family');sp.vitals.happiness=clamp(sp.vitals.happiness+5);S.player.vitals.happiness=clamp(S.player.vitals.happiness+2);}
 if(accept&&kind==='kids'){if(!m.wantsChildren||sp.relationshipProgress?.stage==='separated'||S.marriage.pregnancy)return{ok:false,msg:'Family planning unavailable.'};setTryingWithSpouse(S,id,true);}
 if(kind==='no_kids')setTryingWithSpouse(S,id,false);
 if(accept&&kind==='budget')S.money.lifestyleMode='frugal';
 if(accept&&kind==='career')S.marriage.householdSplit='proportional';
 if(accept&&kind==='boundary')sp.rel.respect=clamp(sp.rel.respect+6);
 if(accept&&kind==='move'){const target=S.housing.properties.find(p=>p.id===m.moveTargetId);if(!target||target.rentedOut||target.pendingSale)return{ok:false,msg:'Home no longer available.'};const out=moveIntoOwnedProperty(S,target.id);if(!out.ok)return out;}
 if(accept&&kind==='reconcile'){sp.relationshipProgress.stage='together';sp.householdWith='player';sp.relationshipProgress.affair=null;}
 sp.rel.affection=clamp(sp.rel.affection+(accept?4:-2));sp.rel.trust=clamp(sp.rel.trust+(accept?3:-1));rememberChoice(S,sp,kind,accept?'agreed':'declined');m.pending=null;
 recordJournal(S,accept?`You agreed with ${sp.firstName} about ${kind.replaceAll('_',' ')}.`:`You did not agree with ${sp.firstName} about ${kind.replaceAll('_',' ')}.`,'family');return{ok:true,msg:accept?'Agreed':'Not agreed'};
}

export function spouseConversationCurrent(S,scene){
 const d=scene?.spouseConversation;if(!d)return true;const p=S.people[d.id],r=p?.mind?.pending;
 return !!(p?.alive&&S.relations.spouseIds.includes(d.id)&&p.relationshipProgress?.stage!=='separated'&&r?.kind==='boundary'&&r.at===d.at&&(r.reason!=='distance'||monthsSinceContact(S,p)>=3));
}
export function buildSpouseConversation(S,id,at){
 const p=S.people[id],snapshot={spouseConversation:{id,at}};if(!spouseConversationCurrent(S,snapshot))return null;
 const trust=p.mind.pending.reason==='trust';
 const variant=hashSeed(`${S.seed}|${id}|talk|${at}`)%3;
 const trustLines=[`${p.firstName}: "Can we talk about what has been happening between us?"`,`${p.firstName} waited until the house was quiet. "Something is wrong between us, and pretending otherwise is making it worse."`,`${p.firstName}: "I do not want another month of us being polite and distant. Talk to me."`];
 const timeLines=[`${p.firstName}: "We keep putting off time together. Can we keep an evening free this month?"`,`${p.firstName}: "When did we last do anything that was just us? This month, please."`,`${p.firstName} put a date on the calendar and circled it. "That evening is ours. No phones."`];
 return{key:`spouse_talk_${id}_${at}`,baseId:`spouse_talk_${id}_${at}`,spouseConversation:{id,at},category:'relationship',title:`${p.firstName} Wants to Talk · ${MONTH_NAMES[at%12===0?11:at%12-1].slice(0,3)} ${Math.floor((at-1)/12)}`,text:trust?trustLines[variant]:timeLines[variant],choices:[
 {label:'Make time to talk',available:()=>checkSocialEnergy(S,3).ok,effect:st=>{if(spouseConversationCurrent(st,snapshot))answerSpouseDecision(st,id,true);}},
 {label:'Not this month',effect:st=>{if(spouseConversationCurrent(st,snapshot))answerSpouseDecision(st,id,false);}},
 {label:'Talk tonight, briefly, and set a longer time',available:()=>checkSocialEnergy(S,1).ok,effect:st=>{if(!spouseConversationCurrent(st,snapshot))return;const sp=st.people[id];spendSocialEnergy(st,1);noteSocialContact(st,sp);sp.rel.affection=clamp(sp.rel.affection+2);sp.rel.trust=clamp(sp.rel.trust+1);rememberChoice(st,sp,'boundary','talked briefly');personMind(st,sp).pending=null;recordJournal(st,`You talked with ${sp.firstName} tonight, briefly and honestly, and set a longer time to finish the conversation. It was not the whole talk; it was a start.`,'family');}}
 ]};
}
export function restoreSpouseConversation(S,saved){const d=saved?.spouseConversation;return d?buildSpouseConversation(S,d.id,d.at):null;}
