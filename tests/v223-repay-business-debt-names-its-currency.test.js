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
/* v674: an owner's hours stop at the border, so a shop abroad serves nobody without a crew (Manchester took 0 once the owner could not stand
   at its counter). The fixture gives each shop a small crew, so the month trades and the repayment path is what is under test, not hiring. The crew is paid at the market wage whatever wage the row says, so a shop run from abroad now settles at a small loss and repays out of the household's cash (capped at half of it), not out of profit: the profit-funded repayment is NOT covered by this file any more. */
const crew = (typeId) => (typeId === 'cafe' ? ['barista'] : ['trainer', 'receptionist']).map((role, i) => ({ id: 's' + i, name: 'S' + i, role, wage: 0, skill: 50, hours: 40 }));
const mk = (id, name, country, typeId, debt, misses = 1) => ({ id, typeId, name, country, city: name, level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 3000, monthlyCost: 9000, capitalInvested: 500000, totalCapitalIn: 500000, brandValue: 100, retainedEarnings: 0, repeatRate: 0.5, mode: 'full_time', staff: crew(typeId), premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small Shop', monthlyRentLocal: 800, conditionPct: 90 }, loanId: null, misses, debtLocal: debt, monthsLosing: 0, buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 }, lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 }, history: [], heirId: null, remote: false, foundedYear: 2024, foundedMonth: 1, manager: null, ownerManaged: true, ownerHoursPerWeek: 40, dead: false, deathCause: null, group: null, brokeOut: false, distressStage: 0, marketSlumpMonths: 0, lastPL: null });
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
  /* how much the month repays depends on the tax on the profit sent home (v658 moved it), so it is read from the settled month, not pinned */
  assert.ok(b.debtLocal > 0 && b.debtLocal < 100000, 'the shop paid part of its debt out of the month, and not all of it: ' + b.debtLocal + ' GBP left');
  const drop = 100000 - b.debtLocal;
  assert.notEqual(home(drop), drop, 'PLANTED: the household figure differs from the book figure, so a repay line that printed book money would fail the next assertion');
  const r = repayLine(S, 'Manchester');
  assert.ok(r, 'a repay line was written');
  assert.equal(Math.abs(r.delta), home(drop), 'the cash taken equals the household figure of the debt erased, never the book figure');
  assert.equal(r.balanceAfter, home(b.debtLocal), 'the loan balance is household money');
  assert.equal(r.label, `Repaid business debt, Manchester (${num(home(b.debtLocal))} EGP (${num(b.debtLocal)} GBP at ${rate} EGP to the GBP) still owed)`, 'the line prints household first, book figure and rate in brackets');
  if (b.lastPL.householdPaid > 0) assert.ok(b.lastPL.debtRepaid === drop && drop <= b.lastPL.householdPaid, 'a repayment from profit never tops the profit sent home');
  else assert.ok(Math.abs(r.delta) <= 2500000, 'a repayment out of cash never takes more than half the household cash, in household money');
}
{ // a covered losing month pays from cash left after the loss: the half-cash cap bites in household money
  const S = scene(mk('b1', 'Edinburgh', 'gbr', 'cafe', 100000), 5000000);
  settleHouseholdMonth(S);
  const b = S.career.businesses[0];
  assert.ok(!b.dead && b.misses === 1 && b.debtLocal > 0 && b.debtLocal < 100000, 'the shop traded on with part of its debt paid: ' + b.debtLocal + ' GBP still owed');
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
  assert.ok(b.debtLocal > 0 && b.debtLocal < 300000, 'part of the debt was repaid: ' + b.debtLocal);
  const r = repayLine(S, 'Cairo Gym');
  assert.equal(r.delta, -(300000 - b.debtLocal), 'the household figure is the book figure at home');
  assert.equal(r.balanceAfter, b.debtLocal);
  assert.equal(r.label, `Repaid business debt, Cairo Gym (${num(b.debtLocal)} EGP still owed)`, 'no conversion bracket at home');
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
