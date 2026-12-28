/* Weak20 slice C (2026-12-22): trades/postgrad.
   Before: "vocational" was a major no university offered, so there was
   no player apprenticeship at all, and a master's/doctorate was pure
   elapsed time (monthsLeft-- then the award). After: era/country
   apprenticeship routes with quote=charge, apprentice wage
   progression, milestones, standing warning/repeat/dismissal, a
   certificate that gates master posts, and postgraduate standing
   review with thesis milestones, corrections and a dismissal
   cooldown. No credential is farmable: the same trade certificate
   cannot be earned twice, a trade certificate is not a degree, a
   completed tier cannot be re-enrolled, and a dismissal blocks
   readmission for a year at the full fee again. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const tp = await import('../src/systems/tradesPostgrad.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const views = await import('../src/ui/views.js');
const { formatMoney } = await import('../src/data/countries.js');

function base(country = 'deu', year = 2026, age = 19) {
  const s = createNewLifeState({ country, seed: 7, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.month = 1; s.player.age = age;
  s.education.stage = 'graduated_high';
  s.education.academicSkill = 70; s.education.studyEffort = 'hard';
  s.money.cash = 1e7;
  return s;
}
const journalHas = (s, sentence) =>
  assert.ok(s.journal.some(j => j.text === sentence), `journal holds the whole sentence: ${sentence}`);

/* 1. Era and country routes: names exist only in their era, and the
      German dual route is shorter and cheaper for the apprentice
      than an Egyptian workshop place (modelled). */
{
  assert.equal(tp.tradeRouteFor('gbr', 1975).name,
    'Traditional time-served apprenticeship with day release',
    'a 1975 British apprentice is time-served, not on a modern standards apprenticeship');
  assert.equal(tp.tradeRouteFor('gbr', 1985).name,
    'Youth Training Scheme place with a training provider',
    'the Youth Training Scheme names the mid-1980s British route');
  assert.equal(tp.tradeRouteFor('deu', 1965).name,
    'Lehre with a master craftsman and Berufsschule',
    'a 1965 German Lehre predates the 1969 Vocational Training Act label');
  assert.equal(tp.apprenticeshipLock(base('deu', 1970), 'solar_installer'),
    'Solar installer training does not exist in 1970; it opens in 2005.',
    'no solar installer apprenticeship in 1970');
  assert.equal(tp.apprenticeshipLock(base('usa', 1980), 'it_support'),
    'IT support technician training does not exist in 1980; it opens in 1990.',
    'no IT support apprenticeship in 1980');
  const deu = tp.apprenticeshipQuote(base('deu'), 'electrician');
  const egy = tp.apprenticeshipQuote(base('egy'), 'electrician');
  assert.equal(deu.routeName, 'Dual Ausbildung (company and Berufsschule)',
    'the German route is the dual Ausbildung');
  assert.equal(egy.routeName, 'Technical training (tadreeb mehani) with a master workshop',
    'the Egyptian route is tadreeb mehani with a master workshop');
  assert.ok(deu.years < egy.years || deu.fee < egy.fee,
    'country routes differ in duration or apprentice fee, not only in name');
  assert.equal(deu.feeLine,
    `Electrician apprenticeship · Dual Ausbildung (company and Berufsschule) · ${deu.years} years · ${formatMoney(deu.fee, 'deu')} upfront (modelled) · wage ${formatMoney(deu.wageByYear[0], 'deu')} a month in year 1 rising to ${formatMoney(deu.wageByYear[deu.years - 1], 'deu')} in year ${deu.years}, then Gesellenbrief (IHK/HWK certificate)`,
    'the quote line states route, years, fee, wage progression and certificate in one sentence');
}

/* 2. Quote = charge, wage progression, milestones, certificate —
      and the certificate is not a degree. */
{
  const s = base('deu');
  const q = tp.apprenticeshipQuote(s, 'electrician');
  const cash = s.money.cash;
  const r = tp.startApprenticeship(s, 'electrician');
  assert.equal(r.msg, `Started your electrician apprenticeship at ${formatMoney(q.wageByYear[0], 'deu')} a month.`,
    'starting states the year-1 apprentice wage');
  assert.equal(cash - s.money.cash, q.fee, 'the charged fee is exactly the quoted fee');
  assert.equal(s.career.job.monthlyGross, q.wageByYear[0], 'the apprentice job pays the quoted year-1 wage');
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(s);
  assert.equal(s.career.job.monthlyGross, q.wageByYear[1], 'the wage rises to the quoted year-2 rate');
  journalHas(s, `Year 2 of electrician training: your apprentice wage rose to ${formatMoney(q.wageByYear[1], 'deu')} a month (modelled).`);
  journalHas(s, 'Apprenticeship milestone: passed the safety and workshop induction for electrician training (modelled).');
  for (let i = 0; i < q.totalMonths - 12; i++) tp.tickTradesMonthly(s);
  assert.equal(s.trades.active, null, 'training ends at the quoted duration when standing passes');
  assert.deepEqual(s.trades.completed.map(c => c.tradeId), ['electrician'],
    'exactly one electrician certificate is recorded');
  assert.equal(s.career.job.title, 'Qualified Electrician', 'the job becomes the qualified post');
  assert.equal(s.career.job.monthlyGross, q.journeyman, 'the qualified wage is the quoted journeyman wage');
  assert.deepEqual(s.education.degrees, [], 'a trade certificate adds no degree, so it cannot farm postgraduate entry');
  assert.ok(s.credentials.certificates.some(c => c.id === 'trade:electrician:deu'),
    'the certificate is on the credentials wall record');
  s.career.employed = false; s.career.job = null;
  assert.equal(tp.startApprenticeship(s, 'electrician').msg,
    'You already hold the Gesellenbrief (IHK/HWK certificate) as an electrician. A second certificate in the same trade adds nothing.',
    'the same trade certificate cannot be farmed twice');
  const r2 = tp.startApprenticeship(s, 'plumber');
  assert.ok(r2.ok, 'a different trade can still be learned from the start');
  assert.equal(s.career.job.monthlyGross, tp.apprenticeshipQuote(s, 'plumber').wageByYear[0],
    'a second trade restarts at the apprentice wage, not the qualified wage');
}

/* 3. Weak training warns, repeats at the quoted resit fee, then
      dismisses with a cooldown and no certificate. */
{
  const s = base('deu');
  s.education.academicSkill = 42; s.education.studyEffort = 'coasting';
  assert.ok(tp.startApprenticeship(s, 'carpenter').ok);
  const resit = s.trades.active.resitFee;
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(s);
  journalHas(s, 'Warning in carpenter training: your standing is 38%, under the 40% line (modelled). Another weak year means repeating a year.');
  assert.ok(s.trades.active, 'a warning alone does not end the apprenticeship');
  const cash = s.money.cash;
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(s);
  assert.equal(cash - s.money.cash, resit, 'the repeat year charges exactly the quoted resit fee');
  journalHas(s, `You must repeat a year of carpenter training: standing under 40% (34%), so the final exam is not passed yet (modelled). The resit and repeat year cost ${formatMoney(resit, 'deu')} and your apprentice wage stays at the repeated year's rate.`);
  for (let i = 0; i < 12; i++) tp.tickTradesMonthly(s);
  assert.equal(s.trades.active, null, 'standing still weak after a repeat ends the place');
  assert.deepEqual(s.trades.completed, [], 'a dismissed apprentice holds no certificate');
  assert.equal(s.career.employed, false, 'dismissal ends the apprentice job');
  journalHas(s, 'Dismissed from carpenter training: your standing stayed under 40% (30%) through a repeated year, so the training employer ended your place (modelled). Fees already paid are not refunded and no certificate was awarded.');
  assert.equal(tp.apprenticeshipLock(s, 'carpenter'),
    'A training provider will not take you back for carpenter training within a year of a dismissal (modelled).',
    'dismissal carries a one-year readmission cooldown for that trade');
}

/* 4. The certificate gates master posts in the hire gate and on the
      card; entry posts stay open; experience is the long way in. */
{
  const s = base('deu', 2026, 30);
  s.education.stage = 'completed';
  s.career.trackExperience.trades = 5;
  const master = { employer: 'Modelled Workshop', title: 'Master Technician / Branch Manager', track: 'trades', level: 2, monthlyGross: 4000 };
  assert.equal(ce.checkJobApplication(s, master).msg,
    'Needs a trade certificate (finish an apprenticeship on the Education tab), a technical diploma, or 9 years on this track. Time as an apprentice alone does not qualify you for a master post.',
    'five years without a certificate does not open a master post');
  const row = ce.describeJobRequirements(s, master).find(r => r.label === 'Trade qualification');
  assert.equal(row.met, false, 'the card shows the trade qualification row as unmet');
  assert.equal(row.reason,
    'Needs a trade certificate (finish an apprenticeship on the Education tab), a technical diploma, or 9 years on this track. Time as an apprentice alone does not qualify you for a master post.',
    'the card and the hire gate state the same whole sentence');
  s.trades.completed.push({ tradeId: 'electrician', label: 'Electrician', certLabel: 'Gesellenbrief (IHK/HWK certificate)', year: 2026, country: 'deu' });
  assert.equal(ce.checkJobApplication(s, master).ok, true, 'the certificate opens the master post');
  const solar = { employer: 'Modelled Solar Firm', title: 'Senior Solar Installer', track: 'renewable_energy', level: 1, monthlyGross: 4000 };
  s.career.trackExperience.renewable_energy = 3;
  assert.equal(ce.checkJobApplication(s, solar).ok, true,
    'an electrician certificate also covers senior solar work');
  s.trades.completed = [];
  assert.equal(ce.checkJobApplication(s, solar).msg,
    'Needs a solar installer or electrician certificate (finish an apprenticeship on the Education tab) or 6 years on this track.',
    'senior solar work without the certificate or six years is refused');
}

/* 5. Postgraduate: quoted standing rules, thesis milestones, a weak
      final year repeats at the quoted extension fee, then the award. */
{
  const s = base('gbr', 2026, 25);
  s.education.degrees = ['business']; s.education.stage = 'completed';
  s.education.academicSkill = 38; s.education.studyEffort = 'coasting';
  const q = cls.localPostgradQuote(s, 'masters_mba');
  assert.equal(q.standingLine,
    `Standing is reviewed every year (modelled): a weak final year repeats the year at ${formatMoney(q.extensionFee, 'gbr')}, and a third weak year ends the place with no qualification. Research milestones (proposal, data, draft, submission) must be signed off by your supervisor; a final standing under 45% needs three months of corrections at ${formatMoney(q.correctionsFee, 'gbr')}. A loan or family funding is asked first for a repeat year or corrections; a scholarship pays the course fee only, so that bill is yours.`,
    'the quote states the standing review, milestones and both fees before enrolment');
  assert.ok(cls.enrollPostgraduateProgram(s, 'masters_mba', 'cash').ok);
  const cash = s.money.cash;
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.ok(s.postgrad.active, 'a weak final year repeats instead of awarding on elapsed time');
  assert.deepEqual(s.postgrad.completed, [], 'no qualification is awarded for a failed final year');
  assert.equal(cash - s.money.cash, q.extensionFee, 'the repeat year charges exactly the quoted extension fee');
  journalHas(s, `You must repeat a year of ${q.label} at ${q.uniName}: standing under 40% (34%) in your final year, so the qualification is not awarded yet (modelled). The repeated year costs ${formatMoney(q.extensionFee, 'gbr')} (modelled extension fee).`);
  journalHas(s, `Research milestone on your ${q.label}: dissertation proposal approved (modelled).`);
  s.education.studyEffort = 'hard'; s.postgrad.active.standing = 80;
  for (let i = 0; i < 12; i++) cls.tickMegaSystemsMonthly(s);
  assert.equal(s.postgrad.active, null, 'passing the repeated year finishes the programme');
  assert.deepEqual(s.postgrad.completed.map(p => p.tier), ['masters_mba'],
    'exactly one master’s qualification is recorded');
  assert.equal(cls.enrollPostgraduateProgram(s, 'masters_mba', 'cash').msg,
    'You already hold this after your first degree qualification!',
    'a completed tier cannot be farmed again in another subject');
}

/* 6. Corrections: a final standing of 40-44% passes only after three
      quoted months, once. */
{
  const s = base('gbr', 2026, 25);
  s.education.degrees = ['business']; s.education.stage = 'completed';
  s.education.academicSkill = 43; s.education.studyEffort = 'normal';
  const q = cls.localPostgradQuote(s, 'masters_mba');
  assert.ok(cls.enrollPostgraduateProgram(s, 'masters_mba', 'cash').ok);
  const cash = s.money.cash;
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.ok(s.postgrad.active, 'corrections extend the programme by three months');
  assert.equal(s.postgrad.active.monthsLeft, 3, 'exactly three correction months are added');
  assert.equal(cash - s.money.cash, q.correctionsFee, 'corrections charge exactly the quoted corrections fee');
  for (let i = 0; i < 3; i++) cls.tickMegaSystemsMonthly(s);
  assert.deepEqual(s.postgrad.completed.map(p => p.tier), ['masters_mba'],
    'the award lands after corrections, not before');
}

/* 7. Dismissal and cooldown; a loan-funded repeat year joins the loan. */
{
  const s = base('gbr', 2026, 25);
  s.education.degrees = ['business']; s.education.stage = 'completed';
  s.education.academicSkill = 38; s.education.studyEffort = 'coasting';
  const q = cls.localPostgradQuote(s, 'masters_mba');
  assert.ok(cls.enrollPostgraduateProgram(s, 'masters_mba', 'loan').ok);
  const loan = s.money.loans.find(l => l.narrativeKind === 'student');
  const balance = loan.balance;
  for (let i = 0; i < 12; i++) tp.tickPostgradMonthly(s);
  assert.equal(loan.balance - balance, q.extensionFee,
    'a loan-funded repeat year is added to the student loan at the quoted extension fee');
  for (let i = 0; i < 24; i++) tp.tickPostgradMonthly(s);
  assert.equal(s.postgrad.active, null, 'a third weak year dismisses the postgraduate student');
  assert.deepEqual(s.postgrad.completed, [], 'a dismissed student holds no qualification');
  journalHas(s, `Dismissed from ${q.label} at ${q.uniName}: your standing stayed under 40% (26%) through a repeated year, so the university ended your place (modelled). Fees already paid are not refunded and no qualification was awarded.`);
  assert.equal(cls.enrollPostgraduateProgram(s, 'masters_mba', 'cash').msg,
    'The university will not readmit you to this programme within a year of a dismissal (modelled); 12 months to wait, and the full fee is charged again.',
    'readmission waits a year and the full fee is charged again');
}

/* 8. The Education screen offers the routes with the engine's quotes
      and locks, and states the postgraduate standing rules. */
{
  const s = base('deu', 2026, 19);
  const html = views.renderEducationTabHtml(s, {});
  assert.ok(html.includes('data-action="start-apprenticeship" data-trade="electrician"'),
    'the Education tab offers the electrician apprenticeship');
  assert.ok(html.includes(tp.apprenticeshipQuote(s, 'electrician').feeLine),
    'the screen prints the quote line the start action charges from');
  const g = base('gbr', 2026, 25);
  g.education.degrees = ['business']; g.education.stage = 'completed';
  const gHtml = views.renderEducationTabHtml(g, {});
  assert.ok(gHtml.includes(cls.localPostgradQuote(g, 'masters_mba').standingLine),
    'the screen states the postgraduate standing rules before enrolment');
}

console.log('weak20-c trades/postgrad OK');
