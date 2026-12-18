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
   price index. Medicine and other course factors still multiply it.
   2023+ verified 2026-11-29: Damanhur University Commerce faculty's own 2025/26 registration notice collects EGP 1,865 for regular
   (entezam) study (https://co.dmu.edu.eg/media/news/pdfs/ — official university PDF); Aldostor's 2026/27 roundup puts regular
   theoretical faculties (Arts, Law, Commerce, Education, Media, Alsun, Social Work) at 1,500-3,500 (https://www.dostor.org/5691119).
   Anchors: 2025 -> 1,900 (the 1,865 official figure, rounded), 2026 -> 2,500 (mid of the 2026/27 range). 2021-2025 geometric
   interpolation; after 2026 the 2,500 anchor follows the game's price index (GAME DESIGN assumption — future fees unannounced).
   Note: single-figure press lines like El Watan's "400-500 for regular" (Sep 2024) quote the base tuition component only, not the
   collected registration amount the 2021 anchor and the Damanhur notice measure, so they are not used as anchors. */
export function egyPublicFeeLocal(year) {
  if (year <= 2016) return 200 * eraLocalCost(3000, 'egy', year) / eraLocalCost(3000, 'egy', 2016);
  if (year < 2021) return 200 * Math.pow(6, (year - 2016) / 5);
  if (year <= 2025) return 1200 * Math.pow(1900 / 1200, (year - 2021) / 4);
  if (year === 2026) return 2500;
  return 2500 * eraLocalCost(3000, 'egy', year) / eraLocalCost(3000, 'egy', 2026);
}
export function isCalibratedEgyPublic(S, uni) { return !!(uni && uni.country === 'egy' && uni.sector === 'public' && S && S.rules && S.rules.egyPublicFee === true); }
export function annualInternationalBudget(S,uni,majorId){
 const dest=uni.country||S.country;
 const factor={engineering:1.15,architecture:1.15,cs:1.1,media:.9,education:.85}[majorId]||1;
 /* The institution must matter abroad: a flat country budget priced a
    Hull master's, UCL and Imperial at exactly the same fee, so picking
    the university changed nothing. Modelled prestige scaling, not a
    published fee: a lower-ranked university costs less than the country
    budget, a famous one more. */
 const prestigeFactor={5:0.6,6:0.8,7:1,8:1.15,9:1.35,10:1.5}[uni.prestige]??1;
 /* Prestige scales the country budget only; an institution whose own
    budget already sits above it (Harvard, AUC) is not scaled twice. */
 const usd=Math.round(Math.max((internationalUsd[dest]||10000)*prestigeFactor,convertCurrency(uni.annualTuition2026||0,dest,'usa',2026))*factor);
 return Math.round(convertCurrency(eraLocalCost(usd,'usa',S.year),'usa',dest,S.year));
}
export function annualUniversityBudget(S,uni,majorId=null){
 const dest=uni.country||S.country;
 if(Array.isArray(S.legal?.citizenships)&&!S.legal.citizenships.includes(dest))return annualInternationalBudget(S,uni,majorId);
 /* Four-lives Slice A: a UK home student paid no tuition before
    fees were introduced in 1998 (the local authority paid the fees
    and a maintenance grant covered living costs). 1998-2005 the fee
    was about £1,000-£1,200 a year, era-scaled here; the modern
    £9,535 figure is not backdated to Hull in 1984. */
 if(dest==='gbr'&&uni.sector==='public'){
   if(S.year<1998)return 0;
   if(S.year<2006)return eraLocalCost(1100,'gbr',S.year);
   if(S.year<2012)return eraLocalCost(3200,'gbr',S.year);
 }
 const factor=majorId && !(uni.sector==='public'&&flatPublic.has(uni.country||S.country)) ? (factors[majorId]??1):1;
 if(isCalibratedEgyPublic(S,uni))return Math.round(egyPublicFeeLocal(S.year)*factor);
 return eraLocalCost(Math.round((uni.annualTuition2026||0)*factor),uni.country||S.country,S.year);
}
export function universityBudgetRange(S,uni,programs){
 const values=programs.map(m=>annualUniversityBudget(S,uni,m.id));
 return values.length?{min:Math.min(...values),max:Math.max(...values)}:{min:annualUniversityBudget(S,uni),max:annualUniversityBudget(S,uni)};
}
