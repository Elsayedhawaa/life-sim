// Logic B3: medical cost follows country/eligibility/cover record; visa
// bans, renewal order and status gates are enforced, not just recorded.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { treatmentCostLocal, publicCareEligible } from '../src/systems/mortalityModel.js';
import { runDiagnosticTestOrMed, visitHospitalCheckup } from '../src/systems/healthDirectorEngine.js';
import { applyConsularTouristVisa, applyGulfWorkChannel, applyDirectSkilledVisa, sponsorFamilyReunification, permitRenewalQuote, renewCurrentPermit, entryBanUntil, consularVisaFor, CONSULAR_TOURIST_VISAS } from '../src/systems/visaMigrationEngine.js';

const cancer = { id: 'breast_cancer', label: 'Breast Cancer', stage: 'II' };
function life(country, setup = () => {}) {
  const S = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.legal.passports = [{ country, issuedYear: 2024, expiresYear: 2033 }]; if (S.legal.military) S.legal.military.travelPermitted = true; S.player.age = 45; S.money.cash = 10000000; S.money.savings = 0;
  setup(S);
  return S;
}

/* Serious illness, no insurance: no cheap public escape hatch in USA/Gulf,
   Egypt citizen public price unchanged, UK legal resident still subsidised. */
{
  const usa = life('usa');
  assert.equal(treatmentCostLocal(usa, cancer, 'private'), 8500);
  assert.equal(treatmentCostLocal(usa, cancer, 'public'), 7225, 'USA public door no longer $1,543');
  const sau = life('sau', S => { S.legal.citizenships = ['egy']; S.legal.residency = { kind: 'gulf_iqama', country: 'sau' }; });
  assert.equal(treatmentCostLocal(sau, cancer, 'public'), treatmentCostLocal(sau, cancer, 'private'), 'Gulf expat uninsured: public = private');
  assert.equal(treatmentCostLocal(sau, cancer, 'public'), 31875);
  sau.insurance.health = true; sau.medical.healthInsurance = true;
  assert.equal(treatmentCostLocal(sau, cancer, 'public'), 7969, 'policy cuts either route');
  const egy = life('egy');
  assert.equal(treatmentCostLocal(egy, cancer, 'public'), 71515, 'Egypt citizen public unchanged');
  assert.equal(treatmentCostLocal(egy, cancer, 'private'), 474555);
  const gbr = life('gbr', S => { S.legal.citizenships = ['egy']; S.legal.residency = { kind: 'work_visa', country: 'gbr' }; });
  assert.equal(treatmentCostLocal(gbr, cancer, 'public'), 519, 'legal resident in universal system subsidised');
  gbr.legal.residency = { kind: 'undocumented', country: 'gbr' };
  assert.ok(treatmentCostLocal(gbr, cancer, 'public') > 4000, 'undocumented loses the subsidy');
  gbr.legal.residency = { kind: 'work_visa', country: 'fra' };
  assert.equal(publicCareEligible(gbr), false, 'permit recorded for another country is not residence here');
}

/* Public checkup door follows the same eligibility. */
{
  const usa = life('usa');
  const before = usa.money.cash;
  assert.ok(visitHospitalCheckup(usa, 'public').ok);
  const pubCharge = before - usa.money.cash;
  const usa2 = life('usa');
  const b2 = usa2.money.cash;
  assert.ok(visitHospitalCheckup(usa2, 'private').ok);
  assert.equal(pubCharge, b2 - usa2.money.cash, 'USA public consult billed at private rate');
}

/* Screening gates + wait state; prescription manages one month, no refill farm. */
{
  const S = life('egy', s => { s.player.gender = 'm'; s.medical.conditions = [{ id: 'hypertension', label: 'Hypertension', managed: false, chronic: true }]; });
  const cash = S.money.cash;
  assert.equal(runDiagnosticTestOrMed(S, 'test', 'mammogram').ok, false, 'gender gate');
  assert.equal(S.money.cash, cash, 'refused screening charges nothing');
  const r = runDiagnosticTestOrMed(S, 'test', 'cbc');
  assert.ok(r.ok && /due in 1 month/.test(r.msg), 'waitMonths is stated');
  assert.equal(S.medical.pendingTests.length, 1);
  assert.equal(runDiagnosticTestOrMed(S, 'med', 'concor').ok, true);
  assert.equal(S.medical.conditions[0].managed, true);
  assert.equal(S.medical.conditions[0].prescriptionUntilPeriod, S.year * 12 + S.month, 'one course, one month');
}

/* Entry ban enforced on consular, Gulf and skilled routes; criminal
   refusal no longer crashes on an undefined era. */
{
  const S = life('egy', s => { s.legal.entryBans = { gbr: 2031, sau: 2031, deu: 2031 }; s.career.employed = true; s.career.job = { title: 'Clerk' }; });
  assert.equal(entryBanUntil(S, 'gbr'), 2031);
  assert.match(applyConsularTouristVisa(S, 'uk_visitor').msg, /Entry ban/);
  assert.match(applyGulfWorkChannel(S, 'sau', 'direct_portal').msg, /Entry ban/);
  S.education.degrees = ['cs']; S.career.yearsExperience = 5;
  assert.match(applyDirectSkilledVisa(S, 'deu').msg, /Entry ban/);
  const crim = life('egy', s => { s.legal.criminalRecord = true; s.career.employed = true; s.career.job = { title: 'Clerk' }; });
  assert.match(applyConsularTouristVisa(crim, 'uk_visitor').msg, /Criminal record/);
  const schengen = CONSULAR_TOURIST_VISAS.find(v => v.id === 'schengen_c');
  assert.match(consularVisaFor(schengen, 1970).label, /pre-Schengen/, 'no Schengen product in 1970');
}

/* Gulf doctor licence refusal before any fee. */
{
  const S = life('egy', s => { s.education.degrees = ['medicine']; s.career.yearsExperience = 5; });
  const cash = S.money.cash;
  const r = applyGulfWorkChannel(S, 'sau', 'agency');
  assert.equal(r.ok, false);
  assert.match(r.msg, /SCFHS/);
  assert.equal(S.money.cash, cash, 'deterministic refusal takes no commission');
}

/* Renewal: window before expiry, years follow permit, deterministic
   refusal keeps the fee in the player's pocket. */
{
  const S = life('uae', s => {
    s.legal.citizenships = ['egy'];
    s.legal.residency = { kind: 'golden_visa', country: 'uae', permitName: '10-Year UAE Investor Golden Visa', expiresYear: 2026, expiresMonth: 8 };
    s.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  });
  const q = permitRenewalQuote(S);
  assert.ok(q.ok, 'renewal opens before expiry');
  assert.equal(q.years, 10, 'golden visa renews for its own term');
  assert.ok(renewCurrentPermit(S).ok);
  assert.equal(S.legal.residency.expiresYear, 2036);

  const jobless = life('gbr', s => {
    s.legal.citizenships = ['egy'];
    s.legal.residency = { kind: 'work_visa', country: 'gbr', permitName: 'UK Skilled Worker Visa', expiresYear: 2026, expiresMonth: 6 };
    s.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
    s.career.employed = false; s.career.job = null;
  });
  const cash = jobless.money.cash;
  assert.equal(renewCurrentPermit(jobless).refused, true);
  assert.equal(jobless.money.cash, cash, 'no-job refusal charges no fee');
  assert.equal(jobless.legal.residency.kind, 'grace_period');
}

/* Family sponsorship needs a sponsoring status. */
{
  const S = life('gbr', s => {
    s.legal.citizenships = ['egy'];
    s.legal.residency = { kind: 'undocumented', country: 'gbr' };
    s.relations.spouseIds = ['sp1'];
    s.people.sp1 = { id: 'sp1', alive: true, residenceCountry: 'egy' };
  });
  assert.match(sponsorFamilyReunification(S).msg, /cannot sponsor/);
}

console.log('logic-b3 medical/visa: all cases pass');
