import assert from 'node:assert/strict';
/* v223 0178 - REPAYING A BUSINESS'S DEBT MOVES HOUSEHOLD MONEY, THE DEBT SITS IN BOOK MONEY. A shop abroad keeps its
   books in its own money (v577), so debtLocal is GBP while the household's cash is EGP. The old repay line took
   min(book debt, household cap) BOOK units off the household's netDelta and printed the remaining BOOK debt under
   the household's currency: 50,000 EGP of cash erased 50,000 GBP of debt, and "(96,459 EGP still owed)" was GBP.
   Now the cap bites in book units, the household side moves by the converted figure, and the ledger line prints
   household money first with the book figure and the rate in brackets. An Egyptian shop settles byte-identical. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { convertCurrency } = await import('../src/data/economy.js');
const mk = (id, name, country, typeId, debt, misses = 1) => ({ id, typeId, name, country, city: name, level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 3000, monthlyCost: 9000, capitalInvested: 500000, totalCapitalIn: 500000, brandValue: 100, retainedEarnings: 0, repeatRate: 0.5, mode: 'full_time', staff: [], premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small Shop', monthlyRentLocal: 800, conditionPct: 90 }, loanId: null, misses, debtLocal: debt, monthsLosing: 0, buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 }, lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 }, history: [], heirId: null, remote: false, foundedYear: 2024, foundedMonth: 1, manager: null, ownerManaged: true, ownerHoursPerWeek: 40, dead: false, deathCause: null, group: null, brokeOut: false, distressStage: 0, marketSlumpMonths: 0, lastPL: null });
const scene = (biz, cash) => {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.career.employed = false; S.money.cash = cash; S.money.savings = 0;
  S.career.businesses = [biz]; S.career.business = biz;
  return S;
};
const journal = (S) => S.journal.map(j => j.text).join('\n');
const rate = convertCurrency(1, 'gbr', 'egy', 2026).toFixed(4);
const home = (v) => Math.round(convertCurrency(v, 'gbr', 'egy', 2026));
const num = (n) => Math.round(n).toLocaleString('en-US');
const repayLine = (S, name) => S.ledger.find(l => l.label.startsWith(`Repaid business debt, ${name}`));

{ // a profitable month pays the debt from the shop's own profit: the cash taken is the household figure of the debt erased
  const S = scene(mk('b1', 'Manchester', 'gbr', 'gym', 100000), 5000000);
  settleHouseholdMonth(S);
  const b = S.career.businesses[0];
  assert.equal(b.debtLocal, 96459, 'the shop paid 3,541 GBP of its debt out of the month');
  const drop = 100000 - b.debtLocal;
  const r = repayLine(S, 'Manchester');
  assert.ok(r, 'a repay line was written');
  assert.equal(Math.abs(r.delta), home(drop), 'the cash taken equals the household figure of the debt erased, never the book figure');
  assert.equal(r.balanceAfter, home(b.debtLocal), 'the loan balance is household money');
  assert.equal(r.label, `Repaid business debt, Manchester (${num(home(b.debtLocal))} EGP (${num(b.debtLocal)} GBP at ${rate} EGP to the GBP) still owed)`, 'the line prints household first, book figure and rate in brackets');
  assert.ok(b.lastPL.debtRepaid === drop && drop <= Math.max(0, b.lastPL.householdPaid), 'the repayment never tops the profit sent home');
}
{ // a covered losing month pays from cash left after the loss: the half-cash cap bites in household money
  const S = scene(mk('b1', 'Edinburgh', 'gbr', 'cafe', 100000), 5000000);
  settleHouseholdMonth(S);
  const b = S.career.businesses[0];
  assert.ok(!b.dead && b.debtLocal === 70372 && b.misses === 1, 'the shop traded on with 70,372 GBP still owed');
  const drop = 100000 - b.debtLocal;
  const r = repayLine(S, 'Edinburgh');
  assert.ok(r, 'a repay line was written');
  assert.equal(Math.abs(r.delta), home(drop), 'the cash taken equals the household figure of the debt erased');
  assert.ok(Math.abs(r.delta) <= 2500000, 'and never more than half the household cash, in household money');
  assert.equal(r.balanceAfter, home(b.debtLocal), 'the loan balance is household money');
  assert.ok(r.label.includes(`(${num(home(b.debtLocal))} EGP (${num(b.debtLocal)} GBP at ${rate} EGP to the GBP) still owed)`), 'the bracket names both moneys and the rate');
}
{ // an Egyptian shop on an Egyptian household: every field is what the old code wrote
  const S = scene(mk('b1', 'Cairo Gym', 'egy', 'gym', 300000), 5000000);
  settleHouseholdMonth(S);
  const b = S.career.businesses[0];
  assert.equal(b.debtLocal, 116272);
  const r = repayLine(S, 'Cairo Gym');
  assert.equal(r.delta, -183728, 'the household figure is the book figure at home');
  assert.equal(r.balanceAfter, 116272);
  assert.equal(r.label, 'Repaid business debt, Cairo Gym (116,272 EGP still owed)', 'no conversion bracket at home');
}
{ // the last of the debt: cleared in book money, journalled as before
  const S = scene(mk('b1', 'Manchester', 'gbr', 'gym', 1000), 5000000);
  settleHouseholdMonth(S);
  const b = S.career.businesses[0];
  assert.equal(b.debtLocal, 0); assert.equal(b.misses, 0);
  const r = repayLine(S, 'Manchester');
  assert.equal(Math.abs(r.delta), home(1000), 'the cash taken is the household figure of the 1,000 GBP cleared');
  assert.equal(r.balanceAfter, 0);
  assert.ok(journal(S).includes('Manchester is clear of business debt. The last of it is paid off.'), 'the clear-of-debt sentence is unchanged');
}
console.log('Passed v223 repay business debt names its currency');
