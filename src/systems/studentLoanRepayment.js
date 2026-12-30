/* Weak30-B — student-loan REPAYMENT systems.
 *
 * Audit (base weak29 7e09665f): origination existed (narrativeLoans
 * studentLoanOpen: gbr 1990, usa 1965, can 1964, aus 1989, deu 1971,
 * nld 1986, swe 1965; Egypt/Gulf and the rest honestly refused), but
 * every loan then repaid the same way — 6% over 60 fixed payments,
 * missed months, late fees and collections — including in the UK and
 * Australia, where repayment is income-contingent and an unemployed
 * graduate pays nothing and is never "in arrears" for it. This file is
 * the one owner of repayment terms; origination (narrativeLoans) stamps
 * the plan from here, the monthly settlement (economyEngine) reads the
 * one quote here, so quote = deduction by construction.
 *
 * Every figure is MODELLED and labelled modelled wherever printed:
 * thresholds are 2026-money anchors era-scaled by eraLocalCost, rates
 * are the headline real rates rounded, interest is a fixed era band
 * (real UK/AUS rates float with inflation/CPI — not modelled year by
 * year), and write-off terms are 25/30 years as briefed (real UK
 * Plan 5 is 40; modelled here at 30 and said so in the words).
 *
 * Legacy loans (booked before this slice, no repaymentKind stamp) keep
 * their old fixed terms exactly — old-save safe, no retroactive plan
 * change. Their statement line says so. */
import { recordJournal, recordJournalCapped, walletMove, recordLedgerEntry } from '../core/schema.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { recordRepaidLoan } from './deedRecords.js';
import { closeCollectionsDebt } from './collectionsDebt.js';
import { householdAmount } from './recordCountry.js';

/* The 18 countries, one row each. kind:
   'income'  — income-contingent from the start (UK 1998+, AUS HELP,
               NLD draagkracht modelled).
   'fixed'   — fixed-schedule is the model (USA standard plan is the
               real default; IDR is electable from 1994, see below).
   'none'    — no state student-loan product is offered in this game;
               said plainly, no phantom product. Where bank/JASSO-style
               loans exist in real life the words say that too, so the
               refusal is honest rather than a claim about the world. */
export const STUDENT_LOAN_SYSTEMS = {
  egy: { kind: 'none', words: 'Egypt has no state student-loan system in this game: university is paid from cash, family or a scholarship, and no repayment product is invented.' },
  sau: { kind: 'none', words: 'Saudi Arabia has no student-loan system in this game: state university places are largely free for citizens and no loan product is invented.' },
  uae: { kind: 'none', words: 'The UAE has no student-loan system in this game: fees are paid from cash or family money and no loan product is invented.' },
  gbr: { kind: 'income', from: 1990 },
  usa: { kind: 'fixed', from: 1965, idrFrom: 1994 },
  deu: { kind: 'fixed', from: 1971 },
  can: { kind: 'fixed', from: 1964 },
  aus: { kind: 'income', from: 1989 },
  nld: { kind: 'income', from: 1986 },
  fra: { kind: 'none', words: 'France has state-guaranteed bank student loans in real life, but no income-contingent state system is modelled here and no loan product is offered in this game.' },
  jpn: { kind: 'none', words: 'Japan has JASSO scholarship-loans in real life, but no state income-contingent system is modelled here and no loan product is offered in this game.' },
  ita: { kind: 'none', words: 'Italy has regional study grants and bank loans in real life, but no state student-loan system is modelled here and no loan product is offered in this game.' },
  sgp: { kind: 'none', words: 'Singapore has bank tuition-fee loans in real life, but no state income-contingent system is modelled here and no loan product is offered in this game.' },
  bra: { kind: 'none', words: 'Brazil has the FIES financing programme in real life, but it is not modelled here and no loan product is offered in this game.' },
  ind: { kind: 'none', words: 'India has bank education loans in real life, but no state income-contingent system is modelled here and no loan product is offered in this game.' },
  che: { kind: 'none', words: 'Switzerland has cantonal study loans in real life, but no national student-loan system is modelled here and no loan product is offered in this game.' },
  swe: { kind: 'fixed', from: 1965 },
  tur: { kind: 'none', words: 'Turkey has state KYK study credit in real life, but it is not modelled here and no loan product is offered in this game.' },
};

/* Plan for a loan ORIGINATED in `country` in `year`. Thresholds are
   annual, in 2026 local money, era-scaled when quoted. writeoffMonths
   null = no term write-off (Australia: the debt is cancelled at death,
   not after a term — said in the words). */
export function studentLoanPlan(country, year) {
  const y = Number(year) || 2026;
  switch (country) {
    case 'gbr':
      if (y < 1998) return { planId: 'gbr-mortgage', kind: 'fixed', name: 'UK mortgage-style student loan (modelled, pre-1998)', annualRate: 0.04, termMonths: 60, writeoffMonths: null };
      if (y < 2012) return { planId: 'gbr-plan1', kind: 'income', name: 'UK Plan 1 income-contingent loan (modelled)', annualRate: 0.03, thresholdAnnual2026: 24990, rateAbove: 0.09, writeoffMonths: 25 * 12 };
      if (y < 2023) return { planId: 'gbr-plan2', kind: 'income', name: 'UK Plan 2 income-contingent loan (modelled)', annualRate: 0.06, thresholdAnnual2026: 27295, rateAbove: 0.09, writeoffMonths: 30 * 12 };
      return { planId: 'gbr-plan5', kind: 'income', name: 'UK Plan 5 income-contingent loan (modelled; write-off modelled at 30 years)', annualRate: 0.045, thresholdAnnual2026: 25000, rateAbove: 0.09, writeoffMonths: 30 * 12 };
    case 'aus':
      return { planId: 'aus-help', kind: 'income', name: 'Australian HELP loan (modelled)', annualRate: 0.03, thresholdAnnual2026: 54435, rateAbove: 0.08, writeoffMonths: null };
    case 'nld':
      return { planId: 'nld-draagkracht', kind: 'income', name: 'Dutch student loan, repaid by ability to pay (modelled)', annualRate: 0.025, thresholdAnnual2026: 24000, rateAbove: 0.04, writeoffMonths: (y < 2015 ? 15 : 30) * 12 };
    case 'usa':
      return { planId: 'usa-standard', kind: 'fixed', name: 'US federal student loan, standard plan (modelled)', annualRate: 0.06, termMonths: 60, writeoffMonths: null, idrFrom: 1994 };
    case 'can':
      return { planId: 'can-fixed', kind: 'fixed', name: 'Canadian student loan, fixed schedule (modelled)', annualRate: 0.05, termMonths: 60, writeoffMonths: null };
    case 'deu':
      /* BAföG loan half: interest-free, capped, remainder cancelled
         after 20 years (modelled). The grant half is an origination
         matter and is not modelled — residual, named in the report. */
      return { planId: 'deu-bafoeg', kind: 'fixed', name: 'German BAföG loan (modelled, interest-free)', annualRate: 0, termMonths: 240, writeoffMonths: 20 * 12, monthlyCap2026: 130 };
    case 'swe':
      return { planId: 'swe-csn', kind: 'fixed', name: 'Swedish CSN student loan (modelled)', annualRate: 0.015, termMonths: 120, writeoffMonths: 25 * 12 };
    default:
      return null;
  }
}

/* US income-driven repayment, electable (real IDR is opt-in; the
   standard plan above is the default a new loan starts on). */
export function usaIdrPlan(year) {
  if ((Number(year) || 0) < 1994) return null;
  return { planId: 'usa-idr', kind: 'income', name: 'US income-driven repayment (modelled)', annualRate: 0.06, thresholdAnnual2026: 22590, rateAbove: 0.10, writeoffMonths: 20 * 12 };
}

export function fixedMonthlyPayment(balance, annualRate, termMonths) {
  if (!(balance > 0)) return 0;
  const r = (Number(annualRate) || 0) / 12, n = Math.max(1, Number(termMonths) || 60);
  if (r <= 0) return Math.ceil(balance / n);
  return Math.ceil(balance * r / (1 - Math.pow(1 + r, -n)));
}

/* Origination stamp: the fields narrativeLoanQuote puts on the loan. */
export function studentLoanTerms(S, principal) {
  const plan = studentLoanPlan(S?.country, S?.year);
  if (!plan) return null;
  const amount = Math.round(principal);
  const monthlyPayment = plan.kind === 'fixed'
    ? Math.min(fixedMonthlyPayment(amount, plan.annualRate, plan.termMonths),
        plan.monthlyCap2026 ? Math.max(1, eraLocalCost(plan.monthlyCap2026, S.country, S.year)) : Infinity)
    : 0;
  return {
    amount, balance: amount, monthlyPayment,
    annualRate: plan.annualRate,
    remainingMonths: plan.kind === 'fixed' ? plan.termMonths : (plan.writeoffMonths || 600),
    amortizedTerm: plan.kind === 'fixed',
    deferredEducation: true,
    repaymentKind: plan.kind, planId: plan.planId, planName: plan.name,
    thresholdAnnual2026: plan.thresholdAnnual2026 || null,
    rateAbove: plan.rateAbove || null,
    writeoffMonths: plan.writeoffMonths || null,
    monthsInRepayment: 0, totalRepaid: 0, arrears: 0,
    label: `Student loan — ${plan.name}`,
  };
}

/* Plain-English terms for a quote surface (button, card, journal).
   One wording owner so no surface still promises "6%, 60 payments"
   for a UK income-contingent loan. */
export function studentLoanTermsWords(S) {
  const plan = studentLoanPlan(S?.country, S?.year);
  if (!plan) return STUDENT_LOAN_SYSTEMS[S?.country]?.words || 'There is no student-loan product here.';
  if (plan.kind === 'income') {
    const thr = eraLocalCost(plan.thresholdAnnual2026, S.country, S.year);
    return `${plan.name}: you repay ${Math.round(plan.rateAbove * 100)}% of income above ${formatMoney(thr, S.country)} a year (modelled threshold), nothing while you study or earn under it, interest ${Math.round(plan.annualRate * 1000) / 10}% a year (modelled)${plan.writeoffMonths ? `, and whatever is left is written off after ${plan.writeoffMonths / 12} years of repayment` : ', with no term write-off — it is cancelled only at death or permanent disability (modelled)'}.`;
  }
  const idr = plan.idrFrom && S.year >= plan.idrFrom
    ? ' Income-driven repayment (pay a share of income above a threshold, rest forgiven after 20 years, modelled) can be chosen later from the loan panel.' : '';
  return `${plan.name}: ${Math.round(plan.annualRate * 1000) / 10}% a year (modelled) over ${plan.termMonths} monthly payments after you finish${plan.writeoffMonths ? `, anything left written off after ${plan.writeoffMonths / 12} years` : ''}.${idr}`;
}

const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
export const isStudentLoan = l => l?.narrativeKind === 'student';
export const isIncomeLoan = l => isStudentLoan(l) && l.repaymentKind === 'income';

/* Gross monthly income in the LOAN's money. Payroll deduction reads
   gross pay, like the real systems. No job = no income = no deduction;
   a student (any current enrolment) also pays nothing this month. */
export function studentLoanIncomeMonthly(S, loan) {
  if (S.education?.university || S.postgrad?.active) return { income: 0, why: 'student' };
  const gross = S.career?.employed ? Math.max(0, Number(S.career.job?.monthlyGross ?? S.career.job?.salaryLocal) || 0) : 0;
  if (!(gross > 0)) return { income: 0, why: 'unemployed' };
  return { income: Math.round(convertCurrency(gross, S.country, loan.country || S.country, S.year)), why: 'employed' };
}

/* THE quote. Settlement charges exactly `deduction`; the panel prints
   exactly these words. Pure read — quoting never mutates the loan. */
export function studentLoanMonthlyQuote(S, loan) {
  const country = loan.country || S.country;
  const abroad = S.country !== country;
  /* Modelled overseas threshold: 80% of the home threshold while living
     abroad (real UK overseas thresholds vary by country; one modelled
     factor, labelled). Repayment does not stop at the border. */
  const thresholdAnnual = Math.round(eraLocalCost(loan.thresholdAnnual2026 || 0, country, S.year) * (abroad ? 0.8 : 1));
  const thresholdMonthly = Math.round(thresholdAnnual / 12);
  const { income, why } = studentLoanIncomeMonthly(S, loan);
  const interest = Math.round(Math.max(0, Number(loan.balance) || 0) * ((Number(loan.annualRate) || 0) / 12));
  const due = Math.max(0, (Number(loan.balance) || 0) + interest);
  const deduction = Math.min(due, Math.round(Math.max(0, income - thresholdMonthly) * (Number(loan.rateAbove) || 0)));
  const monthsLeft = loan.writeoffMonths
    ? Math.max(0, loan.writeoffMonths - (Number(loan.monthsInRepayment) || 0)) : null;
  const words = deduction > 0
    ? `Student loan statement (modelled): balance ${formatMoney(loan.balance, country)}, interest this month ${formatMoney(interest, country)}, repayment ${formatMoney(deduction, country)} — ${Math.round((loan.rateAbove || 0) * 100)}% of your income above the ${formatMoney(thresholdAnnual, country)} a year threshold${abroad ? ' (modelled overseas threshold while you live abroad; repayment continues across the border)' : ''}. Balance after: ${formatMoney(due - deduction, country)}.${monthsLeft != null ? ` Anything left is written off in ${monthsLeft} month${monthsLeft === 1 ? '' : 's'}.` : ' There is no term write-off on this loan.'}`
    : `Student loan statement (modelled): balance ${formatMoney(loan.balance, country)}, interest this month ${formatMoney(interest, country)}, repayment ${formatMoney(0, country)} — ${why === 'student' ? 'you are studying, so nothing is taken' : why === 'unemployed' ? 'you have no job income, so nothing is taken and it is not arrears' : `your income is under the ${formatMoney(thresholdAnnual, country)} a year threshold, so nothing is taken`}. Balance after: ${formatMoney(due, country)}.${monthsLeft != null ? ` Anything left is written off in ${monthsLeft} month${monthsLeft === 1 ? '' : 's'}.` : ' There is no term write-off on this loan.'}`;
  return { deduction, interest, income, why, abroad, thresholdAnnual, thresholdMonthly, balanceAfter: due - deduction, monthsToWriteoff: monthsLeft, words };
}

function closeStudentLoan(S, loan, how, journalWords) {
  S.money.narrativeLoanHistory ??= [];
  S.money.narrativeLoanHistory.push({ ...loan, balance: 0, settled: true, closedHow: how });
  if (loan.inCollections) closeCollectionsDebt(S, loan, { journal: false });
  else if (how === 'repaid') recordRepaidLoan(S, loan);
  S.money.loans = S.money.loans.filter(x => x !== loan);
  if (journalWords) recordJournal(S, journalWords, 'money');
}

/* Death / permanent-disability discharge (modelled). Death ends the
   life, so this is the estate-side record; disability is hooked in
   settlement after a year on disability benefit. Bankruptcy does NOT
   discharge these loans — debtReliefTravel already excludes student
   loans from every route, and the statement words say so. */
export function dischargeStudentLoan(S, reason) {
  const loan = (S.money.loans || []).find(isStudentLoan);
  if (!loan || !(loan.balance > 0)) return { ok: false };
  const country = loan.country || S.country;
  const amount = Math.round(loan.balance);
  closeStudentLoan(S, loan, reason === 'death' ? 'discharged_death' : 'discharged_disability',
    reason === 'death'
      ? `The student loan balance of ${formatMoney(amount, country)} was cancelled at death (modelled); the estate does not repay it.`
      : `Your student loan balance of ${formatMoney(amount, country)} was discharged for permanent disability (modelled). Nothing more is owed on it.`);
  return { ok: true, amount };
}

/* One month of an income-contingent loan, called from the economyEngine
   loan loop INSTEAD of the generic fixed loop. Returns the household-
   money amount to take from netDelta (payroll deduction at home;
   direct payment abroad, where non-payment becomes arrears, never a
   silent skip). Mutates the loan; returns {household, closed}. */
export function settleIncomeStudentLoanMonth(S, loan, netDelta, summary) {
  const country = loan.country || S.country;
  loan.repaymentStartAbs ??= absMonth(S);
  const q = studentLoanMonthlyQuote(S, loan);
  loan.monthsInRepayment = (Number(loan.monthsInRepayment) || 0) + 1;
  loan.balance = Math.max(0, Math.round(loan.balance) + q.interest);
  if (q.interest > 0) recordLedgerEntry(S, householdAmount(S, q.interest, country), `Interest on ${loan.label}`, 'debt', 'loan', householdAmount(S, loan.balance, country));
  let household = 0;
  if (q.deduction > 0) {
    household = householdAmount(S, q.deduction, country);
    const canPay = (Number(S.money.cash) || 0) + (Number(S.money.savings) || 0) + netDelta >= household;
    if (q.abroad && !canPay) {
      /* Abroad there is no payroll to deduct from: a missed direct
         payment is arrears with a modelled charge, and the balance
         (with interest) stays owed. */
      const charge = Math.max(1, Math.round(q.deduction * 0.05));
      loan.arrears = (Number(loan.arrears) || 0) + q.deduction;
      loan.missedMonths = Math.min(12, (Number(loan.missedMonths) || 0) + 1);
      loan.balance += charge;
      recordLedgerEntry(S, householdAmount(S, charge, country), `Overseas student-loan arrears charge on ${loan.label}`, 'debt', 'loan', householdAmount(S, loan.balance, country));
      recordJournalCapped(S, `student_loan_overseas_arrears_${loan.id}`, [
        `You live abroad and did not pay the ${formatMoney(q.deduction, country)} student-loan repayment due this month (modelled overseas threshold ${formatMoney(q.thresholdAnnual, country)} a year). It is now arrears — ${formatMoney(loan.arrears, country)} behind — with a ${formatMoney(charge, country)} charge, and repayment does not stop because you moved.`], 'money', 3);
      household = 0;
    } else {
      loan.balance = Math.max(0, loan.balance - q.deduction);
      loan.totalRepaid = (Number(loan.totalRepaid) || 0) + q.deduction;
      loan.missedMonths = 0;
      if (loan.arrears > 0) loan.arrears = Math.max(0, loan.arrears - q.deduction);
      summary.debt += household;
    }
  }
  loan.lastStatement = { year: S.year, month: S.month, deduction: q.deduction, interest: q.interest, balance: loan.balance, words: q.words };
  loan.monthlyPayment = q.deduction;
  loan.remainingMonths = q.monthsToWriteoff != null ? Math.max(0, q.monthsToWriteoff - 1) : 600;
  if (loan.balance <= 0) {
    closeStudentLoan(S, loan, 'repaid', `Cleared loan in full: ${loan.label}. You repaid ${formatMoney(loan.totalRepaid || 0, country)} in total (modelled).`);
    return { household, closed: true };
  }
  if (loan.writeoffMonths && loan.monthsInRepayment >= loan.writeoffMonths) {
    const forgiven = Math.round(loan.balance);
    closeStudentLoan(S, loan, 'written_off',
      `Your student loan reached its modelled ${loan.writeoffMonths / 12}-year write-off: the remaining ${formatMoney(forgiven, country)} was cancelled. You had repaid ${formatMoney(loan.totalRepaid || 0, country)} over the term. Nothing more is owed.`);
    return { household, closed: true };
  }
  return { household, closed: false };
}

/* Fixed-schedule loans with a write-off tail (BAföG cap, CSN): the
   generic loop pays them; this is checked before it so the tail is
   cancelled at term instead of billing forever. Returns true when the
   loan was closed here. Clock runs only once repayment has started
   (the generic loop is not reached while deferred). */
export function settleFixedStudentLoanWriteoff(S, loan) {
  if (!isStudentLoan(loan) || loan.repaymentKind !== 'fixed' || !loan.writeoffMonths) return false;
  loan.repaymentStartAbs ??= absMonth(S);
  loan.monthsInRepayment = (Number(loan.monthsInRepayment) || 0) + 1;
  if (loan.monthsInRepayment < loan.writeoffMonths || !(loan.balance > 0)) return false;
  const country = loan.country || S.country;
  const forgiven = Math.round(loan.balance);
  closeStudentLoan(S, loan, 'written_off',
    `Your student loan reached its modelled ${loan.writeoffMonths / 12}-year limit: the remaining ${formatMoney(forgiven, country)} was cancelled. Nothing more is owed.`);
  return true;
}

/* Projected total still to be repaid at today's income (modelled,
   income held flat): the honest overpayment test. If the projection
   never clears the balance before write-off, voluntary payments buy
   back money that would have been cancelled. */
export function studentLoanProjection(S, loan) {
  if (!isIncomeLoan(loan) || !loan.writeoffMonths) return null;
  const q = studentLoanMonthlyQuote(S, loan);
  let balance = Math.max(0, Number(loan.balance) || 0), paid = 0;
  const months = Math.max(0, loan.writeoffMonths - (Number(loan.monthsInRepayment) || 0));
  for (let i = 0; i < months && balance > 0; i++) {
    balance += Math.round(balance * ((Number(loan.annualRate) || 0) / 12));
    const d = Math.min(balance, q.deduction);
    balance -= d; paid += d;
  }
  return { projectedPaid: paid, projectedWrittenOff: Math.max(0, Math.round(balance)), months, likelyWrittenOff: balance > 0 };
}

/* Voluntary overpayment / lump-sum settlement. Quote = charge: the
   amount is in the loan's money, cash pays the converted household
   amount, exactly the figure the words name. */
export function studentLoanOverpayQuote(S, loan, amount) {
  const country = loan.country || S.country;
  const amt = Math.min(Math.max(0, Math.round(Number(amount) || 0)), Math.max(0, Math.round(loan.balance)));
  const cashDue = householdAmount(S, amt, country);
  const proj = studentLoanProjection(S, loan);
  const warning = proj?.likelyWrittenOff && amt > 0
    ? `Warning (modelled): at your current income about ${formatMoney(proj.projectedWrittenOff, country)} of this loan would be written off in ${proj.months} months without extra payments, so paying ${formatMoney(amt, country)} now may cost you more than waiting for the write-off.`
    : null;
  return {
    amount: amt, cashDue, country, warning, projection: proj,
    words: amt >= Math.round(loan.balance) && amt > 0
      ? `Settle the student loan in full for ${formatMoney(amt, country)}${cashDue !== amt ? ` (${formatMoney(cashDue, S.country)} from your cash at today's rate)` : ''} (modelled).${warning ? ' ' + warning : ''}`
      : `Pay an extra ${formatMoney(amt, country)} off the student loan${cashDue !== amt ? ` (${formatMoney(cashDue, S.country)} from your cash at today's rate)` : ''} (modelled). ${formatMoney(Math.max(0, Math.round(loan.balance) - amt), country)} would still be owed.${warning ? ' ' + warning : ''}`,
  };
}

export function overpayStudentLoan(S, amount) {
  const loan = (S.money.loans || []).find(isStudentLoan);
  if (!loan) return { ok: false, msg: 'You have no student loan to overpay.' };
  const q = studentLoanOverpayQuote(S, loan, amount);
  if (!(q.amount > 0)) return { ok: false, msg: 'Choose a positive amount to pay off the student loan.' };
  if (S.money.cash < q.cashDue) return { ok: false, msg: `Paying ${formatMoney(q.amount, q.country)} off the student loan needs ${formatMoney(q.cashDue, S.country)} in cash; you have ${formatMoney(S.money.cash, S.country)}. Nothing changed.` };
  walletMove(S, -q.cashDue, 'Voluntary student-loan overpayment', 'bank');
  loan.balance = Math.max(0, Math.round(loan.balance) - q.amount);
  loan.totalRepaid = (Number(loan.totalRepaid) || 0) + q.amount;
  if (loan.repaymentKind === 'fixed') loan.monthlyPayment = fixedMonthlyPayment(loan.balance, loan.annualRate, Math.max(1, loan.remainingMonths || 60));
  const done = loan.balance <= 0;
  recordJournal(S, `You paid an extra ${formatMoney(q.amount, q.country)} off your student loan${q.cashDue !== q.amount ? ` (${formatMoney(q.cashDue, S.country)} from cash)` : ''} (modelled).${done ? ' It is now paid off.' : ` ${formatMoney(loan.balance, q.country)} is still owed.`}${q.warning ? ' ' + q.warning : ''}`, 'money');
  if (done) closeStudentLoan(S, loan, 'repaid', null);
  return { ok: true, quote: q, msg: done ? 'Student loan settled in full.' : `${formatMoney(q.amount, q.country)} paid off the student loan; ${formatMoney(loan.balance, q.country)} still owed.` };
}

/* Elect US income-driven repayment (or read why not). One-way modelled:
   switching back to the standard plan is not modelled. */
export function electIncomeRepayment(S) {
  const loan = (S.money.loans || []).find(isStudentLoan);
  if (!loan) return { ok: false, msg: 'You have no student loan.' };
  if (loan.repaymentKind === 'income') return { ok: false, msg: 'Your student loan already repays by income; nothing changes.' };
  const country = loan.country || S.country;
  if (country !== 'usa') return { ok: false, msg: `Income-driven repayment is a US federal option (modelled); your loan is from ${getCountry(country).name} and keeps its own terms.` };
  const plan = usaIdrPlan(S.year);
  if (!plan) return { ok: false, msg: `Income-driven repayment does not exist yet in ${S.year} (modelled from 1994). Your loan stays on the standard fixed schedule.` };
  Object.assign(loan, {
    repaymentKind: 'income', planId: plan.planId, planName: plan.name,
    thresholdAnnual2026: plan.thresholdAnnual2026, rateAbove: plan.rateAbove,
    writeoffMonths: plan.writeoffMonths, monthsInRepayment: 0, arrears: loan.arrears || 0,
    totalRepaid: loan.totalRepaid || 0, remainingMonths: plan.writeoffMonths, monthlyPayment: 0,
    label: `Student loan — ${plan.name}`,
  });
  delete loan.repaymentStartAbs;
  const msg = `You moved your student loan to income-driven repayment (modelled): 10% of income above ${formatMoney(eraLocalCost(plan.thresholdAnnual2026, 'usa', S.year), 'usa')} a year, nothing while you study or earn under it, interest 6% a year, and whatever is left forgiven after 20 years of repayment. Bankruptcy still does not clear this loan (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg };
}

/* Recompute the fixed payment after principal moves (withdrawal
   refund, repeat-year fee). Income loans have no fixed payment to
   recompute — the deduction is quoted monthly from income. */
export function refreshStudentLoanPayment(S, loan) {
  if (!loan) return 0;
  if (loan.repaymentKind === 'income') { loan.monthlyPayment = loan.lastStatement?.deduction || 0; return loan.monthlyPayment; }
  if (loan.repaymentKind === 'fixed') {
    let pay = fixedMonthlyPayment(loan.balance, loan.annualRate, Math.max(1, loan.remainingMonths || 60));
    const plan = studentLoanPlan(loan.country || S?.country, S?.year);
    if (plan?.monthlyCap2026) pay = Math.min(pay, Math.max(1, eraLocalCost(plan.monthlyCap2026, loan.country || S.country, S.year)));
    loan.monthlyPayment = pay; return pay;
  }
  loan.monthlyPayment = fixedMonthlyPayment(loan.balance, 0.06, 60); return loan.monthlyPayment;
}

/* The statement line for the loan panel / education screens. */
export function studentLoanStatementWords(S, loan) {
  const country = loan.country || S.country;
  if (!loan.repaymentKind) {
    return `Student loan (older terms, kept as booked): ${formatMoney(loan.balance, country)} owed, ${formatMoney(loan.monthlyPayment, country)} a month fixed, ${loan.remainingMonths} month${loan.remainingMonths === 1 ? '' : 's'} left. Bankruptcy does not clear this loan (modelled).`;
  }
  if (loan.repaymentKind === 'income') {
    const q = studentLoanMonthlyQuote(S, loan);
    return `${loan.planName}: ${formatMoney(loan.balance, country)} owed. ${q.words} Bankruptcy does not clear this loan (modelled); death or permanent disability does.`;
  }
  return `${loan.planName}: ${formatMoney(loan.balance, country)} owed, ${formatMoney(loan.monthlyPayment, country)} a month, ${loan.remainingMonths} month${loan.remainingMonths === 1 ? '' : 's'} left${loan.writeoffMonths ? `, anything left written off after ${loan.writeoffMonths / 12} years of repayment` : ''} (modelled). Bankruptcy does not clear this loan (modelled); death or permanent disability does.`;
}
