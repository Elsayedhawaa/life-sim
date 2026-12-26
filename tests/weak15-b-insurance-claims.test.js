/* Weak15 slice B: insurance/claims (health/auto/home; no life product
   exists and business cover is an overhead line with no claim path —
   audited, reported, not rebuilt here).
   Genuine defects fixed:
   - private health cover paid 75% the day it was bought: stay
     uninsured, get diagnosed, buy, treat, cancel inside the month.
     Now a waiting month: pays from the month after it starts, and
     the derived cover flag grants no fallback share meanwhile.
   - car cover had no held-month charge (health/home got one in
     weak12-B): raise to comprehensive, claim, drop back before the
     settlement billed it, and the month was free. Lowering inside
     the month raised now charges the premium difference.
   - Egypt's yearly comprehensive bill (2.5% of value) was a second
     comprehensive policy beside the monthly tier premium and no
     claim read it. Now it covers own damage for the year, the
     monthly comprehensive premium does not bill that car again, and
     it is priced on current value, not the purchase price forever.
   - the pre-purchase car insurance quote carried a silent 0.88, so
     it sat 12% under the premium charged on the same value.
   - the fender-bender claim had no deductible and no record (zero
     cost, premium never loaded) while a crash claim leaves 15%.
   - a child's ER bill was free in full under a private policy and
     full price under employer cover; same shares as every bill.
   - a home could claim yearly and its premium never moved; one
     claim in 36 months now loads it x1.25, like car cover.
   Run directly: node tests/weak15-b-insurance-claims.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, privateHealthCoverActive } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const mort = await import('../src/systems/mortalityModel.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const prop = await import('../src/systems/propertyLandlord.js');

function mk(country = 'egy', age = 35, year = 2026) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6; s.money.cash = 10000000;
  return s;
}
const heart = { id: 'heart_disease', label: 'Coronary Heart Disease', managed: false, sinceYear: 2026 };
function car(over = {}) {
  return { id: 'car1', name: 'Test Car', class: 'mid', country: 'egy', valueLocal: 1000000,
    nativeValue: 1000000, monthlyUpkeep: 1000, condition: 90, boughtYear: 2026,
    ledger: { price: 1000000, fuel: 0, upkeep: 0, months: 0 }, ...over };
}

/* Health waiting month: bought today, pays nothing today, pays next month. */
{
  const s = mk(); s.medical.conditions = [{ ...heart }];
  const uninsured = mort.treatmentCostQuote(s, heart, 'private').youPay;
  const r = cls.toggleInsurancePolicy(s, 'health');
  assert.equal(r.ok, true, r.msg);
  assert.match(r.msg, /waiting month/, 'the waiting month is said at purchase');
  assert.equal(privateHealthCoverActive(s), false, 'not active in the month bought');
  assert.equal(mort.treatmentCostQuote(s, heart, 'private').youPay, uninsured,
    'a policy bought after diagnosis does not discount that bill');
  assert.equal(s.medical.healthInsurance, false,
    'the derived flag grants no fallback share in the waiting month');
  const visitWaiting = hd.hospitalVisitCost(s, 'private');
  s.month = 7;
  assert.equal(privateHealthCoverActive(s), true, 'active from the month after it starts');
  assert.ok(mort.treatmentCostQuote(s, heart, 'private').youPay < uninsured / 2,
    'and then it pays its three quarters');
  assert.ok(hd.hospitalVisitCost(s, 'private') < visitWaiting, 'checkup discount follows the same rule');
  /* Legacy/seeded cover with no start stamp is long-held. */
  const old = mk(); old.insurance.health = true; delete old.insurance.healthSinceIdx;
  assert.equal(privateHealthCoverActive(old), true, 'old saves keep paying');
  /* Employer cover still pays during a private waiting month. */
  const both = mk(); cls.toggleInsurancePolicy(both, 'health');
  both.insurance.employerHealth = true;
  const q = mort.treatmentCostQuote(both, heart, 'private');
  assert.equal(q.coverShare, 0.45, 'employer share, not the waiting private share');
}

/* Car held-month: raise, claim month, drop back — the difference is charged. */
{
  const s = mk(); s.cars = [car()]; s.drivingLicence = { valid: true, country: 'egy', expiresYear: 2035 };
  econ.setAutoInsuranceTier(s, 'tp');
  const tpPrem = econ.monthlyAutoInsurancePremium(s);
  econ.setAutoInsuranceTier(s, 'compreh');
  const compPrem = econ.monthlyAutoInsurancePremium(s);
  assert.ok(compPrem > tpPrem, 'comprehensive costs more than third-party');
  const cash0 = s.money.cash;
  const r = econ.setAutoInsuranceTier(s, 'tp');
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - s.money.cash, compPrem - tpPrem,
    'lowering inside the month raised charges the held premium difference');
  assert.match(r.msg, /charged now/, 'and says so');
  /* Next month the same downgrade is free: that month was billed. */
  econ.setAutoInsuranceTier(s, 'compreh');
  s.month = 7; s.insurance.autoPaidThroughIdx = 2026 * 12 + 6;
  const cash1 = s.money.cash;
  econ.setAutoInsuranceTier(s, 'tp');
  assert.equal(s.money.cash, cash1, 'downgrading after the billed month charges nothing');
}

/* Egypt yearly comprehensive: covers own damage, no double monthly bill,
   priced on current value. */
{
  const s = mk();
  s.cars = [car({ valueLocal: 400000, nativeValue: 400000 })]; /* bought at 1,000,000, worth 400,000 now */
  s.drivingLicence = { valid: true, country: 'egy', expiresYear: 2035 };
  econ.setAutoInsuranceTier(s, 'compreh');
  const monthlyBefore = econ.monthlyAutoInsurancePremium(s);
  assert.ok(monthlyBefore > 0);
  const cash0 = s.money.cash;
  const r = econ.payCarInsurance(s, 'car1');
  assert.equal(r.ok, true, r.msg);
  const paid = cash0 - s.money.cash;
  assert.ok(paid < 25000, `priced on current value, not the 1,000,000 purchase price (paid ${paid})`);
  assert.equal(econ.carOwnDamageInsured(s, s.cars[0]), true, 'own damage covered for the year');
  assert.equal(econ.monthlyAutoInsurancePremium(s), 0,
    'the monthly comprehensive premium does not bill the prepaid car again');
  /* Even on a third-party tier the prepaid year covers own damage. */
  econ.setAutoInsuranceTier(s, 'tp');
  assert.equal(econ.carOwnDamageInsured(s, s.cars[0]), true);
  assert.ok(econ.monthlyAutoInsurancePremium(s) > 0, 'third-party tier still bills monthly');
  s.year = 2027;
  assert.equal(econ.carOwnDamageInsured(s, s.cars[0]), false, 'and it ends with the year paid for');
}

/* Quote = charge above the floor. */
{
  const s = mk('usa', 36); s.cars = [{ ...car(), country: 'usa' }];
  econ.setAutoInsuranceTier(s, 'compreh');
  assert.equal(econ.carInsuranceQuoteMonthly(s, 1000000, 'mid', 'compreh'),
    econ.monthlyAutoInsurancePremium(s), 'the quote is the premium charged on the same value');
}

/* Home claim loading: recent claim loads the premium, old claim does not. */
{
  const s = mk();
  const home = { id: 'h1', name: 'Flat', country: 'egy', valueInPlayerMoney: 2000000,
    nativeValue: 2000000, conditionPct: 90, insurance: { cover: 'full', claims: [] } };
  s.housing.properties = [home];
  const base = prop.propertyChargesForMonth(s, home).premiumLocal;
  home.insurance.claims = [{ year: 2026, month: 1, paidLocal: 50000 }];
  const loaded = prop.propertyChargesForMonth(s, home).premiumLocal;
  assert.equal(loaded, Math.round(base * 1.25), 'a claim this year loads the premium x1.25');
  home.insurance.claims = [{ year: 2022, month: 1, paidLocal: 50000 }];
  assert.equal(prop.propertyChargesForMonth(s, home).premiumLocal, base,
    'a claim over three years ago no longer loads it');
}

console.log('weak15-b insurance/claims: all assertions passed');
