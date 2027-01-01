import{nextId,walletMove,recordJournal,moneyEvent}from'../core/schema.js';
import{formatMoney}from'../data/countries.js';
import{recordRepaidLoan}from'./deedRecords.js';
import{closeCollectionsDebt}from'./collectionsDebt.js';
import{studentLoanTerms,studentLoanTermsWords,overpayStudentLoan}from'./studentLoanRepayment.js';
/* Four-lives Slice A: a student loan is a product of a place and a
   year. UK student loans began in 1990 (maintenance; tuition loans
   2006), US federal loans in 1965; Egypt and the Gulf have no such
   product in this game, so none is offered there in any year. */
export function studentLoanOpen(S){
 const from={gbr:1990,usa:1965,can:1964,aus:1989,deu:1971,nld:1986,swe:1965}[S?.country];
 return !!from&&Number(S?.year)>=from;
}
/* Weak17-B: deferral belongs to the enrolment the loan funded, not to
   any later course. Serial degrees used to re-defer an old loan
   interest-free for decades. Legacy loans carry no stamp and keep the
   old any-enrolment rule (old-save safe). */
export function enrolmentKey(u){return u?`${u.id||u.name||''}|${u.majorId||''}|${u.enrolledMonth??''}`:null;}
export function postgradKey(p){return p?`${p.tier||''}|${p.uniId||''}|${p.majorId||''}|${p.startedMonth??''}`:null;}
/* Weak35-D: an evening/open degree loan defers only while that degree runs. */
export function adultLearningKey(a){return a?`${a.route||''}|${a.subjectId||''}|${a.startedMonth??''}`:null;}
export function studentLoanDeferred(S,loan){
 if(!loan?.deferredEducation)return false;
 if(loan.deferredPendingStudy&&!loan.deferredFor&&!loan.deferredPostgradFor)
  return (S?.legal?.pendingVisaApplications||[]).some(a=>a&&(a.key==='study_abroad'||a.kind==='study'));
 if(loan.deferredFor)return enrolmentKey(S?.education?.university)===loan.deferredFor;
 if(loan.deferredPostgradFor)return postgradKey(S?.postgrad?.active)===loan.deferredPostgradFor;
 if(loan.deferredAdultLearningFor)return adultLearningKey(S?.adultLearning?.active)===loan.deferredAdultLearningFor;
 return !!(S?.education?.university||(loan.deferredPostgrad&&S?.postgrad?.active));
}
export function studentLoanMonthlyPayment(balance){return balance>0?Math.ceil(balance*.005/(1-Math.pow(1.005,-60))):0;}
export function narrativeLoanQuote(S,kind,principal){if(kind==='student'&&!studentLoanOpen(S))return null;const amount=Math.round(principal);if(!Number.isSafeInteger(amount)||amount<=0)return null;if(kind==='payday')return{amount,balance:Math.round(amount*1.2),monthlyPayment:Math.round(amount*1.2),annualRate:0,remainingMonths:1,flatMarkup:true};if(kind==='student')return studentLoanTerms(S,amount);return null;}
export function bookNarrativeLoan(S,kind,amount){const q=narrativeLoanQuote(S,kind,amount);if(!q||S.player.age<18)return{ok:false};if(S.money.loans.some(l=>l.narrativeKind===kind))return{ok:false};if(kind==='student'&&!S.education.university)return{ok:false};const loan={...q,id:nextId(S,'narrloan'),label:kind==='payday'?'Corner loan shop, 20% one-time markup':q.label,country:S.country,narrativeKind:kind,missedMonths:0,...(kind==='student'?{deferredFor:enrolmentKey(S.education.university)}:{})};S.money.loans.push(loan);moneyEvent(S,q.amount,{line:m=>kind==='payday'?`You borrowed ${m} from the corner loan shop. You owe ${formatMoney(q.balance,S.country)} next month.`:q.repaymentKind==='fixed'?`You took ${m} as a student loan at ${Math.round(q.annualRate*1000)/10}% a year over ${q.remainingMonths} monthly payments. Payments start after you leave university.`:`You took ${m} as a student loan. ${studentLoanTermsWords(S)} Payments and interest wait while you are enrolled in this degree, then start after you leave it.`,label:'Loan money paid out: '+loan.label,category:'bank'});return{ok:true,loan};}
export function payNarrativeLoan(S,id,fraction=1){const l=S.money.loans.find(x=>x.id===id&&x.narrativeKind);if(!l)return{ok:false};if(l.narrativeKind==='student')return overpayStudentLoan(S,Math.min(l.balance,Math.ceil(l.balance*fraction)));const amount=Math.min(l.balance,Math.ceil(l.balance*fraction));if(!Number.isSafeInteger(amount)||amount<=0)return{ok:false};if(S.money.cash<amount){recordJournal(S,`You could not pay ${formatMoney(amount,l.country||S.country)} toward the ${l.label||'loan'}: you do not have that much cash. Nothing changed.`,'money');return{ok:false,reason:'cash'};}walletMove(S,-amount,'Narrative loan principal repayment','bank');l.balance-=amount;recordJournal(S,`You paid ${formatMoney(amount,l.country||S.country)} toward the ${l.label||'loan'}.${l.balance?` ${formatMoney(l.balance,l.country||S.country)} is still owed.`:' It is now paid off.'}`,'money');if(!l.balance){S.money.narrativeLoanHistory??=[];S.money.narrativeLoanHistory.push({...l,settled:true});if(l.inCollections)closeCollectionsDebt(S,l,{journal:false});else recordRepaidLoan(S,l);S.money.loans=S.money.loans.filter(x=>x!==l);}return{ok:true};}
