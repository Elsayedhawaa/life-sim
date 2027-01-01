/* Weak35 slice D: apprenticeship depth and adult learning.
   Before (measured on weak34 dc8f3366): "evening degree" and "adult
   literacy" in zero files under src/, "open university" in one test;
   the apprenticeship (weak20-C) had wages and a certificate but no
   day release, no levy/system truth, no mature-apprentice wage
   truth, no dropout door and no employer who could end the place.
   After: country/era apprenticeship systems (German dual strength,
   UK levy era, Egypt/Gulf honestly thin), day release inside the
   week, wage progression exact, dropout and employer-ends routes
   with transfer protection or time-served credit; evening and open
   degrees beside a job with per-module quote = charge, study hours
   in the stretched line, employer sponsorship with sliding
   clawback, student loan only where weak30-B's system exists; adult
   literacy/numeracy/digital courses with bounded named unlocks.
   Every figure modelled and labelled modelled. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const al = await import('../src/systems/adultLearning.js');
const tp = await import('../src/systems/tradesPostgrad.js');
const data = await import('../src/data/adultLearningData.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const be = await import('../src/systems/businessEngine.js');
const nl = await import('../src/systems/narrativeLoans.js');
const views = await import('../src/ui/views.js');
const { formatMoney, COUNTRY_IDS } = await import('../src/data/countries.js');

const mk = (country, opts = {}) => {
  const year = opts.year ?? 2026, age = opts.age ?? 30;
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = opts.month ?? 1; S.player.age = age; S.country = country;
  S.money.cash = opts.cash ?? 5000000;
  S.education.stage = opts.stage ?? 'graduated_high';
  S.education.academicSkill = opts.skill ?? 70;
  S.education.studyEffort = opts.effort ?? 'hard';
  S.legal.citizenships = [country];
  return S;
};
const job = (S, over = {}) => {
  S.career.employed = true;
  S.career.job = { title: 'Clerk', employer: 'Acme', track: 'entry', level: 1,
    monthlyGross: 2200, weeklyHours: 40, monthsInRole: 24, monthsAtFirm: 24,
    performance: 70, ...over };
  return S;
};
const journalHas = (S, text) => assert.ok((S.journal || []).some(j => j.text === text),
  `journal holds the whole sentence: ${text}`);

/* 1. The table covers all 18 countries, honestly varied. */
{
  assert.equal(Object.keys(data.ADULT_LEARNING_COUNTRY).length, 18,
    'all 18 countries carry an apprenticeship/adult-learning rule');
  assert.deepEqual([...COUNTRY_IDS].sort(),
    Object.keys(data.ADULT_LEARNING_COUNTRY).sort(), 'the table is the 18 game countries');
  assert.equal(data.apprenticeshipSystemFor('deu', 2026).strength, 'strong');
  assert.equal(data.apprenticeshipSystemFor('che', 2026).strength, 'strong');
  assert.equal(data.apprenticeshipSystemFor('egy', 2026).strength, 'thin');
  assert.equal(data.apprenticeshipSystemFor('sau', 2026).strength, 'thin');
  assert.equal(data.apprenticeshipSystemFor('uae', 2026).strength, 'thin');
  assert.equal(data.apprenticeshipSystemFor('gbr', 2016).levyLive, false,
    'no UK apprenticeship levy before 2017');
  assert.equal(data.apprenticeshipSystemFor('gbr', 2017).levyLive, true);
  assert.equal(data.apprenticeshipSystemFor('gbr', 2016).transferProtected, false);
  assert.equal(data.apprenticeshipSystemFor('gbr', 2017).transferProtected, true);
  assert.ok(data.apprenticeshipSystemFor('gbr', 2016).employerEndPct
    > data.apprenticeshipSystemFor('gbr', 2017).employerEndPct,
    'a pre-levy British place ends more often and is not re-placed');
  for (const id of COUNTRY_IDS) {
    const p = data.adultLearningProfile(id);
    assert.ok(p.appr.systemWords.length > 40, `${id}: system named in plain words`);
    assert.ok(p.degree.openFrom >= 1960 && p.degree.openName.length > 3, `${id}: open route named and era-gated`);
    assert.ok(p.basic.basicWords.length > 30, `${id}: basic-skills provider named`);
  }
}

/* 2. Apprenticeship system truth: day release, levy era, thin
      routes, mature wage — stated before starting, whole sentences. */
{
  const deu = tp.apprenticeshipQuote(mk('deu', { age: 19 }), 'electrician');
  assert.equal(deu.dayReleaseLine,
    'Day release: 1.5 days a week at Berufsschule (vocational school), inside your 40-hour apprentice week, not on top of it (modelled).');
  assert.ok(deu.detailLine.includes(
    'The strongest route in this game, as in life: company and Berufsschule together, a chamber exam, and a certificate employers across the country read the same way (modelled). If your company folds, the chamber helps place you with another training company.'));
  assert.ok(deu.detailLine.includes(
    'If your training employer folds (about 3 in 100 each year, modelled), the system finds you another training employer and your time served stands.'));
  const gbrOld = tp.apprenticeshipQuote(mk('gbr', { year: 2010, age: 19 }), 'plumber');
  assert.ok(gbrOld.detailLine.includes(
    'There is no apprenticeship levy yet in this era (modelled; it arrives in 2017): training money comes through providers and government programmes, and if your employer folds the place usually ends with them.'));
  assert.ok(!gbrOld.detailLine.includes('Since 2017'),
    'a 2010 quote never speaks of the 2017 levy as present');
  const gbrNew = tp.apprenticeshipQuote(mk('gbr', { age: 19 }), 'plumber');
  assert.ok(gbrNew.detailLine.includes(
    'Since 2017 large employers pay an apprenticeship levy that funds the training (modelled): the teaching is paid for, your wage is the employer’s, and a provider is expected to help find a new employer if yours folds.'));
  const egy = tp.apprenticeshipQuote(mk('egy'), 'electrician');
  assert.ok(egy.detailLine.includes(
    'A thin route, honestly: most training is inside one workshop under a master craftsman, the certificate is only as strong as the training behind it, and there is no chamber to find you a new place if the workshop closes (modelled).'));
  assert.ok(egy.detailLine.includes(
    'If your training employer ends the place (about 10 in 100 each year, modelled), the apprenticeship ends with no certificate and fees already paid are not refunded; restarting the same trade within 24 months resumes with your time served as credit at half the fee.'));
  const uae = tp.apprenticeshipQuote(mk('uae'), 'electrician');
  assert.ok(uae.detailLine.includes('your residence is tied to your sponsor'),
    'the Gulf sponsor tie is named, not dressed up');
  /* Mature apprentice: allowed, at the school-leaver wage, named. */
  const mature = tp.apprenticeshipQuote(mk('deu', { age: 34 }), 'electrician');
  assert.equal(mature.mature, true);
  assert.deepEqual(mature.wageByYear, deu.wageByYear,
    'a mature apprentice gets the same apprentice wage, not an adult wage');
  assert.equal(mature.matureLine,
    `At 34 you train as a mature apprentice (modelled): the wage is the same apprentice wage a school-leaver gets, ${formatMoney(mature.wageByYear[0], 'deu')} a month to start, well under a qualified electrician's ${formatMoney(mature.journeyman, 'deu')} — the lower wage for ${mature.years} years is the real price of retraining.`);
  assert.equal(tp.apprenticeshipQuote(mk('deu', { age: 19 }), 'electrician').matureLine, '');
  assert.ok(deu.dropoutLine.includes(
    'The certificate, not the time served, is what opens master-technician posts; finishing guarantees no promotion, it makes you eligible to apply.'));
}

/* 3. Wage progression exact settlement, completion gate effect. */
{
  const S = mk('deu', { age: 19 });
  const q = tp.apprenticeshipQuote(S, 'electrician');
  const cash0 = S.money.cash;
  assert.equal(tp.startApprenticeship(S, 'electrician').msg,
    `Started your electrician apprenticeship at ${formatMoney(q.wageByYear[0], 'deu')} a month.`);
  assert.equal(cash0 - S.money.cash, q.fee, 'fee charged is exactly the fee quoted');
  assert.equal(S.career.job.monthlyGross, q.wageByYear[0]);
  assert.equal(S.trades.active.dayReleaseDays, 1.5);
  for (let y = 1; y < q.years; y++) {
    for (let i = 0; i < 12; i++) tp.tickTradesMonthly(S);
    assert.equal(S.career.job.monthlyGross, q.wageByYear[y],
      `year ${y + 1} wage is exactly the quoted progression`);
  }
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(S);
  assert.equal(S.trades.active, null, 'training completes at the quoted duration');
  assert.equal(S.career.job.monthlyGross, q.journeyman, 'qualified wage is the quoted journeyman wage');
  journalHas(S, `Qualified as an electrician: awarded the Gesellenbrief (IHK/HWK certificate) in Germany after ${q.years} years of training and the final exam (modelled). The certificate opens master-technician posts to apply for; it guarantees no promotion.`);
  const master = { employer: 'Workshop', title: 'Master Technician / Branch Manager', track: 'trades', level: 2, monthlyGross: 4000 };
  S.career.trackExperience.trades = 5;
  assert.equal(tp.tradeQualificationBlock(S, master), '',
    'the certificate opens the master post (eligibility, not a promotion)');
}

/* 4. Dropout: named price, cooldown, no credit, no certificate. */
{
  const S = mk('egy');
  const q = tp.apprenticeshipQuote(S, 'plumber');
  assert.ok(tp.startApprenticeship(S, 'plumber').ok);
  for (let i = 0; i < 8; i++) tp.tickTradesMonthly(S);
  const cash0 = S.money.cash;
  assert.equal(tp.leaveApprenticeship(S).msg,
    `You left plumber training after 8 months (modelled). No certificate was awarded, the ${formatMoney(q.fee, 'egy')} fee already paid is not refunded, and no provider takes you back for this trade for 6 months.`);
  assert.equal(S.money.cash, cash0, 'leaving charges and refunds nothing');
  assert.equal(S.career.employed, false);
  assert.deepEqual(S.trades.completed, []);
  assert.equal(tp.apprenticeshipLock(S, 'plumber'),
    'You left plumber training 0 months ago; no provider takes you back for this trade for 6 months after dropping out (modelled).');
  assert.equal(tp.apprenticeshipCreditMonths(S, 'plumber'), 0,
    'dropping out earns no time-served credit');
  /* Resigning the apprentice job ends the training record too. */
  const T = mk('deu', { age: 19 });
  assert.ok(tp.startApprenticeship(T, 'carpenter').ok);
  for (let i = 0; i < 5; i++) tp.tickTradesMonthly(T);
  T.career.employed = false; T.career.job = null;
  tp.tickTradesMonthly(T);
  assert.equal(T.trades.active, null, 'no training record runs without the training job');
  journalHas(T, 'Your carpenter apprenticeship ended when you left the training job after 5 months (modelled). No certificate was awarded and fees already paid are not refunded.');
}

/* 5. Employer ends the place: protected transfer vs thin ending
      with credit resume at half fee and the resumed wage. */
{
  /* Protected: Germany re-places, time and wage stand. */
  const D = mk('deu', { age: 19 });
  assert.ok(tp.startApprenticeship(D, 'electrician').ok);
  let sm = D.trades.active.startedMonth;
  while (tp.employerEndRoll(D, { ...D.trades.active, startedMonth: sm, elapsedMonths: 12 }) >= 3) sm++;
  D.trades.active.startedMonth = sm;
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(D);
  assert.ok(D.trades.active, 'a protected place survives the employer folding');
  assert.equal(D.trades.active.transfers, 1);
  assert.equal(D.career.job.employer, 'New training employer (modelled)');
  journalHas(D, 'Your training employer folded during electrician training, and the system placed you with a new training employer (modelled). Your 12 months served, your wage and your exam date all stand.');
  /* Thin: Egypt ends it; restart resumes with credit. */
  const E = mk('egy');
  const q0 = tp.apprenticeshipQuote(E, 'electrician');
  assert.ok(tp.startApprenticeship(E, 'electrician').ok);
  let esm = E.trades.active.startedMonth;
  while (tp.employerEndRoll(E, { ...E.trades.active, startedMonth: esm, elapsedMonths: 12 }) >= 10) esm++;
  E.trades.active.startedMonth = esm;
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(E);
  assert.equal(E.trades.active, null, 'a thin place ends with the employer');
  assert.equal(E.career.employed, false);
  journalHas(E, 'Your training employer ended your electrician apprenticeship after 12 months (modelled). No certificate was awarded and fees already paid are not refunded, but restarting this trade within 24 months resumes with those 12 months as credit at half the fee.');
  const q1 = tp.apprenticeshipQuote(E, 'electrician');
  assert.equal(q1.creditMonths, 12);
  assert.equal(q1.fee, Math.round(q0.fee / 2), 'resume fee is exactly half');
  assert.equal(q1.startWage, q1.wageByYear[1], 'resume wage is the year-2 rate');
  assert.ok(q1.creditLine.includes('you resume in year 2'));
  const cash0 = E.money.cash;
  assert.ok(tp.startApprenticeship(E, 'electrician').ok);
  assert.equal(cash0 - E.money.cash, q1.fee, 'resume charged exactly the quoted half fee');
  assert.equal(E.trades.active.elapsedMonths, 12, 'time served stands as credit');
  assert.equal(E.career.job.monthlyGross, q1.wageByYear[1]);
}

/* 6. Evening degree beside a job: hours in the stretched line,
      per-module quote = charge, completion writes the degree. */
{
  const S = job(mk('gbr'));
  const q = al.adultDegreeQuote(S, 'evening', 'business', 'cash');
  assert.equal(q.ok, true);
  assert.equal(q.durationYears, 6, 'evening degree is named longer than the 4-year full-time degree');
  assert.equal(q.modules, 12);
  assert.ok(q.line.includes('6 years part-time beside your job at Acme, against 4 years full-time — longer because the hours are fewer, and named so.'));
  assert.ok(q.line.includes('Study takes 12 hours a week beside 40 hours at Acme, 52 hours in all, over the 50-hour stretched line: stress rises and job performance slips each month until the load drops (modelled).'));
  assert.ok(q.line.includes(`exactly ${formatMoney(q.feePerModule, 'gbr')} a module, ${formatMoney(q.totalFees, 'gbr')} in all`));
  assert.ok(q.line.includes('it guarantees no job and no promotion (modelled).'));
  assert.equal(be.computeWorkload(S).totalHours, 40);
  const cash0 = S.money.cash;
  assert.equal(al.startAdultDegree(S, 'evening', 'business', 'cash').msg,
    `Started your evening degree in Finance, Accounting & Business: 6 years part-time, exactly ${formatMoney(q.feePerModule, 'gbr')} a module (modelled).`);
  assert.equal(cash0 - S.money.cash, q.feePerModule, 'first module charged exactly as quoted');
  const w = be.computeWorkload(S);
  assert.equal(w.studyHours, 12, 'study hours counted once in the week');
  assert.equal(w.totalHours, 52);
  assert.equal(w.stretched, true, 'job plus evening degree crosses the stretched line');
  for (let i = 0; i < 72; i++) al.tickAdultLearningMonthly(S);
  assert.equal(S.adultLearning.active, null, 'degree finishes at the quoted duration');
  assert.equal(cash0 - S.money.cash, q.totalFees, 'every module charged exactly the quoted fee, total exact');
  assert.deepEqual(S.education.degrees, ['business'], 'the same degree record the job gate reads');
  journalHas(S, 'Finished your evening degree in Finance, Accounting & Business at part-time evening degree at a local university after 72 months of part-time study beside work (modelled). It is the same degree a full-time student holds and opens the posts that ask for it to apply for; it guarantees no job and no promotion.');
  assert.equal(be.computeWorkload(S).studyHours, 0, 'study hours leave the week at completion');
  /* The degree opens the gate; it does not promote anyone. */
  const post = { employer: 'Bank', title: 'Junior Analyst', track: 'business', level: 0, monthlyGross: 2600, reqDegrees: ['business'] };
  assert.equal(ce.checkJobApplication(S, post).ok, true);
}

/* 7. Era/country locks: open route, subjects, entry rules. */
{
  assert.equal(al.adultDegreeQuote(mk('egy', { year: 1985 }), 'open', 'business', 'cash').lock,
    'There is no open-university route in Egypt in 1985 (modelled): Cairo University Open Education opens in 1991. Evening study is the part-time road until then. Nothing is charged.');
  assert.equal(al.adultDegreeQuote(mk('gbr', { year: 1965 }), 'open', 'business', 'cash').lock,
    'There is no open-university route in the United Kingdom in 1965 (modelled): The Open University opens in 1971. Evening study is the part-time road until then. Nothing is charged.');
  assert.equal(al.adultDegreeQuote(mk('gbr', { year: 1975 }), 'evening', 'cs', 'cash').lock,
    'Computer Science, AI & Cybersecurity cannot be studied part-time in 1975 (modelled); that subject opens to evening and open study in 1985. Nothing is charged.');
  assert.equal(al.adultDegreeQuote(mk('gbr'), 'evening', 'medicine', 'cash').lock,
    'That subject is not offered part-time here (modelled): clinical and laboratory degrees need full-time study, and no evening version is invented.');
  const noSchool = mk('gbr', { stage: 'middle' });
  assert.equal(al.adultDegreeQuote(noSchool, 'evening', 'business', 'cash').lock,
    'Evening degree entry needs secondary school finished, or adult literacy and numeracy certificates as the access route (modelled). The open route asks for neither. Nothing is charged.');
  assert.equal(al.adultDegreeQuote(noSchool, 'open', 'business', 'cash').ok, true,
    'the open route is the second-chance door: no entry qualifications');
  const open = al.adultDegreeQuote(mk('deu'), 'open', 'business', 'cash');
  assert.equal(open.durationYears, 8, 'open degree is twice the full-time length, named');
  assert.ok(open.line.includes('Open degree at FernUniversität in Hagen'));
}

/* 8. Funding: loan only where the system exists, deferral exact;
      honest cash sentence where it does not. */
{
  const E = mk('egy');
  const eq = al.adultDegreeQuote(E, 'evening', 'business', 'loan');
  assert.equal(eq.ok, false);
  assert.ok(eq.lock.startsWith('Egypt has no state student-loan system in this game'));
  assert.ok(eq.lock.includes('So this degree is paid from cash per module'));
  const cashQ = al.adultDegreeQuote(E, 'evening', 'business', 'cash');
  assert.ok(cashQ.line.includes('Egypt has no state student-loan system in this game'),
    'the cash quote names the missing loan product honestly');
  const G = mk('gbr');
  const q = al.adultDegreeQuote(G, 'open', 'business', 'loan');
  assert.equal(q.ok, true);
  assert.ok(q.line.includes(`A student loan of exactly ${formatMoney(q.totalFees, 'gbr')} pays the modules (modelled)`));
  const cash0 = G.money.cash;
  assert.ok(al.startAdultDegree(G, 'open', 'business', 'loan').ok);
  assert.equal(G.money.cash, cash0, 'loan pays the modules; cash never moves');
  const loan = G.money.loans.find(l => l.narrativeKind === 'student');
  assert.equal(loan.balance, q.totalFees, 'loan principal is exactly the quoted total fees');
  assert.equal(nl.studentLoanDeferred(G, loan), true, 'deferred while enrolled in this degree');
  for (let i = 0; i < 24; i++) al.tickAdultLearningMonthly(G);
  assert.equal(G.money.cash, cash0, 'no module cash charge under a loan');
  assert.equal(al.adultDegreeQuote(G, 'evening', 'law', 'cash').ok, false,
    'one adult course at a time');
  al.leaveAdultCourse(G);
  assert.equal(nl.studentLoanDeferred(G, loan), false, 'leaving ends the deferral; repayment starts');
  journalHas(G, `You left your open degree in Finance, Accounting & Business after 24 months and 4 paid modules (modelled). No degree was awarded and fees already paid are not refunded; the student loan stands and repayment starts now you have left.`);
}

/* 9. Employer sponsorship: share exact per module, sliding
      clawback exact on leaving inside the window. */
{
  const S = job(mk('gbr'));
  const q = al.adultDegreeQuote(S, 'evening', 'business', 'sponsor');
  assert.equal(q.ok, true);
  assert.equal(q.playerPerModule + q.sponsorPerModule, q.feePerModule,
    'the two shares sum to the module fee exactly');
  assert.ok(q.line.includes(
    `Acme sponsors 75% of each module (modelled): they pay exactly ${formatMoney(q.sponsorPerModule, 'gbr')} a module and you pay exactly ${formatMoney(q.playerPerModule, 'gbr')}. If you leave Acme within 24 months of a sponsored module, you repay that module's sponsored share on a sliding scale — all of it if you leave at once, nothing after 24 months (modelled clawback).`));
  const cash0 = S.money.cash;
  assert.ok(al.startAdultDegree(S, 'evening', 'business', 'sponsor').ok);
  assert.equal(cash0 - S.money.cash, q.playerPerModule, 'player share charged exactly');
  for (let i = 0; i < 6; i++) { S.month++; al.tickAdultLearningMonthly(S); }
  /* Leave 6 months after the sponsored module: 18/24 of the share. */
  S.career.employed = false; S.career.job = null;
  const expected = Math.round(q.sponsorPerModule * 18 / 24);
  const cash1 = S.money.cash;
  assert.equal(al.settleSponsorshipClawback(S), expected, 'clawback is the sliding-scale figure exactly');
  assert.equal(cash1 - S.money.cash, expected, 'clawback charged exactly as quoted');
  journalHas(S, `You left Acme inside the sponsorship window, so the clawback fell due (modelled): exactly ${formatMoney(expected, 'gbr')} of sponsored module fees was repaid on the sliding scale.`);
  assert.equal(S.adultLearning.active.funding, 'cash',
    'remaining modules fall to the player, named in the journal');
  /* Sponsorship refusals are sentences, not dead buttons. */
  const short = job(mk('gbr'), { monthsAtFirm: 5, monthsInRole: 5 });
  assert.equal(al.adultDegreeQuote(short, 'evening', 'business', 'sponsor').lock,
    'Acme sponsors study only after 12 months with the firm (modelled); you have 5 months there. Nothing is charged.');
  const weak = job(mk('gbr'), { performance: 50 });
  assert.equal(al.adultDegreeQuote(weak, 'evening', 'business', 'sponsor').lock,
    'Acme will not sponsor study while your performance is 50% (modelled); at 60% or better they would agree. Nothing is charged.');
}

/* 10. Standing: coasting beside a full-time job repeats, then
       dismisses; unpaid module pauses, then withdraws. */
{
  const S = job(mk('gbr', { skill: 42, effort: 'coasting' }));
  assert.ok(al.startAdultDegree(S, 'evening', 'business', 'cash').ok);
  for (let i = 0; i < 12; i++) al.tickAdultLearningMonthly(S);
  journalHas(S, 'Warning on your Finance, Accounting & Business degree: your standing is 35%, under the 40% line (modelled). Another weak year means repeating a year.');
  for (let i = 0; i < 12; i++) al.tickAdultLearningMonthly(S);
  assert.equal(S.adultLearning.active.modulesTotal, 14, 'repeat year is two more modules');
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'You must repeat a year of your Finance, Accounting & Business degree: standing under 40% (28%) two years running')));
  for (let i = 0; i < 12; i++) al.tickAdultLearningMonthly(S);
  assert.equal(S.adultLearning.active, null, 'a third weak year dismisses');
  assert.deepEqual(S.education.degrees, [], 'no degree for elapsed time');
  const P = mk('gbr');
  const pq = al.adultDegreeQuote(P, 'evening', 'business', 'cash');
  assert.ok(al.startAdultDegree(P, 'evening', 'business', 'cash').ok);
  P.money.cash = 0;
  for (let i = 0; i < 13; i++) al.tickAdultLearningMonthly(P);
  assert.equal(P.adultLearning.active, null, 'six paused months withdraws the place');
  assert.ok((P.journal || []).some(j => j.text ===
    'Withdrawn from your Finance, Accounting & Business degree after six paused months with the module fee unpaid (modelled). No degree was awarded and fees already paid are not refunded.'));
  assert.ok(pq.feePerModule > 0);
}

/* 11. Adult basic skills: era gates, free/low-cost, bounded
       unlocks in the hire gate and on the card, no skill farm. */
{
  assert.equal(al.basicCourseQuote(mk('gbr', { year: 1985 }), 'digital').lock,
    'There is no digital-skills course in 1985 (modelled): computer courses for adults arrive around 1990. Nothing is charged.');
  const comp = al.basicCourseQuote(mk('gbr', { year: 1995 }), 'digital');
  assert.equal(comp.label, 'Digital skills (using a computer)');
  const phone = al.basicCourseQuote(mk('gbr'), 'digital');
  assert.equal(phone.label, 'Digital skills (smartphone, internet and staying safe online)');
  const litFree = al.basicCourseQuote(mk('gbr'), 'literacy');
  assert.equal(litFree.fee, 0, 'UK adult literacy is free in the modern era (modelled)');
  assert.ok(al.basicCourseQuote(mk('gbr', { year: 1980 }), 'literacy').fee > 0,
    'before the free era a small fee stood');
  const litEgy = al.basicCourseQuote(mk('egy'), 'literacy');
  assert.ok(litEgy.fee > 0 && litEgy.line.includes('mahw al-ummiya'),
    'Egyptian literacy is low-cost through the state authority, named');
  const B = mk('egy', { stage: 'middle' });
  B.career.trackExperience.entry = 5;
  const post = { employer: 'Shop', title: 'Store Manager', track: 'entry', level: 2, monthlyGross: 9000 };
  const block = 'Needs secondary school finished, or adult literacy and numeracy certificates, or 9 years on this track (modelled): this post carries rotas, forms and written reports. The courses stand on the Education tab under adult basic skills.';
  assert.equal(ce.checkJobApplication(B, post).msg, block);
  const row = ce.describeJobRequirements(B, post).find(r => r.label === 'Basic skills');
  assert.equal(row.met, false);
  assert.equal(row.reason, block, 'card and hire gate state the same whole sentence');
  const skill0 = B.education.academicSkill;
  const cash0 = B.money.cash;
  const lq = al.basicCourseQuote(B, 'literacy');
  assert.ok(al.startBasicCourse(B, 'literacy').ok);
  assert.equal(cash0 - B.money.cash, lq.fee, 'course fee charged exactly as quoted');
  for (let i = 0; i < 6; i++) al.tickAdultLearningMonthly(B);
  assert.equal(ce.checkJobApplication(B, post).msg, block,
    'one certificate alone opens neither gate');
  assert.ok(al.startBasicCourse(B, 'numeracy').ok);
  for (let i = 0; i < 6; i++) al.tickAdultLearningMonthly(B);
  assert.equal(ce.checkJobApplication(B, post).ok, true,
    'literacy plus numeracy opens the paperwork post');
  assert.equal(B.education.academicSkill, skill0 + 4,
    'bounded gain: +2 a course, no instant skill farm');
  assert.deepEqual(B.education.degrees, [], 'basic certificates are not degrees');
  assert.equal(al.adultDegreeQuote(B, 'evening', 'business', 'cash').ok, true,
    'functional skills are the evening-degree access route');
  assert.equal(al.basicCourseQuote(B, 'literacy').ok, false, 'a held certificate cannot be farmed');
  /* Digital gate. */
  const D = mk('gbr');
  D.career.trackExperience.ecommerce_operations = 3;
  const epost = { employer: 'WebShop', title: 'E-commerce Operations Manager', track: 'ecommerce_operations', level: 1, monthlyGross: 3000 };
  assert.equal(ce.checkJobApplication(D, epost).msg,
    'Needs a digital-skills certificate, a computing or business degree, or 6 years on this track (modelled): the work runs on screens and systems all day. The course stands on the Education tab under adult basic skills.');
  assert.ok(al.startBasicCourse(D, 'digital').ok);
  for (let i = 0; i < 6; i++) al.tickAdultLearningMonthly(D);
  assert.equal(ce.checkJobApplication(D, epost).ok, true,
    'the digital certificate opens the post to apply for');
}

/* 12. EV bound across all 18: fees are a real price, training pay
       is below the entry counterfactual (no money printer), and
       the qualified wage lifts clear of the apprentice wage. */
{
  for (const id of COUNTRY_IDS) {
    const S = mk(id, { age: 19 });
    const q = tp.apprenticeshipQuote(S, 'electrician');
    const apprNet = q.wageByYear.reduce((a, w) => a + w * 12, 0) - q.fee;
    const entry = q.journeyman / (0.78 * 1.15);
    assert.ok(apprNet > 0, `${id}: apprenticeship pays more than its fee`);
    assert.ok(apprNet < entry * 12 * q.years,
      `${id}: training pay stays below the entry-job counterfactual`);
    assert.ok(q.journeyman > q.wageByYear[q.years - 1],
      `${id}: qualified wage lifts above the final apprentice wage`);
    const d = al.adultDegreeQuote(mk(id), 'evening', 'business', 'cash');
    assert.equal(d.ok, true, `${id}: evening degree on offer`);
    const feeMonths = d.totalFees / entry;
    assert.ok(feeMonths >= 1 && feeMonths <= 12,
      `${id}: degree fees are ${feeMonths.toFixed(1)} entry-wage months, a real but payable price`);
  }
}

/* 13. Old saves and panel. */
{
  const O = mk('egy');
  delete O.adultLearning;
  const cash0 = O.money.cash;
  ensureExtendedState(O);
  assert.deepEqual(O.adultLearning,
    { active: null, basic: {}, history: [], pick: 'business', sponsorship: null },
    'an old save starts with nothing invented');
  al.tickAdultLearningMonthly(O);
  assert.equal(O.money.cash, cash0, 'nothing studied, nothing charged');
  /* An old apprenticeship record gains system facts, no money moves. */
  const T = mk('deu', { age: 19 });
  assert.ok(tp.startApprenticeship(T, 'plumber').ok);
  delete T.trades.active.dayReleaseDays;
  delete T.trades.active.employerEndPct;
  delete T.trades.active.transferProtected;
  const tcash = T.money.cash;
  tp.ensureTrades(T);
  assert.equal(T.trades.active.dayReleaseDays, 1.5);
  assert.equal(T.trades.active.transferProtected, true);
  assert.equal(T.money.cash, tcash);
  const html = views.renderEducationTabHtml(mk('deu'), {});
  assert.ok(html.includes('Evening &amp; open degree, adult basic skills'));
  assert.ok(html.includes('data-action="adult-learning" data-kind="start-degree"'));
  assert.ok(html.includes('data-action="adult-learning" data-kind="start-basic"'));
  assert.ok(html.includes('Berufsschule'), 'trades rows carry the system detail line');
  assert.ok(!/\b1 months\b|\b1 modules\b|\b1 years\b/.test(html), 'singular counts stand');
  assert.equal(al.renderAdultLearningHtml(mk('gbr', { age: 16 }), s => String(s)), '',
    'no adult-learning panel for a minor');
}

console.log('weak35-d adult-learning: all assertions passed');
