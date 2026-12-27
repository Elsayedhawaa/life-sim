import {clamp,hashSeed} from '../core/rng.js';
import {recordJournal,recordJournalCapped,walletMove,queueScene,MONTH_NAMES} from '../core/schema.js';
import {eraSalary,eraLocalCost} from '../data/economy.js';
import {getCountry,formatMoney} from '../data/countries.js';
import {personMind,rememberChoice,tryingWithSpouse,setTryingWithSpouse} from './personMind.js';
import {checkSocialEnergy,spendSocialEnergy,noteSocialContact,monthsSinceContact,quietSpan} from './socialEnergy.js';
import {npcVoiceClause} from './npcReaction.js';
import {moveIntoOwnedProperty} from './economyEngine.js';
export const spouseMind=personMind;
export const SPOUSE_DECISIONS={career:'I accepted a job. Can we share the bills?',kids:'I would like a child. Are you ready?',no_kids:'I do not want a child.',budget:'Can we cut our household spending?',move:'Can we move into our other home?',spending:'Can we buy something for the house?',boundary:'I need us to spend time together.',reconcile:'I would like to try again.'};

/* Weak13-B: a spouse asks in their own words, from the household record
   (text only, never audio) — the job they actually took, the children
   actually living, the home actually targeted, the sum actually asked,
   how long the separation has actually run — not one stock sentence
   per kind for every spouse in every decade. Hashed from the ask, so
   one ask reads the same on every render; nothing is invented. */
export function spouseDecisionLine(S,sp,pending=sp?.mind?.pending){
 if(!sp||!pending)return '';
 const kind=pending.kind,at=pending.at??(S.year*12+S.month);
 const pick=arr=>arr[hashSeed(`${S.seed}|${sp.id}|spouseask|${kind}|${at}`)%arr.length];
 const m=personMind(S,sp);
 const livingKids=(S.relations.childIds||[]).filter(id=>S.people[id]?.alive).length;
 const target=(S.housing.properties||[]).find(x=>x.id===m.moveTargetId);
 const separatedAt=sp.relationshipProgress?.separatedAt;
 let core;
 if(kind==='career'){
  const job=sp.career?.title&&sp.career.monthlyIncomeNative>0?` as ${sp.career.title.toLowerCase()}`:'';
  core=pick([`I accepted a job${job}. Can we share the bills?`,`I start work${job} next month. Shall we split the household bills by what we each bring in?`,`The job is mine${job}. I want the bills shared fairly from here.`]);
 }else if(kind==='kids'){
  core=pick([livingKids?`I would like another child. Are you ready?`:`I would like a child. Are you ready?`,
   livingKids===1?`Our one is growing. I would like them to have a brother or sister — are you ready?`:`I keep thinking about a ${livingKids?'bigger family':'baby'}. Can we try?`]);
 }else if(kind==='no_kids'){
  core=pick([`I do not want a child. I need you to hear that as settled, not a mood.`,`No baby. My mind is made up, and I will not be talked round month by month.`]);
 }else if(kind==='budget'){
  core=pick([`Can we cut our household spending?`,`I have looked at what goes out each month. We can live on less — will you?`,`Let us spend carefully for a while. The waste is real and I can point to it.`]);
 }else if(kind==='move'){
  const home=target?.name?` into ${target.name}`:' into our other home';
  core=pick([`Can we move${home}?`,`We own another home and live like we do not. Shall we move${home}?`]);
 }else if(kind==='spending'){
  const cost=formatMoney(spouseRequestCost(S,'spending'),S.country);
  core=pick([`Can we buy something for the house? About ${cost}.`,`There is something for the house I want us to buy together — about ${cost}. Yes or no?`]);
 }else if(kind==='boundary'){
  const gap=monthsSinceContact(S,sp);
  core=pending.reason==='distance'&&gap>=3
   ?pick([`We keep putting off time together. It has been ${quietSpan(gap)}. Can we keep an evening free this month?`,`${quietSpan(gap)} without real time together. This month, please — just us.`])
   :pick([`I need us to spend time together, and to talk honestly while we do.`,`Something between us is not right. I want time together to face it, not drift.`]);
 }else if(kind==='reconcile'){
  const apart=separatedAt!=null?Math.max(0,(S.year*12+S.month)-separatedAt):null;
  core=pick([apart?`It has been ${quietSpan(apart)} apart. I would like to try again.`:`I would like to try again.`,
   `I have thought about us, apart. Can we try again, properly this time?`]);
 }else core=SPOUSE_DECISIONS[kind]||kind;
 const voice=npcVoiceClause(S,sp,`${kind}|${at}`);
 return `${sp.firstName}: "${core}${voice?' '+voice:''}"`;
}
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
  recordJournalCapped(S,`spouse_untold_${sp.id}_${thing}`,[`You saw it in the ledger: ${sp.firstName} bought ${thing} for ${formatMoney(cost,S.country)} without asking first.`],'family',2); /* Weak18-on-main journal cap: same untold purchase line at most twice per spouse and thing */
 }
}
export function tickSpouseAutonomy(S){
 tickSpouseUntoldSpending(S);
 const now=S.year*12+S.month;
 for(const id of S.relations.spouseIds||[]){const sp=S.people[id];if(!sp?.alive){if(sp?.mind?.pending)sp.mind.pending=null;continue;}const m=personMind(S,sp),r=sp.relationshipProgress??={stage:'together'};
 if(m.pending?.kind==='boundary'&&m.pending.reason==='distance'&&monthsSinceContact(S,sp)<3){m.pending=null;continue;}
 if(m.pending){if(now-m.pending.at>=3){const kind=m.pending.kind;sp.rel.trust=clamp(sp.rel.trust-4);rememberChoice(S,sp,kind,'unanswered');m.pending=null;m.lastDecision=now+6;recordJournalCapped(S,`spouse_waited_${sp.id}_${kind}`,[`${sp.firstName} waited three months for an answer about ${kind.replaceAll('_',' ')}, so it closed unsettled. It will not come up again for a year.`],'family',2);}continue;}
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
 if(sp.rel.trust<45||sp.rel.respect<35){
  if((m.history||[]).some(h=>h.kind==='boundary'&&h.result==='declined'&&now-h.at<6)&&sp.rel.trust>=25)continue;
  kind='boundary';
 }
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
  /* A no is remembered: the same ask declined inside a year is not
     re-asked as if new (a thrifty spouse asked for budget cuts 13
     times in 10 years, word for word). Other wants may still come. */
  const declinedRecently=k=>(m.history||[]).some(h=>h.kind===k&&h.result==='declined'&&now-h.at<12);
  const open=options.filter(k=>!declinedRecently(k));
  if(!open.length)continue;
  kind=open[Math.floor(hash/6)%open.length];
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
 if(accept&&kind==='kids'){if(!m.wantsChildren||sp.relationshipProgress?.stage==='separated'||S.marriage.pregnancy)return{ok:false,msg:'Family planning unavailable.'};
  /* Weak16-A: trying and a recorded contraception method are opposite
     decisions; agreeing to try ends the method, unless it was permanent. */
  if(S.marriage.contraceptionBySpouse?.[id]?.method==='sterilisation')return{ok:false,msg:'Sterilisation was permanent, so trying cannot switch on.'};
  if(S.marriage.contraceptionBySpouse)delete S.marriage.contraceptionBySpouse[id];
  setTryingWithSpouse(S,id,true);}
 if(kind==='no_kids')setTryingWithSpouse(S,id,false);
 if(accept&&kind==='budget')S.money.lifestyleMode='frugal';
 if(accept&&kind==='career')S.marriage.householdSplit='proportional';
 if(accept&&kind==='boundary'){sp.rel.respect=clamp(sp.rel.respect+6);sp.rel.resentment=clamp((sp.rel.resentment||0)-10);}
 if(accept&&kind==='move'){const target=S.housing.properties.find(p=>p.id===m.moveTargetId);if(!target||target.rentedOut||target.pendingSale)return{ok:false,msg:'Home no longer available.'};const out=moveIntoOwnedProperty(S,target.id);if(!out.ok)return out;}
 if(accept&&kind==='reconcile'){sp.relationshipProgress.stage='together';sp.householdWith='player';sp.relationshipProgress.affair=null;}
 sp.rel.affection=clamp(sp.rel.affection+(accept?4:-2));sp.rel.trust=clamp(sp.rel.trust+(accept?3:-1));
 /* Refusing to talk is not refusing a purchase: a declined boundary or
    reconciliation lands on trust and resentment, which is what the
    separation rule later reads. */
 if(!accept&&(kind==='boundary'||kind==='reconcile')){sp.rel.trust=clamp(sp.rel.trust-3);sp.rel.respect=clamp(sp.rel.respect-3);sp.rel.resentment=clamp((sp.rel.resentment||0)+6);}
 if(accept&&kind==='reconcile')sp.rel.resentment=clamp((sp.rel.resentment||0)-12);
 rememberChoice(S,sp,kind,accept?'agreed':'declined');m.pending=null;
 const said={career:'sharing the bills now that work has started',kids:'trying for a child',no_kids:'not having a child',budget:'cutting household spending',move:'moving into the other home',spending:'the purchase for the house',boundary:'making time to talk',reconcile:'trying again'}[kind]||kind.replaceAll('_',' ');
 recordJournalCapped(S,`spouse_answer_${sp.id}_${kind}_${accept?'yes':'no'}`,[accept?`You agreed with ${sp.firstName} about ${said}.`:`You did not agree with ${sp.firstName} about ${said}.`],'family',2);
 return{ok:true,msg:accept?`Agreed with ${sp.firstName} about ${said}.`:`Not agreed. ${sp.firstName} heard the no.`};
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
 {label:'Talk tonight, briefly, and set a longer time',available:()=>checkSocialEnergy(S,1).ok,effect:st=>{if(!spouseConversationCurrent(st,snapshot))return;const sp=st.people[id];spendSocialEnergy(st,1);noteSocialContact(st,sp);sp.rel.affection=clamp(sp.rel.affection+2);sp.rel.trust=clamp(sp.rel.trust+1);rememberChoice(st,sp,'boundary','talked briefly');personMind(st,sp).pending=null;recordJournalCapped(st,'spouse_talk_brief_'+id,[`You talked with ${sp.firstName} tonight, briefly and honestly, and set a longer time to finish the conversation. It was not the whole talk; it was a start.`],'family',2);}}
 ]};
}
export function restoreSpouseConversation(S,saved){const d=saved?.spouseConversation;return d?buildSpouseConversation(S,d.id,d.at):null;}
