/* Weak22-B (2026-12-23): education completion residuals.
   Before: a loan-funded study-abroad reservation refunded into
   spendable cash while the whole loan stayed owed; an overseas
   postgraduate record carried no standing, funding or quoted
   extension fee, so a scholarship-funded repeat year abroad was
   free and a family-funded one billed the student's cash; thesis
   data/draft milestones signed themselves off by date under the
   warning line; corrections re-reviewed standing and could turn
   the quoted pass into a repeat year; the one-year quote promised
   a warning year the tick never gives; Egypt was quoted a student
   loan product it does not have, and 1970 applicants got CAS,
   Student Route and GIC names from decades later.
   After: refunds go to the lender first, funding follows the
   programme into repeat/corrections, milestones need a supervisor
   sign-off at passing standing, corrections pass as quoted, and
   quote, era and charge agree. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const tp = await import('../src/systems/tradesPostgrad.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const vm = await import('../src/systems/visaMigrationEngine.js');
const sap = await import('../src/systems/studyAbroadPlanning.js');
const { formatMoney } = await import('../src/data/countries.js');

function base(country = 'egy', year = 2026, age = 25) {
  const s = createNewLifeState({ country, seed: 11, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.month = 1; s.player.age = age;
  s.education.stage = 'completed';
  s.education.degrees = ['business'];
  s.education.academicSkill = 70; s.education.studyEffort = 'normal';
  s.education.languages = ['English (IELTS 8.0)'];
  s.money.cash = 5e7; s.money.savings = 0;
  s.legal.military.travelPermitted = true;
  if (s.legal.passports[0]) s.legal.passports[0].expiresYear = year + 10;
  return s;
}
const journalHas = (s, sentence) =>
  assert.ok(s.journal.some(j => j.text === sentence), `journal holds the whole sentence: ${sentence}`);

/* 1. Loan-funded reservation: withdrawal refunds the lender, not
      spendable cash; the balance left is owed and no longer deferred. */
{
  const s = base('gbr');
  const q = sap.studyAbroadQuote(s, 'deu', { level: 'masters', majorId: 'business', funding: 'loan' });
  assert.ok(q.ok, q.reason);
  assert.equal(q.extensionFeeDest, q.annualDest, 'the quoted extension fee is one year of the gross fee');
  assert.equal(q.correctionsFeeDest, Math.round(q.annualDest / 4), 'the quoted corrections fee is a quarter of it');
  assert.ok(q.standingLine.includes(`at ${formatMoney(q.extensionFeeDest, 'deu')}`),
    'the abroad quote states the extension fee before enrolment');
  const r = vm.applyStudyAbroad(s, 'deu', 'business', { level: 'masters', funding: 'loan' });
  assert.ok(r.ok && r.pending, r.msg);
  const loan = s.money.loans.find(l => l.narrativeKind === 'student');
  assert.equal(loan.balance, q.loanPrincipalPlayer, 'the loan is the quoted principal');
  const cashWaiting = s.money.cash;
  const w = vm.withdrawVisaApplication(s, 'study_abroad');
  assert.ok(w.ok, w.msg);
  /* The reservation is tuition (the loan) plus blocked-account and
     travel money the student put in: only that own share returns. */
  const ownShare = q.totalPlayer - q.loanPrincipalPlayer;
  assert.ok(ownShare > 0, 'the reservation holds own money above the loan');
  assert.equal(s.money.cash - cashWaiting, ownShare,
    'none of the borrowed reservation becomes spendable cash on withdrawal');
  assert.equal(loan.balance, 0, 'the lender is repaid the whole balance');
  assert.equal(s.money.loans.some(l => l.narrativeKind === 'student'), false,
    'the cleared loan leaves the owed list');
  journalHas(s, `The reserved ${formatMoney(q.totalPlayer, 'gbr')} went back to the lender: you withdrew the application before a decision. The student loan is cleared and your own ${formatMoney(ownShare, 'gbr')} share came back to your cash; none of the borrowed money is yours to spend.`);
}

/* 2. Refund above the balance: loan cleared, only the student's own
      share returns to cash. */
{
  const s = base('gbr');
  s.money.loans.push({ id: 'loan1', narrativeKind: 'student', label: 'Student loan, 6% annual (estimated)',
    country: 'gbr', amount: 4000, balance: 4000, monthlyPayment: 76, annualRate: 0.06,
    remainingMonths: 60, deferredEducation: true, deferredPendingStudy: true, missedMonths: 0 });
  const cash = s.money.cash;
  const back = vm.refundReservedStudyMoney(s,
    { reservedPlayer: 10000, reservedCountry: 'gbr', funding: 'loan', study: { dest: 'deu', level: 'masters' } },
    'the student visa was refused');
  assert.equal(back, 10000, 'the whole reservation is accounted for');
  assert.equal(s.money.cash - cash, 6000, 'only the own share above the balance returns to cash');
  assert.equal(s.money.loans.length, 0, 'the cleared loan leaves the owed list');
  assert.equal(s.money.narrativeLoanHistory.at(-1).settled, true, 'the cleared loan is on the settled record');
  journalHas(s, `The reserved ${formatMoney(10000, 'gbr')} went back to the lender: the student visa was refused. The student loan is cleared and your own ${formatMoney(6000, 'gbr')} share came back to your cash; none of the borrowed money is yours to spend.`);
}

/* 3. Scholarship-funded postgraduate abroad: the record carries
      standing/funding/quoted fees, and a weak final year repeats at
      the gross extension fee billed to the student, not free. */
{
  const s = base('egy');
  s.legal.citizenships = ['egy', 'gbr'];
  s.education.studyAwards = { [sap.studyAwardKey(s, 'gbr', 'masters')]:
    { awarded: true, year: 2026, dest: 'gbr', level: 'masters' } };
  const q = sap.studyAbroadQuote(s, 'gbr', { level: 'masters', majorId: 'business', funding: 'scholarship' });
  assert.ok(q.ok, q.reason);
  assert.equal(q.tuitionDest, 0, 'the award pays the course fee');
  const r = vm.applyStudyAbroad(s, 'gbr', 'business', { level: 'masters', funding: 'scholarship' });
  assert.ok(r.ok, r.msg);
  const p = s.postgrad.active;
  assert.equal(p.funding, 'scholarship', 'the overseas record names its funding');
  assert.equal(p.extensionFee, q.extensionFeeDest, 'the record carries the quoted extension fee');
  assert.equal(p.correctionsFee, q.correctionsFeeDest, 'the record carries the quoted corrections fee');
  assert.deepEqual(p.milestones, [], 'the record starts with no milestones met');
  s.education.studyEffort = 'coasting'; p.standing = 38;
  const cash = s.money.cash;
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.ok(s.postgrad.active, 'a weak final year repeats instead of awarding on elapsed time');
  assert.equal(cash - s.money.cash, q.extensionFeeDest,
    'the repeat year charges exactly the quoted gross extension fee, not nothing');
  journalHas(s, `You must repeat a year of ${p.label} at ${p.uniName}: standing under 40% (34%) in your final year, so the qualification is not awarded yet (modelled). The repeated year costs ${formatMoney(q.extensionFeeDest, 'gbr')} (modelled), paid by you: your scholarship paid the course fee, not a repeat or corrections.`);
}

/* 4. Family-funded repeat year bills the family; loan-funded
      corrections join the loan. Neither touches the student's cash. */
{
  const s = base('gbr');
  for (const id of [s.relations.fatherId, s.relations.motherId]) {
    s.people[id].alive = true; s.people[id].residenceCountry = 'gbr';
    s.people[id].career = { ...(s.people[id].career || {}), savingsLocal: 5e7, monthlyIncomeNative: 20000 };
  }
  s.education.academicSkill = 38; s.education.studyEffort = 'coasting';
  const q = cls.localPostgradQuote(s, 'masters_mba');
  assert.ok(cls.enrollPostgraduateProgram(s, 'masters_mba', 'family').ok);
  assert.equal(s.postgrad.active.funding, 'family', 'the local record names its funding');
  const cash = s.money.cash;
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.equal(s.money.cash, cash, 'a family-funded repeat year does not bill the student');
  journalHas(s, `You must repeat a year of ${q.label} at ${q.uniName}: standing under 40% (34%) in your final year, so the qualification is not awarded yet (modelled). Your family paid the repeated year fees (${formatMoney(q.extensionFee, 'gbr')}, modelled).`);
}
{
  const s = base('gbr');
  s.education.academicSkill = 43; s.education.studyEffort = 'normal';
  const q = cls.localPostgradQuote(s, 'masters_mba');
  assert.ok(cls.enrollPostgraduateProgram(s, 'masters_mba', 'loan').ok);
  const loan = s.money.loans.find(l => l.narrativeKind === 'student');
  const balance = loan.balance; const cash = s.money.cash;
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.equal(s.postgrad.active.monthsLeft, 3, 'corrections extend the programme by three months');
  assert.equal(loan.balance - balance, q.correctionsFee,
    'loan-funded corrections join the loan at the quoted corrections fee');
  assert.equal(s.money.cash, cash, 'loan-funded corrections do not bill cash');
}

/* 5. Corrections pass as quoted: coasting through them does not
      re-review standing into a repeat year. */
{
  const s = base('gbr');
  s.education.academicSkill = 43; s.education.studyEffort = 'normal';
  assert.ok(cls.enrollPostgraduateProgram(s, 'masters_mba', 'cash').ok);
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.equal(s.postgrad.active.standing, 44, 'a 44% final standing goes to corrections');
  s.education.studyEffort = 'coasting';
  assert.equal(tp.tickPostgradMonthly(s), 'continuing');
  assert.equal(tp.tickPostgradMonthly(s), 'continuing');
  assert.equal(tp.tickPostgradMonthly(s), 'ready',
    'submitting corrections passes, as the quote promised');
  assert.equal(s.postgrad.active.standing, 44, 'standing is not re-reviewed after corrections');
  assert.deepEqual(s.postgrad.active.milestones, ['proposal', 'data', 'draft', 'viva'],
    'every milestone is signed off before the award');
}

/* 6. Supervisor sign-off: data/draft milestones wait under the
      warning line and land when standing recovers. */
{
  const s = base('deu');
  s.postgrad.completed = [{ tier: 'masters_mba', label: "Master's", year: 2025 }];
  s.education.academicSkill = 20; s.education.studyEffort = 'coasting';
  assert.ok(cls.enrollPostgraduateProgram(s, 'fellowship_phd', 'cash').ok);
  for (let i = 0; i < 18; i++) tp.tickPostgradMonthly(s);
  assert.deepEqual(s.postgrad.active.milestones, ['proposal'],
    'the data milestone is not signed off at 20% standing by date alone');
  journalHas(s, `Your supervisor has not signed off the next research milestone on your ${s.postgrad.active.label}: your standing is 20%, under the 40% line, so the work is not yet at the standard to pass it (modelled). It is reviewed again when your standing recovers.`);
  s.postgrad.active.standing = 80; s.education.studyEffort = 'hard';
  tp.tickPostgradMonthly(s);
  assert.deepEqual(s.postgrad.active.milestones, ['proposal', 'data'],
    'the held milestone lands once standing recovers');
}

/* 7. Era and country truth in the quote: no loan product where none
      exists, no CAS/Student Route/GIC before their years. */
{
  const egy = base('egy');
  assert.equal(sap.studyAbroadQuote(egy, 'gbr', { level: 'masters', majorId: 'business', funding: 'loan' }).reason,
    'There is no student-loan product in Egypt in 2026, so a loan cannot fund this course. Pay from cash, family or a scholarship.',
    'the quote locks a loan Egypt does not offer, in the words the tap would refuse with');
  const gbr85 = base('gbr', 1985);
  assert.equal(sap.studyAbroadQuote(gbr85, 'deu', { level: 'masters', majorId: 'business', funding: 'loan' }).reason,
    'There is no student-loan product in the United Kingdom in 1985, so a loan cannot fund this course. Pay from cash, family or a scholarship.',
    'UK student loans did not exist in 1985');
  const s70 = base('egy', 1970);
  const q70 = sap.studyAbroadQuote(s70, 'gbr', { level: 'masters', majorId: 'business', funding: 'self' });
  assert.equal(q70.visaName, 'UK student visa', 'no Student Route or CAS in 1970');
  assert.equal(vm.studyConfirmationName('gbr', 1970), 'university acceptance letter');
  assert.equal(vm.studyConfirmationName('gbr', 2026), 'CAS (Confirmation of Acceptance for Studies)');
  assert.equal(vm.studyConfirmationName('can', 1990), 'letter of acceptance and proof of funds');
  assert.equal(vm.studyConfirmationName('aus', 1990), 'university acceptance letter');
  const can90 = sap.studyAbroadQuote(base('egy', 1990), 'can', { level: 'masters', majorId: 'business', funding: 'self' });
  assert.equal(can90.blockedDest, 0, 'no GIC escrow before the 2010s');
  assert.equal(can90.visaName, 'Canadian study permit (letter of acceptance and proof of funds)');
  const can26 = sap.studyAbroadQuote(base('egy'), 'can', { level: 'masters', majorId: 'business', funding: 'self' });
  assert.ok(can26.blockedDest > 0, 'the GIC escrow applies in its own era');
}

/* 8. A refused/withdrawn scholarship application does not spend the
      award: it is carried to the decision year. */
{
  const s = base('egy');
  s.education.studyAwards = { [sap.studyAwardKey(s, 'gbr', 'masters')]:
    { awarded: true, year: 2026, dest: 'gbr', level: 'masters' } };
  const r = vm.applyStudyAbroad(s, 'gbr', 'business', { level: 'masters', funding: 'scholarship' });
  assert.ok(r.ok && r.pending, r.msg);
  s.year = 2027;
  const w = vm.withdrawVisaApplication(s, 'study_abroad');
  assert.ok(w.ok, w.msg);
  assert.equal(s.education.studyAwards[sap.studyAwardKey(s, 'gbr', 'masters')]?.awarded, true,
    'the unused award is carried to 2027 instead of expiring with the application');
  journalHas(s, 'Your overseas university fees award for the United Kingdom was not used, so it is carried to 2027: you withdrew the application before a decision.');
}

console.log('weak22-b postgrad/refund OK');
