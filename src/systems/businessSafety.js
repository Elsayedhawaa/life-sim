import{rand}from'../core/rng.js';
import { holdsDegree } from './qualifications.js';
/* v560 - THE PLAYER COUNTS IF HE HOLDS IT. A licensed trade needs the role filled, not a particular person filling it: a
   doctor can work in his own clinic, a lawyer in his own practice, an accountant in his own firm. This reads the player's
   own record - degrees and licences - for the role's qualification. Approximate matching is deliberate: the standard is
   that the licence is really held, not that the string is spelled one way. */
const ROLE_QUALIFICATION = {
  doctor: ['medicine', 'medical', 'physician'],
  nurse: ['nursing', 'nurse'],
  pharmacist: ['pharmacy', 'pharmacist'],
  dentist: ['dentistry', 'dental'],
  vet: ['veterinary', 'veterinarian'],
  physio: ['physiotherapy', 'physical therapy'],
  lawyer: ['law', 'legal'],
  accountant: ['accounting', 'accountancy']
};
export function playerHoldsRole(S, role) {
  const r = String(role || '').toLowerCase();
  if (!r) return false;
  const words = ROLE_QUALIFICATION[r] || [r];
  if (holdsDegree(S, r) || words.some(w => holdsDegree(S, w))) return true;
  const licences = (S?.credentials?.licenses || []).map(l => String(l || '').toLowerCase());
  if (licences.some(l => words.some(w => l.includes(w)) || l.includes(r))) return true;
  const roles = (S?.career?.qualifiedRoles || []).map(x => String(x || '').toLowerCase());
  return roles.includes(r);
}
export function staffingRequirement(biz){const id=biz.typeId||'';return /pharmacy/.test(id)?'pharmacist':/dental/.test(id)?'dentist':/vet_/.test(id)?'vet':/physio/.test(id)?'physio':/clinic/.test(id)?'doctor':/law_/.test(id)?'lawyer':null;}
/* v891 - THE ROBBERY IS A RISK WITH A PRICE, AND THE PRICE IS A SHARE OF WHAT THE SHOP ACTUALLY TOOK (parent, 7 Dec 2026).
   The event always had a probability driven by safety (4% a month, falling with the guard's skill) but it was charged on
   biz.monthlyRev, the shop's REFERENCE month, while the card quoted a share of the takings: one quantity, two numbers, and the
   engine's was the one nobody earned. It takes 5% of a month's takings, cut by the guard's skill. Both the 4% and the 5% are
   DESIGN FIGURES, hardcoded here, not a survey - nothing in the repo sources them, and the card says so. */
export function robberyRisk(biz, revenue){
 const team=(biz&&biz.staff)||[];
 const skill=team.filter(e=>e.role==='security').reduce((m,e)=>Math.max(m,Number(e.skill)||0),0);
 const k=1-Math.max(0,Math.min(100,skill))/120;
 const chance=0.04*k, share=0.05*k;
 const rev=Math.max(0,Math.round(Number(revenue)||0));
 const loss=Math.round(rev*share);
 return {safety:Math.min(95,45+skill*0.6),chance,share,loss,expected:Math.round(rev*chance*share),monthsBetween:chance>0?Math.round(1/chance):0};
}
export function tickBusinessSafety(S,biz,opts={}){
 const now=S.year*12+S.month;if(biz.safetyMonth===now)return biz.safetyEffect;
 const team=biz.staff||[],cleaner=team.filter(e=>e.role==='cleaner').reduce((n,e)=>Math.max(n,e.skill||0),0),security=team.filter(e=>e.role==='security').reduce((n,e)=>Math.max(n,e.skill||0),0);
 biz.hygiene=Math.max(0,Math.min(100,(biz.hygiene??80)-4+cleaner*.12));biz.safety=Math.min(95,45+security*.6);
 let cost=0;const notes=[];let revMult=1;
 if(biz.hygiene<35){revMult*=.85;notes.push('Poor hygiene reduced sales 15%.');if(S.month%3===0){cost+=Math.round(biz.monthlyRev*.04);notes.push('Hygiene inspection fine.');}}
 const risk=robberyRisk(biz, Number(opts.monthRevenue)>0?Number(opts.monthRevenue):(Number(biz.monthlyRev)||0));
 const theft=opts.forceTheft??(rand(S)<risk.chance);if(theft){cost+=risk.loss;notes.push('Robbery loss. Security reduced exposure, not eliminated it.');}
 const required=staffingRequirement(biz);if(required&&!team.some(e=>e.role===required)){revMult*=.7;notes.push(`Missing ${required}: service capacity reduced 30%.`);}
 biz.safetyMonth=now;return biz.safetyEffect={cost,revMult,notes,robbery:risk,theft};
}
