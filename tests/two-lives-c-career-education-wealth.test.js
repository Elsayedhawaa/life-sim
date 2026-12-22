/* Two-lives Slice C (2026-12-18): career, education and wealth coherence
   from the Mia Meyer (Germany) and Salma Al-Marri (UAE) played lives.
   Performance derives from work and promotion is reachable, repeated job
   losses soon after hiring are dampened with a reason, a stale job search
   cannot hide every job, GPSSA text and employer money follow citizenship,
   UAE training jobs exist, MBA/CFA certificates register, universities are
   TU Munich and NYU Abu Dhabi, duplicate enrolment is refused and enrolment
   clears the Gazette decision, rich allowance cash at 18 and fortune growth
   are sane, and a good life does not sit at 3% happiness. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const cw = await import('../src/systems/careerWork.js');
const ca = await import('../src/systems/careerActions.js');
const cm = await import('../src/systems/careerMarket.js');
const cc = await import('../src/systems/careerConsequences.js');
const ee = await import('../src/systems/economyEngine.js');
const ff = await import('../src/systems/familyFortune.js');
const pl = await import('../src/systems/professionalLicences.js');
const inst = await import('../src/data/institutions.js');
const { INTERNSHIPS } = await import('../src/data/educationExtras.js');
const views = await import('../src/ui/views.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const mt = await import('../src/systems/moneyTruth.js');

function life(country = 'deu', age = 30, year = 2026, tier = 'middle') {
  const S = createNewLifeState({ seed: 7, country, birthYear: year - age, familyTier: tier, gender: 'f' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
function employed(S, over = {}) {
  S.career.employed = true;
  S.career.job = {
    id: 'j1', track: 'automotive_ev', title: 'Junior EV Powertrain Specialist',
    employer: 'Porsche', monthlyGross: 5000, performance: 65,
    performanceParts: { quality: 65, attendance: 67, teamwork: 63, managerView: 65 },
    monthsInRole: 6, monthsAtFirm: 6, workMode: 'normal', level: 0, weeklyHours: 40,
    ...over
  };
  return S.career.job;
}

/* Performance derives from work: quality follows practised skill, attendance
   follows health, and delivering the month's work carries a steady worker
   over the 72 promotion bar instead of stalling under a fixed 70. */
{
  const S = life();
  S.education.degrees = ['engineering']; S.education.stage = 'completed';
  employed(S);
  S.career.trackExperience = { automotive_ev: 2 };
  S.player.vitals.health = 90; S.player.vitals.stress = 30;
  const targets = ce.performanceTargetsFor(S);
  assert.equal(targets.attendance, 96, 'A healthy worker has an attendance target of 96%.');
  for (let i = 0; i < 6; i++) {
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    ce.tickCareerMonthly(S);
    if (S.career.currentWork) cw.resolveCareerWork(S, 'hard', { force: 'success' });
  }
  assert.ok(S.career.job.performance >= 72,
    `Six months of delivered work carries performance over the promotion bar, got ${Math.round(S.career.job.performance)}%.`);
  assert.ok(S.career.job.performanceParts.attendance > 67, 'Attendance rose with healthy delivered work.');
  assert.ok(S.career.job.performanceParts.quality > 65, 'Quality rose with practised skill and delivered work.');
  const elig = ca.promotionEligibility(S);
  assert.ok(S.career.job.level > 0 || elig.eligible,
    `Promotion is reachable for the steady worker, level ${S.career.job.level}: ${elig.missing.join('; ')}`);
  assert.ok(!elig.missing.some(m => m.includes('performance')),
    'Performance is no longer the thing blocking promotion.');
  const promo = cm.promotionScoreParts(S);
  assert.ok(promo.base + 20 >= promo.threshold, 'The promotion panel score can reach the bar.');
  assert.ok(promo.skillBonus > 0, 'Practised skill counts in the promotion score.');
}

/* Stepping up counts when recent, capped, and the dashboard and the panel
   read the same number. A career of old entries no longer swamps the sum. */
{
  const S = life();
  employed(S, { performance: 80, monthsInRole: 24, monthsAtFirm: 24 });
  const st = ca.ensureJobActionState(S);
  st.steppedUp = [];
  for (let i = 0; i < 20; i++) st.steppedUp.push({ kind: 'work', label: 'old', year: S.year - 5, month: 1 });
  st.steppedUp.push({ kind: 'work', label: 'new', year: S.year, month: S.month });
  assert.deepEqual(ca.recentSteppedUp(S, st), { count: 1, bonus: 3 },
    'Only the last two years of stepping up count.');
  assert.equal(cm.promotionScoreParts(S).steppedUpBonus, 3,
    'The dashboard shows the same stepped-up bonus the panel uses.');
}

/* Practised skill counts in a job interview. */
{
  const plain = life(); plain.player.vitals.smarts = 60; plain.career.yearsExperience = 5; plain.career.workSkills = {};
  const skilled = life(); skilled.player.vitals.smarts = 60; skilled.career.yearsExperience = 5;
  skilled.career.workSkills = { ev: { level: 90 } };
  const a = ce.scoreJobInterview(plain, { employer: 'Porsche' });
  const b = ce.scoreJobInterview(skilled, { employer: 'Porsche' });
  assert.equal(a.skillBonus, 0, 'No skill record adds nothing to the interview.');
  assert.equal(b.skillBonus, 10, 'A practised skill of 90 adds the full interview bonus.');
  assert.equal(b.score - a.score, 10, 'The skilled candidate scores ten points more, all else equal.');
}

/* Repeated job losses soon after hiring are dampened, never impossible,
   and a loss that happens names its reason and tenure. */
{
  const S = life('uae');
  employed(S, { track: 'business', title: 'Manager', employer: 'Noon', monthsInRole: 2, monthsAtFirm: 2 });
  assert.equal(cc.jobLossDampener(S), 0.25, 'A hire of two months is cut at a quarter of the usual rate.');
  S.career.dismissedFrom = [{ employer: 'Careem', year: S.year, kind: 'redundant' }];
  assert.equal(cc.jobLossDampener(S), 0.15, 'A recent redundancy dampens the next cut further.');
  S.career.job.monthsAtFirm = 36; S.career.dismissedFrom = [];
  assert.equal(cc.jobLossDampener(S), 1, 'A settled worker faces the undampened rate.');
  const L = life('uae');
  employed(L, { track: 'business', title: 'Manager', employer: 'Noon', monthsInRole: 4, monthsAtFirm: 4, performance: 70 });
  const res = cc.makeRedundant(L, { force: true, reason: 'Noon could not carry its wage bill and cut your role' });
  assert.equal(res.ok, true, 'A dampened loss can still happen when the firm folds its wage bill.');
  const line = L.journal.map(e => e.text).find(t => t.startsWith('Made redundant from Noon'));
  assert.equal(line, 'Made redundant from Noon (Manager) after 4 months at the firm. Noon could not carry its wage bill and cut your role. 10,000 AED notice pay in lieu (2 months) paid. The search starts now.',
    'The journal names the employer, tenure and reason for the loss.');
}

/* A stale job search cannot silently hide every job: the header counts the
   match, the empty board names the hidden jobs, and a clear button exists. */
{
  const S = life('uae');
  S.education.degrees = ['business']; S.education.stage = 'completed';
  const html = views.renderWorkTabHtml(S, { jobQuery: 'zzzzqqq', jobShowAll: false });
  assert.match(html, /0 match your search, of 34 you can apply for today/,
    'The header says no job matches the search, of the 27 open today.');
  assert.match(html, /No jobs listed for that search\. No jobs match “zzzzqqq”\. 34 jobs are hidden by this search\./,
    'The empty board names the search and the hidden jobs.');
  assert.match(html, /data-action="clear-job-search">Clear the search and show them</,
    'The board offers one tap to clear the stale search.');
}

/* GPSSA follows citizenship: a citizen pays 5% and her employer 12.5%; an
   expat, permanent resident included, pays and receives no GPSSA. */
{
  const S = life('uae', 35, 2026, 'wealthy');
  employed(S, { track: 'business', title: 'Manager', employer: 'Careem', monthlyGross: 20000, monthsInRole: 24, monthsAtFirm: 24 });
  S.legal.citizenships = ['uae'];
  const citizen = cm.pensionMonthPreview(S);
  assert.equal(citizen.scheme.scheme, 'UAE pension (GPSSA)', 'A citizen sees her own scheme named.');
  assert.equal(citizen.scheme.note,
    'You are an Emirati citizen, so you pay 5% of your pay into GPSSA and your employer pays 12.5% on top of your gross. The end-of-service money is the expat payout, not yours.',
    'The citizen card states her 5% and the employer 12.5%.');
  assert.equal(citizen.employee, 1000, 'The citizen pays 5% of 20,000 into GPSSA.');
  assert.equal(citizen.employer, 2500, 'Her employer pays 12.5% of 20,000 on top.');
  S.legal.citizenships = ['egy']; S.legal.residency.kind = 'permanent_resident';
  const expat = cm.pensionMonthPreview(S);
  assert.equal(expat.scheme.note,
    'GPSSA is for Emirati citizens. As an expat you pay no pension here and your employer pays none for you. The end-of-service money is your payout instead.',
    'A permanent resident is still an expat for GPSSA, and the card says so.');
  assert.equal(expat.employee, 0, 'The expat pays no GPSSA.');
  assert.equal(expat.employer, 0, 'No employer GPSSA is paid for the expat.');
}

/* UAE training jobs exist and a UAE student can take one. */
{
  const uae = INTERNSHIPS.filter(i => i.country === 'uae');
  assert.ok(uae.length >= 4, `The UAE has training jobs of its own, got ${uae.length}.`);
  const S = life('uae', 20, 2020);
  S.education.university = { name: 'NYU Abu Dhabi', majorId: 'business', majorLabel: 'Business', yearInProgram: 2, totalYears: 4 };
  S.education.stage = 'university';
  for (const i of uae) {
    assert.equal(ce.internshipLockReason(S, i), null, `${i.label} is open to a UAE business student in 2020.`);
  }
}

/* MBA and CFA completion certificates register and hang on the wall, with
   the university named for its city. */
{
  const S = life('uae', 40, 2038, 'wealthy');
  S.education.degrees = ['business']; S.education.highSchoolScore = 90;
  S.postgrad = { active: null, completed: [{ tier: 'masters_mba', label: 'Executive MBA', year: 2030, country: 'uae', uniName: 'NYU United Arab Emirates' }] };
  S.credentials = { licenses: ['lic_cfa_cpa'], languageCerts: [] };
  pl.registerCertificate(S, { id: 'postgrad:masters_mba', label: 'Executive MBA', institution: 'NYU Abu Dhabi', year: 2030, country: 'uae', kind: 'postgraduate' });
  pl.registerCertificate(S, { id: 'postgrad:masters_mba', label: 'Executive MBA', institution: 'NYU Abu Dhabi', year: 2030, country: 'uae', kind: 'postgraduate' });
  assert.equal(S.credentials.certificates.length, 1, 'Registering the same certificate twice keeps one entry.');
  const wall = views.renderCredentialsWallHtml(S);
  assert.match(wall, /Executive MBA/, 'The MBA hangs on the Certificates wall.');
  assert.match(wall, /CFA charter/, 'The CFA charter hangs on the Certificates wall.');
  assert.match(wall, /NYU Abu Dhabi/, 'The wall names NYU Abu Dhabi.');
  assert.doesNotMatch(wall, /NYU United Arab Emirates/, 'The wall never says NYU United Arab Emirates.');
}

/* Universities are named for their city, enrolment is single, and enrolling
   from the Education tab clears the Gazette post-school decision. */
{
  assert.ok(inst.getUniversitiesFor('deu', 2026).some(u => u.name === 'TU Munich'), 'Munich lists TU Munich.');
  assert.ok(inst.getUniversitiesFor('uae', 2026).some(u => u.name === 'NYU Abu Dhabi'), 'Abu Dhabi lists NYU Abu Dhabi.');
  assert.equal(inst.canonicalUniversityName('TU Germany'), 'TU Munich', 'TU Germany reads as TU Munich.');
  assert.equal(inst.canonicalUniversityName('NYU United Arab Emirates'), 'NYU Abu Dhabi',
    'NYU United Arab Emirates reads as NYU Abu Dhabi.');
  const S = life('deu', 18, 2013);
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 95; S.money.cash = 100000;
  S.activeScene = { key: 'post_highschool_choice', title: 'After school', choices: [{ label: 'University' }] };
  S.sceneQueue = [
    { key: 'pick_major_deu_tum_2013', title: 'Pick a major', choices: [{ label: 'Engineering' }] },
    { key: 'other_scene', title: 'Other', choices: [{ label: 'Later' }] }
  ];
  const first = ce.applyToUniversity(S, 'deu_tum', 'engineering');
  assert.equal(first.ok, true, 'The first enrolment goes through.');
  assert.equal(S.education.university.name, 'TU Munich', 'The enrolment record says TU Munich.');
  assert.equal(S.activeScene.key, 'other_scene', 'The Gazette decision is cleared and the next scene shows.');
  assert.equal(S.sceneQueue.length, 0, 'No stale major picker stays queued.');
  const second = ce.applyToUniversity(S, 'deu_tum', 'engineering');
  assert.deepEqual(second, { ok: false, msg: 'You are already enrolled at university. Finish or leave first.' },
    'A second enrolment is refused in plain words.');
  assert.equal(S.education.university.name, 'TU Munich', 'The refused second enrolment changed nothing.');
}

/* Rich allowance is spending money: the paid amount is unchanged, the cash
   a wealthy teenager keeps in a year is capped, and a fortune student still
   gets capped university pocket money after the child allowance ends. */
{
  const S = life('uae', 16, 2016, 'wealthy');
  S.money.cash = 0;
  const monthly = ee.childPocketMoneyMonthly(S);
  assert.ok(monthly > 10000, `The wealthy allowance itself is still large, got ${monthly} a month.`);
  const paid = ee.settleChildAllowanceYear(S);
  assert.equal(paid, monthly * 12, 'The full yearly allowance is paid.');
  assert.equal(S.money.cash, ee.childAllowanceKeptCapYearly(S),
    'Only the kept cap stays in cash; the rest was spent and named in the ledger.');
  assert.ok(S.money.cash < 20000, `Cash kept in one year is sane, got ${S.money.cash}.`);
  const student = life('uae', 20, 2020, 'wealthy');
  const pocket = ee.universityPocketMoneyMonthly(student);
  assert.ok(pocket > 0 && pocket < 5000, `A fortune student gets capped pocket money, got ${pocket} a month.`);
}

/* Fortune growth is bounded by family upkeep: thirty years of a wealthy
   UAE fortune grows with the economy, it does not multiply untouched. */
{
  const S = life('uae', 10, 2008, 'wealthy');
  const f = ff.ensureFamilyFortune(S);
  const start = f.netWorthLocal;
  for (let y = 0; y < 30; y++) { S.year++; S.player.age++; ff.tickFamilyFortuneYearly(S); }
  assert.ok(f.lastFamilyUpkeep > 0, 'The family pays upkeep, tax and living costs from the fund.');
  assert.ok(f.netWorthLocal < start * 2.5,
    `Thirty years on the fortune is ${Math.round(f.netWorthLocal / start * 100) / 100} times its start, not an untouched compound.`);
  assert.ok(Math.abs((f.companyLocal + f.fundLocal + f.otherLocal) - f.netWorthLocal) <= 1,
    'The estate still adds up: company plus fund plus other assets.');
}

/* A good life recovers from collapsed happiness; a severe cause keeps the
   floor away. */
{
  const S = life('deu', 40, 2035);
  employed(S, { performance: 80, monthsInRole: 60, monthsAtFirm: 60, monthlyGross: 6000 });
  S.housing.mode = 'owned'; S.money.cash = 5000; S.money.savings = 20000;
  S.player.vitals.happiness = 3; S.player.vitals.health = 85;
  assert.equal(ee.happinessFloorFor(S), 35, 'A stable employed homeowner has a happiness floor of 35.');
  for (let i = 0; i < 6; i++) ee.settleHouseholdMonth(S);
  assert.ok(S.player.vitals.happiness >= 35,
    `Six months on happiness recovered from 3% to ${Math.round(S.player.vitals.happiness)}%.`);
  const ill = life('deu', 40, 2035);
  employed(ill, { performance: 80, monthsInRole: 60, monthsAtFirm: 60, monthlyGross: 6000 });
  ill.housing.mode = 'owned'; ill.money.cash = 5000; ill.money.savings = 20000;
  ill.medical = { conditions: [{ id: 'severe_depression', managed: false }] };
  assert.equal(ee.happinessFloorFor(ill), 0, 'Unmanaged severe depression gets no invented floor.');
}

/* The yearly review is not a bypass: raw 66 with a mentor does not
   auto-promote, raw 80 does and resets months in the seat. */
{
  const mk = (perf) => {
    const S = life();
    S.education.degrees = ['engineering'];
    S.career.trackExperience = { automotive_ev: 5 };
    employed(S, { performance: perf, monthsInRole: 11, monthsAtFirm: 23 });
    S.career.market = { mentor: { personId: 'ghost' } };
    return S;
  };
  const low = mk(66); ce.tickCareerMonthly(low);
  assert.equal(low.career.job.level, 0, 'Performance 66 with a mentor is not auto-promoted past the 72 bar.');
  const high = mk(80); ce.tickCareerMonthly(high);
  assert.equal(high.career.job.level, 1, 'Performance 80 is auto-promoted at the yearly review.');
  assert.equal(high.career.job.monthsInRole, 0, 'Auto-promotion resets months in the seat.');
  assert.equal(high.career.job.monthsAtFirm, 24, 'Firm tenure survives auto-promotion.');
}

/* Apply buttons carry the listing id, and headhunters leave minors alone. */
{
  const S = life('uae');
  S.education.degrees = ['business']; S.education.stage = 'completed';
  const html = views.renderWorkTabHtml(S, { jobQuery: '', jobShowAll: true });
  assert.match(html, /data-action="apply-job" data-jid="uae_[a-z_]+_0" data-employer="/,
    'Apply carries the job id and employer, not a list position.');
  assert.doesNotMatch(html, /data-action="apply-job" data-idx=/, 'No apply button resolves by index.');
  const minor = life('uae', 17, 2026);
  minor.career.employed = true;
  minor.career.job = { track: 'business', title: 'Manager', employer: 'Noon', monthlyGross: 9000, performance: 90, monthsInRole: 24, level: 1 };
  assert.deepEqual(cm.headhunterEligible(minor),
    { ok: false, reason: 'headhunters do not approach workers under 18' },
    'A 17-year-old is not headhunted.');
}

/* Rehire by the same firm keeps tenure and the performance record. */
{
  const S = life();
  S.education.degrees = ['engineering'];
  employed(S, { performance: 84, monthsInRole: 30, monthsAtFirm: 30, level: 1 });
  const r = ce.hireIntoJob(S,
    { id: 'x', track: 'automotive_ev', title: 'Senior EV Powertrain Specialist', employer: 'Porsche', level: 2, monthlyGross: 7000 },
    { allowed: true });
  assert.equal(r.ok, true, 'The rehire goes through.');
  assert.equal(S.career.job.monthsAtFirm, 30, 'Rehire keeps firm tenure.');
  assert.equal(S.career.job.performance, 84, 'Rehire keeps the performance record.');
  assert.equal(S.career.job.monthsInRole, 0, 'The new seat clock restarts.');
}

/* Universities exist only from their founding year, subjects are named
   as their era named them, and a scholarship pays instead of the family. */
{
  assert.deepEqual(inst.getUniversitiesFor('uae', 1965), [],
    'No UAE university stands in 1965.');
  assert.equal(inst.getUniversitiesFor('uae', 2026).find(u => u.id === 'uae_nyuad').founded, 2010,
    'NYU Abu Dhabi was founded in 2010.');
  assert.ok(!inst.getUniversitiesFor('egy', 1965).some(u => u.name === 'German University in Cairo'),
    'The German University in Cairo (2002) is not in 1965 Egypt.');
  assert.ok(inst.getUniversitiesFor('usa', 1965).some(u => u.name === 'Harvard'),
    'Harvard (1636) is in 1965 America.');
  const early = life('uae', 18, 1965, 'wealthy');
  early.education.stage = 'graduated_high'; early.education.highSchoolScore = 99; early.money.cash = 100000;
  assert.deepEqual(ce.applyToUniversity(early, 'uae_nyuad', 'business'),
    { ok: false, msg: 'NYU Abu Dhabi did not exist in 1965. It was founded in 2010.' },
    'Applying before founding is refused with the year.');
  assert.equal(inst.majorLabelFor('cs', 1965), 'Computer Science',
    'A 1965 degree is Computer Science, not AI and cybersecurity.');
  assert.equal(inst.majorLabelFor('media', 1970), 'Journalism & Mass Communication',
    'A 1970 degree is not digital comms.');
  const S = life('uae', 18, 2016, 'wealthy');
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 99; S.money.cash = 1000;
  S.education.awardedScholarship = { schId: 'nyuad_aid', coverage: 'full', reqUni: null };
  const fortuneBefore = ff.ensureFamilyFortune(S).netWorthLocal;
  const cashBefore = S.money.cash;
  const r = ce.applyToUniversity(S, 'uae_nyuad', 'business');
  assert.equal(r.ok, true, 'The scholarship enrolment goes through.');
  assert.equal(S.education.university.fundingSource, 'scholarship', 'The scholarship funds the degree.');
  assert.equal(ff.ensureFamilyFortune(S).netWorthLocal, fortuneBefore,
    'The family is not also charged for the same fees.');
  assert.equal(S.money.cash, cashBefore, 'A full scholarship enrolment takes no cash.');
}

/* The MBA subject is chosen, and the CFA is three levels in order. */
{
  const S = life('uae', 30, 2026, 'wealthy');
  S.education.degrees = ['engineering']; S.money.cash = 500000;
  assert.equal(cls.localPostgradQuote(S, 'masters_mba', null, 'business').label, 'Executive MBA',
    'Choosing business gives the MBA, whatever the first degree was.');
  assert.match(cls.localPostgradQuote(S, 'masters_mba', null, 'cs').label, /^Master's in Computer Science/,
    'Choosing computing gives a master’s in that subject.');
  const r = cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash', null, 'business');
  assert.equal(r.ok, true, 'MBA enrolment goes through.');
  assert.equal(S.postgrad.active.label, 'Executive MBA', 'The enrolled programme is the chosen MBA.');
  assert.equal(S.postgrad.active.majorId, 'business', 'The chosen subject is on the record.');

  const C = life('usa', 30, 2026);
  C.education.degrees = ['business']; C.player.vitals.smarts = 99; C.money.cash = 100000;
  C.career.yearsExperience = 5;
  const first = cls.sitExamOrLicensingBoard(C, 'board', 'lic_cfa_cpa');
  assert.equal(first.stage, 'cfa_level_1', 'The first CFA sitting is Level I.');
  assert.ok(!C.credentials.licenses.includes('lic_cfa_cpa'),
    'Level I alone is not the charter.');
  for (let i = 0; i < 8 && !C.credentials.licenses.includes('lic_cfa_cpa'); i++) {
    C.month = (C.month % 12) + 1;
    cls.sitExamOrLicensingBoard(C, 'board', 'lic_cfa_cpa');
  }
  assert.equal(C.credentials.cfaLevelsPassed, 3, 'All three CFA levels were passed in order.');
  assert.ok(C.credentials.licenses.includes('lic_cfa_cpa'), 'The charter lands after Level III.');
  const wall = views.renderCredentialsWallHtml(C);
  assert.match(wall, /CFA Level I passed/, 'Level I hangs on the Certificates wall.');
  assert.match(wall, /CFA charter/, 'The charter hangs on the Certificates wall.');
}

/* Pay summary and pension card agree: a UAE permanent resident who is
   not a citizen pays no GPSSA on either screen. */
{
  const S = life('uae', 35, 2026, 'wealthy');
  employed(S, { track: 'business', title: 'Manager', employer: 'Careem', monthlyGross: 20000, monthsInRole: 24, monthsAtFirm: 24 });
  S.legal.citizenships = ['egy']; S.legal.residency.kind = 'permanent_resident';
  const slip = mt.salaryNetFor(S);
  assert.equal(slip.pensionContribution, 0, 'The payslip takes no GPSSA from an expat permanent resident.');
  assert.equal(slip.employerPension, 0, 'The payslip shows no employer GPSSA for her.');
  assert.equal(slip.net, 20000, 'Her net is her gross: no income tax, no GPSSA.');
  S.legal.citizenships = ['uae'];
  const citizenSlip = mt.salaryNetFor(S);
  assert.equal(citizenSlip.pensionContribution, 1000, 'The citizen pays 5% on the payslip.');
  assert.equal(citizenSlip.net, 19000, 'The citizen net is gross less her 5%.');
  const hud = views.renderHudHtml(S);
  assert.match(hud, /Happiness settles toward about \d+% for a life like yours/,
    'The HUD says where happiness settles, instead of decaying in silence.');
}


console.log('PASS two-lives-c-career-education-wealth: performance derives from work, promotion reachable, job losses dampened with reason, stale search named, GPSSA citizen-consistent, UAE training jobs, MBA/CFA certificates, TU Munich/NYU Abu Dhabi, single enrolment clearing the Gazette decision, allowance cash and fortune growth sane, good-life happiness recovers');
