/* Weak35-D — evening/part-time degree, open university, and adult
 * literacy/numeracy/digital skills: ONE owner.
 *
 * Before (measured on weak34 dc8f3366): "evening degree" and "adult
 * literacy" appeared in zero files under src/, "open university" in
 * one test; the only degree road was full-time university (weak17)
 * and the only earn-while-you-learn road was the apprenticeship
 * (weak20-C, deepened in tradesPostgrad.js by this slice). An adult
 * in a job who missed university, or left school without reading
 * well, had no second-chance route at all.
 *
 * Now, extending those owners and duplicating none of them:
 *  - an evening/part-time degree and an open-university degree in
 *    the subjects part-time study can honestly carry (no clinical
 *    subjects), beside a full-time job: study hours join the one
 *    70-hour week and the 50-hour stretched line (careerSchedule +
 *    businessCapacity read them raw, counted once), duration is
 *    named longer than full-time, fees are per module with
 *    quote = charge locked at enrolment, standing is reviewed
 *    yearly like every other programme here, and completion writes
 *    the same degree record the job gate already reads — eligibility
 *    to apply, never a guaranteed promotion.
 *  - funding three ways, each exact: cash per module; a student
 *    loan only where the weak30-B system exists (else the honest
 *    no-product sentence and cash), deferred while enrolled through
 *    narrativeLoans' one deferral rule; or employer sponsorship of a
 *    modelled share per module, with a sliding clawback tail on
 *    each sponsored module if you leave that employer inside the
 *    modelled window.
 *  - adult literacy, numeracy and digital-skills courses by
 *    country/era (free or low-cost where the state carries them,
 *    digital era-gated: computer course from 1990, smartphone-era
 *    course from 2012). Effects are bounded and named: functional
 *    skills (literacy + numeracy) open evening-degree entry without
 *    secondary school and supervisor posts that need paperwork;
 *    digital skills open e-commerce operations posts. No instant
 *    skill farm: six months, small capped gains, a certificate.
 *    Language courses are weak24-A's and are not duplicated here.
 *
 * Every figure is modelled and labelled modelled where printed.
 * Old saves start with an empty record; nothing is invented and
 * loading moves no money. */
import { clamp } from '../core/rng.js';
import { recordJournal, walletMove, ensureExtendedState, nextId } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, cashHoldWords } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';
import { MAJORS } from '../data/institutions.js';
import { adultLearningProfile, ensureAdultLearningRecord } from '../data/adultLearningData.js';
import { registerCertificate } from './professionalLicences.js';
import { recordGraduation } from './deedRecords.js';
import { narrativeLoanQuote, studentLoanOpen, adultLearningKey } from './narrativeLoans.js';
import { studentLoanTermsWords, refreshStudentLoanPayment, STUDENT_LOAN_SYSTEMS } from './studentLoanRepayment.js';
import { careerHours, firmTenureMonths } from './careerSchedule.js';
import { leaveApprenticeship, ensureTrades } from './tradesPostgrad.js';

const money = (S, v) => formatMoney(Math.round(v), S.country);
const nowIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
function entryMonthly(S) {
  const c = getCountry(S.country);
  return eraSalary((c.annualSalaryTiers2026.entry || 0) / 12, S.country, S.year);
}

export function ensureAdultLearning(S) {
  const r = ensureAdultLearningRecord(S);
  const a = r.active;
  if (a && a.kind === 'degree' && !ADULT_DEGREE_SUBJECTS.some(s => s.id === a.subjectId)) r.active = null;
  if (a && a.kind === 'basic' && !BASIC_COURSES.some(c => c.id === a.courseId)) r.active = null;
  if (a && !['degree', 'basic'].includes(a.kind)) r.active = null;
  return r;
}

/* Subjects part-time study can carry. Clinical and laboratory
   degrees (medicine, dentistry, pharmacy, nursing, veterinary,
   physiotherapy, architecture) are not offered part-time here, and
   the panel says so rather than inventing an evening MBBS. */
export const ADULT_DEGREE_SUBJECTS = [
  { id: 'business', from: 1960 },
  { id: 'education', from: 1960 },
  { id: 'law', from: 1960 },
  { id: 'engineering', from: 1960 },
  { id: 'media', from: 1970 },
  { id: 'psychology', from: 1970 },
  { id: 'cs', from: 1985 },
];
export const adultSubject = id => {
  const s = ADULT_DEGREE_SUBJECTS.find(x => x.id === id);
  const major = MAJORS.find(m => m.id === id);
  return s && major ? { ...s, label: major.label, years: major.years, tracks: major.tracks } : null;
};

export const BASIC_COURSES = [
  { id: 'literacy', label: 'Adult literacy (reading and writing)', months: 6, hoursPerWeek: 4 },
  { id: 'numeracy', label: 'Adult numeracy (maths for work and money)', months: 6, hoursPerWeek: 4 },
  { id: 'digital', label: 'Digital skills', months: 6, hoursPerWeek: 4 },
];
export const basicCourse = id => BASIC_COURSES.find(c => c.id === id) || null;
export const digitalEraBand = year => year >= 2012 ? 'smartphone' : 'computer';

export const secondaryComplete = S =>
  ['graduated_high', 'completed'].includes(S.education?.stage)
  || (S.education?.degrees || []).length > 0;
export function basicHeld(S, id) {
  const r = ensureAdultLearning(S);
  return r.basic[id] || null;
}
export const functionalSkillsHeld = S => !!(basicHeld(S, 'literacy') && basicHeld(S, 'numeracy'));

/* ================= Evening / open degree ================= */

export function adultDegreeQuote(S, route, subjectId, funding = 'cash') {
  ensureAdultLearning(S);
  const prof = adultLearningProfile(S.country);
  const subject = adultSubject(subjectId);
  const block = lock => ({ ok: false, route, subjectId, funding, lock, modelled: true });
  if (!['evening', 'open'].includes(route)) return block('That study route does not exist here (modelled).');
  if (!subject) return block('That subject is not offered part-time here (modelled): clinical and laboratory degrees need full-time study, and no evening version is invented.');
  const institution = route === 'open' ? prof.degree.openName : prof.degree.eveningName;
  const routeLabel = route === 'open' ? `Open degree at ${institution}` : `Evening degree: ${institution}`;
  if ((Number(S.player?.age) || 0) < 18)
    return block(`A part-time degree in your own name opens at 18 (modelled). Nothing is charged.`);
  if (S.year < subject.from)
    return block(`${subject.label} cannot be studied part-time in ${S.year} (modelled); that subject opens to evening and open study in ${subject.from}. Nothing is charged.`);
  if (route === 'open' && S.year < prof.degree.openFrom)
    return block(`There is no open-university route in ${countryNameInSentence(S.country)} in ${S.year} (modelled): ${institution} opens in ${prof.degree.openFrom}. Evening study is the part-time road until then. Nothing is charged.`);
  const r = ensureAdultLearning(S);
  if (r.active)
    return block(`You are already studying: ${r.active.kind === 'degree' ? `${r.active.subjectLabel} (${r.active.route === 'open' ? 'open' : 'evening'} degree)` : r.active.label}. One adult course at a time, so the hours stay honest (modelled). Finish or leave it first. Nothing is charged.`);
  if (S.education?.university)
    return block('Finish or leave your full-time degree first; two degrees at once is not a week anyone has (modelled). Nothing is charged.');
  if (S.postgrad?.active)
    return block('Finish your current study after your first degree first (modelled). Nothing is charged.');
  ensureTrades(S);
  if (S.trades?.active)
    return block('Finish or leave your apprenticeship first; it is full-time work and training, and a degree beside it is more week than there is (modelled). Nothing is charged.');
  if ((S.education?.degrees || []).includes(subjectId))
    return block(`You already hold a degree in ${subject.label}; a second one in the same subject adds nothing (modelled). Nothing is charged.`);
  if (route === 'evening' && !secondaryComplete(S) && !functionalSkillsHeld(S))
    return block(`Evening degree entry needs secondary school finished, or adult literacy and numeracy certificates as the access route (modelled). The open route asks for neither. Nothing is charged.`);

  const durationYears = route === 'open' ? subject.years * 2 : Math.ceil(subject.years * 1.5);
  const totalMonths = durationYears * 12;
  const modules = durationYears * 2;
  const feePerModule = Math.max(1, Math.round(entryMonthly(S)
    * (route === 'open' ? prof.degree.openFeeMonths : prof.degree.eveningFeeMonths)));
  const totalFees = feePerModule * modules;
  const hoursPerWeek = route === 'open' ? 10 : 12;
  const sponsorShare = prof.degree.sponsorShare;
  const sponsorPerModule = Math.round(feePerModule * sponsorShare);
  const playerPerModule = feePerModule - sponsorPerModule;
  const clawbackMonths = prof.degree.clawbackMonths;
  const job = S.career?.employed ? S.career.job : null;
  const jobHours = job ? careerHours(S) : 0;
  const totalWeek = jobHours + hoursPerWeek;

  let fundingLine = '';
  if (funding === 'loan') {
    if (!studentLoanOpen(S))
      return block(`${STUDENT_LOAN_SYSTEMS[S.country]?.words || 'There is no student-loan product here.'} So this degree is paid from cash per module, or by an employer sponsor where one agrees (modelled). Nothing is charged.`);
    if ((S.money.loans || []).some(l => l.narrativeKind === 'student'))
      return block('You already have a student loan; a second one is not offered (modelled). Pay per module from cash, or finish the loan first. Nothing is charged.');
    fundingLine = `A student loan of exactly ${money(S, totalFees)} pays the modules (modelled): ${studentLoanTermsWords(S)} Payments and interest wait while you are enrolled in this degree, then start after you finish or leave it.`;
  } else if (funding === 'sponsor') {
    if (!job)
      return block(`Employer sponsorship needs an employer (modelled): with no job on your record there is nobody to sponsor the fees. Nothing is charged.`);
    if (firmTenureMonths(job) < 12)
      return block(`${job.employer} sponsors study only after 12 months with the firm (modelled); you have ${firmTenureMonths(job)} ${monthsWord(firmTenureMonths(job)).split(' ')[1]} there. Nothing is charged.`);
    if ((Number(job.performance) || 65) < 60)
      return block(`${job.employer} will not sponsor study while your performance is ${Math.round(Number(job.performance) || 65)}% (modelled); at 60% or better they would agree. Nothing is charged.`);
    if (S.money.cash < playerPerModule)
      return block(`Your share of the first module is exactly ${money(S, playerPerModule)} (modelled) and ${cashHoldWords(S.money.cash, S.country)}. Nothing is charged.`);
    fundingLine = `${job.employer} sponsors ${Math.round(sponsorShare * 100)}% of each module (modelled): they pay exactly ${money(S, sponsorPerModule)} a module and you pay exactly ${money(S, playerPerModule)}. If you leave ${job.employer} within ${clawbackMonths} months of a sponsored module, you repay that module's sponsored share on a sliding scale — all of it if you leave at once, nothing after ${clawbackMonths} months (modelled clawback).`;
  } else if (funding === 'cash') {
    fundingLine = `You pay exactly ${money(S, feePerModule)} from cash at the start of each module (modelled), ${money(S, totalFees)} in all if you finish on time. ${studentLoanOpen(S) ? 'A student loan or an employer sponsor can carry it instead, where they agree (modelled).' : `${STUDENT_LOAN_SYSTEMS[S.country]?.words || ''}`}`;
    if (S.money.cash < feePerModule)
      return block(`The first module costs exactly ${money(S, feePerModule)} (modelled) and ${cashHoldWords(S.money.cash, S.country)}. Nothing is charged.`);
  } else {
    return block('That way of paying does not exist here (modelled). Nothing is charged.');
  }

  const line = `${routeLabel} in ${subject.label} (modelled): ${durationYears} years part-time beside ${job ? `your job at ${job.employer}` : 'work or no work'}, against ${subject.years} years full-time — longer because the hours are fewer, and named so. `
    + `${modules} modules over ${totalMonths} months, exactly ${money(S, feePerModule)} a module, ${money(S, totalFees)} in all, about ${Math.max(1, Math.round(totalFees / Math.max(1, entryMonthly(S))))} entry-wage month${Math.max(1, Math.round(totalFees / Math.max(1, entryMonthly(S)))) === 1 ? '' : 's'} here. `
    + `Study takes ${hoursPerWeek} hours a week${job ? ` beside ${jobHours} hours at ${job.employer}, ${totalWeek} hours in all${totalWeek > 50 ? ', over the 50-hour stretched line: stress rises and job performance slips each month until the load drops (modelled)' : ', under the 50-hour stretched line (modelled)'}` : ' (modelled)'}. `
    + `${fundingLine} `
    + `Standing is reviewed every year (modelled): a weak year warns, a second weak year repeats a year at two more modules at the same ${money(S, feePerModule)} a module, and a third weak year ends the place with no degree. Leaving early keeps no degree and fees already paid are not refunded. `
    + `Finishing writes the same ${subject.label} degree a full-time student gets and opens the posts that ask for it to apply for; it guarantees no job and no promotion (modelled).`;
  return {
    ok: true, route, subjectId, subjectLabel: subject.label, institution,
    routeLabel, funding, durationYears, totalMonths, modules,
    feePerModule, totalFees, hoursPerWeek, sponsorShare,
    sponsorPerModule, playerPerModule, clawbackMonths,
    jobHours, totalWeek, stretched: totalWeek > 50, line, modelled: true,
  };
}

function chargeModule(S, a) {
  /* Returns true when the module is paid for and study can run. */
  if (a.funding === 'loan') {
    if (a.modulesPaid < a.loanModulesCovered) return true;
    const loan = (S.money.loans || []).find(l => l.narrativeKind === 'student'
      && l.deferredAdultLearningFor === adultLearningKey(a));
    if (loan) {
      loan.balance += a.feePerModule;
      loan.amount = (loan.amount || 0) + a.feePerModule;
      loan.monthlyPayment = refreshStudentLoanPayment(S, loan);
      a.loanModulesCovered += 1;
      recordJournal(S, `A repeat module on your ${a.subjectLabel} degree added exactly ${money(S, a.feePerModule)} to your student loan (modelled).`, 'education');
      return true;
    }
    a.funding = 'cash'; /* loan gone (repaid early): modules are cash from here */
  }
  const playerPart = a.funding === 'sponsor'
    ? a.feePerModule - Math.round(a.feePerModule * a.sponsorShare)
    : a.feePerModule;
  if (S.money.cash < playerPart) return false;
  if (playerPart > 0)
    walletMove(S, -playerPart, `Adult degree module: ${a.subjectLabel}`, 'career');
  if (a.funding === 'sponsor') {
    const sponsorPart = a.feePerModule - playerPart;
    const r = ensureAdultLearning(S);
    if (!r.sponsorship || r.sponsorship.employer !== a.sponsorEmployer)
      r.sponsorship = { employer: a.sponsorEmployer, tails: [], clawbackMonths: a.clawbackMonths };
    r.sponsorship.tails.push({ amount: sponsorPart, paidIdx: nowIdx(S) });
  }
  return true;
}

export function startAdultDegree(S, route, subjectId, funding = 'cash') {
  ensureExtendedState(S);
  const q = adultDegreeQuote(S, route, subjectId, funding);
  if (!q.ok) return { ok: false, msg: q.lock };
  const a = {
    kind: 'degree', route, subjectId, subjectLabel: q.subjectLabel,
    institution: q.institution, country: S.country,
    totalMonths: q.totalMonths, elapsedMonths: 0,
    modulesTotal: q.modules, modulesPaid: 0,
    feePerModule: q.feePerModule, funding,
    sponsorShare: funding === 'sponsor' ? q.sponsorShare : 0,
    sponsorEmployer: funding === 'sponsor' ? S.career.job.employer : null,
    clawbackMonths: q.clawbackMonths, hoursPerWeek: q.hoursPerWeek,
    standing: clamp(Math.round(S.education.academicSkill ?? 55), 20, 97),
    weakYears: 0, repeats: 0, pausedMonths: 0, paused: false,
    loanModulesCovered: funding === 'loan' ? q.modules : 0,
    startedMonth: nowIdx(S),
  };
  if (funding === 'loan') {
    const lq = narrativeLoanQuote(S, 'student', q.totalFees);
    if (!lq) return { ok: false, msg: q.lock || 'There is no student-loan product here (modelled). Nothing is charged.' };
    S.money.loans.push({ ...lq, id: nextId(S, 'narrloan'), label: lq.label,
      country: S.country, narrativeKind: 'student', missedMonths: 0,
      deferredEducation: true, deferredAdultLearningFor: adultLearningKey(a) });
  }
  const r = ensureAdultLearning(S);
  r.active = a;
  if (!chargeModule(S, a)) {
    r.active = null;
    return { ok: false, msg: `The first module could not be paid (modelled). Nothing is charged.` };
  }
  a.modulesPaid = 1;
  recordJournal(S, `Started ${q.line}`, 'education');
  return { ok: true, msg: `Started your ${route === 'open' ? 'open' : 'evening'} degree in ${q.subjectLabel}: ${q.durationYears} years part-time, exactly ${money(S, q.feePerModule)} a module (modelled).` };
}

/* ================= Adult basic skills ================= */

export function basicCourseQuote(S, courseId) {
  ensureAdultLearning(S);
  const course = basicCourse(courseId);
  const prof = adultLearningProfile(S.country);
  const block = lock => ({ ok: false, courseId, lock, modelled: true });
  if (!course) return block('That course does not exist here (modelled). Nothing is charged.');
  const eraBand = courseId === 'digital' ? digitalEraBand(S.year) : null;
  const label = courseId === 'digital'
    ? (eraBand === 'smartphone'
      ? 'Digital skills (smartphone, internet and staying safe online)'
      : 'Digital skills (using a computer)')
    : course.label;
  if ((Number(S.player?.age) || 0) < 18)
    return block(`Adult basic-skills courses open at 18 (modelled); school is the road before that. Nothing is charged.`);
  if (courseId === 'digital' && S.year < 1990)
    return block(`There is no digital-skills course in ${S.year} (modelled): computer courses for adults arrive around 1990. Nothing is charged.`);
  const held = basicHeld(S, courseId);
  if (held && (courseId !== 'digital' || held.eraBand === eraBand))
    return block(`You already hold the ${label.toLowerCase()} certificate from ${held.year} (modelled); taking it again adds nothing. Nothing is charged.`);
  const r = ensureAdultLearning(S);
  if (r.active)
    return block(`You are already studying: ${r.active.kind === 'degree' ? `${r.active.subjectLabel} degree` : r.active.label}. One adult course at a time, so the hours stay honest (modelled). Nothing is charged.`);
  if (S.education?.university || S.postgrad?.active)
    return block('You are already in full-time study (modelled); a basic-skills course beside it adds nothing. Nothing is charged.');
  let feeMonths = courseId === 'literacy' ? prof.basic.literacyFeeMonths
    : courseId === 'numeracy' ? prof.basic.numeracyFeeMonths
    : prof.basic.digitalFeeMonths;
  if (feeMonths === 0 && prof.basic.basicFreeFrom && S.year < prof.basic.basicFreeFrom)
    feeMonths = 0.05; /* before the free era a small fee stood */
  const fee = Math.round(entryMonthly(S) * feeMonths);
  if (S.money.cash < fee)
    return block(`The course costs exactly ${money(S, fee)} (modelled) and ${cashHoldWords(S.money.cash, S.country)}. Nothing is charged.`);
  const unlock = courseId === 'digital'
    ? 'Finishing gives a digital-skills certificate that opens e-commerce operations posts to apply for (modelled); it is not a computing degree and guarantees no job.'
    : `Finishing gives a ${courseId} certificate (modelled). With both literacy and numeracy held, evening-degree entry opens without secondary school, and supervisor posts that need paperwork open to apply for; one certificate alone opens neither, and neither guarantees a job.`;
  const line = `${label} through ${prof.basic.provider} (modelled): ${course.months} months at ${course.hoursPerWeek} hours a week beside work, ${fee === 0 ? 'free' : `exactly ${money(S, fee)} paid once at the start`}. ${prof.basic.basicWords} ${unlock} Leaving early gives no certificate and the fee is not refunded.`;
  return { ok: true, courseId, label, eraBand, fee, months: course.months,
    hoursPerWeek: course.hoursPerWeek, line, modelled: true };
}

export function startBasicCourse(S, courseId) {
  ensureExtendedState(S);
  const q = basicCourseQuote(S, courseId);
  if (!q.ok) return { ok: false, msg: q.lock };
  if (q.fee > 0) walletMove(S, -q.fee, `Adult course: ${q.label}`, 'career');
  const r = ensureAdultLearning(S);
  r.active = {
    kind: 'basic', courseId, label: q.label, eraBand: q.eraBand,
    country: S.country, totalMonths: q.months, elapsedMonths: 0,
    fee: q.fee, hoursPerWeek: q.hoursPerWeek, startedMonth: nowIdx(S),
  };
  recordJournal(S, `Started ${q.line}`, 'education');
  return { ok: true, msg: `Started ${q.label.toLowerCase()}: ${q.months} months, ${q.fee === 0 ? 'free' : `exactly ${money(S, q.fee)}`} (modelled).` };
}

export function leaveAdultCourse(S) {
  const r = ensureAdultLearning(S);
  const a = r.active;
  if (!a) return { ok: false, msg: 'You are not on an adult course (modelled).' };
  r.history.push({ kind: 'dropped_out', course: a.kind === 'degree' ? a.subjectId : a.courseId,
    route: a.route || null, year: S.year, monthIndex: nowIdx(S), elapsedMonths: a.elapsedMonths || 0 });
  r.active = null;
  const msg = a.kind === 'degree'
    ? `You left your ${a.route === 'open' ? 'open' : 'evening'} degree in ${a.subjectLabel} after ${a.elapsedMonths} months and ${a.modulesPaid} paid module${a.modulesPaid === 1 ? '' : 's'} (modelled). No degree was awarded and fees already paid are not refunded${a.funding === 'loan' ? '; the student loan stands and repayment starts now you have left' : ''}${r.sponsorship?.tails?.length ? '; sponsored modules keep their clawback tail if you leave that employer inside the window' : ''}.`
    : `You left ${a.label.toLowerCase()} after ${a.elapsedMonths} months (modelled). No certificate was awarded and the fee already paid is not refunded.`;
  recordJournal(S, msg, 'milestone');
  return { ok: true, msg };
}

/* ================= Sponsorship clawback ================= */

/* Each sponsored module carries its own sliding tail: leaving the
   sponsor inside the window repays that module's sponsored share
   pro-rata to the months left in its tail, rounded per module.
   Checked monthly, so resigning, dismissal or a job move all settle
   the same exact figure. Returns the amount charged. */
export function sponsorshipClawbackQuote(S) {
  const r = ensureAdultLearning(S);
  const sp = r.sponsorship;
  if (!sp || !sp.tails.length) return { due: 0, employer: sp?.employer || null, line: '' };
  const stillThere = S.career?.employed && S.career.job?.employer === sp.employer;
  if (stillThere) return { due: 0, employer: sp.employer, line: '' };
  const window = Math.max(1, Number(sp.clawbackMonths) || 24);
  let due = 0;
  for (const t of sp.tails) {
    const left = window - (nowIdx(S) - (Number(t.paidIdx) || nowIdx(S)));
    if (left > 0) due += Math.round((Number(t.amount) || 0) * left / window);
  }
  return { due, employer: sp.employer,
    line: due > 0
      ? `Leaving ${sp.employer} inside the sponsorship window triggers the clawback (modelled): exactly ${money(S, due)} of sponsored module fees is repayable on the sliding scale.`
      : '' };
}

export function settleSponsorshipClawback(S) {
  const r = ensureAdultLearning(S);
  const sp = r.sponsorship;
  if (!sp) return 0;
  const stillThere = S.career?.employed && S.career.job?.employer === sp.employer;
  if (stillThere) {
    /* Tails that have run out are dropped silently. */
    const window = Math.max(1, Number(sp.clawbackMonths) || 24);
    sp.tails = sp.tails.filter(t => nowIdx(S) - (Number(t.paidIdx) || 0) < window);
    if (!sp.tails.length && r.active?.kind !== 'degree') r.sponsorship = null;
    return 0;
  }
  const q = sponsorshipClawbackQuote(S);
  const employer = sp.employer;
  r.sponsorship = null;
  if (r.active?.kind === 'degree' && r.active.funding === 'sponsor'
      && r.active.sponsorEmployer === employer) {
    r.active.funding = 'cash';
    r.active.sponsorShare = 0;
    recordJournal(S, `Your sponsorship from ${employer} has ended because you no longer work there (modelled); remaining modules on your ${r.active.subjectLabel} degree are paid from your own cash at exactly ${money(S, r.active.feePerModule)} a module.`, 'education');
  }
  if (q.due > 0) {
    walletMove(S, -q.due, `Sponsorship clawback: ${employer}`, 'career');
    recordJournal(S, `You left ${employer} inside the sponsorship window, so the clawback fell due (modelled): exactly ${money(S, q.due)} of sponsored module fees was repaid on the sliding scale.`, 'money');
  }
  return q.due;
}

/* ================= Monthly tick ================= */

function finishDegree(S, a) {
  const r = ensureAdultLearning(S);
  r.active = null;
  r.history.push({ kind: 'completed_degree', course: a.subjectId, route: a.route,
    year: S.year, monthIndex: nowIdx(S), elapsedMonths: a.elapsedMonths });
  if (!(S.education.degrees || []).includes(a.subjectId)) {
    S.education.degrees = S.education.degrees || [];
    S.education.degrees.push(a.subjectId);
  }
  if (!S.education.degreeCountries || typeof S.education.degreeCountries !== 'object')
    S.education.degreeCountries = {};
  S.education.degreeCountries[a.subjectId] = a.country || S.country;
  if (S.education.stage !== 'completed') S.education.stage = 'completed';
  recordGraduation(S, { majorId: a.subjectId, majorLabel: a.subjectLabel,
    university: a.institution, country: a.country || S.country });
  registerCertificate(S, { id: `adult-degree:${a.subjectId}:${a.country || S.country}`,
    label: `${a.subjectLabel} degree (${a.route === 'open' ? 'open' : 'evening'}, part-time)`,
    institution: a.institution, year: S.year, country: a.country || S.country, kind: 'degree' });
  S.player.vitals.smarts = clamp((Number(S.player.vitals.smarts) || 50) + 3);
  S.player.vitals.happiness = clamp((Number(S.player.vitals.happiness) || 50) + 8);
  recordJournal(S, `Finished your ${a.route === 'open' ? 'open' : 'evening'} degree in ${a.subjectLabel} at ${a.institution} after ${a.elapsedMonths} months of part-time study beside work (modelled). It is the same degree a full-time student holds and opens the posts that ask for it to apply for; it guarantees no job and no promotion.`, 'milestone');
}

function finishBasic(S, a) {
  const r = ensureAdultLearning(S);
  r.active = null;
  r.basic[a.courseId] = { year: S.year, eraBand: a.eraBand || null };
  r.history.push({ kind: 'completed_basic', course: a.courseId,
    year: S.year, monthIndex: nowIdx(S), elapsedMonths: a.elapsedMonths });
  registerCertificate(S, { id: `adult-basic:${a.courseId}${a.eraBand ? `:${a.eraBand}` : ''}`,
    label: `${a.label} certificate`, institution: adultLearningProfile(a.country || S.country).basic.provider,
    year: S.year, country: a.country || S.country, kind: 'certificate' });
  /* Bounded gains: a course, not a skill farm. */
  S.education.academicSkill = clamp(Math.round((Number(S.education.academicSkill) || 55) + 2), 20, 97);
  S.player.vitals.smarts = clamp((Number(S.player.vitals.smarts) || 50) + 1);
  S.player.vitals.happiness = clamp((Number(S.player.vitals.happiness) || 50) + 3);
  const unlock = a.courseId === 'digital'
    ? 'E-commerce operations posts are now open to apply for (modelled); no job is guaranteed.'
    : functionalSkillsHeld(S)
      ? 'With literacy and numeracy both held, evening-degree entry is open without secondary school and supervisor posts that need paperwork are open to apply for (modelled); no job is guaranteed.'
      : `The other functional-skills certificate is still needed before evening-degree entry and paperwork supervisor posts open (modelled).`;
  recordJournal(S, `Finished ${a.label.toLowerCase()} and hold the certificate (modelled). ${unlock}`, 'milestone');
}

export function tickAdultLearningMonthly(S) {
  const r = ensureAdultLearning(S);
  settleSponsorshipClawback(S);
  const a = r.active;
  if (!a) return;
  if (a.kind === 'basic') {
    a.elapsedMonths = (Number(a.elapsedMonths) || 0) + 1;
    if (a.elapsedMonths >= a.totalMonths) finishBasic(S, a);
    return;
  }
  /* Degree: a module is paid at its start (every 6 months). Cash
     that cannot cover it pauses the course — no progress, no
     charge — and six paused months withdraws the place. */
  if (a.modulesPaid < a.modulesTotal && a.modulesPaid * 6 <= a.elapsedMonths) {
    if (!chargeModule(S, a)) {
      a.paused = true;
      a.pausedMonths = (Number(a.pausedMonths) || 0) + 1;
      if (a.pausedMonths === 1)
        recordJournal(S, `Your ${a.subjectLabel} degree is paused: the next module costs exactly ${money(S, a.funding === 'sponsor' ? a.feePerModule - Math.round(a.feePerModule * a.sponsorShare) : a.feePerModule)} and your cash does not cover it (modelled). No progress is made and nothing is charged while paused; six paused months withdraws the place.`, 'education');
      if (a.pausedMonths >= 6) {
        r.history.push({ kind: 'withdrawn_unpaid', course: a.subjectId, route: a.route,
          year: S.year, monthIndex: nowIdx(S), elapsedMonths: a.elapsedMonths });
        r.active = null;
        recordJournal(S, `Withdrawn from your ${a.subjectLabel} degree after six paused months with the module fee unpaid (modelled). No degree was awarded and fees already paid are not refunded.`, 'milestone');
      }
      return;
    }
    a.modulesPaid += 1;
    if (a.paused) {
      a.paused = false; a.pausedMonths = 0;
      recordJournal(S, `Your ${a.subjectLabel} degree resumed: the module fee is paid and study runs again (modelled).`, 'education');
    }
  }
  a.elapsedMonths = (Number(a.elapsedMonths) || 0) + 1;
  if (a.elapsedMonths % 12 !== 0) return;
  const hours = careerHours(S);
  const workDrag = hours >= 35 ? 3 : hours >= 20 ? 1 : 0;
  const delta = (S.education.studyEffort === 'hard' ? 3
    : S.education.studyEffort === 'coasting' ? -4 : 1) - workDrag;
  a.standing = clamp(Math.round((Number(a.standing) || 55) + delta), 20, 97);
  if (S.education.studyEffort === 'hard')
    S.player.vitals.stress = clamp((Number(S.player.vitals.stress) || 0) + 2);
  const finalYear = a.elapsedMonths >= a.totalMonths;
  if (a.standing < 40) {
    a.weakYears = (Number(a.weakYears) || 0) + 1;
    if (a.weakYears >= 3) {
      r.history.push({ kind: 'dismissed', course: a.subjectId, route: a.route,
        year: S.year, monthIndex: nowIdx(S), elapsedMonths: a.elapsedMonths });
      r.active = null;
      recordJournal(S, `Dismissed from your ${a.subjectLabel} degree at ${a.institution}: your standing stayed under 40% (${a.standing}%) through a repeated year, so the place ended (modelled). Fees already paid are not refunded and no degree was awarded${a.funding === 'loan' ? '; the student loan stands' : ''}.`, 'milestone');
      return;
    }
    if (a.weakYears === 2 || finalYear) {
      a.totalMonths += 12;
      a.modulesTotal += 2;
      a.repeats = (Number(a.repeats) || 0) + 1;
      recordJournal(S, `You must repeat a year of your ${a.subjectLabel} degree: standing under 40% (${a.standing}%) ${a.weakYears >= 2 ? 'two years running' : 'in your final year'}, so the degree is not awarded yet (modelled). The repeat year is two more modules at exactly ${money(S, a.feePerModule)} a module${a.funding === 'loan' ? ', added to your student loan as they start' : a.funding === 'sponsor' ? ', sponsored at the same share' : ', paid from cash as they start'}.`, 'education');
      return;
    }
    recordJournal(S, `Warning on your ${a.subjectLabel} degree: your standing is ${a.standing}%, under the 40% line (modelled). Another weak year means repeating a year.`, 'education');
    return;
  }
  if (a.weakYears) {
    a.weakYears = 0;
    recordJournal(S, `Your standing on your ${a.subjectLabel} degree recovered to ${a.standing}%, clear of the 40% warning line (modelled).`, 'education');
  }
  if (finalYear) finishDegree(S, a);
}

/* ================= Job gates (bounded unlocks) ================= */

const PAPERWORK_TRACKS = ['entry', 'hospitality', 'government', 'bpo', 'sales'];
export function basicSkillsBlock(S, job) {
  if (!job) return '';
  const level = Number(job.level) || 0;
  const exp = S.career?.trackExperience?.[job.track] || 0;
  if (PAPERWORK_TRACKS.includes(job.track) && level >= 2
      && !secondaryComplete(S) && !functionalSkillsHeld(S) && exp < 9)
    return 'Needs secondary school finished, or adult literacy and numeracy certificates, or 9 years on this track (modelled): this post carries rotas, forms and written reports. The courses stand on the Education tab under adult basic skills.';
  if (job.track === 'ecommerce_operations' && level >= 1 && S.year >= 1996
      && !basicHeld(S, 'digital')
      && !(S.education?.degrees || []).some(d => ['cs', 'business'].includes(d))
      && exp < 6)
    return 'Needs a digital-skills certificate, a computing or business degree, or 6 years on this track (modelled): the work runs on screens and systems all day. The course stands on the Education tab under adult basic skills.';
  return '';
}
export const basicSkillsGateApplies = job =>
  !!job && ((PAPERWORK_TRACKS.includes(job.track) && (Number(job.level) || 0) >= 2)
    || (job.track === 'ecommerce_operations' && (Number(job.level) || 0) >= 1));

/* ================= Panel and actions ================= */

export function pickAdultSubject(S, subjectId) {
  const r = ensureAdultLearning(S);
  if (!adultSubject(subjectId)) return { ok: false, msg: 'That subject is not offered part-time here (modelled).' };
  r.pick = subjectId;
  return { ok: true, msg: `Subject picked: ${adultSubject(subjectId).label} (modelled).` };
}

export function adultLearningAction(S, kind, id, arg) {
  ensureExtendedState(S);
  if (kind === 'pick-subject') return pickAdultSubject(S, id);
  if (kind === 'start-degree') {
    const r = ensureAdultLearning(S);
    return startAdultDegree(S, id, r.pick || 'business', arg || 'cash');
  }
  if (kind === 'start-basic') return startBasicCourse(S, id);
  if (kind === 'leave-course') return leaveAdultCourse(S);
  if (kind === 'leave-apprenticeship') return leaveApprenticeship(S);
  return { ok: false, msg: 'That adult-learning action does not exist here (modelled).' };
}

export function renderAdultLearningHtml(S, esc) {
  if ((Number(S.player?.age) || 0) < 18) return '';
  const r = ensureAdultLearning(S);
  ensureTrades(S);
  const btn = (kind, label, id = '', arg = '') =>
    `<button type="button" class="btn btn-sm" data-action="adult-learning" data-kind="${esc(kind)}" data-id="${esc(id)}" data-arg="${esc(arg)}">${esc(label)}</button>`;
  const lines = [];
  const buttons = [];
  if (S.trades?.active) {
    const a = S.trades.active;
    lines.push(`Your apprenticeship: ${a.label} training, ${a.elapsedMonths} of ${a.totalMonths} months served, day release ${a.dayReleaseDays === 1 ? '1 day' : a.dayReleaseDays === 1.5 ? '1.5 days' : 'half a day'} a week at ${a.studyPlace} inside the 40-hour week (modelled). Leaving means no certificate, fees already paid are not refunded, and this trade rests for 6 months.`);
    buttons.push(btn('leave-apprenticeship', `Leave ${a.label.toLowerCase()} training (no certificate)`));
  }
  if (r.active) {
    const a = r.active;
    if (a.kind === 'degree') {
      lines.push(`Studying ${a.subjectLabel} (${a.route === 'open' ? 'open' : 'evening'} degree at ${a.institution}, modelled): ${a.elapsedMonths} of ${a.totalMonths} months, ${a.modulesPaid} of ${a.modulesTotal} modules paid at exactly ${money(S, a.feePerModule)} a module, standing ${a.standing}%, ${a.hoursPerWeek} study hours a week counted in your week${a.paused ? ', paused until the next module fee is covered' : ''}. Leaving keeps no degree and fees already paid are not refunded.`);
    } else {
      lines.push(`On ${a.label.toLowerCase()} (modelled): ${a.elapsedMonths} of ${a.totalMonths} months, ${a.hoursPerWeek} hours a week counted in your week. Leaving gives no certificate and the fee is not refunded.`);
    }
    buttons.push(btn('leave-course', 'Leave this course (no award)'));
  } else {
    const pick = adultSubject(r.pick) ? r.pick : 'business';
    lines.push('Pick a subject, then a route. Clinical and laboratory degrees are not offered part-time here (modelled).');
    for (const s of ADULT_DEGREE_SUBJECTS) {
      const subj = adultSubject(s.id);
      buttons.push(btn('pick-subject', `${subj.label}${pick === s.id ? ' · ✓ picked' : ''}`, s.id));
    }
    for (const route of ['evening', 'open']) {
      const q = adultDegreeQuote(S, route, pick, 'cash');
      if (!q.ok) { lines.push(q.lock); continue; }
      lines.push(q.line);
      buttons.push(btn('start-degree', `Start ${route} degree, pay per module · ${money(S, q.feePerModule)} first module (modelled)`, route, 'cash'));
      const lq = adultDegreeQuote(S, route, pick, 'loan');
      if (lq.ok) buttons.push(btn('start-degree', `Start ${route} degree on a student loan · ${money(S, lq.totalFees)} (modelled)`, route, 'loan'));
      else lines.push(lq.lock);
      const sq = adultDegreeQuote(S, route, pick, 'sponsor');
      if (sq.ok) buttons.push(btn('start-degree', `Start ${route} degree, employer sponsors ${Math.round(sq.sponsorShare * 100)}% (modelled)`, route, 'sponsor'));
      else if (S.career?.employed) lines.push(sq.lock);
    }
    for (const c of BASIC_COURSES) {
      const q = basicCourseQuote(S, c.id);
      if (!q.ok) { lines.push(q.lock); continue; }
      lines.push(q.line);
      buttons.push(btn('start-basic', `Start ${q.label.toLowerCase()} · ${q.fee === 0 ? 'free' : money(S, q.fee)} (modelled)`, c.id));
    }
  }
  if (r.sponsorship?.tails?.length) {
    const q = sponsorshipClawbackQuote(S);
    lines.push(q.due > 0 ? q.line
      : `Employer sponsorship from ${r.sponsorship.employer} stands (modelled): leaving them inside ${r.sponsorship.clawbackMonths} months of a sponsored module repays that share on a sliding scale.`);
  }
  const held = Object.keys(r.basic);
  if (held.length)
    lines.push(`Adult certificates held: ${held.map(id => `${id}${r.basic[id].eraBand ? ` (${r.basic[id].eraBand} era)` : ''}, ${r.basic[id].year}`).join(' · ')} (modelled).`);
  return `<div class="card"><div class="section-head"><h3>Evening &amp; open degree, adult basic skills</h3><span class="muted">Modelled figures</span></div>`
    + lines.map(l => `<p>${esc(l)}</p>`).join('')
    + (buttons.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${buttons.join('')}</div>` : '')
    + `</div>`;
}
