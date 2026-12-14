/* Batch19 slice C: professional licences, associations and language
   certificates match country and era. No modern licence in a 1960s
   life, fees are priced in the save's year, requirements are logical,
   and the career gate reads the same record as Education. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderEducationTabHtml } from '../src/ui/views.js';
import { sitExamOrLicensingBoard, registerProfessionalSyndicate } from '../src/systems/completeLifeSystems.js';
import { getRequiredForeignBoardForJob, matchingLicensePayBoost, buildHealthcareGraduateScene } from '../src/systems/careerEducationEngine.js';
import { trainOptions, trainQualify, licenceStatus } from '../src/systems/careerActions.js';
import { gulfChannelLock } from '../src/systems/visaMigrationEngine.js';
import {
  licenceById, licenceLabel, licenceLock, licenceFeeLocal,
  languageExamById, languageExamLabel, languageExamLang, associationQuote,
} from '../src/systems/professionalLicences.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
function life(country, year, degrees = [], degreeCountry = null) {
  const S = createNewLifeState({ country, birthYear: year - 35, seed: 9, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 5; S.player.age = 35; S.age = 35;
  S.money.cash = 50000000; S.player.vitals.smarts = 100;
  S.education.degrees = [...degrees];
  S.education.degreeCountries = {};
  for (const d of degrees) S.education.degreeCountries[d] = degreeCountry || country;
  S.homeCountry = degreeCountry || country;
  return S;
}
const label = (id, S) => licenceLabel(licenceById(id), S);

/* ---- 1965: the names of that year, none of today's ---- */
{
  const S = life('egy', 1965, ['medicine'], 'egy');
  const html = renderEducationTabHtml(S, {});
  for (const modern of ['PLAB', 'UKMLA', 'USMLE', 'SCFHS', 'Mumaris', 'DHA', 'Fachsprach', 'CEng', 'UKVI', 'TCF', 'JLPT N2', 'DataFlow', 'Sheryan']) {
    ok(!html.includes(modern), `1965 Education has no ${modern}`);
  }
  for (const era of ['UK GMC registration for overseas doctors', 'US ECFMG certificate for foreign doctors',
    'Saudi Ministry of Health doctor licence', 'Dubai or Abu Dhabi health department doctor licence',
    'German Approbation (medical licence)', 'Egyptian Medical Syndicate registration']) {
    ok(html.includes(era), `1965 Education names ${era}`);
  }
  ok(!html.includes('data-kind="board" data-id="lic_pe_chartered"') && !html.includes('data-kind="board" data-id="lic_sau_sce"'), '1965 offers no CEng or SCE button');
  ok(label('lic_uk_plab', life('gbr', 2026)) === 'UK PLAB (UKMLA standard) and GMC registration', '2026 UK name is PLAB/UKMLA');
  ok(label('lic_sau_scfhs', life('sau', 2026)) === 'Saudi SCFHS classification (Mumaris Plus)', '2026 Saudi name is SCFHS/Mumaris');
}

/* ---- Routes that do not exist yet refuse, and charge nothing ---- */
for (const [id, year, deg] of [['lic_cfa_cpa', 1960, 'business'], ['lic_pe_chartered', 1966, 'engineering'], ['lic_sau_sce', 2001, 'engineering']]) {
  const S = life('egy', year, [deg], 'egy');
  const cash = S.money.cash;
  const r = sitExamOrLicensingBoard(S, 'board', id);
  ok(!r.ok && /starts in/.test(r.msg) && S.money.cash === cash, `${id} refused in ${year}: ${r.msg}`);
}

/* ---- Fees are the save's year, not a modern amount at an old rate ---- */
{
  const oldFee = licenceFeeLocal(licenceById('lic_uk_plab'), life('egy', 1975, ['medicine'], 'egy'));
  const newFee = licenceFeeLocal(licenceById('lic_uk_plab'), life('egy', 2026, ['medicine'], 'egy'));
  ok(oldFee > 0 && oldFee < newFee / 20, `PLAB fee priced by era: 1975 ${oldFee} EGP, 2026 ${newFee} EGP`);
}

/* ---- Degree country: PLAB is for doctors trained outside the UK ---- */
{
  const ukDoc = life('gbr', 2026, ['medicine'], 'gbr');
  const cash = ukDoc.money.cash;
  const r = sitExamOrLicensingBoard(ukDoc, 'board', 'lic_uk_plab');
  ok(!r.ok && /trained outside/.test(r.msg) && ukDoc.money.cash === cash, 'UK-trained doctor is not sold PLAB: ' + r.msg);
  const egyDocInUk65 = life('gbr', 1965, ['medicine'], 'egy');
  ok(getRequiredForeignBoardForJob(egyDocInUk65, 'medicine', ['medicine']).label === 'UK GMC registration for overseas doctors',
    '1965 job gate names GMC registration, not PLAB');
  const dentist = life('gbr', 2026, ['dentistry'], 'egy');
  /* Batch20: the dentist now has his own generic licence to sit. */
  ok(getRequiredForeignBoardForJob(dentist, 'dentistry', ['dentistry']).id === 'lic_recog_gbr_dentistry',
    'dentist is blocked by the dentist licence, not a doctor licence he cannot sit');
  const foreignDocInEgypt = life('egy', 2026, ['medicine'], 'gbr');
  ok(getRequiredForeignBoardForJob(foreignDocInEgypt, 'medicine', ['medicine']).id === 'lic_egy_syndicate_med',
    'foreign doctor in Egypt needs Egyptian registration');
}

/* ---- Gulf doctors: two years of work, UAE exemption only from 2014 ---- */
{
  const young = life('egy', 2026, ['medicine'], 'egy');
  young.career.trackExperience = { medicine: 1 };
  ok(/Needs 2 years/.test(licenceLock(young, licenceById('lic_sau_scfhs'))), 'Saudi licence needs 2 years of doctor work');
  young.career.trackExperience = { medicine: 2 };
  ok(licenceLock(young, licenceById('lic_sau_scfhs')) === null, 'two years opens the Saudi licence');
  const uae2010 = life('uae', 2010, ['medicine'], 'egy');
  uae2010.credentials.licenses = ['lic_uk_plab'];
  ok(getRequiredForeignBoardForJob(uae2010, 'medicine', ['medicine'])?.id === 'lic_uae_dha',
    '2010 UAE still needs its own licence despite PLAB');
  const uae2020 = life('uae', 2020, ['medicine'], 'egy');
  uae2020.credentials.licenses = ['lic_uk_plab'];
  ok(getRequiredForeignBoardForJob(uae2020, 'medicine', ['medicine']) === null,
    '2020 UAE accepts the UK licence instead');
}

/* ---- Germany: B2 certificate gate only once that scale exists ---- */
{
  const doc1990 = life('egy', 1990, ['medicine'], 'egy');
  ok(licenceLock(doc1990, licenceById('lic_deu_approbation')) === null, '1990 Approbation has no B2 certificate gate');
  const doc2026 = life('egy', 2026, ['medicine'], 'egy');
  ok(/German B2/.test(licenceLock(doc2026, licenceById('lic_deu_approbation'))), '2026 Approbation needs German B2 first');
}

/* ---- Engineers: SCE experience, CEng and PE are different countries ---- */
{
  const eng = life('sau', 2020, ['engineering'], 'egy');
  eng.career.trackExperience = { engineering: 3 };
  const gate = getRequiredForeignBoardForJob(eng, 'engineering', ['engineering']);
  ok(gate.id === 'lic_sau_sce' && /Needs 5 years/.test(gate.reason), 'Saudi gate says why SCE is closed: ' + gate.reason);
  eng.career.employed = true;
  eng.career.job = { title: 'Engineer', track: 'engineering', level: 1, employer: 'Test', monthlyGross: 9000, performance: 80, monthsInRole: 3 };
  const opt = trainOptions(eng).find(o => o.id === 'lic_sau_sce');
  ok(opt && /Needs 5 years/.test(opt.locked || ''), 'Career shows the same SCE lock');
  const ukEng = life('gbr', 1970, ['engineering'], 'gbr');
  ukEng.career.trackExperience = { engineering: 4 };
  ok(licenceLock(ukEng, licenceById('lic_pe_chartered')) === null
    && label('lic_pe_chartered', ukEng) === 'UK Chartered Engineer (CEng)', 'CEng is the UK title from 1967');
  ok(label('lic_us_pe', life('usa', 1970)) === 'US Professional Engineer (PE) licence', 'PE is the US licence, separate from CEng');
}

/* ---- CFA and CPA are not one licence; pay follows country and years ---- */
{
  const fin = life('egy', 2026, ['business'], 'egy');
  fin.credentials.licenses = ['lic_cfa_cpa'];
  ok(matchingLicensePayBoost(fin, ['business']) === 1, 'CFA exams alone do not raise pay before 3 years of finance work');
  fin.career.trackExperience = { finance: 3 };
  ok(matchingLicensePayBoost(fin, ['business']) === 1.14, 'CFA charter raises pay in any country after 3 years');
  const cpa = life('egy', 2026, ['business'], 'egy');
  cpa.credentials.licenses = ['lic_us_cpa'];
  cpa.career.trackExperience = { accounting: 2 };
  ok(matchingLicensePayBoost(cpa, ['business']) === 1, 'US CPA does not raise pay in Egypt');
  cpa.country = 'usa';
  ok(matchingLicensePayBoost(cpa, ['business']) === 1.14, 'US CPA raises pay in the USA');
  const egyDoc = life('usa', 2026, ['medicine'], 'egy');
  egyDoc.credentials.licenses = ['lic_egy_syndicate_med'];
  ok(matchingLicensePayBoost(egyDoc, ['medicine']) === 1, 'Egyptian registration does not raise pay in the USA');
}

/* ---- Lawyer admission is local, on a local law degree ---- */
{
  const foreignLaw = life('egy', 2026, ['law'], 'gbr');
  foreignLaw.career.trackExperience = { law: 3 };
  /* Batch20: foreign law degree converts through recognition. */
  ok(licenceLock(foreignLaw, licenceById('lic_bar_exam')) === null
    && getRequiredForeignBoardForJob(foreignLaw, 'law', ['law']).id === 'lic_bar_exam',
    'foreign law degree does not admit a lawyer in Egypt until recognition is done');
  const egyLaw = life('egy', 2026, ['law'], 'egy');
  egyLaw.career.trackExperience = { law: 1 };
  ok(label('lic_bar_exam', egyLaw) === 'Lawyer admission in Egypt'
    && licenceLock(egyLaw, licenceById('lic_bar_exam')) === null, 'Egyptian law degree plus a year opens admission');
}

/* ---- Associations: Egyptian syndicates, founding years, one fee ---- */
{
  const biz1970 = life('egy', 1970, ['business'], 'egy');
  ok(/starts in 1972/.test(associationQuote(biz1970).lock), 'commercial syndicate does not exist in 1970');
  const nurse1970 = life('egy', 1970, ['nursing'], 'egy');
  ok(/starts in 1976/.test(associationQuote(nurse1970).lock), 'nursing syndicate does not exist in 1970');
  const biz2010 = life('egy', 2010, ['business'], 'egy');
  const quote = associationQuote(biz2010);
  const cash = biz2010.money.cash;
  const r = registerProfessionalSyndicate(biz2010);
  ok(r.ok && cash - biz2010.money.cash === quote.fee
    && biz2010.syndicate.name === 'Egyptian Syndicate of Commercial Professions',
    `join fee on the card is the fee charged (${quote.fee} EGP)`);
  const usDoc = life('usa', 2026, ['medicine'], 'usa');
  const usCash = usDoc.money.cash;
  const refused = registerProfessionalSyndicate(usDoc);
  ok(!refused.ok && /in Egypt/.test(refused.msg) && usDoc.money.cash === usCash,
    'no invented association sold in the USA: ' + refused.msg);
}

/* ---- Language certificates keep their era names and levels ---- */
{
  ok(languageExamLabel(languageExamById('ielts_academic'), 1990) === 'IELTS Academic'
    && languageExamLang(languageExamById('ielts_academic'), 1990) === 'English (advanced)',
    '1990 IELTS has no UKVI and no C1 label');
  ok(languageExamLabel(languageExamById('ielts_academic'), 2026) === 'IELTS Academic / for UKVI', '2026 IELTS names UKVI');
  const fr1996 = life('egy', 1996);
  const cash = fr1996.money.cash;
  const r = sitExamOrLicensingBoard(fr1996, 'language', 'tcf_canada');
  ok(!r.ok && /starts in 1998/.test(r.msg) && fr1996.money.cash === cash, 'no French test in 1996: ' + r.msg);
  ok(languageExamLabel(languageExamById('tcf_canada'), 2010) === 'TCF or TEF French test'
    && languageExamLabel(languageExamById('tcf_canada'), 2026) === 'TCF Canada or TEF Canada',
    'TCF Canada name only from 2018');
  ok(languageExamLabel(languageExamById('jlpt_n2'), 1990) === 'JLPT Level 2 Japanese test'
    && languageExamLang(languageExamById('jlpt_n2'), 1990) === 'Japanese Level 2',
    '1990 JLPT is Level 2, not N2');
}

/* ---- Renewal runs for the licence's own period, or not at all ---- */
{
  const doc = life('sau', 2026, ['medicine'], 'egy');
  doc.career.employed = true;
  doc.career.job = { title: 'Doctor', track: 'medicine', level: 1, employer: 'Test', monthlyGross: 20000, performance: 80, monthsInRole: 3 };
  doc.credentials.licenses = ['lic_sau_scfhs'];
  doc.credentials.licenceRenewals = { lic_sau_scfhs: { lastRenewedYear: 2023, validUntilYear: 2025 } };
  ok(licenceStatus(doc).renewalLapsed === true, 'Saudi registration lapsed after its 2 years');
  const renew = trainOptions(doc).find(o => o.id === 'lic_sau_scfhs');
  ok(renew && /keeps it current for 2 years/.test(renew.preview), 'renewal preview states 2 years');
  const deu = life('deu', 2026, ['medicine'], 'egy');
  deu.career.employed = true;
  deu.career.job = { title: 'Doctor', track: 'medicine', level: 1, employer: 'Test', monthlyGross: 6000, performance: 80, monthsInRole: 3 };
  deu.credentials.licenses = ['lic_deu_approbation'];
  ok(!trainOptions(deu).some(o => o.id === 'lic_deu_approbation'), 'Approbation offers no invented renewal');
  ok(!trainQualify(deu, 'certification', 'lic_deu_approbation').ok, 'Approbation renewal refused in plain words');
}

/* ---- Visa lock and graduation scene speak the era too ---- */
{
  const doc = life('egy', 1970, ['medicine'], 'egy');
  doc.career.yearsExperience = 5;
  doc.legal.passports = [{ country: 'egy', issuedYear: 1968, expiresYear: 1978 }];
  if (doc.legal.military) doc.legal.military.travelPermitted = true;
  const lock = gulfChannelLock(doc, 'sau', 'agency');
  ok(/Saudi Ministry of Health doctor licence/.test(lock) && !/SCFHS/.test(lock),
    '1970 Gulf lock names the Ministry licence: ' + lock);
  const nurse = life('egy', 1970, ['nursing'], 'egy');
  const scene = buildHealthcareGraduateScene(nurse, { majorId: 'nursing', uniName: 'Cairo University', pay: 100, year: 1970, country: 'egy' });
  ok(scene && !/Takleef|Syndicate/.test(scene.title + scene.choices.map(c => c.label).join(' ')),
    '1970 nursing scene has no Takleef and no syndicate yet');
  const med2026 = life('egy', 2026, ['medicine'], 'egy');
  const scene26 = buildHealthcareGraduateScene(med2026, { majorId: 'medicine', uniName: 'Cairo University', pay: 6000, year: 2026, country: 'egy' });
  scene26.choices[0].effect(med2026);
  ok(med2026.syndicate.name === 'Egyptian Medical Syndicate'
    && med2026.credentials.licenses.includes('lic_egy_syndicate_med'),
    'registering with the Medical Syndicate records the licence too');
}

console.log('batch19 licences era: all ok');
