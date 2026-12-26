import{hashSeed,clamp}from'../core/rng.js';import{recordJournal,walletMove,getCoupleForSpouse}from'../core/schema.js';import{eraLocalCost}from'../data/economy.js';import{getCountry}from'../data/countries.js';import{getMarriageProfile}from'../data/visasAndMarriage.js';import{personMind,rememberChoice,setTryingWithSpouse}from'./personMind.js';
export function relationshipAction(S,spouseId,action){
 const sp=S.people[spouseId];if(!sp?.alive||!S.relations.spouseIds.includes(spouseId))return{ok:false,msg:'No active marriage.'};
 const r=sp.relationshipProgress??={stage:'together'};
 if(action==='separate'){if(r.stage==='separated')return{ok:false,msg:'Already separated.'};r.stage='separated';r.separatedBy='player';r.separatedAt=S.year*12+S.month;sp.householdWith=sp.id;setTryingWithSpouse(S,sp.id,false);{const m=personMind(S,sp);if(m.pending&&['kids','no_kids','boundary'].includes(m.pending.kind))m.pending=null;}recordJournal(S,`You and ${sp.firstName} separated. Shared income stopped.`,'family');return{ok:true,msg:'Separated'};}
 if(action==='counsel'){const key=S.year*12+S.month;if(r.lastCounsel===key)return{ok:false,msg:'Next session available next month.'};if(r.courtCase)return{ok:false,msg:'A divorce case is already filed.'};if(sp.residenceCountry!==S.country)return{ok:false,msg:sp.firstName+' lives in another country; joint talking help needs you in the same place.'};const fee=eraLocalCost(getCountry(S.country).healthcare.checkup2026,S.country,S.year);if(S.money.cash<fee)return{ok:false,msg:'Not enough cash for talking help.'};walletMove(S,-fee,'Couple talking help','family');r.lastCounsel=key;r.sessions=(r.sessions||0)+1;const gain=r.sessions>3?3:6;sp.rel.trust=clamp(sp.rel.trust+gain);sp.rel.affection=clamp(sp.rel.affection+Math.ceil(gain/2));rememberChoice(S,sp,'counsel','attended');recordJournal(S,`You and ${sp.firstName} went to talking help.`,'family');return{ok:true,msg:'Talking help done'};}
 if(action==='reconcile'){if(r.stage!=='separated'||r.courtCase)return{ok:false,msg:'Making peace is not possible now.'};if(sp.rel.trust<60||sp.rel.affection<55)return{ok:false,msg:sp.firstName+' is not ready to reconcile.'};r.stage='together';sp.householdWith='player';r.affair=null;recordJournal(S,`You and ${sp.firstName} agreed to reconcile.`,'family');return{ok:true,msg:'Reconciled'};}
 if(action==='discuss'){if(!r.affair||r.affair.status!=='discovered')return{ok:false,msg:'No confirmed affair to discuss.'};r.affair.status='discussed';sp.rel.trust=clamp(sp.rel.trust-20);S.player.vitals.happiness=clamp(S.player.vitals.happiness-12);recordJournal(S,`${sp.firstName} admitted the affair. You chose to discuss what comes next.`,'family');return{ok:true,msg:'Affair discussed · Trust −20'};}
 return{ok:false,msg:'Action unavailable.'};
}
export function fileFamilyCase(S,spouseId,mode,options){
 const sp=S.people[spouseId];if(!sp)return{ok:false,msg:'Spouse not found.'};const r=sp.relationshipProgress??={stage:'together'};if(r.courtCase)return{ok:false,msg:'Case already filed.'};
 relationshipAction(S,spouseId,'separate');const now=S.year*12+S.month;const couple0=getCoupleForSpouse(S,spouseId);const lawCountry=couple0?.country||S.country;const waitDays=Number(getMarriageProfile(lawCountry,S.year).fullProfile?.divorce?.waitingPeriodDays?.v)||0;const waitMonths=Math.max(1,Math.ceil(waitDays/30))+(options.contested?3:0);r.courtCase={filedAt:now,stage:'filed',dueAt:now+waitMonths,mode,lawCountry,lawCountryRecorded:!!couple0?.country,options:{...options,staged:false,courtApproved:true}};
 const couple=getCoupleForSpouse(S,spouseId);if(couple)couple.separationAt=now;
 recordJournal(S,`Divorce case filed in ${lawCountry.toUpperCase()}. ${options.contested?'Contested hearing':'Agreement'} in about ${waitMonths} month${waitMonths===1?'':'s'}.`,'family');return{ok:true,msg:'Case filed · Agreement pending'};
}
export function tickRelationshipProgression(S){
 const ready=[];const now=S.year*12+S.month;
 for(const id of S.relations.spouseIds||[]){const sp=S.people[id];if(!sp?.alive)continue;const r=sp.relationshipProgress??={stage:'together'};
 if(r.stage==='together'&&!r.affair&&sp.rel.trust<50&&sp.rel.affection<50&&r.lastEventYear!==S.year){r.lastEventYear=S.year;const loyalty=personMind(S,sp).loyalty;const roll=hashSeed(`${S.seed}|relationship|${id}|${S.year}`)%1000;const risk=loyalty>=75?0:loyalty>=55?10:loyalty>=35?30:60;if(roll<risk){r.affair={startedAt:now,status:'hidden'};}}
 /* Weak17-A: discovery is not a two-month timer every affair obeys.
    MODELLED: each month carries a chance of it coming out, rising the
    longer it runs, drawn from a hash of the record so the life's random
    stream does not move. And a marriage that genuinely recovers can end
    the affair in secret — the spouse's choice, never journalled, because
    the player never knew. */
 if(r.affair?.status==='hidden'){
  if(sp.rel.trust>=65&&sp.rel.affection>=65){r.affair={...r.affair,status:'ended',endedAt:now};}
  else{const months=now-r.affair.startedAt;
   if(months>=1){const risk=Math.min(0.65,0.16+0.07*months);
    const roll=hashSeed(`${S.seed}|affair-discovery|${id}|${r.affair.startedAt}|${now}`)%1000;
    if(roll<risk*1000){r.affair.status='discovered';r.affair.discoveredAt=now;sp.rel.trust=clamp(sp.rel.trust-15);recordJournal(S,`You learned that ${sp.firstName} has been having an affair.`,'family');}}}}

 if(r.courtCase){const c=r.courtCase;if(now>=c.dueAt)ready.push({spouseId:id,...c});else if(now>c.filedAt)c.stage=c.options.contested?'hearing pending':'agreement review';}
 }
 return ready;
}
