// v324: owned homes pay their catalogue monthlyService2026 (CPI-scaled,
// converted) through the monthly settlement; renters and rural cabins pay none.
import assert from 'node:assert/strict';
import {createNewLifeState, ensureExtendedState} from '../src/core/schema.js';
import {settleHouseholdMonth, buyProperty} from '../src/systems/economyEngine.js';
import {getHousingFor} from '../src/data/institutions.js';
import {eraLocalCost, convertCurrency} from '../src/data/economy.js';

function life(country, year) {
  const s = createNewLifeState({country, year, month: 3, name: 'Probe', gender: 'male'});
  ensureExtendedState(s);
  s.year = year; // createNewLifeState anchors the calendar to the birth year
  s.player.age = 30;
  s.pacing = 'monthly';
  return s;
}

// 1. owning a home with a service figure charges it monthly, once per month
{
  const S = life('egy', 2010);
  S.money.cash = 500000;
  const home = getHousingFor('egy', 2010).find(h => (h.monthlyService2026 || 0) > 0);
  assert.ok(home, 'fixture: an Egypt 2010 home with a service figure exists');
  const r = buyProperty(S, home.id, 'egy', false, true);
  assert.equal(r.ok, true, r.msg || 'purchase failed');
  const expect = Math.round(convertCurrency(eraLocalCost(home.monthlyService2026, 'egy', 2010), 'egy', 'egy', 2010));
  assert.ok(expect > 0, 'service charge is positive');
  const before = S.money.cash;
  settleHouseholdMonth(S);
  const ledgerSvc = S.ledger.filter(e => /Home service charges/.test(e.label || ''));
  assert.equal(ledgerSvc.length, 1, 'one service-charge ledger line this month');
  assert.equal(Math.abs(ledgerSvc[0].delta), expect, `charged ${expect} (era-scaled catalogue figure)`);
  const cashAfterFirst = S.money.cash;
  assert.ok(before - cashAfterFirst >= expect, 'cash dropped by at least the service charge');
  settleHouseholdMonth(S);
  const ledgerSvc2 = S.ledger.filter(e => /Home service charges/.test(e.label || ''));
  assert.equal(ledgerSvc2.length, 2, 'charged again next month (recurring, not one-off)');
}
// 2. renting pays no service charge; homes without a figure pay none
{
  const S = life('egy', 2010);
  S.money.cash = 50000;
  S.housing.mode = 'rent';
  S.housing.monthlyRent = 900;
  S.housing.properties = [];
  settleHouseholdMonth(S);
  assert.equal(S.ledger.filter(e => /Home service charges/.test(e.label || '')).length, 0, 'renter pays no service charge');

  const S2 = life('egy', 2010);
  S2.money.cash = 50000;
  S2.housing.properties = [{
    id: 'prop_cabin', ruralCabin: true, catalogId: null, name: 'Cabin', country: 'egy',
    nativeValue: 100000, valueLocal: 100000, annualTaxNative: 0, annualInsuranceNative: 0, maintenanceRate: 0.03
  }];
  settleHouseholdMonth(S2);
  assert.equal(S2.ledger.filter(e => /Home service charges/.test(e.label || '')).length, 0, 'rural cabin pays its own block, no service charge');
}
// 3. foreign-currency property converts the charge into the player's currency
{
  const S = life('egy', 2010);
  S.money.cash = 500000;
  const home = getHousingFor('egy', 2010).find(h => (h.monthlyService2026 || 0) > 0);
  const r = buyProperty(S, home.id, 'egy', false, true);
  assert.equal(r.ok, true);
  // simulate moving: player now lives in the US but keeps the Egyptian flat
  S.country = 'usa';
  settleHouseholdMonth(S);
  const ledgerSvc = S.ledger.filter(e => /Home service charges/.test(e.label || ''));
  assert.equal(ledgerSvc.length, 1);
  const expectUsd = Math.round(convertCurrency(eraLocalCost(home.monthlyService2026, 'egy', 2010), 'egy', 'usa', 2010));
  assert.equal(Math.abs(ledgerSvc[0].delta), expectUsd, 'charge converted to USD while living abroad');
}
console.log('v324 service-charge OK');
