// Illness cost without cover: medical cost follows country/eligibility/cover
// record (extracted from logic-b3-medical-visa, medical blocks only).
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { treatmentCostLocal, publicCareEligible } from '../src/systems/mortalityModel.js';
import { visitHospitalCheckup } from '../src/systems/healthDirectorEngine.js';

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

console.log('illness-cost-no-cover: all cases pass');
