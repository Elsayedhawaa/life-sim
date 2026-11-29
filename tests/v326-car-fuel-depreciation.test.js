// v326: per-model mpg feeds monthly fuel costs and per-model
// depreciationPct feeds annual value decay; pre-catalogue cars keep the
// disclosed fallbacks (28 mpg, 11%/yr).
import assert from 'node:assert/strict';
import {createNewLifeState, ensureExtendedState} from '../src/core/schema.js';
import {settleHouseholdMonth, tickAssetsAnnually, monthlyCarFuelCost, carDepreciationPct, carCatalogRow} from '../src/systems/economyEngine.js';
import {buyShowroomCar, obtainOrRenewDrivingLicence} from '../src/systems/completeLifeSystems.js';
import {setAutoInsuranceTier} from '../src/systems/economyEngine.js';
import {CARS_MEGA_CATALOG, carSoldInCountry, fuelPriceUsd2026PerLitre} from '../src/data/megaCarsAndShop.js';
import {inflationRate, priceFactor, usdRate} from '../src/data/economy.js';

// v326 pump price: 2026 USD/L anchor deflated by US CPI, converted at the year's FX rate
function pumpPrice(country, year) {
  return fuelPriceUsd2026PerLitre(country) * priceFactor('usa', year) * usdRate(country, year);
}

function life(country, year) {
  const s = createNewLifeState({country, year, month: 3, name: 'Probe', gender: 'male'});
  ensureExtendedState(s);
  s.year = year; // createNewLifeState anchors the calendar to the birth year
  s.player.age = 30;
  s.pacing = 'monthly';
  s.money.cash = 5000000;
  s.insurance.autoTier = 'tp'; s.insurance.auto = true; // compulsory-cover countries
  return s;
}

function buyRealCar(S, predicate) {
  let guard = 0;
  while (!S.drivingLicence?.valid && guard++ < 12) obtainOrRenewDrivingLicence(S);
  const car = CARS_MEGA_CATALOG.filter(c => S.year >= c.yearFrom && S.year <= c.yearTo && carSoldInCountry(c, S.country) && (predicate ? predicate(c) : true))
    .sort((a, b) => a.priceUsd2026 - b.priceUsd2026)[0];
  assert.ok(car, 'fixture: a matching catalogue car exists');
  const r = buyShowroomCar(S, car.id);
  assert.equal(r.ok, true, r.msg || 'purchase failed');
  return {catalog: car, owned: r.car};
}

// 1. monthly fuel matches the per-model formula (mpg x pump price x 12,000 km/yr)
{
  const S = life('egy', 2020);
  const {catalog, owned} = buyRealCar(S, c => !c.ev && c.mpg > 0);
  const kmPerL = catalog.mpg * 1.609344 / 3.785411784;
  const expect = Math.max(1, Math.round((12000 / 12) / kmPerL * pumpPrice('egy', 2020)));
  assert.equal(monthlyCarFuelCost(S, owned), expect, 'helper matches the formula');
  settleHouseholdMonth(S);
  const line = S.ledger.filter(e => /Car fuel/.test(e.label || ''));
  assert.equal(line.length, 1, 'one car-fuel ledger line this month');
  assert.equal(Math.abs(line[0].delta), expect, 'charged the per-model fuel cost');
  settleHouseholdMonth(S);
  assert.equal(S.ledger.filter(e => /Car fuel/.test(e.label || '')).length, 2, 'recurring monthly');
}

// 2. a thirstier car pays more fuel than a frugal one, same country and year
{
  const S = life('usa', 2020);
  const frugalRow = CARS_MEGA_CATALOG.filter(c => !c.ev && c.mpg > 0 && S.year >= c.yearFrom && S.year <= c.yearTo && carSoldInCountry(c, 'usa')).sort((a, b) => b.mpg - a.mpg)[0];
  const thirstyRow = CARS_MEGA_CATALOG.filter(c => !c.ev && c.mpg > 0 && S.year >= c.yearFrom && S.year <= c.yearTo && carSoldInCountry(c, 'usa')).sort((a, b) => a.mpg - b.mpg)[0];
  const frugal = monthlyCarFuelCost(S, {catalogId: frugalRow.id});
  const thirsty = monthlyCarFuelCost(S, {catalogId: thirstyRow.id});
  assert.ok(thirsty > frugal, `${thirstyRow.mpg} mpg costs more fuel than ${frugalRow.mpg} mpg`);
  assert.ok(Math.abs(thirsty / frugal - frugalRow.mpg / thirstyRow.mpg) < 0.06, 'fuel ratio tracks the mpg ratio (rounding tolerant)');
}

// 3. EVs pay the disclosed 35% electricity rule, pre-catalogue cars the 28-mpg fallback
{
  const S = life('usa', 2024);
  const evRow = CARS_MEGA_CATALOG.filter(c => c.ev && S.year >= c.yearFrom && S.year <= c.yearTo && carSoldInCountry(c, 'usa'))[0];
  assert.ok(evRow, 'fixture: an EV exists in the USA 2024 catalogue');
  const ev = monthlyCarFuelCost(S, {catalogId: evRow.id});
  const petrol30 = Math.max(1, Math.round((12000 / 12) / (30 * 1.609344 / 3.785411784) * pumpPrice('usa', 2024)));
  assert.equal(ev, Math.max(1, Math.round(petrol30 * 35 / 100) + (Math.round(petrol30 * 0.35) === Math.round(petrol30 * 35 / 100) ? 0 : 0)), 'EV pays 35% of a 30-mpg petrol car');
  const legacy = monthlyCarFuelCost(S, {catalogId: 'no-such-car'});
  const expectLegacy = Math.max(1, Math.round((12000 / 12) / (28 * 1.609344 / 3.785411784) * pumpPrice('usa', 2024)));
  assert.equal(legacy, expectLegacy, 'no catalogue row -> disclosed 28 mpg fallback');
}

// 4. annual depreciation uses the car's own depreciationPct
{
  const S = life('usa', 2020);
  const {catalog, owned} = buyRealCar(S, c => c.depreciationPct !== 11);
  const inf = Math.max(0, inflationRate('usa', 2020) / 100);
  const before = owned.valueLocal;
  tickAssetsAnnually(S);
  const floor = 1; // floor is eraLocalCost(800) — far below this car's value
  const expect = Math.round(before * (1 - catalog.depreciationPct / 100 + inf * 0.65));
  assert.equal(owned.valueLocal, expect, `depreciated at the model's ${catalog.depreciationPct}%/yr`);
  assert.equal(carDepreciationPct(owned), catalog.depreciationPct, 'helper reads the catalogue figure');
  assert.equal(carDepreciationPct({catalogId: 'no-such-car'}), 11, 'fallback stays 11%');
  assert.equal(carCatalogRow({catalogId: 'no-such-car'}), null, 'no row, no crash');
}

// 5. fuel charge is era-true: 1970 petrol costs 1970 prices, not 2026 prices
{
  const S = life('usa', 1970);
  const row = CARS_MEGA_CATALOG.filter(c => !c.ev && c.mpg > 0 && 1970 >= c.yearFrom && 1970 <= c.yearTo && carSoldInCountry(c, 'usa'))[0];
  assert.ok(row, 'fixture: a 1970 USA catalogue car exists');
  const fuel1970 = monthlyCarFuelCost(S, {catalogId: row.id});
  const fuel2026 = Math.max(1, Math.round((12000 / 12) / (row.mpg * 1.609344 / 3.785411784) * pumpPrice('usa', 2026)));
  assert.ok(fuel1970 < fuel2026 / 4, `1970 fuel (${fuel1970}) is era-scaled far below 2026 (${fuel2026})`);
}
