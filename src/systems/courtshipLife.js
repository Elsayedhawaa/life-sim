import {clamp} from '../core/rng.js';
import {recordJournal,recordJournalCapped,queueScene,setCoupleStage,getCoupleForPartner,newCoupleRecord,syncCoupleToLegacy,isMarried,walletMove} from '../core/schema.js';
import {eraLocalCost} from '../data/economy.js';
import {getCountry,formatMoney} from '../data/countries.js';
import {checkSocialEnergy,spendSocialEnergy,noteSocialContact} from './socialEnergy.js';
import {recordMemory} from './npcMemory.js';
import {personMind} from './personMind.js';
import {prospectiveMatchConverted} from '../core/stateTruth.js';

const now = S => S.year * 12 + S.month;
export function courtshipState(S,p) {
  // Old saves start here, with no invented history of neglect.
  return p.courtship ||= {startedAt:now(S),lastTimeAt:now(S),deferrals:0,history:[],serial:0};
}
/* Weak18-A: the prospective match becomes a partner on the record, once.
   A family introduction that has run three months with time actually made
   together (or real affection) is no longer a salonat meeting — the label,
   the date cost and the event cast all read the stamp. GAME DESIGN
   (modelled): three months and two evenings, or affection 62, is seeing
   each other in any of these countries. */
export function maybeConvertProspectiveMatch(S,p){
  if(!p||!p.alive||p.metChannel!=='family_intro'||Number.isFinite(p.partnerConvertedAt))return false;
  if(S.relations.partnerId!==p.id||S.marriage.engagement)return false;
  const r=courtshipState(S,p);
  const months=now(S)-(r.startedAt??now(S));
  const evenings=(r.history||[]).filter(h=>h.kind==='made_time').length;
  if(months<3||(evenings<2&&(p.rel?.affection??0)<62))return false;
  p.partnerConvertedAt=now(S);
  if(p.relationLabel!=='Live-In Partner')p.relationLabel='Romantic Partner';
  recordJournal(S,`You and ${p.firstName} are seeing each other properly now. The family introduction did its work; what happens next is between the two of you.`,'relationship');
  return true;
}
/* Weak17-A: ONE owner for how well two people fit, read from records the
   game already keeps — both trait sets, faith where it matters to them,
   and the age gap. MODELLED (game design, unsourced): trait closeness
   carries most of it; a faith difference only weighs where the two of
   them are traditional enough for it to matter, so it is never a blanket
   penalty on an interfaith couple. The introduction, the date gains and
   the proposal answer all read this score, so they cannot disagree. */
export function courtshipCompatibility(S,p){
  const a=S.player?.traits||{},b=p?.traits||{};
  const keys=['warmth','traditionalism','materialism','ambition'];
  let dist=0,n=0;
  for(const k of keys)if(Number.isFinite(a[k])&&Number.isFinite(b[k])){dist+=Math.abs(a[k]-b[k]);n++;}
  const traitScore=n?Math.max(0,100-(dist/n)*1.6):55;
  const trad=((a.traditionalism??50)+(b.traditionalism??50))/2;
  const faithA=String(S.player?.religion||'').toLowerCase(),faithB=String(p?.religion||p?.faith||'').toLowerCase();
  const sameFaith=!!faithA&&faithA===faithB;
  const faithScore=sameFaith?100:Math.max(20,100-Math.max(0,trad-35)*1.1);
  const gap=Math.abs((S.player?.age??0)-(p?.age??0));
  const ageScore=gap<=5?100:gap<=10?85:gap<=15?68:gap<=22?48:30;
  const score=Math.round(clamp(0.7*traitScore+0.15*faithScore+0.15*ageScore));
  const reasons=[];
  if(Number.isFinite(a.traditionalism)&&Number.isFinite(b.traditionalism)&&Math.abs(a.traditionalism-b.traditionalism)<=15)reasons.push('You want similar things from family life.');
  if(!sameFaith&&trad>=60)reasons.push('Your faiths differ, and that matters to both families.');
  if(gap>15)reasons.push(`There is a ${gap}-year age gap between you.`);
  if(Number.isFinite(a.materialism)&&Number.isFinite(b.materialism)&&Math.abs(a.materialism-b.materialism)>35)reasons.push('You spend money very differently.');
  if(Number.isFinite(a.warmth)&&Number.isFinite(b.warmth)&&Math.abs(a.warmth-b.warmth)>35)reasons.push('One of you is far warmer than the other.');
  return{score,modelled:true,reasons};
}
/* Weak17-A: ONE owner for what making time together costs. MODELLED
   (game design, unsourced): a date is a share of one adult's monthly
   food basket in this country and era — a family visit with family
   around costs less than a date out, an evening at home less still, and
   a partner abroad is a long call with no bill. A partner who earns and
   is not materialistic splits the bill; that is their choice, read from
   their record, and the quote prints the player's share before the tap.
   When cash cannot cover the share the evening becomes a walk at no
   cost and smaller gains — the quote says so, and quote equals charge
   either way, never a silent free date at full gain. */
export function courtshipDateQuote(S,p){
  const abroad=!!(p?.residenceCountry&&p.residenceCountry!==S.country);
  const liveIn=p?.relationLabel==='Live-In Partner';
  const share=abroad?0:liveIn?0.12:(p?.metChannel==='family_intro'&&!prospectiveMatchConverted(S,p))?0.18:0.35;
  const basket=getCountry(S.country).monthlyBasket2026.foodAdult;
  const total=Math.round(eraLocalCost(basket*share,S.country,S.year));
  const partnerSplits=!abroad&&total>0&&(p?.career?.monthlyIncomeNative||0)>0&&(p?.traits?.materialism??50)<55;
  const standard=partnerSplits?Math.ceil(total/2):total;
  const affordable=(S.money?.cash??0)>=standard;
  return{modelled:true,total,playerCost:affordable?standard:0,partnerSplits,lowCost:!affordable&&standard>0,
    kind:abroad?'call':liveIn?'evening at home':(p?.metChannel==='family_intro'&&!prospectiveMatchConverted(S,p))?'family visit':'date'};
}
function active(S,p){return p?.alive&&S.relations.partnerId===p.id&&!S.marriage.engagement;}
export function courtshipSceneCurrent(S,scene){const d=scene?.courtshipDecision;return !d||!!(active(S,S.people[d.id])&&S.people[d.id].courtship?.pending?.serial===d.serial);}
export function courtshipMonthsApart(S,p){const r=courtshipState(S,p);const contact=Number.isFinite(p.rel.lastContactYear)&&Number.isFinite(p.rel.lastContactMonth)?p.rel.lastContactYear*12+p.rel.lastContactMonth:r.lastTimeAt;return Math.max(0,now(S)-Math.max(r.lastTimeAt,contact));}
function clearDecision(S,id){S.sceneQueue=(S.sceneQueue||[]).filter(s=>s.courtshipDecision?.id!==id);if(S.activeScene?.courtshipDecision?.id===id)S.activeScene=null;}
function note(S,p,kind){const r=courtshipState(S,p);r.history.push({kind,at:now(S)});}
function endCourtship(S,p,reason){
  const r=courtshipState(S,p);if(!active(S,p))return;
  const couple=getCoupleForPartner(S,p.id);if(couple){setCoupleStage(S,couple,'ended');couple.endedReason=reason;}
  S.relations.partnerId=null;S.marriage.status=isMarried(S)?'married':'single';
  p.role='ex_partner';p.relationLabel='Former Partner';p.householdWith=p.id;
  /* The partner's father is not family once the courtship is over. */
  if(p.waliId)S.relations.inLawIds=(S.relations.inLawIds||[]).filter(id=>id!==p.waliId);
  clearDecision(S,p.id);
  r.endedAt=now(S);r.endedReason=reason;r.pending=null;note(S,p,reason);
  /* An ending lands on the other person, harder the longer it ran and
     harder when they were the one left. This is what a later request to
     meet again reads — a breakup is not a reset button. */
  const monthsTogether=Math.max(0,now(S)-(r.startedAt??now(S)));
  const weight=monthsTogether>=24?3:monthsTogether>=12?2:monthsTogether>=3?1:0;
  const impact=reason==='stopped_waiting'
    ?{weight:3,affection:-3,trust:-4,resentment:4}
    :{weight:3,affection:-(4+weight*3),trust:-(3+weight*2),resentment:5+weight*4};
  recordMemory(S,p,'courtship_ended',reason==='stopped_waiting'?'Ended courtship after months apart.':'You ended the courtship.',impact);
  recordJournal(S,reason==='stopped_waiting'?`${p.firstName} ended the relationship. You had not made time for each other in ${courtshipMonthsApart(S,p)} months.`:`You told ${p.firstName} you did not want to continue seeing each other.`,'relationship');
}
/* Weak7-D: how an ending is answered is a decision the other person
   remembers. Reading only, a kind closing message and an angry one
   leave different trust, resentment and memory on the record. None of
   them reopens what the other person ended. Shared by the courtship
   ending and the called-off wedding. */
export function answerEndingMessage(S,p,at,kind,context){
 const c=p?.courtship;if(!p||!c||c.endedAt!==at||c.endingRead)return false;
 c.endingRead=true;c.endingReply={kind,year:S.year,month:S.month};note(S,p,`ending_reply_${kind}`);
 if(kind==='read')return true;
 noteSocialContact(S,p);
 if(kind==='kind'){
  recordMemory(S,p,'closing_message',`You sent a kind closing message after ${context}.`,{weight:2,affection:2,trust:4,resentment:-6});
  S.player.vitals.stress=clamp(S.player.vitals.stress-2);
  recordJournal(S,`You sent ${p.firstName} a kind closing message. It did not reopen anything, and ${p.firstName} will remember that you ended it with respect.`,'relationship');
 }else{
  recordMemory(S,p,'angry_message',`You sent an angry message after ${context}.`,{weight:2,affection:-4,trust:-6,resentment:10});
  S.player.vitals.stress=clamp(S.player.vitals.stress-3);
  S.player.vitals.happiness=clamp(S.player.vitals.happiness-2);
  recordJournal(S,`You sent ${p.firstName} an angry message. It let some pressure out, and ${p.firstName} will remember the words.`,'relationship');
 }
 return true;
}
export function buildCourtshipEnding(S,id,at){
 const p=S.people[id],r=p?.courtship;if(!p||r?.endedAt!==at||r.endedReason!=='stopped_waiting'||r.endingRead)return null;
 return{key:`courtship_end_${id}_${at}`,courtshipEnding:{id,at},category:'relationship',title:`${p.firstName} Has Moved On`,text:`${p.firstName}: "I do not want to keep waiting for plans that never happen. We should stop seeing each other." How you answer is yours to choose, and ${p.firstName} will remember it.`,choices:[
  {label:'Read the message and say nothing',effect:st=>answerEndingMessage(st,st.people[id],at,'read','the courtship ended')},
  {label:'Send a kind closing message',effect:st=>answerEndingMessage(st,st.people[id],at,'kind','the courtship ended')},
  {label:'Send an angry message',effect:st=>answerEndingMessage(st,st.people[id],at,'angry','the courtship ended')}]};
}
export function courtshipAction(S,id,kind,serial=null){
  const p=S.people[id];if(!active(S,p))return{ok:false,msg:'This courtship is no longer active.'};
  const r=courtshipState(S,p);if(serial!==null&&r.pending?.serial!==serial)return{ok:false,msg:'This conversation has ended.'};
  if(kind==='time'){
    if(r.lastPlannedAt===now(S))return{ok:false,msg:'You already made time together this month.'};
    const e=checkSocialEnergy(S,3);if(!e.ok)return e;spendSocialEnergy(S,3);noteSocialContact(S,p);
    clearDecision(S,p.id);
    const quote=courtshipDateQuote(S,p);
    if(quote.playerCost>0)walletMove(S,-quote.playerCost,`Date with ${p.firstName}`,'family');
    r.lastTimeAt=now(S);r.lastPlannedAt=now(S);r.deferrals=0;r.warningAt=null;r.pending=null;
    const fit=courtshipCompatibility(S,p).score;
    const gains=quote.lowCost?[2,1]:fit>=65?[6,4]:fit>=45?[5,3]:[3,2];
    p.rel.affection=clamp(p.rel.affection+gains[0]);p.rel.trust=clamp(p.rel.trust+gains[1]);note(S,p,'made_time');
    recordMemory(S,p,'courtship_time','You kept time free to see each other.',{weight:1});
    maybeConvertProspectiveMatch(S,p);
    const line=quote.kind==='call'?`You had a long call with ${p.firstName}.`
      :quote.lowCost?`Money was tight, so you and ${p.firstName} took a walk instead of a paid date.`
      :`You kept an evening free for ${p.firstName} and paid ${formatMoney(quote.playerCost,S.country)} for the ${quote.kind}${quote.partnerSplits?`; ${p.firstName} split the bill with you`:''}.`;
    recordJournalCapped(S,`courtship_evening_${p.id}`,[line],'relationship',3);
    return{ok:true,msg:quote.playerCost>0?`Made time together · paid ${formatMoney(quote.playerCost,S.country)}`:'Made time together'};
  }
  if(kind==='end'){endCourtship(S,p,'player_ended');return{ok:true,msg:'Courtship ended'};}
  if(kind!=='later')return{ok:false,msg:'Choice unavailable.'};
  if(r.lastDeferredAt===now(S))return{ok:false,msg:'You already answered this month.'};
  clearDecision(S,p.id);
  r.lastDeferredAt=now(S);r.deferrals++;r.pending=null;r.nextAskAt=now(S)+3;
  p.rel.trust=clamp(p.rel.trust-(personMind(S,p).independence>65?5:personMind(S,p).family>65?2:3));note(S,p,S.career.employed&&S.career.job?'work_first':'deferred');
  if(S.career.employed&&S.career.job){S.career.job.performance=clamp((S.career.job.performance||0)+2);S.player.vitals.stress=clamp(S.player.vitals.stress+3);}
  recordJournalCapped(S,`courtship_deferred_${p.id}`,[S.career.employed?`You told ${p.firstName} work came first for now. No date was set.`:`You told ${p.firstName} you were not ready to make plans.`],'relationship',3);
  return{ok:true,msg:S.career.employed&&S.career.job?'Work first · performance +2, stress +3. No plans made.':'Not now. No plans made.'};
}
export function buildCourtshipScene(S,id,serial){
  const p=S.people[id];if(!active(S,p))return null;const r=courtshipState(S,p),pending=r.pending;
  if(!pending||pending.serial!==serial)return null;
  const months=courtshipMonthsApart(S,p),final=pending.kind==='boundary';
  return{key:`courtship_${id}_${serial}`,baseId:`courtship_${id}_${serial}`,courtshipDecision:{id,serial},category:'relationship',title:final?`${p.firstName}: Make a Plan`:`A Message from ${p.firstName}`,
    text:final?`${months} months without time together. ${p.firstName}: "I want a relationship where we actually see each other. If nothing changes, I am moving on."`:`${p.firstName}: "Are we going to see each other this month?" It has been ${months} months since you last made time.`,
    choices:[{label:(()=>{const q=courtshipDateQuote(S,p);return q.playerCost>0?`Keep an evening free · date ${formatMoney(q.playerCost,S.country)}`:q.lowCost?'Keep an evening free · a walk, no cost':'Keep an evening free';})(),available:()=>checkSocialEnergy(S,3).ok,effect:st=>courtshipAction(st,id,'time',serial)},
      {label:S.career.employed&&S.career.job?'Take extra work · performance +2, stress +3':'Not ready to make plans',effect:st=>courtshipAction(st,id,'later',serial)},
      {label:'End the courtship',effect:st=>courtshipAction(st,id,'end',serial)}]};
}
export function restoreCourtshipScene(S,saved){const e=saved?.courtshipEnding;if(e)return buildCourtshipEnding(S,e.id,e.at);const d=saved?.courtshipDecision;return d?buildCourtshipScene(S,d.id,d.serial):null;}
export function tickCourtship(S){
  const p=S.people[S.relations.partnerId];if(!active(S,p))return;maybeConvertProspectiveMatch(S,p);const r=courtshipState(S,p),n=now(S),months=courtshipMonthsApart(S,p);
  /* Patience is the partner's, not a timer for everyone: a family-minded
     partner waits longer, an independent one does not, and a partner in
     another country cannot expect evenings together. */
  const mind=personMind(S,p);
  const apart=p.residenceCountry&&p.residenceCountry!==S.country;
  const askAfter=apart?6:3;
  const endAfter=apart?15:9;
  if(months<askAfter||p.relationLabel==='Live-In Partner'){r.warningAt=null;r.pending=null;clearDecision(S,p.id);return;}
  if(r.warningAt!=null&&n-r.warningAt>=3&&months>=endAfter){endCourtship(S,p,'stopped_waiting');queueScene(S,buildCourtshipEnding(S,p.id,n));return;}
  if(months>=askAfter+3&&r.warningAt==null)r.warningAt=n;
  if(r.pending||n<(r.nextAskAt||0))return;
  const kind=months>=askAfter+3?'boundary':'plans';if(kind==='boundary'&&r.warningAt==null)r.warningAt=n;r.pending={kind,serial:++r.serial};
  const scene=buildCourtshipScene(S,p.id,r.serial);
  if(queueScene(S,scene)){r.nextAskAt=n+3;}
  else r.pending=null;
}
export function reconnectCourtship(S,id){
  const p=S.people[id],r=p?.courtship;
  if(!p?.alive||p.role!=='ex_partner'||!r||S.relations.partnerId||S.marriage.engagement||S.relations.spouseIds.length)return{ok:false,msg:'No reconnection available.'};
  if(now(S)-r.endedAt<6)return{ok:false,msg:'Give each other time. Six months apart first.'};
  const married=p.maritalStatus==='married'||(p.spouseIds||[]).some(s=>S.people[s]?.alive);
  if(married)return{ok:false,msg:`${p.firstName} has married. They are not available.`};
  if(r.lastReconnectAt!=null&&now(S)-r.lastReconnectAt<12)return{ok:false,msg:'They already answered. Give them space.'};
  const e=checkSocialEnergy(S,2);if(!e.ok)return e;spendSocialEnergy(S,2);r.lastReconnectAt=now(S);
  if(p.rel.trust<60||p.rel.affection<60||(p.rel.resentment??0)>=55||(r.deferrals>=2&&now(S)-r.endedAt<36)){
    recordJournal(S,`${p.firstName}: "I do not want to start this again."`,'relationship');note(S,p,'reconnect_declined');return{ok:true,msg:'They do not want to start again.'};
  }
  p.role='partner';p.relationLabel='Romantic Partner';if(p.metChannel==='family_intro'&&!Number.isFinite(p.partnerConvertedAt))p.partnerConvertedAt=now(S);r.lastTimeAt=now(S);r.warningAt=null;r.pending=null;r.deferrals=0;r.nextAskAt=now(S)+3;
  const c=newCoupleRecord(S,'player',id,{stage:'dating',country:S.country});S.marriage.couples.push(c);syncCoupleToLegacy(S,c);noteSocialContact(S,p);note(S,p,'reconnected');
  recordJournal(S,`${p.firstName} agreed to meet again. You are seeing each other, not engaged.`,'relationship');return{ok:true,msg:'Agreed to meet again'};
}
