import{contractRuleFor}from'../data/economy.js';
export function partTimeJob(job){return job?.employmentFraction===.45||/^part-time/i.test(job?.title||'');}
export function careerHours(S,mode=S.career?.job?.workMode||'normal'){if(!S.career?.employed||!S.career.job)return 0;if(partTimeJob(S.career.job))return mode==='coast'?16:20;const base=Number(S.career.job.weeklyHours)||contractRuleFor(S.country).weeklyHours||40;return mode==='hard'?base+10:mode==='overtime'?base+20:mode==='coast'?Math.round(base*.8):base;}
/* Firm tenure is ONE record: monthsAtFirm never resets inside one job, while
   monthsInRole is only the promotion-eligibility clock (an applied-for
   promotion resets it to 0). Service rights — probation, notice, severance,
   vacation entitlement, end-of-service, unemployment cover — read firm
   tenure here, never monthsInRole, so a promotion cannot put an 11-year
   employee back on probation with no severance. A save predating
   monthsAtFirm carries only monthsInRole, which is then the best record. */
export function firmTenureMonths(job){if(!job)return 0;return Math.max(0,Number(job.monthsAtFirm)||0,Number(job.monthsInRole)||0);}
export function firmYearsService(job){return Math.floor(firmTenureMonths(job)/12);}
/* Weak30-C: the standing second job's hours, read raw so the hours
   ledger (businessCapacity) and the owner (workPatterns) share one
   figure with no import cycle. Paused on sabbatical and family
   leave, when the second job neither pays nor takes hours. */
export function secondJobHoursFor(S){const sj=S?.workPatterns?.secondJob;if(!sj||typeof sj!=='object')return 0;if(S.workPatterns.sabbatical||S.familyBenefits?.leave)return 0;const h=Number(sj.hoursPerWeek);return Number.isFinite(h)&&h>0?h:0;}
/* Weak35-D: part-time study hours, read raw like the second job so the hours ledger (businessCapacity) and the owner (adultLearning) share one figure with no import cycle. A paused course takes no hours. */
export function adultStudyHoursFor(S){const a=S?.adultLearning?.active;if(!a||typeof a!=='object'||a.paused)return 0;const h=Number(a.hoursPerWeek);return Number.isFinite(h)&&h>0?h:0;}
