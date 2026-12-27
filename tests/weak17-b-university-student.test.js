import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { applyToUniversity, applyScholarship, tickUniversityAndConscriptionMonthly, universityAffordability } from '../src/systems/careerEducationEngine.js';
import { monthlyUniversityTuition, settleLoanOnWithdrawal } from '../src/systems/educationFunding.js';
import { studentLoanDeferred, bookNarrativeLoan } from '../src/systems/narrativeLoans.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { localPostgradQuote, enrollPostgraduateProgram } from '../src/systems/completeLifeSystems.js';
import { getUniversitiesFor } from '../src/data/institutions.js';

function base(country = 'gbr', seed = 55, year = 2026, age = 18) {
  const s = createNewLifeState({ country, seed, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.player.age = age;
  s.education.stage = 'graduated_high';
  s.education.highSchoolScore = 99; s.education.academicSkill = 99;
  s.education.languages.push('English (IELTS 8.0)');
  s.familyTier = 'working'; s.money.cash = 1e8;
  return s;
}
function advanceMonths(s, n) {
  for (let i = 0; i < n; i++) {
    const idx = s.year * 12 + s.month + 1;
    s.year = Math.floor((idx - 1) / 12); s.month = (idx - 1) % 12 + 1;
    tickUniversityAndConscriptionMonthly(s);
  }
}

/* 1. No student-loan product, no free degree: the loan route refuses
      before enrolment in Egypt and enrols/charges nothing. */
{
  const s = base('egy');
  const uni = getUniversitiesFor('egy', 2026)[0];
  const r = applyToUniversity(s, uni.id, 'cs', 'loan');
  assert.equal(r.ok, false, 'loan funding is refused where no student-loan product exists');
  assert.equal(r.msg, 'There is no student-loan product in Egypt in 2026. Pay from cash, family or a scholarship.',
    'the refusal names the missing product, the country and the year');
  assert.equal(s.education.university, null, 'a refused loan enrols nobody');
  assert.equal(s.money.loans.length, 0, 'a refused loan books no debt');
  s.money.cash = 0;
  const pricey = getUniversitiesFor('egy', 2026).slice().sort((a, b) => (b.annualTuition2026 || 0) - (a.annualTuition2026 || 0))[0];
  const aff = universityAffordability(s, pricey, 'cs');
  assert.ok(aff.paths.some(p => p === 'There is no student-loan product in Egypt in 2026, so a loan cannot cover these fees.'),
    'the affordability paths say the same thing the engine does');
}

/* 2. A real loan books exactly the quoted principal, a held partial
      award halves it and is spent, and deferral belongs to that degree. */
{
  const s = base('gbr');
  s.education.awardedScholarship = { schId: 'reach_oxford', coverage: 'partial', wonYear: 2026 };
  const aff = universityAffordability(s, getUniversitiesFor('gbr', 2026).find(u => u.id === 'gbr_ucl'), 'cs');
  const r = applyToUniversity(s, 'gbr_ucl', 'cs', 'loan');
  assert.ok(r.ok, r.msg);
  const loan = s.money.loans.find(l => l.narrativeKind === 'student');
  assert.ok(loan, 'the loan is actually booked');
  assert.equal(loan.balance, Math.round(aff.annualTuition * 3 * 0.5),
    'the booked principal is the degree fees minus the half the award covers');
  assert.equal(s.education.awardedScholarship, null, 'the award is spent on this degree, not kept for another');
  assert.equal(monthlyUniversityTuition(s), 0, 'loan funding bills no monthly tuition on top');
  assert.equal(studentLoanDeferred(s, loan), true, 'payments wait during the degree the loan funded');
  const bal = loan.balance;
  settleHouseholdMonth(s);
  assert.equal(loan.balance, bal, 'no payment or interest lands while enrolled in the funded degree');
  /* Withdraw in the first year: unused years go back to the lender. */
  s.education.university.elapsedMonths = 3;
  const returned = settleLoanOnWithdrawal(s, s.education.university);
  assert.ok(returned > 0, 'withdrawing returns the unused years to the lender');
  assert.equal(loan.balance, Math.round(aff.annualTuition * 0.5),
    'only the first started year stays owed after leaving in month three');
  s.education.university = null; s.education.degrees = ['cs']; s.education.stage = 'completed';
  s.education.academicSkill = 99;
  const r2 = applyToUniversity(s, 'gbr_ucl', 'business', 'self');
  assert.ok(r2.ok, r2.msg);
  assert.equal(studentLoanDeferred(s, loan), false,
    'a later degree does not re-defer the old loan interest-free');
}

/* 3. Effort and work move standing; weak years warn, repeat, dismiss. */
{
  const s = base('gbr');
  assert.ok(applyToUniversity(s, 'gbr_ucl', 'cs', 'self').ok);
  s.education.academicSkill = 50; s.education.studyEffort = 'hard';
  advanceMonths(s, 12);
  assert.equal(Math.round(s.education.academicSkill), 53,
    'a year of hard study lifts university standing by three points (modelled)');
  s.education.studyEffort = 'coasting';
  s.career.employed = true; s.career.job = { title: 'Clerk', weeklyHours: 40, hoursPerWeek: 40 };
  advanceMonths(s, 12);
  assert.equal(Math.round(s.education.academicSkill), 46,
    'coasting beside a full-time job drops standing by seven points in a year (modelled)');
  const w = base('gbr');
  assert.ok(applyToUniversity(w, 'gbr_ucl', 'cs', 'self').ok);
  w.education.academicSkill = 45; w.education.studyEffort = 'coasting';
  w.career.employed = true; w.career.job = { title: 'Clerk', weeklyHours: 40, hoursPerWeek: 40 };
  advanceMonths(w, 12); /* 45-7=38, weak year one */
  assert.ok(w.journal.some(j => /Academic warning at UCL/.test(j.text || '')),
    'the first weak year is a named academic warning');
  assert.ok(w.education.university, 'a warning alone does not end the degree');
  advanceMonths(w, 12); /* 38-7=31, second weak year: repeat */
  assert.ok(w.journal.some(j => /must repeat a year/.test(j.text || '')),
    'a second weak year repeats a year instead of progressing');
  advanceMonths(w, 12); /* still weak after the repeat: dismissal */
  assert.equal(w.education.university, null, 'standing still weak after a repeat ends the place');
  assert.ok(w.journal.some(j => /Dismissed from UCL/.test(j.text || '')),
    'dismissal is journalled in plain words');
  assert.ok(!w.education.degrees.includes('cs'), 'a dismissed student holds no degree');
}

/* 4. A final year under the line does not graduate on elapsed time. */
{
  const s = base('gbr');
  assert.ok(applyToUniversity(s, 'gbr_ucl', 'cs', 'self').ok);
  s.education.academicSkill = 60; s.education.studyEffort = 'normal';
  advanceMonths(s, 24);
  s.education.academicSkill = 38; s.education.studyEffort = 'coasting';
  advanceMonths(s, 12); /* final boundary at 34: repeat, no degree yet */
  assert.ok(s.education.university, 'a weak final year repeats instead of graduating');
  assert.ok(!s.education.degrees.includes('cs'), 'no degree is awarded for a failed final year');
  s.education.academicSkill = 70; s.education.studyEffort = 'hard';
  advanceMonths(s, 12);
  assert.ok(s.education.degrees.includes('cs'), 'passing the repeated year graduates');
}

/* 5. Parents stop paying at 30 in the engine, not only on the screen. */
{
  const s = base('gbr', 55, 2026, 45);
  s.familyTier = 'wealthy';
  for (const id of [s.relations.fatherId, s.relations.motherId]) {
    s.people[id].alive = true; s.people[id].career.savingsLocal = 1e7;
  }
  const r = applyToUniversity(s, 'gbr_ucl', 'cs', 'family');
  assert.equal(r.ok, false, 'family funding is refused at 45 however rich the parents are');
  assert.equal(r.msg, 'At your age university fees are your own bill; your parents no longer pay for a degree.',
    'the refusal names the age rule');
  assert.equal(s.education.university, null, 'the refused family route enrols nobody');
}

/* 6. One held award at a time; awards lapse after three years. */
{
  const s = base('egy');
  s.education.awardedScholarship = { schId: 'sawiris', coverage: 'full', wonYear: 2026 };
  const r = applyScholarship(s, 'sawiris');
  assert.equal(r.ok, false, 'a second application is refused while an award is held');
  assert.match(r.msg, /one award at a time,/,
    'the refusal says one award at a time instead of silently overwriting the first');
  assert.equal(s.education.awardedScholarship.schId, 'sawiris', 'the held award is untouched');
  const stale = base('gbr');
  stale.education.awardedScholarship = { schId: 'reach_oxford', coverage: 'full', wonYear: 2020 };
  const aff = universityAffordability(stale, getUniversitiesFor('gbr', 2026).find(u => u.id === 'gbr_ucl'), 'cs');
  assert.notEqual(aff.short, 'scholarship pays it in full',
    'an award won six years ago no longer pays fees in full');
  const legacy = base('gbr');
  legacy.education.awardedScholarship = { schId: 'reach_oxford', coverage: 'full' };
  const affLegacy = universityAffordability(legacy, getUniversitiesFor('gbr', 2026).find(u => u.id === 'gbr_ucl'), 'cs');
  assert.equal(affLegacy.short, 'scholarship pays it in full',
    'a legacy award with no won year is grandfathered as live');
}

/* 7. A second degree reads university standing, not the school score. */
{
  const s = base('gbr', 55, 2026, 40);
  s.education.degrees = ['cs']; s.education.stage = 'completed';
  s.education.highSchoolScore = 99; s.education.academicSkill = 45;
  const r = applyToUniversity(s, 'gbr_ucl', 'business', 'self');
  assert.equal(r.ok, false, 'a 99 school score from decades ago does not open a second degree at UCL');
  assert.match(r.msg, /Your university standing is about 45%,/,
    'the refusal names the university standing it read');
  s.education.academicSkill = 99;
  assert.ok(applyToUniversity(s, 'gbr_ucl', 'business', 'self').ok,
    'strong university standing does open the second degree');
}

/* 8. Postgraduate minimum is basket-priced and era-scaled, not market FX. */
{
  const egy = base('egy', 55, 2026, 28);
  egy.education.degrees = ['cs']; egy.education.stage = 'completed';
  const q = localPostgradQuote(egy, 'masters_mba');
  assert.equal(q.feeSource, 'minimum', 'a public Egyptian master’s still sits on the modelled minimum');
  assert.ok(q.fee < 60000, `the Egyptian minimum is a local figure, not EGP 346,146 at market FX (got ${q.fee})`);
  const deu1965 = base('deu', 55, 1965, 28);
  deu1965.education.degrees = ['cs']; deu1965.education.stage = 'completed';
  const q65 = localPostgradQuote(deu1965, 'masters_mba');
  assert.ok(q65.fee < 3000, `a 1965 German master’s minimum is era-scaled, not EUR 12,369 (got ${q65.fee})`);
  const usa = base('usa', 55, 2026, 28);
  usa.education.degrees = ['cs']; usa.education.stage = 'completed';
  assert.ok(localPostgradQuote(usa, 'masters_mba').fee >= 6200,
    'the USA minimum keeps its old dollar anchor');
}

/* 9. Postgraduate loan deferral ends with that programme. */
{
  const s = base('gbr', 55, 2026, 28);
  s.education.degrees = ['cs']; s.education.stage = 'completed';
  s.education.academicSkill = 99;
  const r = enrollPostgraduateProgram(s, 'masters_mba', 'loan');
  assert.ok(r.ok, r.msg);
  const loan = s.money.loans.find(l => l.narrativeKind === 'student');
  assert.equal(studentLoanDeferred(s, loan), true, 'payments wait during the funded master’s');
  s.postgrad.active = null;
  s.education.university = { id: 'gbr_ucl', name: 'UCL', majorId: 'business', enrolledMonth: 1 };
  assert.equal(studentLoanDeferred(s, loan), false,
    'enrolling in another course does not re-defer the postgraduate loan');
}

/* 10. Event cash loan stamps the current degree; legacy loans keep
       the old any-enrolment deferral. */
{
  const s = base('gbr');
  assert.ok(applyToUniversity(s, 'gbr_ucl', 'cs', 'self').ok);
  const booked = bookNarrativeLoan(s, 'student', 5000);
  assert.ok(booked.ok, 'a student cash loan books while enrolled');
  assert.equal(studentLoanDeferred(s, booked.loan), true, 'it waits during this degree');
  s.education.university = { id: 'gbr_ucl', name: 'UCL', majorId: 'business', enrolledMonth: 999 };
  assert.equal(studentLoanDeferred(s, booked.loan), false, 'it does not wait during a different degree');
  const legacyLoan = { narrativeKind: 'student', deferredEducation: true, balance: 100 };
  assert.equal(studentLoanDeferred(s, legacyLoan), true,
    'a legacy loan with no stamp keeps the old deferral rule');
}

console.log('weak17-b university/student life: loan honesty, standing, family age gate, award life, second-degree entry, basket postgrad minimum and bound deferral pass.');
