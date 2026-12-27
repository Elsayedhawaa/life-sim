import{convertCurrency}from '../data/economy.js';
import{tickEmployeeBenefits}from './businessBenefits.js';
import{hashSeed}from'../core/rng.js';
import{createPerson,recordJournal,recordJournalCapped,walletMove}from'../core/schema.js';
import{REQUEST_WINDOW_MONTHS}from './deadlineGuard.js';
import{personMind,rememberChoice}from'./personMind.js';
// Migrate employee identity without consuming the world's random stream or changing pay.
export function employeePerson(S,biz,emp){
 S.people||={};const id=emp.personId||`person_${emp.id}`;emp.personId=id;
 if(!S.people[id]){const parts=String(emp.name||'Employee').split(' ');const local={...S,rngState:hashSeed(`${S.seed}|${id}`)};
 S.people[id]=createPerson(local,{id,firstName:parts.shift(),familyName:parts.join(' ')||'Staff',gender:emp.gender,nationality:biz.country||S.country,age:25+hashSeed(id)%25,role:'employee',relationLabel:'Employee',jobTitle:emp.role,employer:biz.name});}
 const p=S.people[id];p.career||={};p.career.businessEmployeeId=biz.id;p.career.employer=biz.name;p.career.title=emp.role;p.career.monthlyIncomeNative=convertCurrency(emp.wageLocal,biz.figuresCurrency||biz.country||S.country,p.residenceCountry||S.country,S.year);p.career.employed=true;personMind(S,p);return p;
}
export function staffPreference(S,biz,emp){const m=personMind(S,employeePerson(S,biz,emp));return m.ambition>=70?'Career growth':m.family>=65?'Work-life balance':m.thrift>=60?'Stable pay':'Team trust';}
/* v674 - IS THIS PERSON STILL EMPLOYED HERE? BY ID, NOT BY OBJECT. The first cut asked biz.staff.includes(emp), which is true
   only while the caller passes the very object that sits in that array. One caller does not: companyBranches.settleSites hands
   tickEmployeeChoice a fresh record built as {...site.manager.employee, role:'manager', wageLocal:m.wage}, and a site manager is
   not an element of site.staff at all. Under the identity test that manager's "still waiting" line would have stopped writing
   with nothing on screen to say why - a silently missing line is still a fault. So: the manager record counts as on the roster,
   otherwise the person is looked up in the staff array by id or personId. A business with no staff array at all, or a record
   carrying neither id, cannot be judged and does not suppress the line. */
export function onThisRoster(biz,emp){
  if(!emp)return false;
  const id=emp.id||null, pid=emp.personId||null;
  if(!id&&!pid)return true;
  const same=s=>!!s&&((!!id&&s.id===id)||(!!pid&&s.personId===pid));
  const mgr=biz?.manager||null;
  if(mgr&&((!!pid&&mgr.personId===pid)||same(mgr.employee)))return true;
  if(Array.isArray(biz?.staff))return biz.staff.some(same);
  return true;
}
export function tickEmployeeChoice(S,biz,emp){
 const p=employeePerson(S,biz,emp),m=personMind(S,p),now=S.year*12+S.month;
 if(emp.peopleTick===now)return false;
 tickEmployeeBenefits(S,biz,emp);emp.peopleTick=now;
 const threshold=18+Math.floor(m.independence/10)-(emp.familyHire?Math.max(0,Math.round(((p.rel?.trust||50)-50)/10)):0);emp.unhappyMonths=emp.morale<threshold?(emp.unhappyMonths||0)+1:0;
 if(emp.unhappyMonths>=3){rememberChoice(S,p,'employment','resigned');p.career.employed=false;p.career.employer=null;p.career.monthlyIncomeNative=0;p.career.businessEmployeeId=null;/* v674 - A REQUEST DOES NOT OUTLIVE THE JOB. The pending ask stayed on the record after the person walked out, so a later tick could write "is still waiting" about someone who no longer works there. It is cleared here and the quit line says what was left unanswered. */emp.request=null;emp.askRecorded=0;emp.waitingLoggedYear=undefined;return true;}
 if(emp.request&&now>emp.request.expires){const lateWhat=emp.request.kind==='raise'?'pay review':emp.request.kind==='rest'?'time off':'training';emp.morale=Math.max(0,emp.morale-8);rememberChoice(S,p,emp.request.kind,'ignored');emp.request=null;/* v674 - AN ASK THAT RAN OUT IS SAID, SO THE LOG NEVER LEAVES "IS STILL WAITING" DANGLING FOREVER. The waiting line was written in the present tense and the request then expired with nothing recorded, so a year-old entry read as if the answer were still owed. */recordJournalCapped(S,`staff_request_lapsed_${biz.id}_${emp.id||emp.name}`,[`${emp.name} at ${biz.name} never got an answer about the ${lateWhat} they asked for.`],'career',2);} /* Weak18-D: nine-month window, advance stops before it once, journal capped per employee: an ignored ask no longer prints sixty closures over a life */
 if(!emp.request&&(!emp.lastRequest||now-emp.lastRequest>=12)&&emp.morale<65){const pref=staffPreference(S,biz,emp);const kind=pref==='Career growth'?'training':pref==='Work-life balance'?'rest':'raise';const what=kind==='raise'?'pay review':kind==='rest'?'time off':'training';emp.request={kind,created:now,expires:now+REQUEST_WINDOW_MONTHS.staff};emp.lastRequest=now;/* The ask repeats every six months while morale stays low, and an ignored request costs morale, so the loop feeds itself. One full record for the first ask; after that at most one line a year, because the request panel already shows the pending ask. */if(!emp.askRecorded){emp.askRecorded=now;recordJournal(S,`${emp.name} at ${biz.name} asked for ${kind==='raise'?'a pay review':kind==='rest'?'time off':'training'}.`,'career');}else if(emp.waitingLoggedYear===undefined&&onThisRoster(biz,emp)){emp.waitingLoggedYear=S.year;/* v674 - AND ONLY WHILE THEY ARE ON THIS BUSINESS'S ROSTER. p4d's gate says one line per unanswered ask; this half says the person has to still work here for it to be written at all. Both read on the same line, deliberately: an ask that outlived the job is closed by the quit line, never repeated. *//* P4c - ONE "still waiting" LINE PER UNANSWERED ASK. The gate was the calendar year, so an ask left unanswered through a December and a June printed the same sentence twice, six months apart, for the same question on the same employee, and called an ask that had already expired "still waiting". The flag is cleared when the ask is answered (answerEmployeeRequest), so the next ask starts its own record. */recordJournal(S,`${emp.name} at ${biz.name} is still waiting on the answer about the ${what}.`,'career');}}
 return false;
}
export function answerEmployeeRequest(S,biz,emp,accept){
 const req=emp?.request;if(!req)return{ok:false,msg:'No request pending.'};
 /* Answered or refused, the next ask is a new ask and gets a full record again. */
 emp.askRecorded=0;emp.waitingLoggedYear=undefined;
 const p=employeePerson(S,biz,emp);if(accept){if(req.kind==='raise')emp.wageLocal=Math.round(emp.wageLocal*1.1);else if(req.kind==='training')return{ok:false,msg:'Use Train to fund the course.'};else return{ok:false,msg:'Use Day off to set the work schedule.'};emp.morale=Math.min(100,emp.morale+12);}else emp.morale=Math.max(0,emp.morale-8);
 p.career.monthlyIncomeNative=convertCurrency(emp.wageLocal,biz.figuresCurrency||biz.country||S.country,p.residenceCountry||S.country,S.year);rememberChoice(S,p,req.kind,accept?'agreed':'declined');emp.request=null;return{ok:true,msg:accept?'Salary increased 10%.':'Request declined.'};
}

export function fulfillEmployeeRequest(S,biz,emp,kind){if(emp.request?.kind!==kind)return;const p=employeePerson(S,biz,emp);rememberChoice(S,p,kind,'agreed');emp.request=null;emp.morale=Math.min(100,emp.morale+6);}
export function staffActionQuote(S,biz,emp,kind){
 const wage=Math.max(1,Number(emp.wageLocal)||1);return{wage:Math.round(wage*(kind==='raise'?1.1:kind==='cut'?.9:1)),cost:kind==='bonus'?Math.round(wage*.25):0};
}

export function manageEmployee(S,biz,emp,kind){
 if(!biz||!emp||!(biz.staff||[]).includes(emp))return{ok:false,msg:'Employee not found.'};
 const p=employeePerson(S,biz,emp),m=personMind(S,p),q=staffActionQuote(S,biz,emp,kind),now=S.year*12+S.month;
 emp.managementActions||={};if(emp.managementActions[kind]===now)return{ok:false,msg:'Already done this month.'};
 if(kind==='bonus'){const charge=Math.round(convertCurrency(q.cost,biz.figuresCurrency||biz.country||S.country,S.country,S.year));if(S.money.cash<charge)return{ok:false,msg:'Not enough cash.'};walletMove(S,-charge,`Bonus · ${emp.name}`,'business');emp.morale=Math.min(100,emp.morale+10);p.rel.trust=Math.min(100,p.rel.trust+4);}
 else if(kind==='raise'){emp.wageLocal=q.wage;emp.morale=Math.min(100,emp.morale+10);if(emp.request?.kind==='raise')emp.request=null;}
 else if(kind==='cut'){emp.managementActions[kind]=now;if(m.independence>50||p.rel.trust<60){emp.morale=Math.max(0,emp.morale-8);rememberChoice(S,p,'pay-cut','refused');return{ok:false,msg:'Pay cut refused. Salary unchanged.'};}emp.wageLocal=q.wage;emp.morale=Math.max(0,emp.morale-12);}
 else if(kind==='warn'){emp.morale=Math.max(0,emp.morale-(m.independence>60?10:5));p.rel.trust=Math.max(0,p.rel.trust-5);emp.warnings=(emp.warnings||0)+1;}
 else return{ok:false,msg:'Unknown staff action.'};
 emp.managementActions[kind]=now;p.career.monthlyIncomeNative=convertCurrency(emp.wageLocal,biz.figuresCurrency||biz.country||S.country,p.residenceCountry||S.country,S.year);rememberChoice(S,p,kind,'applied');recordJournal(S,`${emp.name} · ${kind} at ${biz.name}.`,'career');return{ok:true,msg:kind==='bonus'?'Bonus paid.':kind==='cut'?'Pay cut agreed.':kind==='raise'?'Salary raised 10%.':'You gave a warning. Trust fell.'};
}
