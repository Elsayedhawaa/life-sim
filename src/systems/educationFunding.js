import { totalMonthlyIncomeLocal } from './personIncome.js';
import {convertCurrency,eraLocalCost} from '../data/economy.js';
import {indexNpcIncome} from './npcIncomeIndex.js';
import {recordJournal,recordJournalCapped,walletMove,queueScene,nextId} from '../core/schema.js';
import {formatMoney,COUNTRY_IDS,getCountry} from '../data/countries.js';
import {getUniversitiesFor,getSchoolsFor} from '../data/institutions.js';
import {hasFortune,fortuneEducationRoom,fortuneChargeEducation} from './familyFortune.js';
import {narrativeLoanQuote,studentLoanOpen,enrolmentKey,postgradKey} from './narrativeLoans.js';
import {studentLoanTermsWords,refreshStudentLoanPayment} from './studentLoanRepayment.js';
import {SCHOOL_INTAKE_MONTH,nextIntake,schoolPlaceOpensNow} from './schoolCalendar.js';
import {childSchoolStage,stageSchoolFits,schoolGenderFits,parentsWording} from '../core/stateTruth.js';

/* The university record's own country. A legacy record missing it is
   resolved from its university id in the catalogue — never assumed to be
   the player's country, which would price foreign tuition in home money.
   An unidentifiable record returns null and its tuition is not charged. */
export function universityCountry(S,u){
 if(!u)return null;if(u.country)return u.country;
 for(const c of COUNTRY_IDS){if(getUniversitiesFor(c,S.year).some(x=>x.id===u.id)){u.country=c;return c;}}
 return null;
}
export function educationFamilyPayers(S){
 return [S.relations?.fatherId,S.relations?.motherId].map(id=>S.people?.[id]).filter(p=>p&&p.alive!==false&&!p.absent&&p.career);
}
/* FAMILY MONEY MODEL (game rules, not real-world statistics).
   1. Parents' savings used to be a one-time number set at birth: salaries
      never added to it, so even a rich family's pot only shrank with school
      fees. Now each living parent saves a share of their real income, by
      family tier, month by month (never counted twice: a "through" month is
      stored). An existing life gets ONE catch-up over the years lived, using
      the parent's current pay scaled back by the era price index, so it is
      not a flat guess; at most 18 years.
   2. The top tiers also have a family reserve (inherited assets, trusts):
      a number of years of household income, fixed the first time education
      needs it and then drawn down for real. It is finite and recorded.
      wealthy 8 years, upper-middle 3, middle half a year, others none. */
/* A poor parent saving 2% left a mother with 360 EGP after twelve years
   while her child's unspent pocket money passed 2,000. Even a tight
   household puts something by; 5% is the floor. */
/* four-lives-b modelled rebalance: saving shares are after rent, food and siblings, not gross-income fantasy; reserves are finite assets, labelled modelled in the UI copy that quotes them. */
const PARENT_SAVE_RATE={very_wealthy:.25,wealthy:.20,upper_middle:.12,middle:.08,working:.03,struggling:.01};
const FAMILY_RESERVE_YEARS={very_wealthy:6,wealthy:4,upper_middle:1.5,middle:.5,working:0,struggling:0};
function priceIndex(S,year){return eraLocalCost(1000,S.country,year)/1000;}
/* Six-lives: poor/middle parents do not die with huge estates. Saving a
   share of pay for 60+ years with no spending or retirement cap built
   fortunes no poor household holds. Cap by tier in months of own pay. */
const PARENT_SAVINGS_CAP_MONTHS={struggling:6,working:12,middle:36,upper_middle:72};
export function cappedParentSavings(S,p,value){
 const capMonths=PARENT_SAVINGS_CAP_MONTHS[S?.familyTier];
 if(capMonths==null)return Math.max(0,Math.round(value)||0);
 const m=Math.max(0,totalMonthlyIncomeLocal(p)||0);
 if(!(m>0))return Math.max(0,Math.round(value)||0);
 return Math.min(Math.max(0,Math.round(value)||0),Math.round(m*capMonths));
}
export function accrueParentalSavings(S){
 if(!S?.education||!S.player)return;
 const now=S.year*12+(S.month||1);
 const acc=S.education.parentSavingsAccrual??(S.education.parentSavingsAccrual={through:null});
 const rate=PARENT_SAVE_RATE[S.familyTier]??.10;
 const payers=educationFamilyPayers(S);
 for(const p of payers)indexNpcIncome(S,p);
 if(acc.through==null){
  /* one-time catch-up: each lived year at that year's price level */
  const lived=Math.min(18,Math.max(0,Math.floor(S.player.age||0)));
  const idxNow=priceIndex(S,S.year)||1;
  let scale=0;for(let i=1;i<=lived;i++){scale+=Math.min(1,(priceIndex(S,S.year-i)||idxNow)/idxNow)*12;}
  for(const p of payers){const m=totalMonthlyIncomeLocal(p);p.career.savingsLocal=cappedParentSavings(S,p,(Number(p.career.savingsLocal)||0)+Math.round(m*rate*scale));}
  acc.through=now;acc.catchUp=true;return;
 }
 const months=Math.max(0,Math.min(216,now-acc.through));
 acc.through=now;
 if(months<=0)return;
 for(const p of payers){if((p.age||0)>=70)continue;const m=totalMonthlyIncomeLocal(p);p.career.savingsLocal=cappedParentSavings(S,p,(Number(p.career.savingsLocal)||0)+Math.round(m*rate*months));}
}
function reserveIn(S,local){const r=S.education.familyReserve;const c=r?.country||S.country;return c===S.country?local:convertCurrency(local,c,S.country,S.year);}
function familyReserve(S){
 const e=S.education;
 if(e.familyReserve&&!e.familyReserve.eraIndexed){const had=e.familyReserve;for(const p of educationFamilyPayers(S))indexNpcIncome(S,p);if(!had.drawn)e.familyReserve=null;else had.eraIndexed=true;}
 if(!e.familyReserve){
  for(const p of educationFamilyPayers(S))indexNpcIncome(S,p);
  const income=educationFamilyPayers(S).reduce((n,p)=>n+totalMonthlyIncomeLocal(p)*12,0);
  const years=FAMILY_RESERVE_YEARS[S.familyTier]??0;
  e.familyReserve={local:Math.round(income*years),years,setYear:S.year,country:S.homeCountry||S.country,eraIndexed:true};
 }
 return e.familyReserve;
}
export function familyEducationFunds(S){accrueParentalSavings(S);const saved=educationFamilyPayers(S).reduce((n,p)=>n+convertCurrency(Math.max(0,Number(p.career.savingsLocal)||0),p.residenceCountry||S.country,S.country,S.year),0);return saved+(educationFamilyPayers(S).length?reserveIn(S,familyReserve(S).local):0);}
export function familyCoversUniversity(S,annualTuition,country=S.country,options=null){
 if(!(annualTuition>0))return false;
 const years=Math.max(1,Number(options?.years)||1);
 const annualLocal=convertCurrency(annualTuition,country||S.country,S.country,S.year);
 const total=annualLocal*years;
 if(hasFortune(S)&&S.player.age>=17&&fortuneEducationRoom(S)>=total)return true;
 const funds=familyEducationFunds(S);
 const monthlyIncome=educationFamilyPayers(S).reduce((n,p)=>n+convertCurrency(totalMonthlyIncomeLocal(p),p.residenceCountry||S.country,S.country,S.year),0);
 /* Parents keep a modelled six-month emergency buffer (capped at a quarter of funds): one affordable year that wipes them out is not cover for a degree, at home or abroad. */
 const buffer=Math.min(funds*.25,monthlyIncome*6);
 return funds-buffer>=total;
}
/* Music lessons are a modelled 12-month course billed monthly, never a one-off charge for a monthly price. */
export function startMusicLessons(S,monthly){
 const fee=Math.max(1,Math.round(monthly||0));
 if(S.education?.musicLessons?.monthsLeft>0)return{ok:false,msg:'Music lessons are already running and billed monthly.'};
 if(S.money.cash<fee)return{ok:false,msg:`The first month is ${formatMoney(fee,S.country)}; you have ${formatMoney(S.money.cash,S.country)}.`};
 walletMove(S,-fee,'Music lessons, month 1 of 12 (estimated monthly fee)','education');
 S.education.musicLessons={monthly:fee,monthsLeft:11,monthsPaid:1,startedYear:S.year,startedMonth:S.month,country:S.country};
 return{ok:true,monthly:fee,msg:`Music lessons started: ${formatMoney(fee,S.country)} a month for 12 months (estimated fee), first month paid.`};
}
export function settleMusicLessons(S){
 const m=S.education?.musicLessons;if(!m||!(m.monthsLeft>0))return 0;
 const fee=Math.max(1,Math.round(convertCurrency(m.monthly,m.country||S.country,S.country,S.year)));
 if(S.money.cash<fee){S.education.musicLessons=null;recordJournal(S,`Music lessons stopped: the ${formatMoney(fee,S.country)} monthly fee could not be paid.`,'money');return 0;}
 m.monthsLeft--;m.monthsPaid=(m.monthsPaid||0)+1;
 S.player.vitals.creativity=Math.min(100,(S.player.vitals.creativity||0)+1);
 if(m.monthsLeft<=0){S.education.musicLessons=null;recordJournal(S,'Your 12 months of music lessons finished; you can play properly now.','school');}
 return fee;
}
/* The charge below, asked without charging: a screen locks a button the
   parents cannot pay for instead of refusing after the tap. */
export function familyCanCover(S,amount){
 if(amount<=0)return true;
 if(hasFortune(S)&&fortuneEducationRoom(S)>=amount)return true;
 return familyEducationFunds(S)+.01>=amount;
}
export function chargeFamilyEducation(S,amount){
 if(amount<=0)return true;
 if(hasFortune(S)&&fortuneChargeEducation(S,amount))return true;
 if(familyEducationFunds(S)+.01<amount)return false;
 let left=amount;
 for(const p of educationFamilyPayers(S)){
  const country=p.residenceCountry||S.country;const available=convertCurrency(Math.max(0,Number(p.career.savingsLocal)||0),country,S.country,S.year);const debit=Math.min(left,available);
  p.career.savingsLocal=Math.max(0,(Number(p.career.savingsLocal)||0)-convertCurrency(debit,S.country,country,S.year));left-=debit;if(left<=.01)break;
 }
 if(left>.01&&educationFamilyPayers(S).length){const r=familyReserve(S);const have=reserveIn(S,r.local);const d=Math.min(left,have);r.local=Math.max(0,r.local-(have>0?r.local*(d/have):0));r.drawn=true;left-=d;}
 return left<=.01;
}
/* Weak18-C: reserved family money that comes back goes back to the family,
   in each payer's own money — never into the player's cash, where a
   withdrawn application would turn his parents' savings into his. */
export function refundFamilyEducation(S,amount,fromCountry=S.country){
 if(!(amount>0))return 0;
 const payers=educationFamilyPayers(S);
 if(!payers.length)return 0;
 const each=amount/payers.length;
 for(const p of payers){
  const country=p.residenceCountry||S.country;
  p.career.savingsLocal=Math.max(0,Math.round((Number(p.career.savingsLocal)||0)+convertCurrency(each,fromCountry,country,S.year)));
 }
 return amount;
}
/* One fee record for every education charge, whoever pays: family- and
   scholarship-paid fees never touch the player's cash, but they are
   still money spent on his education and belong on the statement. */
export function recordEducationFeeCharge(S, { amount, payer, institution, period }) {
  const edu = S.education;
  if (!edu || !(Number(amount) > 0)) return null;
  if (!Array.isArray(edu.feeCharges)) edu.feeCharges = [];
  const row = { year: S.year, month: Math.max(1, Math.min(12, Number(S.month) || 1)),
    amount: Math.round(Number(amount)), payer, school: institution,
    schoolYear: period || S.year, country: S.country };
  edu.feeCharges.push(row);
  edu.feeCharges = edu.feeCharges.slice(-24);
  const money = formatMoney(row.amount, S.country);
  /* The fee-charge record above is the ledger for every year; the
     journal line is capped so a five-year degree does not repeat it. */
  recordJournalCapped(S, `education_fees_${payer}_${institution}`, [payer === 'family'
    ? `Education fees: ${money} for ${institution} (${row.schoolYear}), paid from your family's savings, not your cash.`
    : payer === 'scholarship'
      ? `Education fees: ${money} for ${institution} (${row.schoolYear}), paid by your scholarship straight to the institution, not into your cash.`
      : `Education fees: ${money} for ${institution} (${row.schoolYear}), paid from your own money.`], 'money', 3);
  return row;
}
export const SCHOLARSHIP_RENEWAL_MIN_SKILL=60;
/* Weak17-B: a won award is for a course starting soon, not a coupon held
   for decades. Modelled: use it within three years of winning. A legacy
   award with no wonYear is grandfathered as live (old-save safe). */
export const SCHOLARSHIP_AWARD_YEARS=3;
export function heldScholarshipLive(S){
 const held=S?.education?.awardedScholarship;
 if(!held)return false;
 return held.wonYear==null||S.year-held.wonYear<=SCHOLARSHIP_AWARD_YEARS;
}
/* Weak17-B: leaving a loan-funded degree early returns the unused
   years' tuition to the lender. The loan was booked for the whole
   degree up front, so withdrawing in month two used to leave the full
   multi-year balance owed for teaching never received. Only the years
   actually started stay owed (modelled); a cash loan already paid out
   to the player is not touched. */
export function settleLoanOnWithdrawal(S,u){
 if(!u||u.fundingSource!=='loan')return 0;
 const loan=(S.money.loans||[]).find(l=>l.narrativeKind==='student'&&l.deferredFor===enrolmentKey(u));
 if(!loan)return 0;
 const started=Math.max(0,(Number(u.elapsedMonths)||0)-(Number(loan.loanStartElapsed)||0));
 const yearsUsed=Math.min(u.totalYears||99,Math.max(1,Math.ceil(started/12)));
 const consumedLocal=Math.round((Number(u.annualTuition)||0)*yearsUsed*(1-(u.scholarshipPct||0)));
 const consumed=Math.round(convertCurrency(consumedLocal,universityCountry(S,u)||S.country,loan.country||S.country,S.year));
 if(!(loan.balance>consumed))return 0;
 const returned=loan.balance-consumed;
 loan.balance=consumed;loan.amount=Math.min(loan.amount||consumed,consumed);
 refreshStudentLoanPayment(S,loan);
 recordJournal(S,`You left ${u.name} after starting ${yearsUsed} of ${u.totalYears} years, so ${formatMoney(returned,loan.country||S.country)} of unused university fees went back to the lender. ${formatMoney(consumed,loan.country||S.country)} stays owed for the years you started, and payments now begin.`,'money');
 return returned;
}
export function settlePostgradLoanOnWithdrawal(S,p){
 if(!p||!(p.funding==='loan'||p.paidBy==='a student loan'))return 0;
 const loan=(S.money.loans||[]).find(l=>l.narrativeKind==='student'&&l.deferredPostgradFor===postgradKey(p));
 if(!loan)return 0;
 const totalYears=Math.max(1,Math.ceil((Number(p.totalMonths)||12)/12));
 const yearsUsed=Math.min(totalYears,Math.max(1,Math.ceil((Number(p.elapsedMonths)||0)/12)));
 const annual=Number(p.annualDest)||Math.round((Number(p.feePaid)||0)/totalYears);
 const consumed=Math.round(convertCurrency(annual*yearsUsed,p.country||S.country,loan.country||S.country,S.year));
 loan.deferredPostgrad=false;loan.deferredEducation=false;delete loan.deferredPostgradFor;
 if(!(loan.balance>consumed))return 0;
 const returned=loan.balance-consumed;
 loan.balance=consumed;loan.amount=Math.min(loan.amount||consumed,consumed);
 refreshStudentLoanPayment(S,loan);
 recordJournal(S,`You left ${p.label} after starting ${yearsUsed} of ${totalYears} years, so ${formatMoney(returned,loan.country||S.country)} of unused fees went back to the lender. ${formatMoney(consumed,loan.country||S.country)} stays owed for the years you started, and payments now begin.`,'money');
 return returned;
}
export function buildScholarshipEndedScene(S){
const u=S.education?.university;if(!u||u.fundingSource!=='scholarship_ended')return null;const el=Number(u.elapsedMonths)||0;
 const annual=Math.round(convertCurrency(u.annualTuition,universityCountry(S,u)||S.country,S.country,S.year));const yearsLeft=Math.max(1,(u.totalYears||Math.ceil(el/12)+1)-Math.floor(el/12));
 const canFamily=S.player.age<30&&familyCoversUniversity(S,annual,universityCountry(S,u));
 const canLoan=studentLoanOpen(S)&&!(S.money.loans||[]).some(l=>l.narrativeKind==='student')&&S.player.age>=18;
 const choices=[];
 if(canFamily)choices.push({label:`Ask ${parentsWording(S)} to pay the next year (${formatMoney(annual,S.country)})`,effect:(st)=>{const x=st.education.university;if(x&&chargeFamilyEducation(st,annual)){x.fundingSource='family';x.familyMonthsRemaining=12;x.familyPaidTotal=(x.familyPaidTotal||0)+annual;recordEducationFeeCharge(st,{amount:annual,payer:'family',institution:x.name,period:`university year ${st.year}`});}else if(x){x.fundingSource='self';recordJournal(st,'Your parents could not cover it after all. You pay university fees monthly yourself.','money');}}});
 if(canLoan)choices.push({label:`Student loan for the remaining ${yearsLeft} year${yearsLeft===1?'':'s'}: ${formatMoney(annual*yearsLeft,S.country)}. ${studentLoanTermsWords(S)}`,effect:(st)=>{const x=st.education.university;if(!x)return;const q=narrativeLoanQuote(st,'student',annual*yearsLeft);if(!q)return;st.money.loans.push({...q,id:nextId(st,'narrloan'),label:q.label,country:st.country,narrativeKind:'student',missedMonths:0,deferredFor:enrolmentKey(x),loanStartElapsed:Number(x.elapsedMonths)||0});x.fundingSource='loan';recordJournal(st,`You took a student loan to cover the rest of your degree. ${studentLoanTermsWords(st)} Payments and interest wait while you are enrolled in this degree, then start after you leave it.`,'money');}});
 choices.push({label:`Pay university fees myself, ${formatMoney(Math.round(annual/12),S.country)} a month`,effect:(st)=>{const x=st.education.university;if(x)x.fundingSource='self';}});
return({key:`scholarship_lost_${u.name}_${el}`,category:'school',title:'Your scholarship has ended',text:`Your results stayed under the ${SCHOLARSHIP_RENEWAL_MIN_SKILL}% standing for two years running, so the award at ${u.name} ends. (Renewal on results is simplified, not any real scheme's policy.) University fees are ${formatMoney(annual,S.country)} a year. How will you pay for the rest of the degree?`,choices});
}
export function restoreScholarshipEndedScene(S,saved){return saved&&/^scholarship_lost_/.test(saved.key||'')?buildScholarshipEndedScene(S):null;}
/* A scholarship is renewed on results at each academic-year boundary: academic skill must stay at or above the standing. One miss is probation (funding kept, warned). A second miss in a row ends the award and tuition is paid by the student monthly. */
export function reviewScholarshipRenewal(S){
 const u=S.education.university;if(!u||u.fundingSource!=='scholarship'||!(u.scholarshipPct>0))return;
 const el=Number(u.elapsedMonths)||0;if(el<=0||el%12!==0||u.renewalReviewedAt===el)return;u.renewalReviewedAt=el;
 const skill=Math.round(S.education.academicSkill||0);
 if(skill>=SCHOLARSHIP_RENEWAL_MIN_SKILL){u.probation=false;recordJournal(S,`Your scholarship at ${u.name} was renewed: your results (${skill}%) met the ${SCHOLARSHIP_RENEWAL_MIN_SKILL}% standing.`,'career');return;}
 if(!u.probation){u.probation=true;recordJournal(S,`Scholarship trial period at work at ${u.name}: your results (${skill}%) are under the ${SCHOLARSHIP_RENEWAL_MIN_SKILL}% standing. Funding continues for now. Another weak year ends it.`,'career');return;}
 u.fundingSource='scholarship_ended';u.scholarshipPct=0;u.scholarshipLost=true;u.probation=false;
 recordJournal(S,`Your scholarship at ${u.name} ended: results were under the ${SCHOLARSHIP_RENEWAL_MIN_SKILL}% standing two years running (${skill}% now). This is a renewal rule. Choose how to pay the rest of the degree.`,'money');
 const sc=buildScholarshipEndedScene(S);if(sc)queueScene(S,sc,true);
}
export function settleFamilyUniversityMonth(S){
 reviewScholarshipRenewal(S);
 const u=S.education.university;if(!u)return;if(u.prepaidMonths>0){u.prepaidMonths--;u._tuitionPrepaidThisMonth=true;if(u.fundingSource==='family')u.familyMonthsRemaining=Math.max(0,(u.familyMonthsRemaining||0)-1);return;}u._tuitionPrepaidThisMonth=false;if(u.fundingSource!=='family')return;
 if(!(u.familyMonthsRemaining>0)){
  // No retroactive free family funding in legacy saves; renew against real funds.
  const renewal=Math.round(convertCurrency(u.annualTuition,universityCountry(S,u)||S.country,S.country,S.year));
  if(chargeFamilyEducation(S,renewal)){u.familyMonthsRemaining=12;u.familyPaidTotal=(u.familyPaidTotal||0)+renewal;recordEducationFeeCharge(S,{amount:renewal,payer:'family',institution:u.name,period:`university year ${S.year}`});}
  else{u.fundingSource='self';u.scholarshipPct=0;recordJournal(S,`${parentsWording(S).replace(/^your/,'Your')} cannot renew university fees at ${u.name}. You now pay monthly university fees yourself.`,'money');return;}
 }
 u.familyMonthsRemaining--;
}
export function monthlyUniversityTuition(S){
 const u=S.education.university;if(!u||u._tuitionPrepaidThisMonth||u.prepaidMonths>0)return 0;
 if(u.fundingSource==='family'||u.fundingSource==='loan'||u.fundingSource==='scholarship_ended')return 0;
 const c=universityCountry(S,u);if(!c)return 0;
 return Math.round(convertCurrency(u.annualTuition,c,S.country,S.year)*(1-(u.scholarshipPct||0))/12);
}


/* Weak24-C: the education fund is restricted money for ONE named
   child. Before this slice additions landed in the fund and the adult
   course drew on it, but a paid school year (age 6-17) charged the
   player's cash whole and never touched the fund (measured: a 1,675
   school year with 100,000 in the fund paid 1,675 cash, fund still
   100,000), and the addition journal still said future withdrawals
   were not covered. Now the school quote names the fund/cash split
   and enrolment charges exactly that split, fund first. Modelled tax:
   contributions are after-tax with no deduction; a qualified
   withdrawal for that child's schooling or course is tax-free; a
   non-qualified withdrawal is taxed at a modelled 20% plus a 10%
   penalty on the earnings part only (balance above contributions,
   pro-rata). A legacy fund with no contributions record is treated
   as all contributions, so no earnings or tax are invented. */
export const EDUCATION_FUND_QUALIFIED_PURPOSES=['school','course'];
function ensureEducationFund(S,ch){
 if(!ch.educationFund||typeof ch.educationFund!=='object')ch.educationFund={balance:0,country:S.country,contributions:0};
 const f=ch.educationFund;
 f.balance=Math.max(0,Number(f.balance)||0);f.country=f.country||S.country;
 if(f.contributions==null)f.contributions=f.balance;
 f.contributions=Math.max(0,Math.min(f.balance,Number(f.contributions)||0));
 return f;
}
export function educationFundBalanceLocal(S,ch){
 if(!ch?.educationFund||typeof ch.educationFund!=='object')return 0;
 return Math.max(0,Math.round(convertCurrency(Math.max(0,Number(ch.educationFund.balance)||0),ch.educationFund.country||S.country,S.country,S.year)));
}
/* Credit an addition already paid for by the caller (the support
   action charges cash, then credits here so basis is tracked). */
export function creditEducationFund(S,ch,amountLocal){
 const f=ensureEducationFund(S,ch);
 const credited=convertCurrency(Math.max(0,Number(amountLocal)||0),S.country,f.country,S.year);
 f.balance+=credited;f.contributions+=credited;
 return f;
}
export function addToEducationFund(S,childId,amount){
 const ch=S.people?.[childId];
 if(!ch?.alive||!S.relations.childIds.includes(childId))return{ok:false,msg:'That education fund belongs to a named child of yours; nobody else can be paid into it.'};
 const amt=Math.round(Number(amount)||0);
 if(!(amt>0))return{ok:false,msg:'Add a positive amount to the education fund.'};
 if(S.money.cash<amt)return{ok:false,msg:`Not enough cash: adding ${formatMoney(amt,S.country)} to ${ch.firstName}'s education fund needs that much in hand.`};
 walletMove(S,-amt,`Education savings for ${ch.firstName}`,'family');
 creditEducationFund(S,ch,amt);
 recordJournal(S,`Added ${formatMoney(amt,S.country)} to ${ch.firstName}'s education fund (modelled): restricted to ${ch.firstName}'s schooling and course fees, tax-free when spent on them, and taxed with a penalty on the earnings part if taken out for anything else. It is not your spendable cash and cannot pay a sibling's fees.`,'family');
 return{ok:true,msg:`${formatMoney(amt,S.country)} added to ${ch.firstName}'s education fund. It can pay ${ch.firstName}'s schooling and course fees tax-free (modelled); other uses are taxed on the earnings part.`};
}
/* The quote is the charge: qualified purposes split fund-first with
   no tax; anything else prices the modelled tax and penalty. */
export function educationFundQuote(S,childId,amount,purpose='school'){
 const ch=S.people?.[childId];
 const amt=Math.max(0,Math.round(Number(amount)||0));
 const qualified=EDUCATION_FUND_QUALIFIED_PURPOSES.includes(purpose);
 const balanceLocal=ch?educationFundBalanceLocal(S,ch):0;
 const fromFund=Math.min(amt,balanceLocal);
 const f=ch?.educationFund&&typeof ch.educationFund==='object'?ch.educationFund:null;
 const earningsLocal=f&&f.balance>0?Math.max(0,balanceLocal-Math.round(convertCurrency(Math.min(f.balance,Number(f.contributions??f.balance)||0),f.country||S.country,S.country,S.year))):0;
 const earningsPart=qualified||balanceLocal<=0?0:Math.round(fromFund*earningsLocal/balanceLocal);
 const tax=Math.round(earningsPart*0.20),penalty=Math.round(earningsPart*0.10);
 return{childId,purpose,qualified,amount:amt,balanceLocal,fromFund,cashDue:amt-fromFund,
  earningsPart,tax,penalty,netLanded:fromFund-tax-penalty,basis:'modelled',
  words:qualified
   ?`${ch?ch.firstName:'The child'}'s education fund pays ${formatMoney(fromFund,S.country)} of this and cash pays ${formatMoney(amt-fromFund,S.country)} (modelled, tax-free for schooling). The fund is restricted to ${ch?ch.firstName:'that child'} and cannot pay anyone else's fees.`
   :`Taking ${formatMoney(fromFund,S.country)} out of ${ch?ch.firstName:'the child'}'s education fund for ${purpose} is not schooling: modelled tax of ${formatMoney(tax,S.country)} and a penalty of ${formatMoney(penalty,S.country)} come off the earnings part, so ${formatMoney(fromFund-tax-penalty,S.country)} lands.`};
}
/* Debit the fund by a player-money amount, basis pro-rata. Returns
   the player-money amount actually taken. */
export function debitEducationFund(S,ch,amountLocal,purpose='school'){
 const f=ensureEducationFund(S,ch);
 const want=Math.max(0,Math.round(Number(amountLocal)||0));
 const take=Math.min(want,educationFundBalanceLocal(S,ch));
 if(take<=0)return 0;
 const share=f.balance>0?Math.min(1,convertCurrency(take,S.country,f.country,S.year)/f.balance):0;
 f.contributions=Math.max(0,Math.round(f.contributions*(1-share)));
 f.balance=Math.max(0,Math.round(f.balance-convertCurrency(take,S.country,f.country,S.year)));
 if(EDUCATION_FUND_QUALIFIED_PURPOSES.includes(purpose))f.qualifiedSpent=(Number(f.qualifiedSpent)||0)+take;
 return take;
}
export function withdrawEducationFundNonQualified(S,childId,amount,purpose='non-education spending'){
 const ch=S.people?.[childId];
 if(!ch?.alive||!S.relations.childIds.includes(childId))return{ok:false,msg:'That education fund belongs to a named child of yours.'};
 const q=educationFundQuote(S,childId,amount,purpose);
 if(q.amount<=0)return{ok:false,msg:'Withdraw a positive amount.'};
 if(q.fromFund<q.amount)return{ok:false,msg:`${ch.firstName}'s education fund holds ${formatMoney(q.balanceLocal,S.country)}; it cannot pay out ${formatMoney(q.amount,S.country)}.`};
 debitEducationFund(S,ch,q.fromFund,purpose);
 const f=ensureEducationFund(S,ch);
 f.nonQualifiedWithdrawn=(Number(f.nonQualifiedWithdrawn)||0)+q.fromFund;
 f.taxPaid=(Number(f.taxPaid)||0)+q.tax+q.penalty;
 walletMove(S,q.netLanded,`Non-qualified withdrawal from ${ch.firstName}'s education fund, after modelled tax and penalty`,'family');
 recordJournal(S,`You took ${formatMoney(q.fromFund,S.country)} out of ${ch.firstName}'s education fund for ${purpose}, which is not schooling: modelled tax ${formatMoney(q.tax,S.country)} and penalty ${formatMoney(q.penalty,S.country)} on the earnings part, so ${formatMoney(q.netLanded,S.country)} landed in cash. The fund was restricted to ${ch.firstName}'s education.`,'family');
 return{ok:true,quote:q,msg:`${formatMoney(q.netLanded,S.country)} landed after ${formatMoney(q.tax+q.penalty,S.country)} modelled tax and penalty on the earnings part.`};
}

/* Opt-in fictional four-year local course. Not every adult child attends.
   Fund is restricted education money, not a gift back to the parent. */
/* Weak4 balance probes: a child's school year and local course are
   LOCAL services. They were priced by converting a flat USD figure
   at market FX, so an Egyptian national school cost 118,152 EGP a
   year (1.9 years of the living basket) and the local course
   295,380 (4.8 basket-years) while the same tiers in the USA sat at
   0.2 and 0.5 — dead options in exactly the countries where the
   basket is PPP-priced and the currency is not. The anchor is now
   the country's own monthly basket (food+utilities+transport+
   phone, 2026): the USA figures are unchanged by construction
   (1155 basket units = the old $2,400/$9,000/$6,000), every other
   country prices the same service off its own basket, era-scaled. */
function localServiceAnnual(country,year,usdAnchor){
 const b=getCountry(country).monthlyBasket2026;
 const basketSum=b.foodAdult+b.utilities+b.transport+b.phoneInternet;
 return Math.round(eraLocalCost(basketSum*usdAnchor/1155,country,year));
}
export const CHILD_DEGREES=['BSc Computer Science','BEng Civil Engineering','MBBS Medicine',
 'BCom Accounting','BA Law','BSc Pharmacy','BEd Education','BA Business Administration',
 'BSc Nursing','BA Architecture'];
/* Weak16-A: a child could enrol for a computer-science degree in 1965.
   Modelled availability, like the clinic era table. */
const CHILD_DEGREE_FROM_YEAR={'BSc Computer Science':1970};
export function childDegreeAvailable(S,degree){
 const from=CHILD_DEGREE_FROM_YEAR[degree];
 return !from||S.year>=from;
}
/* The degree is chosen, never rolled: the quote names the chosen degree
   (the child's recorded choice, or the one picked on the screen), and
   enrolment records exactly that degree through to graduation. */
export function childCourseQuote(S,childId,degreeChoice=null){
 const ch=S.people[childId];if(!ch?.alive||!S.relations.childIds.includes(childId)||ch.age<18||ch.age>30)return null;
 const country=ch.residenceCountry||S.country;
 const annual=localServiceAnnual(country,S.year,6000);
 const unis=getUniversitiesFor(country,S.year);
 const uni=unis.length?unis[Math.abs((S.seed||0)+childId.length)%unis.length]:null;
 const wanted=degreeChoice||ch.chosenDegree||ch.education?.intendedDegree||null;
 if(wanted&&!CHILD_DEGREES.includes(wanted))return null;
 if(wanted&&!childDegreeAvailable(S,wanted))return null;
 const degree=wanted||CHILD_DEGREES.find(d=>childDegreeAvailable(S,d))||CHILD_DEGREES[0];
 return{annual:Math.round(annual),monthly:Math.round(annual/12),country,
  degree,university:uni?uni.name:null};
}
export function enrollChildCourse(S,childId,degreeChoice=null){
 const ch=S.people[childId];
 if(degreeChoice&&!CHILD_DEGREES.includes(degreeChoice))return{ok:false,msg:'Choose a degree from the list; no degree is picked at random.'};
 if(degreeChoice&&!childDegreeAvailable(S,degreeChoice))return{ok:false,msg:degreeChoice+' is not a degree on offer in '+S.year+' (modelled from '+CHILD_DEGREE_FROM_YEAR[degreeChoice]+').'};
 const q=childCourseQuote(S,childId,degreeChoice);if(!q)return{ok:false,msg:'This course is available for your living children aged 18 to 30.'};
 if(ch.parentFundedCourse)return{ok:false,msg:'A course is already active or completed.'};
 const fund=convertCurrency(ch.educationFund?.balance||0,ch.educationFund?.country||q.country,S.country,S.year);
 const bill=convertCurrency(q.monthly,q.country,S.country,S.year);
 if(fund+Math.max(0,S.money.cash)<bill)return{ok:false,msg:'The education fund and cash cannot cover the first month.'};
 ch.chosenDegree=q.degree;
 ch.parentFundedCourse={monthsRemaining:48,monthlyTuition:q.monthly,country:q.country,paid:0,paused:false,degree:q.degree,chosenDegree:q.degree,university:q.university};
 recordJournal(S,`${ch.firstName} enrolled for ${q.degree}${q.university?' at '+q.university:''}, the degree chosen for the course.`,'family');
 return{ok:true,msg:`Enrolled for ${q.degree}${q.university?' at '+q.university:''}. The education fund pays first, then your cash; unpaid fees pause study.`};
}
export function settleChildCourses(S){
 let cashCost=0;
 for(const id of S.relations.childIds||[]){const ch=S.people[id],c=ch?.parentFundedCourse;if(!ch?.alive||!c||c.monthsRemaining<=0)continue;
 const due=convertCurrency(c.monthlyTuition,c.country,S.country,S.year);const fund=ch.educationFund;const fundCountry=fund?.country||S.country;const available=convertCurrency(fund?.balance||0,fundCountry,S.country,S.year);const fromFund=Math.min(due,available);const fromCash=due-fromFund;
 if(Math.max(0,S.money.cash-cashCost)<fromCash){c.paused=true;continue;}
 if(fromFund>0)debitEducationFund(S,ch,fromFund,'course');cashCost+=fromCash;c.paused=false;c.monthsRemaining--;c.paid+=c.monthlyTuition;
 if(c.monthsRemaining===0){c.completed=true;ch.education??={};ch.education.degree=c.degree||'BSc General Studies';ch.education.university=c.university||null;recordJournal(S,`${ch.firstName} finished ${ch.education.degree}${c.university?' at '+c.university:''}.`,'family');}
 }
 return Math.round(cashCost);
}

/* WHAT THE TIER BUYS (weak-area slice C, catalogue). Before this, a paid
   year at either tier did the same thing: it avoided the free-local slip
   (-3 exam standing, -1 smarts a year) and nothing more, so the
   international year at 3.75x the standard price bought literally
   nothing extra and the cheap option was always right. Now the tiers
   differ in the open, once per school year, capped at 100: standard
   steadies exam standing, international adds smarts on top (English-
   medium teaching, smaller classes - modelled, my tuning, no source).
   The quote carries the same line the tick applies, so the button and
   the outcome cannot drift apart. */
export const CHILD_SCHOOL_TIER_EFFECT={
 standard:{examStanding:2,smarts:0,line:'Exam standing +2 over the year.'},
 international:{examStanding:4,smarts:1,line:'Exam standing +4 and smarts +1 over the year.'},
};

export function childSchoolQuote(S,childId,tier='standard'){
 const ch=S.people[childId];if(!ch?.alive||!S.relations.childIds.includes(childId)||ch.age<6||ch.age>=18||!['standard','international'].includes(tier))return null;
 const country=ch.residenceCountry||S.country,annual=localServiceAnnual(country,S.year,tier==='international'?9000:2400);
 /* The year runs from the intake, not from the month the place is arranged: a place secured in
    July covers the September-to-August year that follows it. */
 /* DECIDED, NOT MISSED (Muse's ruling, relayed 12 Dec 2026): the school year is September to August because that is
    the school year, so this date is the intake boundary and not the last day of term. inQualifyingEducation reads
    this field, which means child support runs through the summer between terms and a UK child at the age limit can
    stay eligible up to two months longer. That was measured and ruled intended; do not shorten this date to end
    support earlier, and do not change the support rule to match a shorter date. */
 const intake=nextIntake(S),start=intake.year*12+SCHOOL_INTAKE_MONTH;
 /* Weak16-A: the paid standard year called itself the state/public/
    national school while naming a fee-charging school (Harrow, Dalton)
    and charging for it; the free state place is the default in
    tickChildSchooling. This tier is a paid local school, and says so. */
 const systemLabel=tier==='international'?'International school':'Paid local school';
 const stageInfo=childSchoolStage(ch.age);
 const schools=getSchoolsFor(country,S.year).filter(x=>(tier==='international'
   ?/international/i.test(x.name+x.tier):x.tier!=='international')
   &&stageSchoolFits(x.name,stageInfo.stage)&&schoolGenderFits(x.name,ch.gender))
   .slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))||String(a.id).localeCompare(String(b.id)));
 const citySchools=schools.filter(x=>String(x.city||'').toLowerCase()===String(ch.city||S.city||'').toLowerCase());
 const school=(citySchools.length?citySchools:schools)[0]||null;
 const examLabel=ch.age>=16?({egy:'Thanaweya Amma',gbr:'A-levels',usa:'High-school diploma',
   deu:'Abitur',fra:'Baccalauréat'}[country]||'Final school exams')
  :ch.age>=14?({egy:'Preparatory certificate',gbr:(S.year>=1988?'GCSEs':'O-levels')}[country]||'School exams'):'School exams';
 const cost=Math.round(convertCurrency(annual,country,S.country,S.year));
 const fundQ=educationFundQuote(S,childId,cost,'school');
 return{childId,tier,country,annual,cost,from:start,until:start+12,intakeMonth:intake.monthName,intakeYear:intake.year,
  systemLabel,schoolName:school?school.name:null,examLabel,stage:stageInfo.stage,stageLabel:stageInfo.label,
  fundBalance:fundQ.balanceLocal,fromFund:fundQ.fromFund,cashDue:fundQ.cashDue,fundWords:fundQ.words,
  effectLine:CHILD_SCHOOL_TIER_EFFECT[tier].line};
}
/* THE WAITING LIST (Muse's agenda item 5, second half, relayed 12 Dec 2026). A school place is arranged for the
   intake, and a parent who decides in January should be able to say so and be told when the place comes up, rather
   than being refused with a date and nothing to hold on to. Joining the list costs nothing and moves no figure: it
   records the intake the child is waiting for, and the place is offered when that intake opens. No rank, no invented
   position in a queue - the record does not hold one, so nothing here pretends to. */
export function schoolWaitingListFor(S,ch){
 const w=ch&&ch.schoolWaitingList;if(!w||typeof w!=='object'||!Number.isFinite(Number(w.intakeYear)))return null; /* Weak33-E: a string or bare waiting record rendered its missing intake as undefined; it loads as no place waiting. */
 const now=(Number(S.year)||0)*12+(Number(S.month)||1),at=(Number(w.intakeYear)||0)*12+SCHOOL_INTAKE_MONTH;
 /* Months count down as time passes. A waiting place belongs to one
    intake: once that month has passed it no longer prints as a live
    waiting list, and after the intake term (or past school age) it is
    expired, so expireSchoolWaitingLists removes and journals it. */
 const expired=now>at+3||(ch.age!=null&&ch.age>19);
 if(expired)return{...w,offered:false,expired:true,monthsUntil:0};
 if(now>at||!ch.alive||ch.age>=18||(ch.schoolEnrollment&&ch.schoolEnrollment.until>now))return null;
 return{...w,offered:at<=now,expired:false,monthsUntil:Math.max(0,at-now)};
}
export function expireSchoolWaitingLists(S){
 for(const id of S.relations?.childIds||[]){const ch=S.people?.[id];if(!ch?.schoolWaitingList)continue;
  const w=schoolWaitingListFor(S,ch);
  if(w?.expired){delete ch.schoolWaitingList;
   recordJournal(S,ch.firstName+"'s waiting-list place for the "+(w.intakeMonth||'September')+' '+w.intakeYear+' intake expired after the intake term passed without enrolment.','family');}}
}
export function joinSchoolWaitingList(S,childId,tier='standard'){
 const q=childSchoolQuote(S,childId,tier);
 if(!q)return{ok:false,msg:'School places cover living children aged 6 to 17.'};
 const ch=S.people[childId];
 if(schoolPlaceOpensNow(S))return{ok:false,msg:'Places are open for this intake, so take the place now rather than joining the list.'};
 if(ch.schoolEnrollment&&ch.schoolEnrollment.until>S.year*12+S.month)return{ok:false,msg:'This child already has a paid school year running.'};
 const w=schoolWaitingListFor(S,ch);
 if(w&&!w.offered&&w.intakeYear===q.intakeYear)return{ok:false,msg:'Already on the waiting list for the '+q.intakeMonth+' '+q.intakeYear+' intake.'};
 ch.schoolWaitingList={tier,joinedYear:S.year,joinedMonth:S.month,intakeYear:q.intakeYear,intakeMonth:q.intakeMonth};
 recordJournal(S,ch.firstName+' is on the waiting list for the '+q.intakeMonth+' '+q.intakeYear+' school intake. A place is offered at the intake, not before.','family');
 return{ok:true,msg:'On the waiting list for the '+q.intakeMonth+' '+q.intakeYear+' intake. The place is offered in '+q.intakeMonth+' and paid then.'};
}
export function leaveSchoolWaitingList(S,childId){
 const ch=S.people[childId];
 if(!ch||!ch.schoolWaitingList)return{ok:false,msg:'Nobody is on a waiting list for this child.'};
 delete ch.schoolWaitingList;
 return{ok:true,msg:'Off the waiting list. Nothing was charged for it.'};
}

export function enrollChildSchoolYear(S,childId,tier='standard'){
 const q=childSchoolQuote(S,childId,tier);if(!q)return{ok:false,msg:'School years cover living children aged6-17.'};const ch=S.people[childId];
 /* THE INTAKE GATE (Muse's agenda item 5): a school place is arranged for the intake, in the
    intake month and the two months before it, and nowhere else in the year. A player who tries
    mid-term is told the date to come back rather than refused without a reason. */
 if(!schoolPlaceOpensNow(S)){const n=nextIntake(S);return{ok:false,msg:'School places are arranged for the '+n.monthName+' intake, and the next one is '+n.monthsUntil+' months away. A child joins at the intake, not mid-term.'};}
 /* Upgrading a paid local year to international for the same intake
    pays the difference, once, and gains the difference in effect. A
    downgrade refunds nothing and is refused in words. */
 const existing=ch.schoolEnrollment;
 if(existing?.until>q.from&&existing.from===q.from&&existing.tier!==tier){
  if(!(existing.tier==='standard'&&tier==='international'))
   return{ok:false,msg:'This school year is already paid at the higher tier; moving down refunds nothing, so it stays as paid.'};
  const alreadyPaid=Math.round(convertCurrency(existing.paidLocal||0,existing.paymentCountry||S.country,S.country,S.year));
  const difference=q.cost-alreadyPaid;
  if(difference<=0)return{ok:false,msg:'This school year is already paid; no extra charge.'};
  const upQ=educationFundQuote(S,childId,difference,'school');
  if(S.money.cash<upQ.cashDue)return{ok:false,msg:'Upgrading to the international year costs the difference, '+formatMoney(difference,S.country)+' (modelled): '+formatMoney(upQ.fromFund,S.country)+' from '+ch.firstName+'\'s education fund and '+formatMoney(upQ.cashDue,S.country)+' cash. Not enough cash.'};
  if(upQ.fromFund>0)debitEducationFund(S,ch,upQ.fromFund,'school');
  if(upQ.cashDue>0)walletMove(S,-upQ.cashDue,'International school upgrade for '+ch.firstName,'education');
  const effectAlreadyApplied=ch.schoolEffectFor===existing.from;
  ch.schoolEnrollment={...q,paidLocal:q.cost,paymentCountry:S.country,status:'prepaid',label:q.systemLabel};
  ch.schoolHistory??=[];ch.schoolHistory.push({...ch.schoolEnrollment,upgradeDifference:difference});
  delete ch.schoolWaitingList;
  if(effectAlreadyApplied){
   const extra=CHILD_SCHOOL_TIER_EFFECT.international.examStanding-CHILD_SCHOOL_TIER_EFFECT.standard.examStanding;
   ch.schoolExamStanding=Math.min(100,(ch.schoolExamStanding??70)+extra);
   if(ch.vitals)ch.vitals.smarts=Math.min(100,(ch.vitals.smarts||50)+CHILD_SCHOOL_TIER_EFFECT.international.smarts);
  }
  recordJournal(S,'Upgraded '+ch.firstName+' to the international school year from '+q.intakeMonth+' '+q.intakeYear+', paying the '+formatMoney(difference,S.country)+' difference (modelled): '+formatMoney(upQ.fromFund,S.country)+' from '+ch.firstName+'\'s education fund, tax-free for schooling, and '+formatMoney(upQ.cashDue,S.country)+' cash.','family');
  return{ok:true,msg:'Upgraded to the international year for the '+formatMoney(difference,S.country)+' difference (modelled): '+formatMoney(upQ.fromFund,S.country)+' from the education fund, '+formatMoney(upQ.cashDue,S.country)+' cash.'};
 }
 if(ch.schoolEnrollment?.until>q.from)return{ok:false,msg:'This school year is already paid; no extra charge.'};
 if(S.money.cash<q.cashDue)return{ok:false,msg:'The school year costs '+formatMoney(q.cost,S.country)+' (modelled): '+formatMoney(q.fromFund,S.country)+' from '+ch.firstName+'\'s education fund and '+formatMoney(q.cashDue,S.country)+' cash. Not enough cash for the cash part.'};
 if(q.fromFund>0)debitEducationFund(S,ch,q.fromFund,'school');
 if(q.cashDue>0)walletMove(S,-q.cashDue,'Prepaid '+tier+' school year for '+ch.firstName,'education');
 ch.schoolEnrollment={...q,paidLocal:q.cost,paymentCountry:S.country,status:'prepaid',label:q.systemLabel};
 ch.schoolHistory??=[];ch.schoolHistory.push({...ch.schoolEnrollment});
 delete ch.schoolWaitingList;
 recordJournal(S,'Paid a school year for '+ch.firstName+' at '+(q.schoolName||q.systemLabel)+' ('+q.systemLabel+'), from '+q.intakeMonth+' '+q.intakeYear+': '+formatMoney(q.fromFund,S.country)+' from '+ch.firstName+'\'s education fund, tax-free for schooling (modelled), and '+formatMoney(q.cashDue,S.country)+' cash. Exams ahead: '+q.examLabel+'.','family');
 return{ok:true,msg:'School year paid ahead: '+formatMoney(q.fromFund,S.country)+' from '+ch.firstName+'\'s education fund and '+formatMoney(q.cashDue,S.country)+' cash (modelled).'};
}

/* A child whose paid place is not renewed does not vanish from school
   and does not keep the paid place free: they move to the free local
   school, named, and their exam standing takes the hit once a year. */
export function tickChildSchooling(S){
 expireSchoolWaitingLists(S);
 const now=S.year*12+(S.month||1);
 for(const id of S.relations?.childIds||[]){const ch=S.people?.[id];
  if(!ch?.alive||ch.age<6||ch.age>=18)continue;
  /* Weak33-A: a homeschooled or boarding child is not slipped to
     the free local school; youthPathways owns that record. */
  if(S.youthPathways?.homeschool?.[id]||S.youthPathways?.boarding?.[id])continue;
  const paid=ch.schoolEnrollment&&ch.schoolEnrollment.until>now;
  if(paid){const st=childSchoolStage(ch.age);ch.schooling={status:'paid',schoolName:ch.schoolEnrollment.schoolName||null,
    systemLabel:ch.schoolEnrollment.systemLabel||null,examLabel:ch.schoolEnrollment.examLabel||null,
    stage:ch.schoolEnrollment.stage||st?.stage||null,stageLabel:ch.schoolEnrollment.stageLabel||st?.label||null};
   /* The tier effect lands once per PAID school year, keyed to the
      enrollment's own start. Weak16-A: it was keyed to the calendar
      year, so a September-to-August year paid once and gained twice -
      once in the autumn, again in January. A legacy record with only
      the calendar year is read as already applied for this enrollment. */
   const intakeYear=Math.floor((ch.schoolEnrollment.from-1)/12);
   if(ch.schoolEffectFor==null&&ch.schoolEffectYear>=intakeYear&&ch.schoolEffectYear<=intakeYear+1)ch.schoolEffectFor=ch.schoolEnrollment.from;
   if(ch.schoolEffectFor!==ch.schoolEnrollment.from&&now>=ch.schoolEnrollment.from){ch.schoolEffectFor=ch.schoolEnrollment.from;ch.schoolEffectYear=S.year;
    const eff=CHILD_SCHOOL_TIER_EFFECT[ch.schoolEnrollment.tier]||CHILD_SCHOOL_TIER_EFFECT.standard;
    ch.schoolExamStanding=Math.min(100,(ch.schoolExamStanding??70)+eff.examStanding);
    if(eff.smarts&&ch.vitals)ch.vitals.smarts=Math.min(100,(ch.vitals.smarts||50)+eff.smarts);}
   continue;}
  /* The free-local slip is once per school year (September to August),
     not once per calendar year: January used to slip a child a second
     time inside the same school year. */
  const schoolYearStart=(S.month||1)>=SCHOOL_INTAKE_MONTH?S.year*12+SCHOOL_INTAKE_MONTH:(S.year-1)*12+SCHOOL_INTAKE_MONTH;
  const startYear=Math.floor((schoolYearStart-1)/12);
  if(ch.schooling?.checkedFor==null&&ch.schooling?.checkedYear>=startYear&&ch.schooling?.checkedYear<=startYear+1)ch.schooling.checkedFor=schoolYearStart;
  if(ch.schooling?.checkedFor===schoolYearStart)continue;
  const country=ch.residenceCountry||S.country;
  const st=childSchoolStage(ch.age);
  const fits=x=>stageSchoolFits(x.name,st.stage)&&schoolGenderFits(x.name,ch.gender);
  const schools=getSchoolsFor(country,S.year).filter(x=>(x.tier==='state'||x.tier==='public')&&fits(x))
    .slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))||String(a.id).localeCompare(String(b.id)));
  const school=schools[0]||getSchoolsFor(country,S.year).filter(fits)[0]||null;
  const lapsed=!!ch.schoolEnrollment;
  const prevStage=ch.schooling?.stage, prevStatus=ch.schooling?.status;
  const plainName=st.stage==='primary'?'the local primary school':st.stage==='middle'?'the local middle school':'the local secondary school';
  ch.schooling={status:'free_local',checkedYear:S.year,checkedFor:schoolYearStart,
    schoolName:school?school.name:plainName,systemLabel:'Free local school',
    stage:st.stage,stageLabel:st.label,
    examLabel:ch.age>=16?'Final school exams':'School exams'};
  ch.schoolExamStanding=Math.max(20,(ch.schoolExamStanding??70)-(lapsed?8:3));
  if(ch.vitals)ch.vitals.smarts=Math.max(0,(ch.vitals.smarts||50)-(lapsed?2:1));
  /* Weak18-on-main: the free-local slip re-checks every school year;
     a child already in free local school at the same stage did not
     start primary school again each September. */
  if(lapsed||prevStage!==st.stage||prevStatus!=='free_local')recordJournal(S,lapsed
    ?`${ch.firstName}'s paid school place was not renewed, so they moved to ${ch.schooling.schoolName} for ${st.label}. Their exam standing slipped.`
    :`${ch.firstName} started ${st.label} at ${ch.schooling.schoolName}.`,'family');
 }
}
