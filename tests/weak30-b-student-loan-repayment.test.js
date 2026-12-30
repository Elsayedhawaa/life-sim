import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { bookNarrativeLoan, narrativeLoanQuote, studentLoanOpen } from '../src/systems/narrativeLoans.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { debtInventory } from '../src/systems/debtReliefTravel.js';
import {
  STUDENT_LOAN_SYSTEMS, studentLoanPlan, studentLoanTermsWords, studentLoanMonthlyQuote,
  studentLoanOverpayQuote, overpayStudentLoan, electIncomeRepayment, dischargeStudentLoan,
  studentLoanStatementWords, studentLoanProjection,
} from '../src/systems/studentLoanRepayment.js';

function base(country = 'gbr', year = 2026, age = 30) {
  const s = createNewLifeState({ country, seed: 7, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.month = 3; s.player.age = age;
  s.money.cash = 1000000; s.money.savings = 0;
  s.career.employed = false; s.career.job = null;
  return s;
}
function book(s, amount) {
  s.education.university = { name: 'Fixture University' };
  const r = bookNarrativeLoan(s, 'student', amount);
  assert.ok(r.ok, 'student loan books');
  s.education.university = null;
  return r.loan;
}
const journalHas = (s, sentence) => s.journal.some(j => (j.text || j.msg || '') === sentence);

/* 1. All 18 countries have one honest row; no phantom product where
      there is no system, and origination agrees with the registry. */
assert.equal(COUNTRY_IDS.length, 18);
assert.deepEqual(Object.keys(STUDENT_LOAN_SYSTEMS).sort(), [...COUNTRY_IDS].sort());
for (const c of COUNTRY_IDS) {
  const sys = STUDENT_LOAN_SYSTEMS[c];
  const s = base(c);
  if (sys.kind === 'none') {
    assert.equal(studentLoanOpen(s), false, c + ': no product offered');
    assert.equal(narrativeLoanQuote(s, 'student', 10000), null, c + ': no quote invented');
    assert.equal(studentLoanTermsWords(s), sys.words, c + ': plain words');
  } else {
    assert.equal(studentLoanOpen(s), true, c + ': product open in 2026');
    assert.ok(studentLoanPlan(c, 2026), c + ': plan exists');
  }
}
assert.equal(studentLoanTermsWords(base('egy')),
  'Egypt has no state student-loan system in this game: university is paid from cash, family or a scholarship, and no repayment product is invented.');

/* 2. Era gates: UK mortgage-style before 1998, Plan 1 1998, Plan 2
      2012, Plan 5 2023; HELP 1989; US IDR not before 1994. */
assert.equal(studentLoanPlan('gbr', 1995).planId, 'gbr-mortgage');
assert.equal(studentLoanPlan('gbr', 1995).kind, 'fixed');
assert.equal(studentLoanPlan('gbr', 1998).planId, 'gbr-plan1');
assert.equal(studentLoanPlan('gbr', 1998).writeoffMonths, 300);
assert.equal(studentLoanPlan('gbr', 2012).planId, 'gbr-plan2');
assert.equal(studentLoanPlan('gbr', 2012).writeoffMonths, 360);
assert.equal(studentLoanPlan('gbr', 2026).planId, 'gbr-plan5');
assert.equal(studentLoanOpen(base('aus', 1988)), false);
assert.equal(studentLoanOpen(base('aus', 1989)), true);
assert.equal(studentLoanOpen(base('gbr', 1989)), false);
assert.equal(studentLoanOpen(base('gbr', 1990)), true);
{
  const s = base('usa', 1990); const loan = book(s, 20000);
  assert.equal(electIncomeRepayment(s).ok, false);
  assert.equal(electIncomeRepayment(s).msg,
    'Income-driven repayment does not exist yet in 1990 (modelled from 1994). Your loan stays on the standard fixed schedule.');
  assert.equal(loan.repaymentKind, 'fixed');
}

/* 3. UK income-contingent: below threshold pays exactly 0, above pays
      exactly 9% of the excess, quote = settlement, whole statement. */
{
  const s = base('gbr'); const loan = book(s, 30000);
  assert.equal(loan.planId, 'gbr-plan5');
  assert.equal(loan.monthlyPayment, 0);
  s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 2000 };
  let q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.thresholdAnnual, 25000);
  assert.equal(q.deduction, 0, 'below threshold pays 0');
  assert.equal(q.words,
    'Student loan statement (modelled): balance 30,000 GBP, interest this month 113 GBP, repayment 0 GBP — your income is under the 25,000 GBP a year threshold, so nothing is taken. Balance after: 30,113 GBP. Anything left is written off in 360 months.');
  settleHouseholdMonth(s);
  assert.equal(loan.balance, 30113, 'settlement = quote: interest only');
  assert.equal(loan.missedMonths, 0, 'under threshold is never arrears');
  assert.equal(loan.inCollections, undefined);

  s.month++; s.career.job.monthlyGross = 4000;
  q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.deduction, 173, '9% of (4000 - 2083) = 173');
  assert.equal(q.words,
    'Student loan statement (modelled): balance 30,113 GBP, interest this month 113 GBP, repayment 173 GBP — 9% of your income above the 25,000 GBP a year threshold. Balance after: 30,053 GBP. Anything left is written off in 359 months.');
  settleHouseholdMonth(s);
  assert.equal(loan.balance, q.balanceAfter, 'settlement charges exactly the quoted deduction');
  assert.equal(loan.totalRepaid, 173);
  assert.equal(loan.lastStatement.words, q.words, 'statement line is the quote, word for word');

  /* Unemployed and student months take nothing and are not arrears. */
  s.month++; s.career.employed = false; s.career.job = null;
  q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.deduction, 0);
  assert.ok(q.words.includes('you have no job income, so nothing is taken and it is not arrears'));
  const before = loan.balance;
  settleHouseholdMonth(s);
  assert.equal(loan.balance, before + q.interest);
  assert.equal(loan.missedMonths, 0);
  s.month++; s.education.university = { name: 'Another Course' };
  s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 9000 };
  q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.deduction, 0, 'no repayment while a student, even earning');
  assert.ok(q.words.includes('you are studying, so nothing is taken'));
}

/* 4. Write-off at term: the remainder is cancelled, journalled whole,
      and the loan leaves the books. */
{
  const s = base('gbr'); const loan = book(s, 30000);
  loan.monthsInRepayment = 359; /* one month from the 30-year term */
  settleHouseholdMonth(s); /* unemployed: pays 0, term arrives */
  assert.equal(s.money.loans.some(l => l.narrativeKind === 'student'), false);
  const hist = s.money.narrativeLoanHistory.at(-1);
  assert.equal(hist.closedHow, 'written_off');
  assert.ok(journalHas(s,
    'Your student loan reached its modelled 30-year write-off: the remaining 30,113 GBP was cancelled. You had repaid 0 GBP over the term. Nothing more is owed.'));
}

/* 5. Australia HELP: income-contingent, no term write-off, said plainly. */
{
  const s = base('aus'); const loan = book(s, 40000);
  assert.equal(loan.planId, 'aus-help');
  assert.equal(loan.writeoffMonths, null);
  assert.equal(studentLoanTermsWords(s),
    'Australian HELP loan (modelled): you repay 8% of income above 54,435 AUD a year (modelled threshold), nothing while you study or earn under it, interest 3% a year (modelled), with no term write-off — it is cancelled only at death or permanent disability (modelled).');
  s.career.employed = true; s.career.job = { title: 'Nurse', monthlyGross: 6000 };
  const q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.thresholdMonthly, 4536);
  assert.equal(q.deduction, 117, '8% of (6000 - 4536) = 117');
  assert.ok(q.words.endsWith('There is no term write-off on this loan.'));
  loan.monthsInRepayment = 600;
  settleHouseholdMonth(s);
  assert.ok(s.money.loans.some(l => l === loan), 'HELP is not written off after 50 years');
}

/* 6. USA: standard fixed by default (unemployed still billed, as the
      old judge test pins), IDR electable and then income-based. */
{
  const s = base('usa'); const loan = book(s, 15000);
  assert.equal(loan.repaymentKind, 'fixed');
  assert.equal(loan.remainingMonths, 60);
  settleHouseholdMonth(s);
  assert.ok(loan.balance < 15000 && loan.remainingMonths === 59, 'standard plan bills on schedule');
  const r = electIncomeRepayment(s);
  assert.ok(r.ok);
  assert.equal(r.msg,
    'You moved your student loan to income-driven repayment (modelled): 10% of income above 22,590 USD a year, nothing while you study or earn under it, interest 6% a year, and whatever is left forgiven after 20 years of repayment. Bankruptcy still does not clear this loan (modelled).');
  s.month++;
  const q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.deduction, 0, 'IDR takes nothing while unemployed');
  const before = loan.balance;
  settleHouseholdMonth(s);
  assert.equal(loan.balance, before + q.interest);
  assert.equal(loan.missedMonths, 0);
  assert.equal(electIncomeRepayment(s).msg, 'Your student loan already repays by income; nothing changes.');
}

/* 7. Fixed-schedule countries keep a schedule: Canada 5%/60, Germany
      interest-free capped with a 20-year tail, Sweden 1.5%/120. */
{
  const can = base('can'); const cl = book(can, 20000);
  assert.equal(cl.annualRate, 0.05); assert.equal(cl.remainingMonths, 60);
  assert.ok(cl.monthlyPayment > 0);
  const deu = base('deu'); const dl = book(deu, 40000);
  assert.equal(dl.annualRate, 0);
  assert.equal(dl.monthlyPayment, 130, 'BAföG monthly cap (modelled)');
  dl.monthsInRepayment = 239;
  settleHouseholdMonth(deu);
  assert.equal(deu.money.loans.length, 0, 'BAföG tail cancelled at 20 years');
  assert.ok(journalHas(deu,
    'Your student loan reached its modelled 20-year limit: the remaining 40,000 EUR was cancelled. Nothing more is owed.'));
  const swe = base('swe'); const sl = book(swe, 120000);
  assert.equal(sl.annualRate, 0.015); assert.equal(sl.remainingMonths, 120);
}

/* 8. Voluntary overpayment: quote = charge, and the write-off warning
      fires when the balance would mostly be cancelled anyway. */
{
  const s = base('gbr'); const loan = book(s, 45000);
  s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 2600 };
  const proj = studentLoanProjection(s, loan);
  assert.equal(proj.likelyWrittenOff, true, 'small deduction, big balance: write-off likely');
  const q = studentLoanOverpayQuote(s, loan, 45000);
  assert.equal(q.cashDue, 45000);
  assert.ok(q.warning.startsWith('Warning (modelled): at your current income about '));
  assert.ok(q.warning.includes('may cost you more than waiting for the write-off.'));
  assert.ok(q.words.includes(q.warning), 'the warning is on the quote the player reads');
  const cash = s.money.cash;
  const r = overpayStudentLoan(s, 5000);
  assert.ok(r.ok);
  assert.equal(s.money.cash, cash - 5000, 'charge = quote');
  assert.equal(loan.balance, 40000);
  assert.ok(s.journal.some(j => (j.text || '').startsWith(
    'You paid an extra 5,000 GBP off your student loan (modelled). 40,000 GBP is still owed. Warning (modelled):')));
  /* Lump-sum settle: exact balance, loan closed. */
  const r2 = overpayStudentLoan(s, 999999);
  assert.ok(r2.ok);
  assert.equal(r2.msg, 'Student loan settled in full.');
  assert.equal(s.money.loans.length, 0);
  assert.equal(s.money.cash, cash - 45000);
  /* A high earner who will clear it anyway gets no warning. */
  const rich = base('gbr'); const rl = book(rich, 10000);
  rich.career.employed = true; rich.career.job = { title: 'Director', monthlyGross: 9000 };
  assert.equal(studentLoanProjection(rich, rl).likelyWrittenOff, false);
  assert.equal(studentLoanOverpayQuote(rich, rl, 10000).warning, null);
  /* Not enough cash: refused whole, nothing moves. */
  const poor = base('gbr'); const pl = book(poor, 10000); poor.money.cash = 100;
  assert.equal(overpayStudentLoan(poor, 5000).ok, false);
  assert.equal(pl.balance, 10000); assert.equal(poor.money.cash, 100);
}

/* 9. Moving abroad: repayment continues on the modelled overseas
      threshold; non-payment abroad is arrears with a charge. */
{
  const s = base('gbr'); const loan = book(s, 30000);
  s.country = 'egy'; /* now living in Egypt, loan still GBP */
  s.career.employed = true; s.career.job = { title: 'Clerk', employer: 'Cairo Office', monthlyGross: 200000 };
  s.legal.citizenships = ['gbr', 'egy'];
  const q = studentLoanMonthlyQuote(s, loan);
  assert.equal(q.abroad, true);
  assert.equal(q.thresholdAnnual, 20000, 'modelled overseas threshold is 80% of 25,000');
  assert.ok(q.deduction > 0, 'repayment continues across the border');
  assert.ok(q.words.includes('(modelled overseas threshold while you live abroad; repayment continues across the border)'));
  const before = loan.balance;
  settleHouseholdMonth(s);
  assert.equal(loan.balance, before + q.interest - q.deduction, 'paid from abroad, exact');
  /* Cannot pay abroad: arrears, charge, journal — never a silent skip. */
  s.month++; s.money.cash = -500000; s.money.savings = 0;
  const q2 = studentLoanMonthlyQuote(s, loan);
  const bal2 = loan.balance;
  settleHouseholdMonth(s);
  assert.equal(loan.arrears, q2.deduction);
  assert.equal(loan.balance, bal2 + q2.interest + Math.max(1, Math.round(q2.deduction * 0.05)));
  assert.ok(s.journal.some(j => (j.text || '').includes('repayment does not stop because you moved')));
}

/* 10. Bankruptcy does not discharge it; death/disability does. */
{
  const s = base('usa'); const loan = book(s, 20000);
  const inv = debtInventory(s);
  assert.ok(inv.excluded.some(e => e.why.includes('student')), 'student loan excluded from debt-relief routes');
  assert.ok(studentLoanStatementWords(s, loan).includes('Bankruptcy does not clear this loan (modelled); death or permanent disability does.'));
  const r = dischargeStudentLoan(s, 'disability');
  assert.ok(r.ok); assert.equal(r.amount, 20000);
  assert.equal(s.money.loans.length, 0);
  assert.ok(journalHas(s,
    'Your student loan balance of 20,000 USD was discharged for permanent disability (modelled). Nothing more is owed on it.'));
  const s2 = base('gbr'); book(s2, 12000);
  dischargeStudentLoan(s2, 'death');
  assert.ok(journalHas(s2,
    'The student loan balance of 12,000 GBP was cancelled at death (modelled); the estate does not repay it.'));
  /* A year on disability benefit discharges it in settlement. */
  const s3 = base('gbr'); book(s3, 12000);
  s3.medical.conditions = [{ id: 'lung_cancer', label: 'Lung cancer', severity: 'severe', chronic: true, sinceYear: 2025 }];
  s3.disabilityBenefit = { episodeKey: 'cond:lung_cancer:2025', active: true, monthsPaid: 12, amount: 1000, waitedFrom: 2025 * 12 + 1, lastIdx: 2026 * 12 + 2 };
  settleHouseholdMonth(s3);
  assert.equal(s3.money.loans.length, 0, 'disability discharge hooks settlement');
}

/* 11. Old-save safety: a legacy loan with no plan stamp keeps its old
       fixed terms and says so; it is never silently converted. */
{
  const s = base('gbr');
  s.money.loans.push({ id: 'legacy1', narrativeKind: 'student', label: 'Student loan, 6% annual',
    country: 'gbr', balance: 9000, amount: 9000, monthlyPayment: 174, annualRate: 0.06,
    remainingMonths: 60, amortizedTerm: true, deferredEducation: true, missedMonths: 0 });
  const loan = s.money.loans[0];
  assert.equal(studentLoanStatementWords(s, loan),
    'Student loan (older terms, kept as booked): 9,000 GBP owed, 174 GBP a month fixed, 60 months left. Bankruptcy does not clear this loan (modelled).');
  settleHouseholdMonth(s);
  assert.ok(loan.balance < 9000, 'legacy loan still bills its fixed payment');
  assert.equal(loan.repaymentKind, undefined, 'never retroactively converted');
}

/* 12. Statement words name the plan, balance and threshold where
       student finance lives (the loan panel reads this). */
{
  const s = base('gbr'); const loan = book(s, 30000);
  const words = studentLoanStatementWords(s, loan);
  assert.ok(words.startsWith('UK Plan 5 income-contingent loan (modelled; write-off modelled at 30 years): 30,000 GBP owed. Student loan statement (modelled):'));
  assert.ok(words.endsWith('Bankruptcy does not clear this loan (modelled); death or permanent disability does.'));
}

/* 13. The panel actually renders where loans live (finance > banks),
       with the overpay/settle buttons and the warning on screen. */
{
  const { renderFinanceTabHtml } = await import('../src/ui/views.js');
  const s = base('gbr'); book(s, 45000);
  s.career.employed = true; s.career.job = { title: 'Clerk', employer: 'Office', monthlyGross: 2600 };
  const html = renderFinanceTabHtml(s, { finSub: 'banks' });
  assert.ok(html.includes('data-action="student-loan-overpay"'), 'overpay button renders');
  assert.ok(html.includes('Settle student loan in full (45,000 GBP cash)'), 'settle quote renders');
  assert.ok(html.includes('Warning (modelled): at your current income about'), 'write-off warning renders');
  assert.ok(html.includes('UK Plan 5 income-contingent loan'), 'plan statement renders');
}

console.log('weak30-b student-loan repayment: 18-country registry, era plans, income-contingent quote=settlement, write-off, HELP, USA IDR, fixed schedules, overpay warning, overseas arrears, discharge, legacy terms pass');
