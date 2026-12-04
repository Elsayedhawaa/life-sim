import assert from 'node:assert/strict';
/* v223 item 6 - THE DISTRESS CLOSURE CAUSE NAMES ITS CURRENCY. A shop abroad keeps its books in its own money
   (v577), so debtLocal is GBP while the household reads EGP. The old closure line printed the BOOK figure under
   the household's label: a York shop dying with 100,000 GBP of debt was mourned as "debts of 100,000 EGP the
   business could not pay", off by the exchange rate. The cause now prints the household figure first with the
   book figure and the rate in brackets, the same convention as the repay line (0178). A home-currency shop
   prints byte-identical. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { distressCause } = await import('../src/systems/businessGrowth.js');
const { convertCurrency } = await import('../src/data/economy.js');

const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2026; S.month = 6;

const rate = convertCurrency(1, 'gbr', 'egy', 2026).toFixed(4);
const home = (v) => Math.round(convertCurrency(v, 'gbr', 'egy', 2026));
const num = (n) => Math.round(n).toLocaleString('en-US');

{ // a GBP-book shop on an EGP household: household figure first, book figure and rate in brackets
  const biz = { name: 'York', typeId: 'gym', country: 'gbr', figuresCurrency: 'gbr', debtLocal: 100000, capitalInvested: 50000, totalCapitalIn: 50000 };
  const cause = distressCause(S, biz);
  assert.equal(cause, `debts of ${num(home(100000))} EGP (${num(100000)} GBP at ${rate} EGP to the GBP) the business could not pay`,
    'the cause converts the debt into household money and names the book figure and the rate');
  assert.ok(!cause.startsWith(`debts of ${num(100000)} EGP `), 'the household figure is the converted debt, never the book figure under the household label');
}
{ // a home-currency shop prints exactly as it always did
  const biz = { name: 'Cairo', typeId: 'cafe', country: 'egy', debtLocal: 100000, capitalInvested: 50000, totalCapitalIn: 50000 };
  assert.equal(distressCause(S, biz), 'debts of 100,000 EGP the business could not pay', 'EGP shop: byte-identical');
}
{ // the other causes are untouched
  const biz = { name: 'Giza', typeId: 'cafe', country: 'egy', debtLocal: 0, capitalInvested: 50000, manager: { name: 'Aly', skill: 20, loyalty: 10 } };
  assert.match(distressCause(S, biz), /^a manager who ran it into the ground \(Aly, skill 20, loyalty 10\)$/, 'manager cause unchanged');
}
console.log('v223 item 6: the distress closure cause names its currency - OK');
