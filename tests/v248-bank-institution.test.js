// v2.48 — Bank as an institution: the chosen bank's own savingsRate field
// (present on all BANKS rows, previously never read — switching banks only
// changed a name string) now prices savings interest and new certificates,
// the Bank tab shows the effective rate per bank before you switch, and the
// savings row carries the tap-to-see cause chain behind the rate.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const E = await import('../src/systems/economyEngine.js');
const { getBanksFor } = await import('../src/data/institutions.js');

function adult(country = 'egy', seed = 11) {
  const S = createNewLifeState({ seed, country, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2010; S.month = 3;
  S.player.age = 40;
  S.money.cash = 500000; S.money.savings = 100000;
  return S;
}

// 1. Factor: a generous bank is above 1, a stingy one below, the clamp holds.
{
  const S = adult();
  const banks = getBanksFor('egy', 2010);
  const rich = banks.reduce((a, b) => (Number(b.savingsRate) > Number(a.savingsRate) ? b : a));
  const poor = banks.reduce((a, b) => (Number(b.savingsRate) < Number(a.savingsRate) ? b : a));
  assert.ok(E.bankRateFactorFor(S, rich) > 1, 'best bank above the anchor');
  assert.ok(E.bankRateFactorFor(S, poor) < 1, 'worst bank below the anchor');
  assert.ok(E.bankRateFactorFor(S, rich) <= 1.4 && E.bankRateFactorFor(S, poor) >= 0.6, 'clamp [0.6, 1.4] holds');
  assert.equal(E.bankRateFactorFor(S, null), 1, 'unknown bank is the country average');
  S.money.bankName = rich.name;
  assert.ok(E.bankRateFactor(S) > 1, 'factor follows the chosen bank by name');
}

// 2. Effective rate per bank differs and includes the world shift once.
{
  const S = adult();
  const banks = getBanksFor('egy', 2010);
  const rates = banks.map(b => E.bankEffectiveSavingsRate(S, b));
  assert.ok(Math.max(...rates) > Math.min(...rates), 'banks pay different effective rates');
  for (const r of rates) assert.ok(r >= 0.001, 'never below the floor');
}

// 3. A certificate is priced at the player's bank: two players, same year,
//    different banks, different locked APY.
{
  const a = adult(), b = adult();
  const banks = getBanksFor('egy', 2010);
  const rich = banks.reduce((x, y) => (Number(x.savingsRate) >= Number(y.savingsRate) ? x : y));
  const poor = banks.reduce((x, y) => (Number(x.savingsRate) <= Number(y.savingsRate) ? x : y));
  a.money.bankName = rich.name; b.money.bankName = poor.name;
  const ra = E.buyBankCertificate(a, 50000, 1), rb = E.buyBankCertificate(b, 50000, 1);
  assert.ok(ra.ok && rb.ok, 'both certificates opened');
  assert.ok(a.money.certificates[0].annualRate > b.money.certificates[0].annualRate,
    `rich bank CD ${a.money.certificates[0].annualRate} > poor bank CD ${b.money.certificates[0].annualRate}`);
}

// 4. The cause chain names the era, the bank, and the resulting rate.
{
  const S = adult();
  const rows = E.savingsRateCauseRows(S);
  const joined = rows.map(r => r.label + '|' + r.detail).join('\n');
  assert.ok(joined.includes('The era'), 'era row');
  assert.ok(joined.includes(S.money.bankName), 'bank row names the bank');
  assert.ok(joined.includes('Your rate'), 'result row');
  assert.ok(/a month/.test(rows.at(-1).detail), 'monthly yield estimate shown');
}

console.log('v2.48 bank institution: all checks passed');

// 5. The CD rate shown equals the rate booked.
{
  const S = adult();
  const shown = E.bankEffectiveCdRate(S, 1);
  E.buyBankCertificate(S, 50000, 1);
  assert.ok(Math.abs(S.money.certificates[0].annualRate - shown) < 0.0001, 'shown CD rate == booked CD rate');
  console.log('v2.48 CD display/booking parity ok');
}
