/* Weak26 slice B: professional licence standing & malpractice.
   Before (measured on 5f8466b4): "malpractice" in 0 files; licences
   were 12 rows with a renewal fee and a year-granularity lapse that
   blocked promotion/overtime only — no CPD, no grace, no suspension
   of practice or pay, no revalidation, no indemnity premium, no
   negligence claim, no struck-off/reinstatement, every fee self-paid,
   and teacher/nurse/dentist/pharmacist/architect/vet/psychologist had
   no standing record at all. All figures here are modelled and
   labelled so on screen. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const ps = await import('../src/systems/professionalStanding.js');
const ca = await import('../src/systems/careerActions.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, track, title, employer, gross, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { employer, title, track, level: 2, monthlyGross: gross, monthsInRole: 24, performance: 85, workMode: 'normal' };
  S.career.trackExperience = { [track]: 8 };
  return S;
};
const doctor = (country = 'gbr', opts) => mk(country, 'medicine', 'Specialist Physician', 'NHS Hospital', 8000, opts);

/* 1. Every named profession has a regulator, cycle and CPD by country/era. */
{
  const rows = [
    ['gbr', 'medicine', 'Specialist Physician', 'NHS Hospital', 8000, 'doctor', 'the General Medical Council', 1, 50],
    ['egy', 'medicine', 'Specialist Physician', 'Cairo Hospital', 30000, 'doctor', 'the Egyptian Medical Syndicate', 1, 50],
    ['gbr', 'law', 'Senior Legal Counsel', 'City Law Firm', 9000, 'lawyer', 'the Solicitors Regulation Authority', 1, 16],
    ['sau', 'civil_eng', 'Civil Engineer', 'Construction Co', 15000, 'engineer', 'the Saudi Council of Engineers', 3, 90],
    ['usa', 'accounting', 'Audit Manager', 'Big Firm', 9000, 'accountant', 'your state board of accountancy', 1, 40],
    ['gbr', 'teaching', 'Classroom Subject Teacher', 'Riverside School', 3500, 'teacher', 'the Teaching Regulation Agency', 5, 100],
    ['gbr', 'nursing', 'Nurse Manager', 'NHS Hospital', 4000, 'nurse', 'the Nursing and Midwifery Council', 3, 35],
    ['usa', 'dentistry', 'Senior Dentist', 'Dental Clinic', 12000, 'dentist', 'your state dental board', 1, 25],
  ];
  for (const [c, track, title, emp, gross, prof, regulator, cycle, cpd] of rows) {
    const st = ps.standingStatus(mk(c, track, title, emp, gross));
    assert.equal(st.profession, prof, `${track} in ${c} answers as a ${prof}`);
    assert.equal(st.regulator, regulator, `a ${prof} in ${c} answers to ${regulator}`);
    assert.equal(st.cycleYears, cycle, `a ${prof} renews every ${cycle} year(s) (modelled)`);
    assert.equal(st.cpdRequired, cpd, `a ${prof} owes ${cpd} CPD hours a cycle in 2025 (modelled)`);
    assert.equal(st.status, 'current', `a ${prof} starts current, never lapsed on load`);
  }
  /* Era: formal CPD and compulsory cover do not exist before their time. */
  const old = doctor('gbr', { year: 1970 });
  assert.equal(ps.standingStatus(old).cpdRequired, 0, 'no formal CPD is demanded of a 1970 doctor (modelled)');
  assert.equal(ps.cpdQuote(old, 'course').lock,
    'Formal CPD is not required here in 1970 (modelled: it starts in 1995). Your renewal needs the fee only.',
    'the 1970 CPD refusal names the era whole');
  assert.equal(ps.standingStatus(old).coverRequired, false, 'indemnity cover is not compulsory in Britain in 1970 (modelled)');
  assert.equal(ps.standingStatus(doctor('gbr')).coverRequired, true, 'indemnity cover is compulsory in Britain in 2025 (modelled)');
  /* Unregulated work has no standing record and no invented buttons. */
  const shop = mk('gbr', 'retail', 'Shop Manager', 'High Street Store', 3000);
  assert.equal(ps.standingStatus(shop), null, 'a shop manager has no professional register');
  assert.equal(ps.renewalQuote(shop).lock, 'Your work has no professional licence to renew.',
    'the unregulated renewal refusal is whole');
}

/* 2. CPD: quote = charge, hours recorded, one course a month. */
{
  const S = doctor();
  const q = ps.cpdQuote(S, 'conference');
  const cash = S.money.cash;
  const r = ps.doCpd(S, 'conference');
  assert.equal(r.msg, '25 CPD hours done. 25 of 50 hours this cycle.', 'the conference records its hours whole');
  assert.equal(cash - S.money.cash, q.fee, 'the CPD charge equals its quote');
  assert.equal(ps.doCpd(S, 'course').msg, 'One CPD course a month. The next one is next month.',
    'a second course in one month is refused whole');
  S.month = 7;
  assert.equal(ps.doCpd(S, 'conference').msg, '25 CPD hours done. 50 of 50 hours this cycle.',
    'the second conference completes the cycle');
}

/* 3. Renewal: CPD gate, quote = charge, employer share, revalidation. */
{
  const S = doctor();
  const rec = ps.standingRecord(S);
  rec.validUntilAbs = ps.absMonth(S) + 2;
  assert.equal(ps.renewalQuote(S).lock,
    'Renewal needs 50 CPD hours this cycle (modelled) and you have 0. Do 50 more hours first.',
    'renewal without CPD is refused with the shortfall whole');
  ps.doCpd(S, 'conference'); S.month = 7; ps.doCpd(S, 'conference');
  const q = ps.renewalQuote(S);
  assert.deepEqual([q.base, q.late, q.revalidation, q.total, q.employerPays, q.selfPays],
    [310, 0, 0, 310, 155, 155], 'the NHS doctor renewal quote splits fee and payer whole (modelled)');
  const cash = S.money.cash;
  const r = ps.renewLicence(S);
  assert.equal(r.msg, 'Licence renewed until August 2026. You paid 155 GBP of 310 GBP (modelled).',
    'the renewal result names payer, total and new date whole');
  assert.equal(cash - S.money.cash, q.selfPays, 'the renewal charge equals the quoted self share');
  assert.equal(ps.standingStatus(S).cpdHours, 0, 'CPD starts again from zero after renewal');
  assert.equal(ps.renewalQuote(S).lock,
    'Your licence is current until August 2026. Renewal opens six months before that (modelled).',
    'early renewal is refused whole, so cycles cannot be stacked');
  /* Revalidation year: the extra fee is in the quote, not a surprise. */
  const S2 = doctor();
  const rec2 = ps.standingRecord(S2);
  rec2.validUntilAbs = ps.absMonth(S2) + 2;
  rec2.revalidationDueAbs = rec2.validUntilAbs;
  rec2.cpdHours = 50;
  const q2 = ps.renewalQuote(S2);
  assert.ok(q2.revalidation > 0 && q2.total === q2.base + q2.revalidation,
    'a revalidation year adds its modelled fee to the same quote');
  const cash2 = S2.money.cash;
  ps.renewLicence(S2);
  assert.equal(cash2 - S2.money.cash, q2.selfPays, 'the revalidation renewal charge equals its quote');
  assert.equal(ps.standingStatus(S2).revalidationDue, false, 'revalidation is done and the next one is years away');
  /* A private lawyer pays their own renewal; a firm shares cover. */
  const law = mk('gbr', 'law', 'Senior Legal Counsel', 'City Law Firm', 9000);
  const lrec = ps.standingRecord(law);
  lrec.validUntilAbs = ps.absMonth(law) + 2; lrec.cpdHours = 16;
  assert.equal(ps.renewalQuote(law).employerPays, 0, 'a private firm does not pay the practising fee (modelled)');
  assert.equal(ps.insuranceQuote(law).employerPays, Math.round(ps.insuranceQuote(law).premium / 2),
    'a private firm pays half the indemnity premium (modelled)');
}

/* 4. Lapse: grace practises but cannot promote; suspension stops practice. */
{
  const S = doctor();
  const rec = ps.standingRecord(S);
  rec.validUntilAbs = ps.absMonth(S) - 1; /* lapsed last month */
  rec.cpdHours = 50;
  let st = ps.standingStatus(S);
  assert.equal(st.status, 'grace', 'one month past expiry is the grace period, not suspension');
  assert.deepEqual([ps.practiceStatus(S).payFraction, st.canPractise, st.canPromote], [1, true, false],
    'grace practises at full pay but cannot be promoted (modelled)');
  assert.ok(ca.promotionEligibility(S).missing.some(m =>
    m === 'your doctor licence has lapsed and is in its grace period. Renew it under Licence & malpractice cover'),
    'the promotion gate names the grace lapse whole');
  const lateQ = ps.renewalQuote(S);
  assert.ok(lateQ.late > 0 && lateQ.total === lateQ.base + lateQ.late,
    'renewing in grace carries the modelled late fee in the quote');
  ps.tickProfessionalStandingMonthly(S);
  assert.ok(S.journal.some(j => String(j.text || j).includes('You are in the 3-month grace period (modelled)')),
    'the grace warning is journalled once, whole');
  rec.validUntilAbs = ps.absMonth(S) - 4; /* past grace */
  st = ps.standingStatus(S);
  assert.equal(st.status, 'suspended', 'four months past expiry is suspension');
  assert.deepEqual([ps.practiceStatus(S).payFraction, st.canPractise], [0.5, false],
    'a suspended doctor does non-practising work at half base pay (modelled)');
  assert.ok(ca.promotionEligibility(S).missing.some(m =>
    m === 'your doctor licence is suspended by the General Medical Council. You cannot be promoted until it is renewed'),
    'the promotion gate names the suspension whole');
  const cash = S.money.cash;
  const q = ps.renewalQuote(S);
  const r = ps.renewLicence(S);
  assert.equal(r.ok, true, 'a suspended licence can be renewed back to current');
  assert.equal(cash - S.money.cash, q.selfPays, 'the suspended renewal charge equals its quote');
  assert.equal(ps.standingStatus(S).status, 'current', 'renewal restores current standing');
}

/* 5. Malpractice cover: premium by profession/risk, payer split, quote = charge. */
{
  const nhs = doctor();
  const iq = ps.insuranceQuote(nhs);
  assert.deepEqual([iq.premium, iq.employerPays, iq.selfPays, iq.excess], [4320, 4320, 0, 1715],
    'the NHS doctor premium is employer-paid whole (modelled)');
  const cash = nhs.money.cash;
  assert.equal(ps.buyMalpracticeCover(nhs).msg,
    'Covered until June 2026. Premium 4,320 GBP, you paid 0 GBP (modelled).',
    'employer-paid cover charges the player nothing and says so');
  assert.equal(nhs.money.cash, cash, 'employer-paid cover moves no player cash');
  assert.equal(ps.standingStatus(nhs).insured, true, 'the cover record reads back as insured');
  const us = mk('usa', 'medicine', 'Specialist Physician', 'Private Clinic', 20000);
  const uq = ps.insuranceQuote(us);
  assert.deepEqual([uq.premium, uq.employerPays, uq.selfPays], [10800, 5400, 5400],
    'a US private doctor premium is larger and shared (modelled)');
  const teacher = mk('gbr', 'teaching', 'Classroom Subject Teacher', 'Riverside School', 3500);
  assert.ok(ps.insuranceQuote(teacher).premium < iq.premium / 10,
    'a teacher premium is a fraction of a doctor premium, by risk (modelled)');
  const cash2 = us.money.cash;
  ps.buyMalpracticeCover(us);
  assert.equal(cash2 - us.money.cash, uq.selfPays, 'the premium charge equals the quoted self share');
}

/* 6. Negligence claim: excess vs uninsured, record, loading, strikes. */
{
  const S = doctor();
  ps.buyMalpracticeCover(S);
  const cash = S.money.cash;
  const r = ps.recordNegligenceClaim(S, { severity: 'moderate', settlementLocal: 100000 });
  assert.equal(r.msg,
    'Claim settled for 100,000 GBP. You paid 1,715 GBP excess (modelled). The General Medical Council recorded it and closed the file.',
    'an insured claim settles whole: settlement, excess, regulator');
  assert.equal(cash - S.money.cash, 1715, 'the insured claim charges only the excess');
  assert.deepEqual([r.insurerPays, ps.standingStatus(S).claimsCount, ps.standingStatus(S).strikes],
    [98285, 1, 0], 'the insurer paid the rest, the claim is recorded, no strike');
  assert.equal(ps.insuranceQuote(S).premium, 5400,
    'the next premium carries the modelled 25% claim loading');
  /* Uninsured: the whole settlement, a strike, and the record says why. */
  const U = doctor();
  const cashU = U.money.cash;
  const ru = ps.recordNegligenceClaim(U, { severity: 'moderate', settlementLocal: 100000 });
  assert.equal(cashU - U.money.cash, 100000, 'an uninsured claim comes out of the player whole');
  assert.equal(ru.outcome, 'strike', 'an uninsured claim is a strike on the record');
  assert.ok(U.journal.some(j => String(j.text || j).includes('You had no cover, so the whole 100,000 GBP came out of your own money (modelled).')),
    'the uninsured journal line names the cost whole');
  /* Severe insured: suspension while the regulator reviews. */
  const V = doctor();
  ps.buyMalpracticeCover(V);
  const rv = ps.recordNegligenceClaim(V, { severity: 'severe', settlementLocal: 200000 });
  assert.equal(rv.outcome, 'suspended', 'a severe insured claim suspends practice for review');
  assert.equal(ps.standingStatus(V).status, 'suspended', 'the severe-claim suspension reads back');
  assert.equal(ps.practiceStatus(V).payFraction, 0.5, 'the review suspension halves practising pay');
}

/* 7. Struck off and reinstatement: no practice, no pay, road back. */
{
  const S = doctor();
  const r = ps.recordNegligenceClaim(S, { severity: 'severe', settlementLocal: 300000 });
  assert.equal(r.struck, true, 'a severe uninsured claim strikes the doctor off');
  const st = ps.standingStatus(S);
  assert.equal(st.status, 'struck_off', 'struck-off reads back as its own status');
  assert.deepEqual([ps.practiceStatus(S).payFraction, st.canPractise, st.canPromote], [0, false, false],
    'struck off means no practising pay and no promotion');
  assert.equal(ps.renewalQuote(S).ok, false, 'renewal is closed while struck off');
  assert.equal(ps.reinstatementQuote(S).lock,
    `Struck off until ${st.struckUntilWords} (modelled two years). Restoration opens after that.`,
    'early restoration is refused with the date whole');
  assert.equal(ps.cpdQuote(S, 'course').ok, false, 'CPD does not count while struck off');
  /* Two years pass; CPD first, then the hearing. */
  S.year += 2; S.month = 7;
  assert.equal(ps.reinstatementQuote(S).lock,
    'Restoration needs a full CPD cycle first: 50 hours (modelled), you have 0.',
    'restoration without CPD is refused whole');
  ps.doCpd(S, 'conference'); S.month = 8; ps.doCpd(S, 'conference');
  const q = ps.reinstatementQuote(S);
  const cash = S.money.cash;
  const rr = ps.applyReinstatement(S);
  assert.equal(rr.ok, true, 'restoration succeeds after the term and the CPD');
  assert.equal(cash - S.money.cash, q.fee, 'the restoration charge equals its quote');
  const st2 = ps.standingStatus(S);
  assert.deepEqual([st2.status, st2.probation, st2.strikes], ['current', true, 1],
    'restored on probation with one strike kept on the record');
  assert.ok(ps.insuranceQuote(S).premium > 4320,
    'probation and claim loading make cover dearer after restoration (modelled)');
  /* Three strikes also strike off, insured or not. */
  const T = doctor();
  ps.buyMalpracticeCover(T);
  for (let i = 0; i < 3; i++) ps.recordNegligenceClaim(T, { severity: 'severe', settlementLocal: 50000 });
  assert.equal(ps.standingStatus(T).status, 'struck_off', 'three strikes strike off even insured');
}

/* 8. Old-save safety: malformed record rebuilt, nothing invented. */
{
  const S = doctor();
  S.professionalStanding = 'junk';
  const st = ps.standingStatus(S);
  assert.deepEqual([st.status, st.claimsCount, st.strikes], ['current', 0, 0],
    'a malformed standing record is rebuilt current with no invented claims');
  const S2 = doctor();
  S2.professionalStanding = { byProfession: { doctor: { validUntilAbs: 'x', cpdHours: -5, claims: 'no', strikes: 2 }, wizard: {} } };
  const st2 = ps.standingStatus(S2);
  assert.deepEqual([st2.status, st2.cpdHours, st2.claimsCount, st2.strikes], ['current', 0, 0, 2],
    'a half-broken record keeps its strikes and invents nothing else');
  assert.equal(S2.professionalStanding.byProfession.wizard, undefined,
    'an unknown profession row is dropped, not kept');
}

/* 9. Rendered card: buttons priced by the quotes, no dead handlers. */
{
  const S = doctor();
  const html = views.renderWorkTabHtml(S, {});
  const text = strip(html);
  assert.ok(text.includes('Licence & malpractice cover'), 'the standing card renders on the Work tab');
  assert.ok(text.includes('Licence current until June 2026 with the General Medical Council (modelled).'),
    'the card names regulator, date and modelled whole');
  assert.ok(text.includes('CPD: 0 of 50 hours this cycle (modelled), 50 still to do before renewal.'),
    'the card reads the CPD record back whole');
  for (const action of ['prof-cpd', 'prof-renew', 'prof-insurance'])
    assert.ok(html.includes(`data-action="${action}"`), `the ${action} button is rendered`);
  const fs = await import('node:fs');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const action of ['prof-cpd', 'prof-renew', 'prof-insurance', 'prof-reinstate'])
    assert.ok(main.includes(`action === '${action}'`), `the ${action} button has a live handler in main.js`);
  /* Between jobs, a struck-off doctor still sees the road back. */
  const U = doctor();
  ps.recordNegligenceClaim(U, { severity: 'severe', settlementLocal: 300000 });
  U.career.employed = false; U.career.job = null;
  U.education.degrees = ['medicine'];
  const text2 = strip(views.renderWorkTabHtml(U, {}));
  assert.ok(text2.includes('Struck off the doctor register by the General Medical Council until June 2027 (modelled).'),
    'the struck-off card renders between jobs with the date whole');
  assert.ok(text2.includes('Apply to be restored to the register'),
    'the restoration button renders between jobs');
}

console.log('weak26-b professional standing: all assertions passed');
