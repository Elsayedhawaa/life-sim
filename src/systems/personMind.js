import {hashSeed} from '../core/rng.js';
// All roles use this saved record. Traits come from existing people, not rerolls.
export function personMind(S,p){
 const v=k=>hashSeed(`${S.seed}|${p.id}|mind|${k}`)%101;const t=p.traits||{};
 const wantsKids=()=>(t.warmth??v('family'))>=45&&(t.traditionalism??50)>=25;
 if(!p.mind){
 p.mind={ambition:t.ambition??v('ambition'),family:t.warmth??v('family'),independence:t.pride??v('independence'),thrift:100-(t.materialism??v('materialism')),adventure:v('adventure'),loyalty:t.reliability??v('loyalty'),wantsChildren:wantsKids(),goal:null,history:[]};}
 else{
 /* A mind record written before a field existed: wantsChildren absent read
    as "does not want children" to every caller (!undefined is true), a
    missing history crashed rememberChoice on the monthly spouse tick, and
    missing numeric fields fed NaN into chance rolls. An absent field is
    not an opinion, so each is filled by the same rule a fresh record uses,
    only where absent or the wrong type; recorded values never move. */
 if(typeof p.mind.wantsChildren!=='boolean')p.mind.wantsChildren=wantsKids();
 if(!Array.isArray(p.mind.history))p.mind.history=[];
 const derived={ambition:t.ambition??v('ambition'),family:t.warmth??v('family'),independence:t.pride??v('independence'),thrift:100-(t.materialism??v('materialism')),adventure:v('adventure'),loyalty:t.reliability??v('loyalty')};
 for(const k of Object.keys(derived))if(!Number.isFinite(p.mind[k]))p.mind[k]=derived[k];
 }
 return p.mind;
}
export function rememberChoice(S,p,kind,result){const m=personMind(S,p);m.history.unshift({kind,result,at:S.year*12+S.month});m.history=m.history.slice(0,12);m.lastDecision=S.year*12+S.month;}
export function canContactPerson(S,p){const m=personMind(S,p);return !m.noContactUntil||S.year*12+S.month>=m.noContactUntil;}

/* Trying for a baby is per spouse, not one household switch: with two
   wives, the first wife not wanting children must not block the second
   wife who does, and one wife saying no must not switch off trying
   with the other. S.marriage.tryingBySpouse holds {spouseId: true};
   S.marriage.tryingForBaby stays as the derived any-spouse mirror old
   readers use. An old save with only the household switch is
   grandfathered onto the first living spouse who wants children
   (else the first living spouse), once. */
export function ensureTryingBySpouse(S){
 const m=S.marriage;if(!m)return {};
 if(!m.tryingBySpouse||typeof m.tryingBySpouse!=='object'){
  m.tryingBySpouse={};
  if(m.tryingForBaby){
   const spouses=(S.relations?.spouseIds||[]).map(id=>S.people?.[id]).filter(p=>p?.alive&&p.relationshipProgress?.stage!=='separated');
   const pick=spouses.find(p=>personMind(S,p).wantsChildren)||spouses[0];
   if(pick)m.tryingBySpouse[pick.id]=true;
  }
 }
 m.tryingForBaby=Object.values(m.tryingBySpouse).some(Boolean);
 return m.tryingBySpouse;
}
export function tryingWithSpouse(S,id){return !!ensureTryingBySpouse(S)[id];}
export function setTryingWithSpouse(S,id,on){
 const by=ensureTryingBySpouse(S);
 if(on&&id)by[id]=true;else if(id)delete by[id];
 S.marriage.tryingForBaby=Object.values(by).some(Boolean);
 return S.marriage.tryingForBaby;
}
export function clearAllTrying(S){if(S.marriage){S.marriage.tryingBySpouse={};S.marriage.tryingForBaby=false;}}
