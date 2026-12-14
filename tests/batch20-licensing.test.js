/* Batch20 slice C: foreign professional licensing and clinic/law
   firm launch licence. A foreign degree is recognised in steps —
   papers check, exam, supervised practice in that country — and the
   player cannot practise, take the job, or open the clinic or firm
   until the licence is held. The premises itself is licensed too. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderEducationTabHtml } from '../src/ui/views.js';
import { sitExamOrLicensingBoard, tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { getRequiredForeignBoardForJob, checkJobApplication } from '../src/systems/careerEducationEngine.js';
import { evaluateBusinessLaunch, findVentureRow, createBusiness } from '../src/systems/businessEngine.js';
import {
  licenceById, recognitionState, recognitionPapersFeeLocal,
  launchLicenceQuote, practiceLicenceFor,
} from '../src/systems/professionalLicences.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
function life(country, year, degrees = [], degreeCountry = null) {
  const S = createNewLifeState({ country, birthYear: year - 35, seed: 9, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 5; S.player.age = 35; S.age = 35;
  S.money.cash = 500000000; S.player.vitals.smarts = 100;
  S.education.degrees = [...degrees];
  S.education.degreeCountries = {};
  for (const d of degrees) S.education.degreeCountries[d] = degreeCountry || country;
  S.homeCountry = degreeCountry || country;
  S.career.trackExperience = { medicine: 6, law: 6, engineering: 6, dentistry: 6 };
  S.career.yearsExperience = 6;
  return S;
}
function months(S, n) {
  for (let i = 0; i < n; i++) {
    S.month += 1;
    if (S.month > 12) { S.month = 1; S.year += 1; }
    tickMegaSystemsMonthly(S);
  }
}

/* ---- Egyptian doctor in the UK: papers, exam, supervised, then licensed ---- */
{
  const S = life('gbr', 2026, ['medicine'], 'egy');
  const gate = getRequiredForeignBoardForJob(S, 'medicine', ['medicine']);
  ok(gate.id === 'lic_uk_plab' && /papers check \(2 months\), exam, then 12 months supervised/.test(gate.reason),
    'job gate names the whole route: ' + gate.reason);
  const jobCheck = checkJobApplication(S, { track: 'medicine', level: 1, title: 'Doctor', employer: 'NHS Trust' });
  ok(!jobCheck.ok && /cannot practise/.test(jobCheck.msg), 'cannot take the doctor job yet: ' + jobCheck.msg);

  const papersFee = recognitionPapersFeeLocal(S, licenceById('lic_uk_plab'));
  const cash = S.money.cash;
  const started = sitExamOrLicensingBoard(S, 'board', 'lic_uk_plab');
  ok(started.ok && started.stage === 'papers' && cash - S.money.cash === papersFee,
    `papers check started, card fee is the fee charged (${papersFee})`);
  ok(!S.credentials.licenses.includes('lic_uk_plab'), 'not licensed while papers run');
  const early = sitExamOrLicensingBoard(S, 'board', 'lic_uk_plab');
  ok(!early.ok && /still running/.test(early.msg) && S.money.cash === cash - papersFee,
    'exam refused during papers check, nothing charged: ' + early.msg);

  months(S, 2);
  const exam = sitExamOrLicensingBoard(S, 'board', 'lic_uk_plab');
  ok(exam.ok && exam.stage === 'supervised' && !S.credentials.licenses.includes('lic_uk_plab'),
    'exam passed is not licensed yet: ' + exam.msg);
  ok(getRequiredForeignBoardForJob(S, 'medicine', ['medicine']) !== null,
    'job still closed during supervised practice');

  /* Supervised months count only in the licence country. */
  S.country = 'egy'; months(S, 3);
  ok(recognitionState(S, licenceById('lic_uk_plab')).record.supervisedMonthsDone === 0,
    'months abroad do not count as supervised practice in the UK');
  S.country = 'gbr'; months(S, 11);
  ok(!S.credentials.licenses.includes('lic_uk_plab'), '11 of 12 supervised months is not licensed');
  months(S, 1);
  ok(S.credentials.licenses.includes('lic_uk_plab')
    && S.credentials.recognition.lic_uk_plab.stage === 'done',
    'licence granted when supervised practice finishes');
  ok(getRequiredForeignBoardForJob(S, 'medicine', ['medicine']) === null,
    'job gate opens once licensed here');
}

/* ---- Local degree needs no recognition; era slows the papers ---- */
{
  const ukDoc = life('gbr', 2026, ['medicine'], 'gbr');
  ok(getRequiredForeignBoardForJob(ukDoc, 'medicine', ['medicine']) === null,
    'UK-trained doctor needs no recognition in the UK');
  const old = life('gbr', 1965, ['medicine'], 'egy');
  ok(recognitionState(old, licenceById('lic_uk_plab')).route.papersMonths === 4,
    '1965 papers check takes 4 months, not the modern 2');
  const html = renderEducationTabHtml(life('gbr', 2026, ['medicine'], 'egy'), {});
  ok(html.includes('Start papers check') && html.includes('No practice until licensed'),
    'Education card shows the first step and the rule');
}

/* ---- Country with no named row: generic licence, same steps ---- */
{
  const S = life('fra', 2026, ['medicine'], 'egy');
  const lic = practiceLicenceFor('fra', 'medicine');
  ok(lic.id === 'lic_recog_fra_medicine' && lic.label === 'Doctor licence in France',
    'France has a doctor licence row: ' + lic.label);
  const gate = getRequiredForeignBoardForJob(S, 'medicine', ['medicine']);
  ok(gate.id === lic.id && /supervised practice in France/.test(gate.reason),
    'foreign doctor cannot practise in France on the Egyptian degree: ' + gate.reason);
  const html = renderEducationTabHtml(S, {});
  ok(html.includes('Doctor licence in France') && html.includes('Start papers check'),
    'generic licence is on the Education tab');
  const dentist = life('gbr', 2026, ['dentistry'], 'egy');
  ok(getRequiredForeignBoardForJob(dentist, 'dentistry', ['dentistry']).id === 'lic_recog_gbr_dentistry',
    'foreign dentist needs the dentist licence here, not the doctor one');
}

/* ---- Lawyer: foreign degree converts, it does not pass or dead-end ---- */
{
  const S = life('egy', 2026, ['law'], 'gbr');
  const gate = getRequiredForeignBoardForJob(S, 'law', ['law']);
  ok(gate.id === 'lic_bar_exam' && /papers check/.test(gate.reason),
    'foreign law degree goes through recognition in Egypt: ' + gate.reason);
  const started = sitExamOrLicensingBoard(S, 'board', 'lic_bar_exam');
  ok(started.ok && started.stage === 'papers', 'conversion papers started: ' + started.msg);
  months(S, 3);
  const exam = sitExamOrLicensingBoard(S, 'board', 'lic_bar_exam');
  ok(exam.ok && exam.stage === 'supervised', 'local exam passed, supervised practice next');
  months(S, 12);
  ok(S.credentials.licenses.includes('lic_bar_exam')
    && S.credentials.licenceCountries.lic_bar_exam === 'egy',
    'admitted in Egypt after supervised practice');
  ok(getRequiredForeignBoardForJob(S, 'law', ['law']) === null, 'lawyer job gate opens');
  /* Admission in Egypt does not admit in the UK. */
  const egyLawyer = life('gbr', 2026, ['law'], 'egy');
  egyLawyer.credentials.licenses = ['lic_bar_exam'];
  egyLawyer.credentials.licenceCountries = { lic_bar_exam: 'egy' };
  ok(getRequiredForeignBoardForJob(egyLawyer, 'law', ['law']) !== null,
    'Egyptian admission does not let him practise law in the UK');
}

/* ---- Engineer: Saudi SCE recognition; Gulf doctor papers + exam ---- */
{
  const eng = life('sau', 2026, ['engineering'], 'egy');
  const gate = getRequiredForeignBoardForJob(eng, 'engineering', ['engineering']);
  ok(gate.id === 'lic_sau_sce' && /papers check/.test(gate.reason),
    'foreign engineer in Saudi needs SCE recognition: ' + gate.reason);
  const doc = life('sau', 2026, ['medicine'], 'egy');
  ok(sitExamOrLicensingBoard(doc, 'board', 'lic_sau_scfhs').stage === 'papers',
    'Saudi doctor papers check first');
  months(doc, 2);
  const exam = sitExamOrLicensingBoard(doc, 'board', 'lic_sau_scfhs');
  ok(exam.ok && exam.stage === 'licensed' && doc.credentials.licenses.includes('lic_sau_scfhs'),
    'Saudi route is papers + exam, no supervised year');
  /* Lapsed renewal stops practice. */
  doc.credentials.licenceRenewals.lic_sau_scfhs = { lastRenewedYear: 2023, validUntilYear: 2025 };
  const lapsed = getRequiredForeignBoardForJob(doc, 'medicine', ['medicine']);
  ok(lapsed && /renewal has lapsed/.test(lapsed.reason), 'lapsed licence cannot practise: ' + lapsed.reason);
}

/* ---- Clinic launch: professional licence + premises licence ---- */
{
  const foreign = life('fra', 2026, ['medicine'], 'egy');
  const bp = findVentureRow(foreign, 'clinic');
  const ev = evaluateBusinessLaunch(foreign, bp);
  ok(!ev.ok && ev.locks.some(l => /cannot open a clinic in France yet/.test(l)),
    'foreign doctor clinic refused in plain words: ' + ev.locks.join(' '));
  const cash = foreign.money.cash;
  const refused = createBusiness(foreign, 'clinic', 'Test Clinic', { mode: 'part_time', runBy: 'self' });
  ok(!refused.ok && foreign.money.cash === cash && !(foreign.career.businesses || []).length,
    'refused launch charges nothing and opens nothing');

  const local = life('egy', 2026, ['medicine'], 'egy');
  const quote = launchLicenceQuote(local, 'clinic', 'egy');
  ok(quote.professionalOk && quote.premisesFeeLocal > 0
    && /Clinic premises licence in Egypt/.test(quote.premisesLabel),
    `premises licence quoted: ${quote.premisesLabel} ${quote.premisesFeeLocal}`);
  const before = local.money.cash;
  const made = createBusiness(local, 'clinic', 'Test Clinic', { mode: 'part_time', runBy: 'self' });
  ok(made.ok, 'local doctor clinic opens: ' + (made.msg || ''));
  ok(made.biz.premisesLicence && made.biz.premisesLicence.feeLocal === quote.premisesFeeLocal
    && made.biz.premisesLicence.validUntilYear === 2029,
    'premises licence recorded on the business for three years');
  ok(before - local.money.cash >= quote.premisesFeeLocal, 'premises licence fee was charged');
  /* Renewal: three years on, the tick charges and extends it. */
  local.year = 2030;
  const cashBeforeRenewal = local.money.cash;
  tickMegaSystemsMonthly(local);
  ok(made.biz.premisesLicence.validUntilYear === 2033 && local.money.cash < cashBeforeRenewal,
    'premises licence renewed and charged when it runs out');
}

/* ---- Law firm launch: foreign lawyer refused, local lawyer pays premises licence ---- */
{
  const foreign = life('gbr', 2026, ['law'], 'egy');
  const ev = evaluateBusinessLaunch(foreign, findVentureRow(foreign, 'law_firm'));
  ok(!ev.ok && ev.locks.some(l => /cannot open a law firm in the United Kingdom yet/.test(l)),
    'foreign lawyer firm refused: ' + ev.locks.join(' '));
  const local = life('egy', 2026, ['law'], 'egy');
  const quote = launchLicenceQuote(local, 'law_firm', 'egy');
  const made = createBusiness(local, 'law_firm', 'Test Law', { mode: 'part_time', runBy: 'self' });
  ok(made.ok && made.biz.premisesLicence.label === 'Law practice premises licence in Egypt'
    && made.biz.premisesLicence.feeLocal === quote.premisesFeeLocal,
    'law firm opens with its premises licence on record');
  /* A cafe needs no practice licence. */
  ok(launchLicenceQuote(local, 'cafe', 'egy') === null, 'cafe has no practice licence gate');
}

console.log('batch20 licensing: all ok');
