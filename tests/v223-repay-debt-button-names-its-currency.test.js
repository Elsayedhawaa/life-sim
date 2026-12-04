import assert from 'node:assert/strict';
/* v223 0179 - THE REPAY-DEBT BUTTON MOVES HOUSEHOLD MONEY, THE DEBT SITS IN BOOK MONEY. A shop abroad keeps its books
   in its own money (v577): debtLocal is GBP, the wallet is EGP. The old button took min(book debt, cash) BOOK units out
   of the wallet and printed the remaining BOOK debt under the household's label. Now the cap bites in book units, the
   wallet moves by the converted figure, and journal, ledger and toast print household money first with the book
   figure and the rate in brackets (0178's convention). An Egyptian shop is byte-identical. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { repayBusinessDebt } = await import('../src/systems/economyEngine.js');
const { convertCurrency } = await import('../src/data/economy.js');
const mk = (country, debt) => ({ id: 'b1', typeId: 'cafe', name: 'Shop', country, figuresCurrency: country, city: 'X', level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 30000, capitalInvested: 500000, totalCapitalIn: 500000, debtLocal: debt, misses: 1, staff: [] });
const scene = (biz, cash) => {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = cash; S.money.savings = 0;
  S.career.businesses = [biz]; S.career.business = biz;
  return S;
};
const rate = convertCurrency(1, 'gbr', 'egy', 2026).toFixed(4);
const home = v => Math.round(convertCurrency(v, 'gbr', 'egy', 2026));
const num = n => Math.round(n).toLocaleString('en-US');
const line = S => S.ledger.find(l => l.label.startsWith('Repaid business debt, Shop ('));

{ // plenty of cash: the whole 100,000 GBP debt is paid, the cash taken is its household figure
  const S = scene(mk('gbr', 100000), 20000000);
  const r = repayBusinessDebt(S, 'b1');
  assert.ok(r.ok && r.repaid === 100000 && r.remaining === 0, 'the whole book debt is cleared');
  assert.equal(20000000 - S.money.cash, home(100000), 'the cash actually taken equals the household figure of the debt repaid, never the book figure');
  assert.match(r.msg, new RegExp(`${num(home(100000))} EGP \\(${num(100000)} GBP at ${rate} EGP to the GBP\\)`), 'the toast names household money first');
}
{ // short of cash: the cap bites in book units, never more than the cash in household money
  const S = scene(mk('gbr', 100000), 1000000);
  const r = repayBusinessDebt(S, 'b1');
  assert.ok(r.ok && r.repaid > 0 && r.repaid < 100000, 'part of the debt is repaid');
  const taken = 1000000 - S.money.cash;
  assert.ok(taken <= 1000000, 'never more than the cash held');
  assert.equal(taken, home(r.repaid), 'the cash taken is the household figure of the book repaid');
  const owed = S.career.businesses[0].debtLocal;
  assert.equal(owed, 100000 - r.repaid, 'debt falls by exactly the book repaid');
  const l = line(S);
  assert.equal(Math.abs(l.delta), taken, 'the ledger line is what the wallet moved by');
  assert.equal(l.balanceAfter, home(owed), 'the loan balance is household money');
  assert.ok(l.label.includes(`${num(home(owed))} EGP (${num(owed)} GBP at ${rate} EGP to the GBP) still owed`), 'the still-owed bracket is household first');
}
{ // an Egyptian shop is byte-identical
  const S = scene(mk('egy', 80000), 500000);
  const r = repayBusinessDebt(S, 'b1');
  assert.ok(r.ok && r.repaid === 80000 && S.money.cash === 420000, 'EGP: cash moves by the debt');
  assert.equal(r.msg, "Paid off Shop's business debt in full (80,000 EGP).", 'EGP toast unchanged');
  assert.ok(S.journal.map(j => j.text).join('\n').includes("Paid off the last of Shop's business debt (80,000 EGP). It owes nothing now."), 'EGP journal unchanged');
}
console.log('Passed v223 repay debt button names its currency');
