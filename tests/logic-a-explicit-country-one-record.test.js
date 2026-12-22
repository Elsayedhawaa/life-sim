/* Slice A remodel: explicit country, one record, quote = card = settle.
   The Egypt district sheet, the CAPMAS census and the build bands are Egypt's:
   an explicit foreign country is refused, an omitted country is derived only
   from a row that is actually on the sheet, and every answer is labelled.
   A debt's balance is its own country's money in the payment, the monthly
   settlement and the missed-payment chain. A district quote settles the same
   month the lease settles, on the same premises record, and a wage change
   re-quotes instead of serving the cached month. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { landFor, saleForDistrict, buildCostFor, shopRentFor, shopSaleFor, finishedValuePerSqm, cityForDistrict } from '../src/data/propertyMarket.js';
import { shopDemand, applyShopCeiling } from '../src/systems/shopDemand.js';
import { supermarketDemand } from '../src/systems/supermarketDemand.js';
import { cityMedianDistrictPop, anchoredDoor, chainPopulation } from '../src/systems/companyDemandChain.js';
import { districtsForCity, launchDistrictQuote, launchUnitFor, rentBusinessPremises } from '../src/systems/businessPremises.js';
import { buildKindCost, districtLandOffers } from '../src/systems/propertyDev.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { districtMonthQuote } from '../src/systems/districtQuote.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { payRecordedDebt } from '../src/systems/recordedDebtPayments.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { convertCurrency } from '../src/data/economy.js';

/* --- Egypt sheet: foreign refused, omitted derived from the row, labelled --- */
assert.equal(landFor('New Cairo', 'egy', 2026).perPlotSqm, 20176);
assert.equal(landFor('New Cairo', 'egy', 2026).country, 'egy');
assert.equal(landFor('New Cairo', 'usa', 2026), null, 'a New Cairo plot is not priced in dollars');
assert.equal(landFor('New Cairo').perPlotSqm, 20176, 'omitted country derives Egypt from the district row');
assert.equal(landFor('Atlantis'), null);
assert.equal(saleForDistrict('New Cairo', 'usa', 2026), null);
assert.equal(buildCostFor('residential', 'usa', 2026), null, 'Egyptian build bands are not scaled into USD');
assert.equal(buildCostFor('residential').country, 'egy', 'the omitted-country answer is labelled Egypt');
assert.equal(shopRentFor('Cairo', 'usa'), null, 'the country argument callers pass is honoured');
assert.equal(shopRentFor('Manchester', 'gbr').perSqmMonth, 18.07);
assert.equal(shopSaleFor('Cairo', 'gbr'), null);
assert.equal(cityForDistrict('Smouha'), 'Alexandria');
assert.equal(cityForDistrict('Smouha', 'usa'), null, 'Cairo districts do not resolve inside a US market');
const finishedUsa = finishedValuePerSqm('usa', 2026, 'New York', 'residential', 'New Cairo');
assert.ok(!finishedUsa || finishedUsa.perSqm !== 35100, 'a US finished value is not the New Cairo street ask');
assert.deepEqual(districtLandOffers('usa', 2026), [], 'no foreign land offers off the Egypt sheet');
assert.ok(districtLandOffers('egy', 2026).length > 0);
assert.throws(() => buildKindCost(null, 'apartments'), /Missing country/);
assert.equal(buildKindCost(null, 'apartments', 'usa', 2026), null);

/* --- Census demand: same rule --- */
assert.equal(shopDemand({ typeId: 'cafe', district: 'Smouha', year: 2026 }).country, 'egy');
assert.equal(shopDemand({ typeId: 'cafe', district: 'Smouha', year: 2026, country: 'usa' }).ok, false);
assert.equal(shopDemand({ typeId: 'cafe', district: 'Nowhere', year: 2026 }).ok, false, 'no census row, no assumed Egypt');
assert.equal(supermarketDemand({ district: 'Smouha', floorSqm: 600, year: 2026 }).ok, true);
assert.equal(supermarketDemand({ district: null, floorSqm: 600, year: 2026 }).ok, false);
assert.equal(cityMedianDistrictPop('Alexandria') > 0, true);
assert.equal(cityMedianDistrictPop('Alexandria', 'usa'), 0);
assert.throws(() => cityMedianDistrictPop(null), /Missing country/);
assert.throws(() => anchoredDoor({ anchorMonthlyRevenue: 10000, avgItemPrice: 10 }), /Missing country/, 'no silent USA anchor');
assert.ok(districtsForCity('Alexandria').includes('Smouha'));
assert.deepEqual(districtsForCity('Manchester'), [], 'omitted country does not list Egypt districts for Manchester');
assert.deepEqual(districtsForCity('Manchester', 'gbr'), []);
/* A foreign business with a stale Egyptian district does not trade on the census. */
const foreignPop = chainPopulation({ year: 2026, country: 'usa' }, { country: 'usa', city: 'New York', premises: { kind: 'shop', district: 'Smouha' } });
assert.notEqual(foreignPop.district, 'Smouha');
/* applyShopCeiling reads the business record's country, not a default. */
const ceil = applyShopCeiling({ country: 'usa', city: 'New York', career: { businesses: [] } },
  { typeId: 'cafe', city: 'New York', premises: { district: 'Smouha' } }, 100000, 2026);
assert.equal(ceil.raw, 100000, 'no Egyptian ceiling on a US cafe');

/* --- Quote = unit card rent, across countries --- */
for (const country of ['egy', 'gbr', 'usa', 'deu']) {
  const S = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5e7;
  const q = launchDistrictQuote(S, 'cafe', null, S.city);
  const u = launchUnitFor(S, 'cafe', q?.district || null, S.city);
  assert.ok(q && u, `${country}: launch quote and unit exist`);
  assert.equal(Math.round(q.rent), Math.round(u.monthlyRentLocal), `${country}: quote rent is the unit rent the card charges`);
}

/* --- District quote = settled month, and a wage change re-quotes --- */
{
  const S = createNewLifeState({ country: 'egy', seed: 588 });
  ensureExtendedState(S);
  S.year = 1997; S.month = 4; S.player.age = 26; S.money.cash = 5e7; S.city = 'Cairo';
  createBusiness(S, 'cafe', 'Test Cafe', {});
  const biz = S.career.businesses.find(b => b.typeId === 'cafe');
  assert.ok(rentBusinessPremises(S, biz, 'comm_shop').ok);
  biz.premises.fitOutDays = 0; biz.premises.moveMonthIdx = null;
  const q1 = districtMonthQuote(S, biz, { unitId: biz.premises.unitId, district: biz.premises.district });
  const T = JSON.parse(JSON.stringify(S)); T.quoteMode = true;
  const pl = computeBusinessMonthFull(T, T.career.businesses.find(b => b.id === biz.id));
  assert.equal(q1.rent, Math.round(pl.rent), 'quote rent = settled rent');
  assert.equal(q1.revenue, Math.round(pl.revenue), 'quote revenue = settled revenue');
  assert.equal(q1.net, Math.round(pl.net), 'quote net = settled net');
  assert.equal(q1.areaM2, biz.premises.areaM2, 'quote floor is the signed floor');
  biz.staff.push({ id: 'x1', role: 'barista', wageLocal: 1000, morale: 50, skill: 50, hiredYear: 1997, hiredMonth: 4 });
  const q2 = districtMonthQuote(S, biz, { unitId: biz.premises.unitId, district: biz.premises.district });
  biz.staff[0].wageLocal = 99999;
  const q3 = districtMonthQuote(S, biz, { unitId: biz.premises.unitId, district: biz.premises.district });
  assert.ok(q3.costs > q2.costs, 'a wage rise re-quotes; the cached month is not served again');
}

/* --- Debt sequence: foreign balance, household cash, one record --- */
{
  const S = createNewLifeState({ country: 'egy', seed: 3 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 1000000;
  S.money.loans = [{ id: 'l1', label: 'UK loan', balance: 1000, monthlyPayment: 100, annualRate: 0, remainingMonths: 12, country: 'gbr', missedMonths: 0 }];
  const expected = Math.round(convertCurrency(1000, 'gbr', 'egy', 2026));
  const paid = payRecordedDebt(S, 'loan', 'l1', 1);
  assert.equal(paid.ok, true);
  assert.equal(paid.paid, 1000, 'the balance cleared is 1,000 GBP');
  assert.equal(paid.paidHousehold, expected, 'household cash paid the converted amount, not 1,000 EGP');
  assert.equal(S.money.cash, 1000000 - expected);
  assert.equal(S.money.loans.length, 0, 'cleared loan leaves the record');
}
{
  /* Monthly settlement: same conversion, balance falls in its own money. */
  const mk = withLoan => {
    const S = createNewLifeState({ country: 'egy', seed: 4 });
    ensureExtendedState(S);
    S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 1000000; S.money.savings = 0;
    S.money.parentalAllowanceActive = false;
    S.money.loans = withLoan ? [{ id: 'l2', label: 'UK loan', balance: 1000, monthlyPayment: 100, annualRate: 0, remainingMonths: 12, country: 'gbr', missedMonths: 0 }] : [];
    settleHouseholdMonth(S);
    return S;
  };
  const control = mk(false), withLoan = mk(true);
  const expected = Math.round(convertCurrency(100, 'gbr', 'egy', 2026));
  assert.equal(withLoan.money.loans[0].balance, 900, 'balance falls by 100 GBP');
  assert.equal(control.money.cash - withLoan.money.cash, expected, 'cash falls by the converted 100 GBP, not 100 EGP');
}
{
  /* Missed chain: fee capitalises in loan money, third miss is collections. */
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 0; S.money.savings = 0;
  S.money.parentalAllowanceActive = false;
  S.money.loans = [{ id: 'l3', label: 'UK loan', balance: 1000, monthlyPayment: 100, annualRate: 0, remainingMonths: 12, country: 'gbr', missedMonths: 2 }];
  settleHouseholdMonth(S);
  const loan = S.money.loans.find(l => l.id === 'l3');
  assert.equal(loan.inCollections, true);
  assert.equal(loan.balance, 1007, 'late fee is 7 GBP era floor on the GBP balance'); /* weak9 repin */
  assert.equal(loan.country, 'gbr');
}

console.log('explicit country, one debt record, quote = card = settle: ok');
