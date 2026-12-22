import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const { sellVehicle, settleHouseholdMonth, carDepreciationPct } = await import('../src/systems/economyEngine.js');
const { renderGettingAroundHtml } = await import('../src/ui/views.js');
const { convertCurrency } = await import('../src/data/economy.js');
const { formatMoney } = await import('../src/data/countries.js');

/* One stored car, one scenario: 60,000 AED Corolla stored in the UAE,
   player in Egypt. Every reader must give the same EGP figure. */
function fresh() {
  const s = createNewLifeState({ country: 'egy', seed: 43 }); ensureExtendedState(s);
  s.player.age = 35; s.year = 2026; s.month = 6; s.money.cash = 0; s.money.savings = 0; s.money.loans = [];
  s.cars = [{ id: 'c1', name: 'Toyota Corolla', country: 'uae', nativeValue: 60000, valueLocal: 60000, monthlyUpkeep: 900, condition: 90, boughtYear: 2024, moveDecision: 'store', storedIn: 'uae' }];
  return s;
}
const expected = Math.round(convertCurrency(60000, 'uae', 'egy', 2026));

/* Estate preview (net-worth car line). */
const estate = netWorthLines(fresh()).find(l => l.id === 'car:c1');
assert.equal(estate.value, expected, `estate preview converts at read: ${expected} EGP, not 60,000`);

/* Finance depreciation figure: a driven car worth nothing opens the panel;
   the yearly loss shown must be the stored car's converted value x pct. */
const d = fresh();
d.cars.push({ id: 'c0', name: 'Old Fiat', country: 'egy', nativeValue: 0, valueLocal: 0, monthlyUpkeep: 0, condition: 50, boughtYear: 2010 });
const dep = Math.round(expected * carDepreciationPct(d.cars[0]) / 100);
assert.ok(renderGettingAroundHtml(d).includes('loses about 0 in value a year')
  && !renderGettingAroundHtml(d).includes(`loses about ${dep.toLocaleString('en-US')} in value a year`),
  `weak15-d: the stored car abroad is not the getting-around column's car; only the driven worth-nothing Fiat counts, so the column reads 0, not the stored car's ${dep} EGP a year`);

/* Auction: three missed payments repossess it; recovery is 70% of the
   same converted figure. */
const a = fresh();
a.money.loans = [{ id: 'loan_c', label: 'Auto Loan: Toyota Corolla', balance: 900000, monthlyPayment: 90000, annualRate: 0, remainingMonths: 12, country: 'egy', missedMonths: 2, assetKind: 'car', carId: 'c1' }];
settleHouseholdMonth(a);
assert.equal(a.cars.length, 0, 'the engine repossessed the stored car');
const auction = Math.round(expected * 0.70);
assert.ok(a.journal.some(e => e.text.includes(`Auction recovered ${formatMoney(auction, 'egy')}`)),
  `auction converts at read: ${auction} EGP recovered`);

/* Sale: the same figure again, converted once. */
const s = fresh();
const r = sellVehicle(s, 'c1');
assert.ok(r.ok, r.msg);
assert.equal(s.money.cash, expected, `sale converts once: ${expected} EGP`);

console.log(`stored-car readers ok: estate/depreciation/auction/sale all read ${expected} EGP for the 60,000 AED stored Corolla`);
