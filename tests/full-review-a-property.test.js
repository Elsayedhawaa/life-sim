import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyCompoundOrDistrictUnit } from '../src/systems/completeLifeSystems.js';
import { COMPOUNDS_BY_COUNTRY, PROPERTY_UNITS } from '../src/data/megaRealEstate.js';
import { rentRaiseQuote, arrearsSceneParts } from '../src/systems/propertyLandlord.js';
import { moveHomePreview } from '../src/systems/visaMigrationEngine.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function base(country = 'egy', year = 2026, age = 30) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6;
  s.money.cash = 1e10; s.money.savings = 0;
  s.career.job = { monthlyGross: 1000000 };
  return s;
}
const unit = PROPERTY_UNITS.find(u => u.id === 'br1_l');

/* Stale IDs refuse in plain words and charge nothing. */
for (const [opts, msg] of [
  [{ devId: 'DOES_NOT_EXIST', finishId: 'standard', planId: 'cash' }, 'That place is not on the market any more. Nothing was bought and nothing was charged.'],
  [{ devId: 'egy_madinaty', finishId: 'NOPE', planId: 'cash' }, 'That finishing tier is not on offer any more. Nothing was bought and nothing was charged.'],
  [{ devId: 'egy_madinaty', finishId: 'standard', planId: 'usa_fha_30' }, 'That payment plan is not offered in this country. Nothing was signed and nothing was charged.'],
]) {
  const s = base();
  const cash0 = s.money.cash;
  const props0 = s.housing.properties.length;
  const r = buyCompoundOrDistrictUnit(s, { country: 'egy', unitId: unit.id, ...opts });
  assert.equal(r.ok, false);
  assert.equal(r.msg, msg);
  assert.equal(s.money.cash, cash0);
  assert.equal(s.housing.properties.length, props0);
}

/* Builder cash discount does not shrink the recorded home: same home,
   same nativeValue and closing costs cash or instalments. */
{
  const seen = {};
  for (const planId of ['cash', 'p5_equal']) {
    const s = base();
    const r = buyCompoundOrDistrictUnit(s, { country: 'egy', devId: 'egy_madinaty', unitId: unit.id, finishId: 'standard', planId });
    assert.equal(r.ok, true, r.msg);
    seen[planId] = { native: r.prop.nativeValue, closing: r.closingCostsLocal, journal: s.journal[0].text };
  }
  assert.equal(seen.cash.native, 3874860);
  assert.equal(seen.p5_equal.native, 3874860);
  assert.equal(seen.cash.closing, 96872);
  assert.equal(seen.p5_equal.closing, 96872);
  assert.equal(seen.cash.journal, 'Acquired Madinaty, 1-Bedroom (Large) (100 m², Standard Finished (Ceramic & Emulsion Paint)) under Pay all cash now (15% off). The cash discount was 581,229 EGP; the home is recorded at its full value of 3,874,860 EGP.');
}

/* First-home grant is in the charge and named; recorded value is whole. */
{
  const s = base('sau');
  s.legal.citizenships = ['sau'];
  s.housing.properties = [];
  const cash0 = s.money.cash;
  const r = buyCompoundOrDistrictUnit(s, { country: 'sau', devId: COMPOUNDS_BY_COUNTRY.sau[0].id, unitId: unit.id, finishId: 'standard', planId: 'cash' });
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.grantNative, 150000);
  assert.equal(r.grantLabel, 'Sakani first-home grant');
  assert.equal(r.prop.nativeValue, 700400);
  assert.equal(cash0 - s.money.cash, 480360);
  assert.equal(s.journal[0].text, 'Acquired ROSHN Sedra, 1-Bedroom (Large) (100 m², Standard Finished (Ceramic & Emulsion Paint)) under Pay all cash now (15% off). The Sakani first-home grant took 150,000 SAR off the price. The cash discount was 105,060 SAR; the home is recorded at its full value of 700,400 SAR.');
}

/* Rent rise: one native figure, converted once; quote is the result. */
{
  const s = base('egy');
  const prop = { id: 'p1', name: 'Flat', country: 'gbr', landlord: { tenant: { personId: 't9', name: 'T' }, lease: { rentNative: 79 } } };
  const q = rentRaiseQuote(s, prop, 5);
  assert.equal(q.baseNative, 79);
  assert.equal(q.native, 83);
  assert.equal(q.local, 5941);
}

/* Arrears scene reads one balance: changing the receivable changes
   every figure in the scene, with no stale amount left. */
{
  const s = base('egy');
  s.housing.properties = [{ id: 'p1', name: 'Madinaty flat', country: 'egy', landlord: { tenant: { personId: 't1', name: 'Karim', jobTitle: 'Driver', employer: 'Depot', lateMonths: 4 }, lease: { rentNative: 10000, monthsLeft: 6 }, deposit: { held: true, amountLocal: 20000, country: 'egy' } } }];
  s.people.t1 = { id: 't1', alive: true, residenceCountry: 'egy', career: { monthlyIncomeNative: 30000 } };
  s.money.personalReceivables = [{ id: 'receivable_p1', kind: 'tenancy_arrears', propId: 'p1', personId: 't1', balance: 40000, country: 'egy', status: 'open' }];
  const prop = s.housing.properties[0];
  let parts = arrearsSceneParts(s, prop, prop.landlord.tenant);
  assert.equal(parts.text, 'Karim (Driver at Depot) has missed 4 payments on Madinaty flat and now owes 40,000 EGP, about 4 months of rent. The rent is 10,000 EGP a month and Karim earns 30,000 EGP, so it is 33% of their pay. Waiting does not clear it.');
  s.money.personalReceivables[0].balance = 55000;
  parts = arrearsSceneParts(s, prop, prop.landlord.tenant);
  assert.equal(parts.text, 'Karim (Driver at Depot) has missed 4 payments on Madinaty flat and now owes 55,000 EGP, about 6 months of rent. The rent is 10,000 EGP a month and Karim earns 30,000 EGP, so it is 33% of their pay. Waiting does not clear it.');
  assert.equal(parts.labels[2], 'Give up on 55,000 EGP and ask them to leave (no court, no cost, the money is lost)');
}

/* Shipped car: shipping, modelled duty and registration quoted as one
   total in the preview. */
{
  const s = base('uae');
  s.homeCountry = 'egy';
  s.cars = [{ id: 'c1', name: 'Toyota Corolla', catalogId: 'car_0', country: 'uae', nativeValue: 60000, valueLocal: 60000, monthlyUpkeep: 900, condition: 90, boughtYear: 2024, manufYear: 2024 }];
  const [car] = moveHomePreview(s).cars;
  assert.equal(car.value, 60000);
  assert.equal(car.shipCost, 4800);
  assert.equal(car.dutyCost, 24000);
  assert.equal(car.registrationCost, 1800);
  assert.equal(car.shipTotal, 30600);
  assert.equal(car.dutyModelled, true);
  assert.equal(car.shipCost + car.dutyCost + car.registrationCost, car.shipTotal);
}

console.log('full-review-a property ok: stale IDs refuse free, builder value whole, grant named in charge, rent one figure, arrears one balance, shipped duty+registration quoted');
