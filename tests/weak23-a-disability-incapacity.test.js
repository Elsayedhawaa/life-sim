/* Weak23 slice A: disability/incapacity benefits + chronic/mental
   care-plan lapse monthly sync.
   Audited on weak22 (26fbd73c) and proved with executed probes
   before fixing (Weak20-A had built a first disability benefit;
   these are its residuals):
   - unmanaged severe depression / bipolar / epilepsy / type 1
     diabetes at health 40 opened no benefit (only the twelve staged
     serious conditions counted as incapacity);
   - a never-worked person drew full US SSDI (3,757) and Indian ESIC
     (30,000, the cap) on an invented mid-salary wage base;
   - UAE/Saudi/Brazil schemes paid in 1965, before a scheme of that
     kind is modelled as existing there;
   - a low-wage worker quoted 1,800 EGP drew 8,000 the month after
     losing the job (wage base fell back to mid salary);
   - unemployment's final month paid BOTH benefits (5,000 + 8,000 in
     one settlement), because unemployment was decremented to null
     before the disability check;
   - creator earnings of 20,000/month were never offset;
   - a care plan that lapsed in July still read managed after the
     July monthly turn, and a public-wait plan due in July had not
     started: syncChronicCarePlans ran only on the January tick, a
     checkup, or opening the Medical tab.
   Fix: incapacity = staged serious OR severe/critical recorded
   condition (mental included) unmanaged or health < 45, or recent
   injury; contributory schemes need a modelled 12 recorded work
   months, residence schemes do not; modelled scheme-start years;
   wage base is the recorded wage, episode amount locked at opening
   and quoted by one pure quote the panel, journal and settlement
   all read; earnings of every kind offset; never beside
   unemployment (final month stamped) or in a sick-leave month;
   care plans sync on the monthly turn. Old saves: an open episode
   with no locked amount adopts today's figure once; a managed
   chronic condition with no review date still gets one from today.
   Run: node tests/weak23-a-disability-incapacity.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const ins = await import('../src/systems/insuranceCompletion.js');
const econ = await import('../src/systems/economyEngine.js');
const gl = await import('../src/core/gameLoop.js');
const { formatMoney } = await import('../src/data/countries.js');

function life(country = 'egy', year = 2026, month = 1) {
  const s = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(s);
  s.year = year; s.month = month; s.player.age = 35; s.money.cash = 1e7;
  return s;
}
const cond = (id, label, extra = {}) => ({ id, label, managed: false, treatmentStatus: 'untreated', sinceYear: 2026, chronic: true, ...extra });
const worked = (s, months = 36) => {
  s.career.jobHistory = [{ employer: 'Recorded Employer', title: 'Clerk', startYear: s.year - Math.ceil(months / 12), startMonth: 1, endYear: s.year, endMonth: s.month, endReason: 'left' }];
  return s;
};

/* 1. Mental and severe chronic incapacity counts; managed-and-well
      and moderate conditions do not. */
for (const [id, label] of [['severe_depression', 'Severe Depression'], ['bipolar', 'Bipolar Disorder'],
  ['epilepsy', 'Epilepsy'], ['type1_diabetes', 'Type 1 Diabetes']]) {
  const s = life(); s.player.vitals.health = 40;
  s.medical.conditions = [cond(id, label)];
  assert.equal(ins.disabilityEligibility(s)?.amount, 8000,
    `unmanaged ${label.toLowerCase()} at health 40 is incapacity and opens the modelled Egyptian benefit at its 8,000 cap`);
}
{
  const s = life(); s.player.vitals.health = 80;
  s.medical.conditions = [cond('severe_depression', 'Severe Depression', { managed: true, treatmentStatus: 'managed' })];
  assert.equal(ins.disabilityEligibility(s), null,
    'managed severe depression with good recorded health opens no disability benefit');
  const m = life(); m.player.vitals.health = 40;
  m.medical.conditions = [cond('depression', 'Depression', { severity: 'moderate' })];
  assert.equal(ins.disabilityEligibility(m), null,
    'moderate depression alone is not modelled as incapacity that stops work');
}

/* 2. Contribution gate: contributory schemes need recorded work,
      residence schemes do not; citizenship and era gates hold. */
{
  const us = life('usa'); us.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.equal(ins.disabilityEligibility(us), null,
    'a person with no recorded work draws no contributory US disability benefit');
  worked(us);
  assert.ok(ins.disabilityEligibility(us)?.amount > 0,
    'the same person with a recorded work history is covered by the contributory scheme');
  const ind = life('ind'); ind.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.equal(ins.disabilityEligibility(ind), null,
    'a never-insured worker draws no ESIC disablement benefit');
  const gb = life('gbr'); gb.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.ok(ins.disabilityEligibility(gb)?.amount > 0,
    'a residence-basis scheme pays without a contribution record');
  assert.equal(ins.recordedWorkMonths(worked(life('usa'))), 36,
    'recorded work months are read off the job-history record, not invented');
}
for (const [c, yr] of [['uae', 1965], ['sau', 1965], ['bra', 1965], ['nld', 1965], ['can', 1965], ['jpn', 1960]]) {
  const s = worked(life(c, yr)); s.legal.citizenships = [c];
  s.medical.conditions = [cond('lung_cancer', 'Lung cancer', { sinceYear: yr })];
  assert.equal(ins.disabilityEligibility(s), null,
    `no disability scheme of this kind is modelled as existing in ${c} in ${yr}, so none pays`);
}
{
  const ae = worked(life('uae')); ae.legal.citizenships = ['egy'];
  ae.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.equal(ins.disabilityEligibility(ae), null,
    'a Gulf expatriate with a work record still gets no monthly disability benefit');
  ae.legal.citizenships = ['uae'];
  assert.ok(ins.disabilityEligibility(ae)?.amount > 0, 'a Gulf citizen with a work record does');
  const sg = worked(life('sgp')); sg.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.equal(ins.disabilityEligibility(sg), null,
    'Singapore has no general scheme and none is invented for it');
}

/* 3. Quote = settled charge: the episode amount locks at opening,
      job loss cannot raise it, and the quote is a pure read. */
{
  const s = life();
  s.career.employed = true;
  s.career.job = { monthlyGross: 3000, employer: 'Recorded Employer', title: 'Clerk', monthsAtFirm: 36 };
  s.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  const q = ins.disabilityBenefitQuote(s);
  assert.equal(q.amount, 1800, 'the quote is 60% of the recorded 3,000 wage, not of an invented mid salary');
  assert.equal(q.waiting, true, 'the quote names the unpaid waiting month before anything opens');
  assert.equal(s.disabilityBenefit, undefined, 'quoting opens no episode and mutates no record');
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'the first month is the unpaid waiting month');
  assert.ok(s.journal.some(j => j.text ===
    `Disability benefit opens for lung cancer: one waiting month unpaid, then ${formatMoney(1800, 'egy')} a month for up to 12 months while the record holds, reduced by earnings above a tenth of it and never beside unemployment benefit or in a sick-leave month.`),
    'the opening journal names the locked amount and the offsets in one whole sentence');
  s.month = 2;
  assert.equal(ins.settleDisabilityBenefit(s), 0,
    'a full wage offsets the benefit to nothing while employed');
  s.career.employed = false; s.career.job = null;
  s.career.jobLoss = { lastJob: { employer: 'Recorded Employer', monthlyGross: 3000, year: 2026, month: 2 } };
  s.month = 3;
  assert.equal(ins.disabilityBenefitQuote(s).amount, 1800,
    'the quote after job loss is still the locked 1,800, not a mid-salary figure');
  assert.equal(ins.settleDisabilityBenefit(s), 1800,
    'the settlement pays exactly the quoted locked amount after job loss');
}

/* 4. No double pay: unemployment final month, sick-leave month,
      and earnings of every kind. */
{
  const s = life(); s.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'waiting month first');
  s.month = 2; s.career.unemployment = { monthsLeft: 1, monthlyBenefit: 5000 };
  econ.settleHouseholdMonth(s);
  assert.deepEqual(s.money.lastMonthSummary.incomeParts,
    [{ label: 'Pay while you have no job (1 month left)', amount: 5000 }],
    'unemployment\u2019s final month pays unemployment only, never disability beside it');
  s.month = 3;
  assert.equal(ins.settleDisabilityBenefit(s), 8000,
    'disability pays from the month after unemployment ends, its waiting month already served');
}
{
  const s = life();
  s.career.employed = true;
  s.career.job = { monthlyGross: 3000, employer: 'Recorded Employer', title: 'Clerk', monthsAtFirm: 36,
    actionState: { sickLeavePeriod: 2026 * 12 + 2, sickPaidYear: 2026, sickPaidDaysUsed: 3 } };
  s.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'waiting month first');
  s.month = 2;
  assert.equal(ins.disabilityBenefitQuote(s).blockedBy, 'sick leave',
    'the quote names the sick-leave month as the reason nothing is payable');
  assert.equal(ins.settleDisabilityBenefit(s), 0,
    'a recorded sick-leave month pays no disability benefit beside employer sick pay');
}
{
  const s = life(); s.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  ins.settleDisabilityBenefit(s); s.month = 2;
  s.creatorChannel = { monthlyIncomeLocal: 20000, followers: 100000 };
  assert.equal(ins.settleDisabilityBenefit(s), 0,
    'creator earnings above the benefit offset it to nothing, like a wage');
  s.creatorChannel.monthlyIncomeLocal = 0; s.month = 3;
  s.career.businesses = [{ id: 'b1', dead: false, country: 'egy', figuresCurrency: 'egy',
    lastPL: { year: 2026, month: 3, profit: 5000 } }];
  assert.equal(ins.settleDisabilityBenefit(s), 8000 - (5000 - 800),
    'business profit that landed this month reduces the benefit above the tenth disregard');
}

/* 5. Episode cap, cap note reset, and old-save safety. */
{
  const s = life(); s.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  ins.settleDisabilityBenefit(s);
  s.disabilityBenefit.monthsPaid = 12; s.month = 2;
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'the episode month cap stops the benefit');
  assert.ok(s.journal.some(j => j.text ===
    'Your disability benefit has reached its 12-month episode cap and stops. The condition is still on your record; treatment is the road back.'),
    'the cap is journalled in one whole sentence');
  s.medical.conditions = [cond('heart_disease', 'Coronary Heart Disease', { sinceYear: 2027 })];
  s.year = 2027; s.month = 6;
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'a new episode starts with its own waiting month');
  assert.equal(s.disabilityBenefit.capNoted, false,
    'the cap note resets for the new episode instead of staying spent from the last one');
  assert.equal(s.disabilityBenefit.monthsPaid, 0, 'the new episode starts its own month count');
}
{
  /* Old save: episode opened before amounts were locked. */
  const s = life(); s.medical.conditions = [cond('lung_cancer', 'Lung cancer')];
  s.disabilityBenefit = { episodeKey: 'cond:lung_cancer:2026', monthsPaid: 3, waitedFrom: 2025 * 12 + 12, lastIdx: 2026 * 12 + 1, active: true };
  assert.equal(ins.settleDisabilityBenefit(s), 8000,
    'an old-save open episode adopts today\u2019s eligible figure and pays it');
  assert.equal(s.disabilityBenefit.amount, 8000, 'the adopted figure is locked on the save from then on');
  assert.equal(s.disabilityBenefit.monthsPaid, 4, 'the old episode month count is kept, not reset');
}

/* 6. Care-plan lapse/start syncs on the monthly turn itself. */
{
  const s = life('egy', 2026, 6);
  s.medical.conditions = [{ id: 'depression', label: 'Depression', severity: 'moderate', chronic: true,
    sinceYear: 2025, managed: true, treatmentStatus: 'managed', carePlanUntilPeriod: 2026 * 12 + 6 }];
  gl.advanceSingleTurn(s);
  assert.equal(s.month, 7, 'the monthly turn advanced to July');
  assert.equal(s.medical.conditions[0].managed, false,
    'a care plan whose review passed in July reads unmanaged after the July turn, with no Medical-tab visit');
  assert.ok(s.journal.some(j => j.text ===
    'Your depression care plan lapsed without a review, so it is unmanaged again and its weight is back. A checkup, a filled prescription or a treatment course starts care again.'),
    'the lapse is journalled on the monthly turn in one whole sentence');
}
{
  const s = life('egy', 2026, 6);
  s.medical.conditions = [{ id: 'severe_depression', label: 'Severe Depression', severity: 'severe', chronic: true,
    sinceYear: 2026, managed: false, treatmentStatus: 'untreated',
    carePlanStartsPeriod: 2026 * 12 + 7, carePlanRoute: 'public' }];
  gl.advanceSingleTurn(s);
  assert.equal(s.medical.conditions[0].managed, true,
    'a public-wait care plan due in July starts on the July monthly turn');
  assert.ok(s.medical.conditions[0].carePlanUntilPeriod > 2026 * 12 + 7,
    'the started plan carries a review date after its start');
}
{
  /* Old save inside the monthly sync: no review date, no instant lapse. */
  const s = life('egy', 2026, 6);
  s.medical.conditions = [{ id: 'depression', label: 'Depression', severity: 'moderate', chronic: true,
    sinceYear: 2010, managed: true, treatmentStatus: 'managed' }];
  gl.advanceSingleTurn(s);
  assert.equal(s.medical.conditions[0].managed, true,
    'an old-save managed condition with no review date is not instantly un-managed by the monthly sync');
  assert.equal(s.medical.conditions[0].carePlanUntilPeriod, 2026 * 12 + 7 + 12,
    'it gains a modelled 12-month review date from the sync month');
}

console.log('Weak23-A disability/incapacity: severe mental and chronic incapacity counts, contributory schemes need recorded work, era and citizenship gates hold, quote locks and equals the settled charge, no double pay beside unemployment, sick leave or other earnings, and care plans lapse and start on the monthly turn.');
