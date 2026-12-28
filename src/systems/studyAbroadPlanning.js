import {hasCurrentLanguage} from '../data/languageQualifications.js';
import {annualUniversityBudget,annualInternationalBudget} from '../data/universityCosts.js';
/* Static full-time overseas game routes, not admission or immigration advice. */
import {getUniversitiesFor,MAJORS,majorLabelFor,universityCity as institutionCity} from '../data/institutions.js';
import {degreeProgramFor} from '../data/degreePrograms.js';
import {eraLocalCost,convertCurrency} from '../data/economy.js';
import {STUDY_ABROAD_PIPELINES} from '../data/visasAndMarriage.js';
import {uniSupportsMajor,tansikCutoffFor} from './careerEducationEngine.js';
import {familyEducationFunds} from './educationFunding.js';
import {hasFortune,fortuneEducationRoom} from './familyFortune.js';
import {postgradCooldownLine} from './tradesPostgrad.js';
import {studentLoanOpen} from './narrativeLoans.js';
import {formatMoney,countryNameInSentence} from '../data/countries.js';
export const ABROAD_LEVELS=[{id:'bachelor',label:'Bachelor'},{id:'masters',label:"Master's"},{id:'phd',label:'PhD'}];
export const ABROAD_SUBJECTS=['cs','engineering','business','psychology','law','media','architecture','education'];
// USD-equivalent illustrative international tuition budgets, not fee quotes.
const annualUsd={egy:7000,sau:12000,uae:22000,gbr:32000,usa:42000,deu:6000,can:26000,aus:30000,nld:17000,fra:12000,jpn:12000,ita:9000,sgp:28000,bra:9000,ind:6000,che:12000,swe:16000,tur:8000};
const livingUsd={egy:5000,sau:9000,uae:15000,gbr:17000,usa:19000,deu:13000,can:16000,aus:18000,nld:15000,fra:13000,jpn:12000,ita:11000,sgp:18000,bra:7000,ind:5000,che:24000,swe:14000,tur:7000};
export function abroadUniversities(S,dest){return getUniversitiesFor(dest,S.year);}
export function abroadLanguageReady(S){return ['gbr','usa','can','aus'].includes(S.homeCountry)||hasCurrentLanguage(S,/English.*(Fluent|IELTS|TOEFL|C1|C2|B2|advanced)/i);}
/* City truth: Ruhr University Bochum is in Bochum, not Berlin. The city
   comes from the university's own name/record, never the capital. */
export function universityCity(uni){
 if(!uni)return null;
 if(uni.city)return uni.city;
 const mapped=institutionCity(uni); if(mapped)return mapped;
 const n=String(uni.name||'');
 const known=[[/Ruhr University Bochum/,'Bochum'],[/TU Munich|Technical University of Munich|LMU Munich/,'Munich'],[/Heidelberg University/,'Heidelberg'],[/UCL|King's College London|Imperial|LSE|London School/,'London'],[/ETH Zurich|University of Zurich/,'Zurich'],[/NUS|National University of Singapore|Singapore Management|SMU/,'Singapore'],[/American University in Cairo|German University in Cairo|British University in Egypt|Misr International|Modern Sciences|Misr University|6 October|Arab Academy|Nile University/,'Cairo'],[/Harvard|MIT/,'Cambridge'],[/Oxford/,'Oxford'],[/Cambridge/,'Cambridge']];
 for(const [re,c] of known)if(re.test(n))return c;
 const of=n.match(/University of ([A-Z][A-Za-zÀ-ÿ' -]+)$/);if(of)return of[1].trim();
 const pre=n.match(/^([A-Z][A-Za-zÀ-ÿ' -]+?) University$/);if(pre&&!/^(The|American|German|British|Misr|Modern|Arab|Nile|Ruhr|Heidelberg)/.test(pre[1]))return pre[1].trim();
 if(/Heidelberg/.test(n))return 'Heidelberg';
 return null;
}
export function studyAwardKey(S,dest,level){return `${S.year}:${dest}:${level}`;}
/* Weak22-B era truth: the pipeline names are today's names. A 1970
   applicant to Britain was not on the Student Route with a CAS, a
   1990 applicant to Canada had no GIC or PAL, and SEVIS did not
   exist before 2003. Modelled era labels on the real anchors. */
export function studyVisaNameFor(dest,year,pipe){
 if(dest==='gbr')return year>=2020?(pipe?.visaName||'UK Student Route Visa (CAS)'):year>=2009?'UK Tier 4 (General) student visa':'UK student visa';
 if(dest==='deu')return year>=2020?(pipe?.visaName||'German National Student Visa (§16b)'):year>=2005?'German National Student Visa (§16 AufenthG)':'German student residence permit';
 if(dest==='usa')return year>=2003?(pipe?.visaName||'US F-1 Student Visa (I-20 & SEVIS)'):'US F-1 Student Visa (I-20)';
 if(dest==='can')return year>=2024?(pipe?.visaName||'Canadian Study Permit (LOA + PAL + GIC)'):year>=2010?'Canadian study permit (letter of acceptance and GIC proof)':'Canadian study permit (letter of acceptance and proof of funds)';
 return pipe?.visaName||'Student residence permit';
}
export function studyAbroadQuote(S,dest,opts={}){
 const level=opts.level||'bachelor',majorId=opts.majorId||'cs',funding=opts.funding||'self';
 const unis=abroadUniversities(S,dest),uni=unis.find(u=>u.id===opts.uniId)||(!opts.uniId?unis[0]:null);
 const major=MAJORS.find(m=>m.id===majorId),pipe=STUDY_ABROAD_PIPELINES[dest];
 let reason='';
 if(!annualUsd[dest]||!uni)reason='Choose an available destination university.';
 else if((S.legal?.pendingVisaApplications||[]).some(a=>a&&a.key==='study_abroad'))reason='Your study abroad application is already being decided and its fees are reserved. Wait for that decision, or withdraw it above, before applying again.';
 else if(!ABROAD_LEVELS.some(x=>x.id===level)||!ABROAD_SUBJECTS.includes(majorId))reason='Choose a supported subject for study abroad.';
 else if(!uniSupportsMajor(uni.name,majorId))reason=`${major?majorLabelFor(major,S.year):majorId} is not taught at ${uni.name}. Choose a different subject, or a university that teaches it.`;
 else if(!['self','parents','scholarship','loan'].includes(funding))reason='Choose a funding route.';
 else if(funding==='loan'&&(S.money.loans||[]).some(l=>l.narrativeKind==='student'))reason='You already have a student loan; a second one is not offered.';
 else if(funding==='loan'&&!studentLoanOpen(S))reason=`There is no student-loan product in ${countryNameInSentence(S.country)} in ${S.year}, so a loan cannot fund this course. Pay from cash, family or a scholarship.`;
 else if(S.player.age<18||!['graduated_high','completed'].includes(S.education.stage))reason='Finish secondary school before studying abroad.';
 else if(S.education.university||S.postgrad?.active)reason='Finish or withdraw from your current course first.';
 else if(S.pendingRelocation)reason='Finish your pending move first.';
 else if(dest===S.country)reason='Choose a different country.';
 /* The departure gates applyStudyAbroad refuses on (checkCanCrossBorder)
    belong in the quote the screen locks its button with, in the same
    words: an expired passport left "Pay and move to study" looking
    open, and the tap then refused. Read from the record here because
    the visa engine imports this quote, not the other way round. */
 else if(!(S.legal?.passports||[]).some(p=>(S.legal?.citizenships||[]).includes(p.country)&&p.expiresYear>S.year))reason='Your passport is expired. Renew it on the Passport & World screen first.';
 else if(S.legal?.military&&!S.legal.military.travelPermitted)reason='Military travel clearance is blocked while on active duty.';
 else if(S.legal?.travelBanInCountry===S.country)reason=`Court debt travel ban in ${countryNameInSentence(S.country)} blocks airport departure until late payments are cleared.`;
 else if(level!=='bachelor'&&!S.education.degrees.length)reason="Complete a bachelor's degree first.";
 else if(level==='phd'&&!S.postgrad?.completed?.some(p=>p.tier==='masters_mba'))reason="Complete a master's degree before PhD study.";
 else if(level!=='bachelor'&&S.postgrad?.completed?.some(p=>p.tier===(level==='phd'?'fellowship_phd':'masters_mba')))reason='You already have this qualification.';
 else if(level!=='bachelor'&&postgradCooldownLine(S,level==='phd'?'fellowship_phd':'masters_mba'))reason=postgradCooldownLine(S,level==='phd'?'fellowship_phd':'masters_mba');
 else if(level==='bachelor'&&S.education.degrees.includes(majorId))reason='You already have a first degree in this subject.';
 else if(!abroadLanguageReady(S))reason='These courses are taught in English. You need an English certificate on your record, or fluent English, first. Sit IELTS on the Education tab, under Language Certifications (IELTS / Goethe / FSP Medical C1 / TEF); it opens at 17.';
 else if(level==='bachelor'&&(S.education.highSchoolScore??0)<tansikCutoffFor(dest,uni,majorId,S.year).cutoff)reason='Your secondary score is below what this course asks for.';
 const MASTERS_YEARS={gbr:1,nld:1,sgp:1,uae:1}; /* modelled durations: UK taught master's is 12 months, not 24 */
 const years=level==='bachelor'?(degreeProgramFor(dest,majorId,uni,S.year)?.years||3):level==='masters'?(MASTERS_YEARS[dest]||2):3;
 const city=universityCity(uni);
 const citizen=!!S.legal?.citizenships?.includes(dest);
 const annualDest=citizen&&uni?annualUniversityBudget({...S,country:dest},uni,majorId):uni?annualInternationalBudget(S,uni,majorId):0;
 /* Living costs follow the city, not only the country: London rent is
    not Hull rent. Modelled city factors on the country budget. */
 const cityFactor={'London':1.35,'New York':1.35,'Zurich':1.3,'Singapore':1.2,'Sydney':1.15,'Munich':1.15,'Paris':1.2,'Tokyo':1.15,'Toronto':1.1,'Amsterdam':1.15}[city]||1;
 const livingDest=Math.round(convertCurrency(eraLocalCost(Math.round((livingUsd[dest]||12000)*cityFactor),'usa',S.year),'usa',dest,S.year));
 const award=S.education.studyAwards?.[studyAwardKey(S,dest,level)];
 const scholarshipPct=funding==='scholarship'&&award?.awarded?1:0;
 if(!reason&&funding==='scholarship'&&!scholarshipPct)reason='Win the overseas university fees award for this country and level first.';
 const tuitionDest=Math.round(annualDest*(1-scholarshipPct)*(level==='bachelor'?1:years));
 // Maintenance is escrow only where this game models a blocked account.
 const blockedDest=!citizen&&pipe?.blockedAccountKind&&!(dest==='can'&&S.year<2010)?livingDest:0; /* GIC escrow is a 2010s route; before it, proof of funds was shown, not locked away */
 const costsDest=Math.round(convertCurrency(eraLocalCost(citizen?850:1500,'usa',S.year),'usa',dest,S.year));
 const totalDest=tuitionDest+blockedDest+costsDest;
 const totalPlayer=Math.round(convertCurrency(totalDest,dest,S.country,S.year));
 const proofPlayer=Math.round(convertCurrency(tuitionDest+livingDest+costsDest,dest,S.country,S.year));
 /* parents: the same two routes chargeFamilyEducation takes, the family fund's education room first, then living parents' savings and reserve; either one alone must cover it */
 const fundRoom=funding==='parents'&&hasFortune(S)&&S.player.age>=17?fortuneEducationRoom(S):0;
 const annualPlayer=Math.round(convertCurrency(annualDest,dest,S.country,S.year));
 const loanPrincipalPlayer=funding==='loan'?annualPlayer*years:0;
 const available=funding==='parents'?Math.max(fundRoom,familyEducationFunds(S)):Math.max(0,S.money.cash)+Math.max(0,S.money.savings)+loanPrincipalPlayer;
 /* Parents must cover the whole degree plus first-year living proof, not year one alone; the loan route is modelled 6% deferred. */
 const requiredPlayer=Math.max(totalPlayer,proofPlayer+(funding==='parents'&&level==='bachelor'?annualPlayer*(years-1):0));
 if(!reason&&available<requiredPlayer)reason=funding==='parents'?'Your family fund and your parents\' estimated savings do not cover the whole degree plus the first-year living buffer.':'Cash, savings and any student loan do not cover the upfront cost plus first-year living buffer.';
 const extensionFeeDest=level==='bachelor'?0:annualDest;
 const correctionsFeeDest=level==='bachelor'?0:Math.round(annualDest/4);
 const standingLine=level==='bachelor'?'':`Standing is reviewed every year (modelled): ${years===1?'a weak final year repeats the year':`under 40% warns, a second weak year repeats a year`} at ${formatMoney(extensionFeeDest,dest)}, and a third weak year ends the place with no qualification. Research milestones (proposal, data, draft, ${level==='phd'?'viva':'submission'}) must be signed off by your supervisor; a final standing under 45% needs three months of corrections at ${formatMoney(correctionsFeeDest,dest)}. A loan or family funding is asked first for a repeat year or corrections; a scholarship pays the course fee only, so that bill is yours.`;
 return {ok:!reason,reason,dest,uni,city,extensionFeeDest,correctionsFeeDest,standingLine,originCountry:S.country,originCity:S.city||null,durationMonths:Math.round(years*12),maintenanceDest:livingDest,majorId,majorLabel:major?majorLabelFor(major,S.year):majorId,level,funding,years,annualDest,livingDest,blockedDest,costsDest,tuitionDest,totalDest,totalPlayer,proofPlayer,requiredPlayer,loanPrincipalPlayer,available,scholarshipPct,citizen,feeStatus:citizen?'Citizen domestic fee':'International fee',visaRequired:!citizen,visaName:studyVisaNameFor(dest,S.year,pipe)};
}
