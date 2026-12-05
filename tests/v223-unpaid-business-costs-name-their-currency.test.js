import assert from 'node:assert/strict';
/* v223 - A SHOP ABROAD THAT CANNOT PAY ITS BILLS SAYS SO IN THE HOUSEHOLD'S MONEY. Two shops booked in GBP, the household short of cash:
   the one the household could cover got "lost N this month (M GBP at rate)"; the one it could not got no journal line at all, its ledger
   lines ("Unpaid Edinburgh costs", "Late fee") carried GBP amounts under the household's currency, and the missed-payment warning printed
   the GBP debt as "5,933 EGP". Now the short branch writes a sentence, the ledger lines are converted and name the rate, and the warning
   prints the household figure with the book figure and rate beside it. An Egyptian shop on an Egyptian household prints as before. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { convertCurrency } = await import('../src/data/economy.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const mk = (id, name, country) => ({ id, typeId: 'cafe', name, country, city: name, level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 2000, monthlyCost: 9000, capitalInvested: 50000, totalCapitalIn: 50000, brandValue: 100, retainedEarnings: 0, repeatRate: 0.5, mode: 'full_time', staff: [], premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small Shop', monthlyRentLocal: 800, conditionPct: 90 }, loanId: null, misses: 0, debtLocal: 0, monthsLosing: 0, buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 }, lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 }, history: [], heirId: null, remote: false, foundedYear: 2024, foundedMonth: 1, manager: null, ownerManaged: true, ownerHoursPerWeek: 40, dead: false, deathCause: null, group: null, brokeOut: false, distressStage: 0, marketSlumpMonths: 0, lastPL: null });
const scene = (shops, cash) => {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 36; S.career.employed = false; S.money.cash = cash; S.money.savings = 0;
  S.career.businesses = shops.map(([id, n, c]) => mk(id, n, c)); S.career.business = S.career.businesses[0];
  return S;
};
const journal = (S) => S.journal.map(j => j.text).join('\n');
const rate = convertCurrency(1, 'gbr', 'egy', 2026).toFixed(4);
const num = (n) => Math.round(n).toLocaleString('en-US');
{ // Manchester is covered, Edinburgh is not
  const S = scene([['b1', 'Manchester', 'gbr'], ['b2', 'Edinburgh', 'gbr']], 100000);
  settleHouseholdMonth(S);
  const ed = S.career.businesses[1], mc = S.career.businesses[0];
  assert.ok(ed.misses === 1 && !mc.misses, 'Edinburgh missed its bills, Manchester was covered');
  const home = Math.round(convertCurrency(ed.debtLocal, 'gbr', 'egy', 2026));
  const t = journal(S);
  assert.ok(t.includes(`Edinburgh could not pay its bills this month. ${num(home)} EGP (${num(ed.debtLocal)} GBP at ${rate} EGP to the GBP) went onto its debt`), 'the short branch says what happened, in both moneys:\n' + t);
  /* v676c (parent ruling, 5 Dec 2026): the repatriation sentence is no longer a journal line; the month record carries it and the
     shop's Months row prints it. Same guarantee, same currencies, asserted where the line now lives: the covered branch's month
     keeps its loss in its own money, the household figure beside it, and the rate between them. */
  const mcRemit = mc.lastPL && mc.lastPL.remittance;
  assert.ok(mcRemit && Number(mcRemit.book) < 0, 'the covered branch records its loss in its own money: ' + JSON.stringify(mcRemit));
  assert.equal(Math.round(mcRemit.home), Math.round(convertCurrency(mcRemit.book, 'gbr', 'egy', 2026)), 'the household figure is that loss converted');
  assert.equal(Number(mcRemit.fx).toFixed(4), rate, 'the record keeps the rate');
  const mcScreen = renderBusinessWorkspace(S, mc, 'money');
  assert.ok(mcScreen.includes(`cost you ${num(Math.abs(mcRemit.home))} EGP at ${rate} EGP to the GBP`), 'the Months row prints both moneys and the rate');
  const unpaid = S.ledger.find(l => /Unpaid Edinburgh costs/.test(l.label)), fee = S.ledger.find(l => /Late fee on Edinburgh/.test(l.label));
  assert.ok(unpaid && fee);
  assert.ok(unpaid.label.includes(`GBP at ${rate})`) && fee.label.includes(`GBP at ${rate})`), 'the ledger lines name the book money and the rate: ' + unpaid.label);
  const costsBook = Number(unpaid.label.match(/\(([\d,]+) GBP/)[1].replace(/,/g, ''));
  assert.equal(Math.abs(unpaid.delta), Math.round(convertCurrency(costsBook, 'gbr', 'egy', 2026)), 'the ledger amount is the household figure, not the GBP one');
  assert.equal(fee.balanceAfter, Math.round(convertCurrency(ed.debtLocal, 'gbr', 'egy', 2026)), 'the loan balance after the last line is household money (v225: the costs line carries the balance after its own amount, see the v225 debt test)');
}
{ // the second missed month: the warning prints the debt in both moneys
  const S = scene([['b2', 'Edinburgh', 'gbr']], 1000);
  settleHouseholdMonth(S); S.month = 7; S.money.cash = 1000; settleHouseholdMonth(S);
  const ed = S.career.businesses[0]; assert.equal(ed.misses, 2);
  const home = Math.round(convertCurrency(ed.debtLocal, 'gbr', 'egy', 2026));
  const all = JSON.stringify(S);
  assert.ok(all.includes(`Edinburgh has missed two months of its bills (${num(home)} EGP (${num(ed.debtLocal)} GBP at ${rate} EGP to the GBP) now owed)`), 'the warning prints the debt in household money first');
}
{ // an Egyptian shop on an Egyptian household: no conversion text, no new sentence
  const S = scene([['b1', 'Cairo Cafe', 'egy']], 1000);
  settleHouseholdMonth(S);
  const b = S.career.businesses[0]; assert.equal(b.misses, 1);
  assert.ok(!/could not pay its bills/.test(journal(S)), 'no new sentence for a home-currency shop');
  const u = S.ledger.find(l => /Unpaid Cairo Cafe costs/.test(l.label));
  assert.equal(u.label, 'Unpaid Cairo Cafe costs, added to business debt (miss 1)', 'label unchanged');
}
console.log('Passed v223 unpaid business costs name their currency');
