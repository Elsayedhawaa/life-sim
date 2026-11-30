// v325: car insurance in the money loop — per-car premiums from the cover
// tier (CAR_INSURANCE_TIERS x current value x class risk), per-country
// legality table (CAR_INSURANCE_LAW) gating purchases and fining uninsured
// driving, tier-aware crash claims, and per-country licence rules.
import assert from 'node:assert/strict';
import {createNewLifeState, ensureExtendedState} from '../src/core/schema.js';
import {settleHouseholdMonth, finalizeCarPurchase, getAutoInsuranceTier, setAutoInsuranceTier, monthlyAutoInsurancePremium} from '../src/systems/economyEngine.js';
import {obtainOrRenewDrivingLicence} from '../src/systems/completeLifeSystems.js';
import {tickCarCrashes} from '../src/systems/majorLifeEvents.js';
import {CAR_INSURANCE_TIERS, CAR_CLASSES, carInsuranceLaw, CAR_LICENCE_RULES} from '../src/data/megaCarsAndShop.js';
import {eraLocalCost} from '../src/data/economy.js';

function life(country, year) {
  const s = createNewLifeState({country, year, month: 3, name: 'Probe', gender: 'male'});
  ensureExtendedState(s);
  s.year = year; // createNewLifeState anchors the calendar to the birth year
  s.player.age = 30;
  s.pacing = 'monthly';
  s.money.cash = 5000000;
  return s;
}

function giveCar(S, valueLocal, cls = 'econ') {
  const car = {
    id: 'car-test-' + (S.cars.length + 1), catalogId: 'fixture', name: 'Test Car',
    tier: 'economy', class: cls, body: 'sedan', mods: [], boughtYear: S.year,
    valueLocal, monthlyUpkeep: 0, condition: 100
  };
  S.cars.push(car);
  return car;
}

// 1. monthly premium bills per car: tier rate x current value x class risk
{
  const S = life('egy', 2010);
  giveCar(S, 600000, 'econ');
  setAutoInsuranceTier(S, 'compreh');
  const classAdj = CAR_CLASSES.econ.insurance / 0.035;
  const expect = Math.round(600000 * CAR_INSURANCE_TIERS.compreh.mult * classAdj / 12);
  assert.ok(expect > 0, 'premium positive');
  assert.equal(monthlyAutoInsurancePremium(S), expect, 'helper matches the formula');
  settleHouseholdMonth(S);
  const line = S.ledger.filter(e => /Car insurance/.test(e.label || ''));
  assert.equal(line.length, 1, 'one car-insurance ledger line this month');
  assert.equal(Math.abs(line[0].delta), expect, 'charged the per-car premium');
  settleHouseholdMonth(S);
  assert.equal(S.ledger.filter(e => /Car insurance/.test(e.label || '')).length, 2, 'recurring monthly');
}

// 2. legality table gates the purchase: compulsory countries refuse uninsured sales
{
  assert.equal(carInsuranceLaw('egy', 2010).mandatory, true, 'Egypt 2010: Law 72/2007 in force');
  assert.equal(carInsuranceLaw('egy', 2005).mandatory, true, 'Egypt 2005: Law 652/1955 already in force');
  assert.equal(carInsuranceLaw('egy', 1950).mandatory, false, 'Egypt 1950: pre-mandate');
  assert.equal(carInsuranceLaw('gbr', 1925).mandatory, false, 'UK before the Road Traffic Act 1930');
  assert.equal(carInsuranceLaw('gbr', 1935).mandatory, true, 'UK after 1931');

  const S = life('egy', 2010);
  S.drivingLicence = {valid: true, issuedYear: 2009, expiresYear: 2019};
  const spec = {fullPrice: 300000, monthlyUpkeep: 500, name: 'Gate Car', class: 'econ', catalogId: 'fixture'};
  const blocked = finalizeCarPurchase(S, spec);
  assert.equal(blocked.ok, false, 'uninsured purchase refused in a compulsory country');
  assert.match(blocked.msg, /compulsory/, 'refusal names the insurance mandate');
  const set = setAutoInsuranceTier(S, 'tp');
  assert.equal(set.ok, true);
  const allowed = finalizeCarPurchase(S, spec);
  assert.equal(allowed.ok, true, allowed.msg || 'third-party cover lets the sale through');

  const S2 = life('egy', 1950);
  S2.drivingLicence = {valid: true, issuedYear: 1949, expiresYear: 1959};
  const okPre = finalizeCarPurchase(S2, {...spec});
  assert.equal(okPre.ok, true, okPre.msg || 'pre-mandate Egypt sells uninsured');
}

// 3. legacy saves migrate: binary flag maps to a tier, mirror stays in sync
{
  const S = life('usa', 2020);
  S.insurance.auto = true; // legacy binary save, no autoTier
  assert.equal(getAutoInsuranceTier(S), 'compreh', 'legacy "Full Auto Insurance" maps to comprehensive');
  giveCar(S, 120000, 'suv');
  assert.ok(monthlyAutoInsurancePremium(S) > 0, 'legacy insured household still pays a premium');
  const S2 = life('usa', 2020);
  assert.equal(getAutoInsuranceTier(S2), 'none', 'uninsured legacy save maps to none');
  setAutoInsuranceTier(S2, 'tp_fire');
  assert.equal(S2.insurance.auto, true, 'legacy boolean mirrors a real tier');
  setAutoInsuranceTier(S2, 'none');
  assert.equal(S2.insurance.auto, false, 'legacy boolean mirrors none');
}

// 4. crash claims are tier-aware: comprehensive pays the deductible, third-party pays others only
{
  function crashOutcome(tier) {
    const S = life('usa', 2020);
    S.player.age = 20; // higher crash chance so the seeded loop converges fast
    giveCar(S, 100000, 'econ');
    if (tier) setAutoInsuranceTier(S, tier);
    let guard = 0;
    while ((S.carCrashes || []).length === 0 && guard++ < 5000) {
      S.month++; if (S.month > 12) { S.month = 1; S.year++; }
      tickCarCrashes(S);
    }
    assert.ok((S.carCrashes || []).length > 0, `crash occurred (tier ${tier || 'none'})`);
    const c = S.carCrashes[S.carCrashes.length - 1];
    return c.paid / c.repair;
  }
  const shareCompreh = crashOutcome('compreh');
  assert.ok(Math.abs(shareCompreh - 0.15) < 1e-9, `comprehensive pays the 15% deductible (got ${shareCompreh})`);
  const shareTp = crashOutcome('tp');
  assert.ok(Math.abs(shareTp - 1) < 1e-9, `third-party covers others only: own repair full price (got ${shareTp})`);
  const shareNone = crashOutcome(null);
  assert.ok(Math.abs(shareNone - 1) < 1e-9, `uninsured pays full price (got ${shareNone})`);
}

// 5. licence exam follows the per-country rules table (fee, pass rate, age)
{
  const S = life('usa', 2020);
  S.player.age = 16;
  const r = obtainOrRenewDrivingLicence(S);
  assert.equal(r.ok !== false || /Failed/.test(r.msg), true, 'USA licenses at 16');
  const S2 = life('egy', 2020);
  S2.player.age = 17;
  const r2 = obtainOrRenewDrivingLicence(S2);
  assert.equal(r2.ok, false, 'Egypt refuses a licence at 17');
  assert.match(r2.msg, /18/, 'refusal names the Egyptian minimum age');
  const S3 = life('egy', 2020);
  S3.player.age = 25;
  const cashBefore = S3.money.cash;
  obtainOrRenewDrivingLicence(S3);
  const expectFee = Math.round(eraLocalCost(CAR_LICENCE_RULES.egy.costs.B, 'egy', 2020));
  assert.equal(cashBefore - S3.money.cash, expectFee, 'Egyptian fee from CAR_LICENCE_RULES, era-scaled');
}

// 6. uninsured driving in a compulsory country eventually draws a fine
{
  const S = life('gbr', 2020);
  giveCar(S, 90000, 'econ');
  // no policy: tier none, UK mandatory since 1931
  let months = 0;
  while (!S.ledger.some(e => /uninsured-driving fine|Car insurance \+ /.test(e.label || '')) && months++ < 600) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    settleHouseholdMonth(S);
  }
  assert.ok(months < 600, 'checkpoint fine lands within 600 months (4%/month game rule)');
}
