/* Static simulation budgets, never institutional fee quotes. Statutory flat
   routes stay flat; other routes use visible programme-cost factors. */
import {eraLocalCost,convertCurrency} from './economy.js';
const flatPublic=new Set(['sau','gbr','deu','nld','fra','bra','swe','tur']);
const factors={medicine:2.4,dentistry:2.2,pharmacy:1.45,engineering:1.2,architecture:1.2,cs:1.1,physiotherapy:1.4,veterinary:1.7,nursing:1.15,psychology:1,business:1,law:1,media:0.9,education:0.8,vocational:0.55};
const internationalUsd={egy:7000,sau:12000,uae:22000,gbr:32000,usa:42000,deu:6000,can:26000,aus:30000,nld:17000,fra:12000,jpn:12000,ita:9000,sgp:28000,bra:9000,ind:6000,che:12000,swe:16000,tur:8000};
/* GAME DESIGN (calibrated to published lists, not sourced to one figure; NEW LIVES ONLY via S.rules.egyPublicFee).
   Anchors: 2016/17 regular faculties about EGP 160-260 a year (Cairo University president: Commerce 160, https://gate.ahram.org.eg/News/1238778.aspx ;
   Dar al-Ulum 174-259, https://shbabbek.com/show/120650 ) -> 200; 2021/22 about 925-1,700 (https://shbabbek.com/show/196370 , https://www.elwekalanews.com/707350 ) -> 1,200.
   2017-2020: geometric interpolation between the anchors (the real year-by-year path was not read). Before 2016: 200 scaled down by the game's
   price index. After 2021: 1,200 scaled by the same index (2023+ fees not verified). Medicine and other course factors still multiply it. */
export function egyPublicFeeLocal(year) {
  if (year <= 2016) return 200 * eraLocalCost(3000, 'egy', year) / eraLocalCost(3000, 'egy', 2016);
  if (year < 2021) return 200 * Math.pow(6, (year - 2016) / 5);
  return 1200 * eraLocalCost(3000, 'egy', year) / eraLocalCost(3000, 'egy', 2021);
}
export function isCalibratedEgyPublic(S, uni) { return !!(uni && uni.country === 'egy' && uni.sector === 'public' && S && S.rules && S.rules.egyPublicFee === true); }
export function annualInternationalBudget(S,uni,majorId){
 const dest=uni.country||S.country;
 const factor={engineering:1.15,architecture:1.15,cs:1.1,media:.9,education:.85}[majorId]||1;
 const usd=Math.round(Math.max(internationalUsd[dest]||10000,convertCurrency(uni.annualTuition2026||0,dest,'usa',2026))*factor);
 return Math.round(convertCurrency(eraLocalCost(usd,'usa',S.year),'usa',dest,S.year));
}
export function annualUniversityBudget(S,uni,majorId=null){
 const dest=uni.country||S.country;
 if(Array.isArray(S.legal?.citizenships)&&!S.legal.citizenships.includes(dest))return annualInternationalBudget(S,uni,majorId);
 const factor=majorId && !(uni.sector==='public'&&flatPublic.has(uni.country||S.country)) ? (factors[majorId]??1):1;
 if(isCalibratedEgyPublic(S,uni))return Math.round(egyPublicFeeLocal(S.year)*factor);
 return eraLocalCost(Math.round((uni.annualTuition2026||0)*factor),uni.country||S.country,S.year);
}
export function universityBudgetRange(S,uni,programs){
 const values=programs.map(m=>annualUniversityBudget(S,uni,m.id));
 return values.length?{min:Math.min(...values),max:Math.max(...values)}:{min:annualUniversityBudget(S,uni),max:annualUniversityBudget(S,uni)};
}
