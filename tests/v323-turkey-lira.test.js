// v323: pre-2005 Turkish money is quoted in old lira (Law 5083:
// 1 new lira = 1,000,000 old lira from 1 Jan 2005), with a one-time
// redenomination of stored balances at the 2005 crossing and a load-time
// migration for pre-2005 saves.
// Real anchors (ÇSGB minimum-wage table, csgb.gov.tr): monthly minimum
// 5,400 TL in 1980, 35.4M TL in 1997, 444.2M TL in 2004, 488.70 YTL in 2005.
import assert from 'node:assert/strict';
import {eraSalary, eraUsdCost, eraLocalHouseCost, usdRate, convertCurrency, statutoryMinMonthlyGross, liraDenominationFactor} from '../src/data/economy.js';
import {createNewLifeState, ensureExtendedState} from '../src/core/schema.js';
import {scaleStoredTurkishLira, migrateTurLiraOldUnits, redenominateTurkishLiraAt2005} from '../src/systems/economyEngine.js';
import {getHousingFor} from '../src/data/institutions.js';

// 1. era functions quote pre-2005 Turkey in old lira (nonzero, sane magnitude)
{
  const entry80 = eraSalary(420000, 'tur', 1980); // annual, old lira
  assert.ok(entry80 > 50000 && entry80 < 500000, `1980 entry annual ${entry80} in old-lira range (real monthly minimum 5,400 TL)`);
  const entry98 = eraSalary(420000, 'tur', 1998);
  assert.ok(entry98 > 100e6 && entry98 < 2000e6, `1998 entry annual ${entry98} (real monthly minimum 35-48M TL)`);
  const entry10 = eraSalary(420000, 'tur', 2010);
  assert.equal(entry10, 18430, 'post-2005 new-lira values unchanged');
  const home80 = Math.min(...getHousingFor('tur', 1980).map(h => eraLocalHouseCost(h.price2026, 'tur', 1980)));
  assert.ok(home80 > 500000, `cheapest 1980 home ${home80} old lira, no longer ~1.5`);
  assert.equal(liraDenominationFactor('tur', 2004), 1000000);
  assert.equal(liraDenominationFactor('tur', 2005), 1);
  assert.equal(liraDenominationFactor('egy', 1980), 1, 'other countries untouched');
}
// 2. FX: pre-2005 Turkey converts at the historic old-lira rate
{
  const rate80 = usdRate('tur', 1980);
  assert.ok(rate80 > 50 && rate80 < 200, `1980 TL/USD ${rate80} (historic ~90)`);
  const tl = convertCurrency(1000, 'usa', 'tur', 1998);
  assert.ok(tl > 200e6 && tl < 400e6, `$1000 in 1998 = ${tl} old lira (historic ~260.7M)`);
  const back = convertCurrency(tl, 'tur', 'usa', 1998);
  assert.ok(Math.abs(back - 1000) < 1, 'round trip holds');
  assert.ok(eraUsdCost(1000, 'tur', 1998) > 100000, 'eraUsdCost in old lira pre-2005');
}
// 3. statutory minimum wage: the dated 2026 row is untouched; before the
// first dated row the floor is not modeled (0) — by design, never applied
// before it took effect. eraSalary instead carries the old-lira scale, and
// test 1 checks it against the real 1998 minimum-wage anchor (35-48M TL).
{
  assert.equal(statutoryMinMonthlyGross('tur', 1998), 0, 'no floor before the first dated row');
  assert.equal(statutoryMinMonthlyGross('tur', 2026), 33030, 'dated 2026 row untouched');
}
// 4. redenomination at the 2005 crossing divides stored lira once
{
  const S = createNewLifeState({country: 'tur', year: 2004, month: 11, name: 'Probe', gender: 'male'});
  ensureExtendedState(S);
  S.money.cash = 500000000; // = 500 new lira
  S.money.savings = 250000000;
  S.money.loans.push({id: 'l1', label: 'Loan', balance: 120000000, monthlyPayment: 5000000, country: 'tur'});
  S.housing.monthlyRent = 60000000;
  S.career.job = {monthlyGross: 800000000};
  const f = S.people[S.relations.fatherId];
  f.residenceCountry = 'tur';
  f.career.monthlyIncomeNative = 900000000; f.career.savingsLocal = 5e9; f.career.previousIncomeLocal = 850000000;
  S.year = 2005;
  redenominateTurkishLiraAt2005(S, 2004);
  assert.equal(S.money.cash, 500, 'cash divided by 1,000,000');
  assert.equal(S.money.savings, 250);
  assert.equal(S.money.loans[0].balance, 120);
  assert.equal(S.housing.monthlyRent, 60);
  assert.equal(S.career.job.monthlyGross, 800);
  assert.equal(f.career.monthlyIncomeNative, 900);
  assert.equal(f.career.savingsLocal, 5000);
  const j = (S.journal || []).map(x => typeof x === 'string' ? x : x.text).join('\n');
  assert.match(j, /dropped six zeros/);
  redenominateTurkishLiraAt2005(S, 2004); // same crossing twice
  assert.equal(S.money.cash, 500, 'idempotent guard: year condition already consumed');
}
// 5. no crossing, no redenomination; non-Turkish life at 2005 untouched
{
  const S = createNewLifeState({country: 'tur', year: 2003, month: 5, name: 'Probe', gender: 'male'});
  ensureExtendedState(S);
  S.money.cash = 1000000;
  redenominateTurkishLiraAt2005(S, 2002); // 2002 -> 2003
  assert.equal(S.money.cash, 1000000, 'no crossing yet');
  const E = createNewLifeState({country: 'egy', year: 2004, month: 11, name: 'Probe', gender: 'male'});
  ensureExtendedState(E);
  E.money.cash = 12345; E.year = 2005;
  redenominateTurkishLiraAt2005(E, 2004);
  assert.equal(E.money.cash, 12345, 'Egypt untouched');
}
// 6. load-time migration re-expresses pre-2005 saves in old lira, once
{
  const S = createNewLifeState({country: 'tur', year: 1998, month: 3, name: 'Probe', gender: 'male'});
  ensureExtendedState(S);
  S.year = 1998; // createNewLifeState anchors the calendar to the birth year
  S.money.cash = 100; // old save: 100 "new-lira-scale" = 100M old lira
  S.migrations = {};
  migrateTurLiraOldUnits(S);
  assert.equal(S.money.cash, 100000000, 'pre-2005 save scaled to old lira');
  migrateTurLiraOldUnits(S);
  assert.equal(S.money.cash, 100000000, 'migration runs once');
  const S2 = createNewLifeState({country: 'tur', year: 2010, month: 3, name: 'Probe', gender: 'male'});
  ensureExtendedState(S2);
  S2.year = 2010;
  S2.money.cash = 100; S2.migrations = {};
  migrateTurLiraOldUnits(S2);
  assert.equal(S2.money.cash, 100, 'post-2005 save untouched');
}
// 7. new pre-2005 Turkish lives start with real old-lira family wages
{
  const S = createNewLifeState({country: 'tur', year: 1998, month: 3, name: 'Probe', gender: 'male'});
  ensureExtendedState(S);
  const f = S.people[S.relations.fatherId];
  assert.ok(f.career.monthlyIncomeNative > 10000000, `father 1998 income ${f.career.monthlyIncomeNative} old lira/month, not near-zero`);
}
console.log('v323 turkey-lira OK');
