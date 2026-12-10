import {hashSeed} from '../core/rng.js';
// All roles use this saved record. Traits come from existing people, not rerolls.
export function personMind(S,p){
 const v=k=>hashSeed(`${S.seed}|${p.id}|mind|${k}`)%101;const t=p.traits||{};
 const wantsKids=()=>(t.warmth??v('family'))>=45&&(t.traditionalism??50)>=25;
 if(!p.mind){
 p.mind={ambition:t.ambition??v('ambition'),family:t.warmth??v('family'),independence:t.pride??v('independence'),thrift:100-(t.materialism??v('materialism')),adventure:v('adventure'),loyalty:t.reliability??v('loyalty'),wantsChildren:wantsKids(),goal:null,history:[]};}
 else if(typeof p.mind.wantsChildren!=='boolean'){
 /* A mind record written before this field existed read as "does not want
    children" to every caller, because !undefined is true: the switch refused,
    the spouse card said she did not want them, and the Children tab told the
    player to switch on something that could never turn on. An absent field is
    not an opinion, so it is filled by the same rule a fresh record uses. */
 p.mind.wantsChildren=wantsKids();
 }
 return p.mind;
}
export function rememberChoice(S,p,kind,result){const m=personMind(S,p);m.history.unshift({kind,result,at:S.year*12+S.month});m.history=m.history.slice(0,12);m.lastDecision=S.year*12+S.month;}
export function canContactPerson(S,p){const m=personMind(S,p);return !m.noContactUntil||S.year*12+S.month>=m.noContactUntil;}
