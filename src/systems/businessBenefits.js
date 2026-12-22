import{recordJournal}from'../core/schema.js';
export const STAFF_BENEFITS={health:{label:'Health cover',rate:.06,morale:2},transport:{label:'Transport allowance',rate:.04,morale:1},training:{label:'Training budget',rate:.05,morale:1},retirement:{label:'Retirement contribution',rate:.05,morale:1}};
export function employeeBenefitsCost(emp){return Object.entries(STAFF_BENEFITS).reduce((n,[id,b])=>n+(emp.benefits?.[id]?Math.round(emp.wageLocal*b.rate):0),0);}
export function benefitsCost(biz){return(biz.staff||[]).reduce((n,e)=>n+employeeBenefitsCost(e),0);}
export function toggleEmployeeBenefit(S,biz,emp,id){if(!emp||!STAFF_BENEFITS[id])return{ok:false,msg:'Benefit not found.'};emp.benefits||={};emp.benefitChanges||={};const now=S.year*12+S.month;if(emp.benefitChanges[id]===now)return{ok:false,msg:'Review this benefit next month.'};emp.benefitChanges[id]=now;emp.benefits[id]=!emp.benefits[id];emp.morale=Math.max(0,Math.min(100,(emp.morale||0)+(emp.benefits[id]?3:-6)));recordJournal(S,`${emp.name} · ${STAFF_BENEFITS[id].label} ${emp.benefits[id]?'added':'removed'} at ${biz.name}.`,'career');return{ok:true,msg:emp.benefits[id]?'Recurring benefit added. Charged with the wages.':'Benefit removed for future wages.'};}
export function tickEmployeeBenefits(S,biz,emp){const now=S.year*12+S.month;if(emp.benefitTick===now||(biz.misses||0)>0)return;emp.benefitTick=now;for(const[id,b]of Object.entries(STAFF_BENEFITS)){if(!emp.benefits?.[id])continue;emp.morale=Math.min(100,emp.morale+b.morale);if(id==='training')emp.skill=Math.min(95,(emp.skill||0)+1);if(id==='retirement')emp.retirementBalance=(emp.retirementBalance||0)+Math.round(emp.wageLocal*b.rate);}}

/* Weak-area slice A (cafe balance): THE EMPLOYER'S OWN PAYROLL BILL. A wage is not what a head costs:
   the employer pays social insurance / payroll tax / pension on top of it in every country the game
   models, and the month charged none of it, so a cafe's labour line read the roster's take-home basis
   while its takings were priced on a full door. These rates are MODELLED, not sourced per country:
   they are the well-known shape of each system (Germany and Brazil near a fifth to a quarter on top,
   the Gulf near the end-of-service accrual alone, the USA FICA plus unemployment and workers' comp,
   the UK employer NIC above its threshold on a low-wage rota) rounded to a hundredth, and the era
   factor keeps a 1965 shop from paying a 2025 system's rate. Optional benefits above stay optional;
   this line is the part no employer can toggle off. Charged only on businesses launched with
   employerCostsV1, so a save already trading keeps the months it has booked. */
export const EMPLOYER_ON_COST = {
  usa: 0.10, gbr: 0.13, deu: 0.21, fra: 0.40, esp: 0.30, ita: 0.30, nld: 0.20, swe: 0.31,
  nor: 0.14, dnk: 0.10, fin: 0.20, pol: 0.20, che: 0.15, can: 0.09, aus: 0.12, nzl: 0.06,
  jpn: 0.15, kor: 0.11, chn: 0.28, ind: 0.08, pak: 0.10, bgd: 0.08, idn: 0.10, mys: 0.15,
  sgp: 0.17, tha: 0.05, vnm: 0.21, phl: 0.10, egy: 0.19, sau: 0.06, are: 0.05, qat: 0.05,
  kwt: 0.05, omn: 0.05, bhr: 0.05, bra: 0.25, mex: 0.25, tur: 0.20, rus: 0.30, zaf: 0.05,
  nga: 0.10, ken: 0.10
};
export const EMPLOYER_ON_COST_DEFAULT = 0.12;
export function employerOnCostRate(country, year) {
  const base = EMPLOYER_ON_COST[String(country || '').toLowerCase()] ?? EMPLOYER_ON_COST_DEFAULT;
  const y = Number(year) || 2026;
  const era = y < 1970 ? 0.6 : y < 1990 ? 0.8 : 1;
  return base * era;
}
export function employerOnCost(country, year, wageBase) {
  return Math.max(0, Math.round((Number(wageBase) || 0) * employerOnCostRate(country, year)));
}
