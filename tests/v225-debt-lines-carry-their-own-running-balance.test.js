import assert from 'node:assert/strict';
/* v225 - EACH DEBT LINE CARRIES THE BALANCE AFTER ITS OWN AMOUNT. In a missed month the unpaid costs and the late fee were both posted
   with the debt after both of them, so the first line read as if the fee had already been added (11/1996: "Late fee" and "Unpaid ... added to
   business debt" both at 1,110,618). Now the costs line carries the debt after the costs, the fee line the debt after the fee. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const mk = (country, debt) => ({ id: 'b1', typeId: 'cafe', name: 'Edinburgh', country, city: 'x', level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 2000, monthlyCost: 9000, capitalInvested: 50000, totalCapitalIn: 50000, brandValue: 100, retainedEarnings: 0, repeatRate: 0.5, mode: 'full_time', staff: [], premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small Shop', monthlyRentLocal: 800, conditionPct: 90 }, loanId: null, misses: 0, debtLocal: debt, monthsLosing: 0, buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 }, lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 }, history: [], heirId: null, remote: false, foundedYear: 2024, foundedMonth: 1, manager: null, ownerManaged: true, ownerHoursPerWeek: 40, dead: false, deathCause: null, group: null, brokeOut: false, distressStage: 0, marketSlumpMonths: 0, lastPL: null });
for (const country of ['egy', 'gbr']) {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.career.employed = false; S.money.cash = 1000; S.money.savings = 0;
  S.career.businesses = [mk(country, 40000)]; S.career.business = S.career.businesses[0];
  settleHouseholdMonth(S);
  const unpaid = S.ledger.find(l => /^Unpaid Edinburgh costs/.test(l.label)), fee = S.ledger.find(l => /^Late fee on Edinburgh/.test(l.label));
  assert.ok(unpaid && fee, country + ': both lines are posted');
  assert.notEqual(unpaid.balanceAfter, fee.balanceAfter, country + ': the two lines do not carry the same balance');
  assert.ok(Math.abs((fee.balanceAfter - unpaid.balanceAfter) - fee.delta) <= 1, `${country}: the fee line is the costs line's balance plus the fee (${unpaid.balanceAfter} + ${fee.delta} = ${fee.balanceAfter})`);
}
/* Three months in a row, a business that misses each time: within each account (cash, savings, loan) every line's balance is the line below it plus its own amount. */
{
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.career.employed = false; S.money.savings = 5000;
  S.career.businesses = [mk('gbr', 0)]; S.career.business = S.career.businesses[0];
  const breaks = (acct) => { const A = S.ledger.filter(e => (e.account || 'cash') === acct); let b = 0; for (let i = 0; i + 1 < A.length; i++) if (Math.abs(Number(A[i + 1].balanceAfter) + Number(A[i].delta) - Number(A[i].balanceAfter)) > 1.5) b++; return b; };
  S.money.cash = 1000; for (let i = 0; i < 3; i++) { settleHouseholdMonth(S); S.month++; }
  assert.ok(S.ledger.some(l => l.account === 'loan'), 'the months did post debt lines');
  for (const a of ['cash', 'savings', 'loan']) assert.equal(breaks(a), 0, a + ' account: no continuity break over three missed months');
}
console.log('Passed v225 debt lines carry their own running balance');
